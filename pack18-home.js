const fs = require('fs');
const path = require('path');
const { stripComments, readBalanced } = require('./lib/tex-utils');

let analyzeTexRoots = null;
try {
  ({ analyzeTexRoots } = require('./pack9-root-detect'));
} catch {}

const STOP_TITLE_WORDS = new Set(['of', 'the', 'and', 'in', 'on', 'for', 'to', 'a', 'an', 'by', 'with', 'at', 'from', 'as', 'into', 'via']);
const IGNORE_TITLE_LINE_RE = /^(?:republic of the philippines|mindanao state university|college of |faculty of |department of |an undergraduate thesis|a thesis |in partial fulfillment|of the requirements|bachelor of science|master of science|approval sheet|table of contents|abstract|acknowledgment|list of |general santos|presented to|submitted by|-oo0oo-|\d{4}|(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4})$/i;

function toSmartTitleCase(str) {
  const clean = String(str || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  // Only convert if mostly uppercase
  const letters = clean.replace(/[^A-Za-z]/g, '');
  if (!letters || letters.replace(/[^A-Z]/g, '').length / letters.length < 0.78) return clean;
  return clean.toLowerCase().split(' ').map((w, idx) => {
    if (!w) return w;
    if (idx > 0 && STOP_TITLE_WORDS.has(w)) return w;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join(' ');
}

function cleanLatexText(raw) {
  let s = String(raw || '')
    .replace(/\\texorpdfstring\{([^}]*)\}\{[^}]*\}/g, '$1')
    .replace(/\\\\(?:\[[^\]]*\])?/g, ' ')
    .replace(/\\(?:textbf|textit|emph|underline|MakeUppercase|uppercase|Large|LARGE|large|huge|Huge|bfseries|bf|it|sc|rm|centering|noindent)\b/g, ' ')
    .replace(/\\(?:mathbb|mathcal|mathscr|mathbf|mathrm)\{([^}]*)\}/g, '$1')
    .replace(/\\[a-zA-Z]+\*?/g, ' ')
    .replace(/[{}$~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return toSmartTitleCase(s);
}

function extractSimpleMacros(src) {
  const map = new Map();
  const re = /\\(?:re|provide)?newcommand\*?\s*\{\\([a-zA-Z]+)\}\s*\{|\\g?def\s*\\([a-zA-Z]+)\s*\{/g;
  let m;
  while ((m = re.exec(src))) {
    const name = m[1] || m[2];
    const blk = readBalanced(src, m.index + m[0].length - 1, '{', '}');
    if (!blk) continue;
    const val = blk.content.trim();
    if (val.length < 300 && !val.includes('#1')) map.set(name, val);
    re.lastIndex = blk.end;
  }
  return map;
}

function expandSimpleMacros(str, macros) {
  let out = String(str || '');
  for (let pass = 0; pass < 2; pass++) {
    for (const [k, v] of macros.entries()) {
      out = out.replace(new RegExp('\\\\' + k + '(?![a-zA-Z])', 'g'), () => v);
    }
  }
  return out;
}

function extractTitleFromTex(rootSrc, titlePageSrc, macros) {
  const combined = rootSrc + '\n' + (titlePageSrc || '');

  // 1. Standard \title[short]{Full Title}
  const tm = combined.match(/\\title\s*(?:\[[^\]]*\])?\s*\{/);
  if (tm) {
    const blk = readBalanced(combined, tm.index + tm[0].length - 1, '{', '}');
    if (blk) {
      const cleaned = cleanLatexText(expandSimpleMacros(blk.content, macros));
      if (cleaned && cleaned.length >= 3 && !/^document title$/i.test(cleaned)) return cleaned;
    }
  }

  // 2. Named title macro (\thesistitle, \thetitle, \mytitle, \papertitle)
  for (const key of ['thesistitle', 'thetitle', 'mytitle', 'papertitle', 'doctitle']) {
    for (const [mk, mv] of macros.entries()) {
      if (mk.toLowerCase() === key) {
        const cleaned = cleanLatexText(expandSimpleMacros(mv, macros));
        if (cleaned && cleaned.length >= 4) return cleaned;
      }
    }
  }

  // 3. Scan Title Page / first \begin{center} block for bold or large title line
  const scanSrc = expandSimpleMacros(titlePageSrc || rootSrc, macros);
  const boldRe = /\\textbf\s*\{|\\MakeUppercase\s*\{|\{\\bf\b|\{\\(?:Large|LARGE|huge|Huge)\b/g;
  let m;
  while ((m = boldRe.exec(scanSrc))) {
    const braceIdx = scanSrc.indexOf('{', m.index);
    if (braceIdx === -1) continue;
    const blk = readBalanced(scanSrc, braceIdx, '{', '}');
    if (!blk) continue;
    const cand = cleanLatexText(blk.content);
    if (cand.length >= 8 && cand.length <= 160 && !IGNORE_TITLE_LINE_RE.test(cand)) {
      return cand;
    }
    boldRe.lastIndex = blk.end;
  }

  return '';
}

function enrichProject(projDir, projectName, listFilesRecursive, precomputedFiles = null) {
  const allFiles = Array.isArray(precomputedFiles) ? precomputedFiles : listFilesRecursive(projDir);
  const texFiles = allFiles.filter(f => f.toLowerCase().endsWith('.tex'));
  let rootFile = texFiles.includes('main.tex') ? 'main.tex' : (texFiles[0] || '');
  let includedFiles = [];

  if (analyzeTexRoots) {
    try {
      const a = analyzeTexRoots(projDir, listFilesRecursive);
      if (a && a.recommended) rootFile = a.recommended;
      if (rootFile && a.details && a.details[rootFile]) includedFiles = a.details[rootFile].includes || [];
    } catch {}
  }

  let rootRaw = '';
  if (rootFile && fs.existsSync(path.join(projDir, rootFile))) {
    try { rootRaw = stripComments(fs.readFileSync(path.join(projDir, rootFile), 'utf8')); } catch {}
  }

  // Check if there is a dedicated titlepage / frontmatter .tex file included
  let titlePageRaw = '';
  const tpCand = includedFiles.find(f => /title|front|cover/i.test(f)) || texFiles.find(f => /titlepage|front/i.test(f));
  if (tpCand && fs.existsSync(path.join(projDir, tpCand))) {
    try { titlePageRaw = stripComments(fs.readFileSync(path.join(projDir, tpCand), 'utf8')); } catch {}
  }

  const macros = extractSimpleMacros(rootRaw + '\n' + titlePageRaw);
  const dcM = rootRaw.match(/\\documentclass\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}/);
  const docClass = dcM ? dcM[1].trim().toLowerCase() : '';
  const probe = (projectName + ' ' + rootRaw.slice(0, 4500) + ' ' + titlePageRaw.slice(0, 2500)).toLowerCase();

  let badge = 'LaTeX';
  if (docClass === 'beamer') {
    badge = 'Beamer';
  } else if (
    /\b(?:thesis|dissertation|undergraduate thesis|approval sheet|bachelor of science)\b|\\adviser|\\cnsmdean/.test(probe) ||
    ((docClass === 'report' || docClass === 'book') && includedFiles.length >= 2)
  ) {
    badge = 'Thesis';
  } else if (docClass === 'exam' || /\b(?:worksheet|problem set|quiz|midterm|final exam)\b/.test(probe)) {
    badge = 'Worksheet';
  } else if (docClass === 'article') {
    badge = 'Article';
  } else if (docClass === 'report') {
    badge = 'Report';
  } else if (docClass === 'book') {
    badge = 'Book';
  }

  const docTitle = extractTitleFromTex(rootRaw, titlePageRaw, macros);

  return {
    name: projectName,
    rootFile: rootFile || '',
    badge,
    docTitle: docTitle || rootFile || '',
    fileCount: allFiles.length
  };
}

const enrichMemo = new Map();

function safeMtimeMs(filePath) {
  try { return fs.statSync(filePath).mtimeMs; } catch { return 0; }
}

function enrichProjectCached(projDir, projectName, listFilesRecursive) {
  const allFiles = listFilesRecursive(projDir);
  const cfgMtime = safeMtimeMs(path.join(projDir, '.latex-studio.json'));
  const cached = enrichMemo.get(projectName);
  const filesKey = allFiles.join('|');
  if (cached && cached.filesKey === filesKey && cached.cfgMtime === cfgMtime) {
    const rootMtime = cached.rootFile ? safeMtimeMs(path.join(projDir, cached.rootFile)) : 0;
    const tpMtime = cached.tpCand ? safeMtimeMs(path.join(projDir, cached.tpCand)) : 0;
    if (rootMtime === cached.rootMtime && tpMtime === cached.tpMtime) {
      return cached.data;
    }
  }
  const data = enrichProject(projDir, projectName, listFilesRecursive, allFiles);
  const texFiles = allFiles.filter(f => f.toLowerCase().endsWith('.tex'));
  const tpCand = texFiles.find(f => /titlepage|title|front|cover/i.test(f)) || '';
  enrichMemo.set(projectName, {
    filesKey,
    cfgMtime,
    rootFile: data.rootFile || '',
    rootMtime: data.rootFile ? safeMtimeMs(path.join(projDir, data.rootFile)) : 0,
    tpCand,
    tpMtime: tpCand ? safeMtimeMs(path.join(projDir, tpCand)) : 0,
    data
  });
  return data;
}

function registerPack18Routes(app, { PROJECTS_DIR, listFilesRecursive }) {
  app.get('/api/home/enrich', (req, res) => {
    try {
      if (!fs.existsSync(PROJECTS_DIR)) return res.json({});
      const out = {};
      const entries = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true });
      const liveNames = new Set();
      for (const entry of entries) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        liveNames.add(entry.name);
        out[entry.name] = enrichProjectCached(path.join(PROJECTS_DIR, entry.name), entry.name, listFilesRecursive);
      }
      for (const k of enrichMemo.keys()) {
        if (!liveNames.has(k)) enrichMemo.delete(k);
      }
      res.json(out);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
}

registerPack18Routes.enrichProjectCached = enrichProjectCached;
module.exports = registerPack18Routes;
