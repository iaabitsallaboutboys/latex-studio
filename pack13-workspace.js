const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const AdmZip = require('adm-zip');
const { stripLineComment, readBalanced } = require('./lib/tex-utils');
const { createLogger } = require('./lib/debug');
const { ensureTmpDir, atomicWriteFileSync, safeNameStrict, wrapMulter } = require('./lib/fs-safe');
const { analyzeZipFile, commitZipScan, MAX_ZIP_BYTES } = require('./lib/zip-importer');
const dbg = createLogger('workspace');

let analyzeTexRoots = null;
let renameManualRootIfMatches = null;
let clearManualRootIfMatches = null;
try {
  ({ analyzeTexRoots, renameManualRootIfMatches, clearManualRootIfMatches } = require('./pack9-root-detect'));
} catch (err) {
  dbg('pack9-root-detect unavailable', err);
}

const BUILD_JUNK_RE = /\.(aux|bbl|blg|toc|out|nav|snm|vrb|lof|lot|fls|fdb_latexmk|log|bcf|run\.xml|synctex\.gz|xdv|idx|ilg|ind|glo|gls|acn|acr|alg)$/i;
const isJunk = (name) => !name || (name !== '.latex-studio.json' && name.startsWith('.')) || name === '__MACOSX' || name === '.tikz_sandbox' || name === '.draft_bg_cache' || name.startsWith('_turbo_') || BUILD_JUNK_RE.test(name);

const DEFAULT_SNIPPETS = [
  {
    id: 'snip_thm_proof',
    title: 'Theorem + Proof',
    category: 'Environments',
    body: '\\begin{theorem}\\label{thm:$0}\n  $SEL\n\\end{theorem}\n\\begin{proof}\n  \n\\end{proof}\n'
  },
  {
    id: 'snip_align',
    title: 'Align*',
    category: 'Math',
    body: '\\begin{align*}\n  $SEL$0 &= \\\\\n  &= \n\\end{align*}\n'
  },
  {
    id: 'snip_cases',
    title: 'Cases',
    category: 'Math',
    body: '\\begin{cases}\n  $0 & \\text{if } , \\\\\n  & \\text{otherwise.}\n\\end{cases}'
  },
  {
    id: 'snip_def',
    title: 'Definition',
    category: 'Environments',
    body: '\\begin{definition}\\label{def:$0}\n  $SEL\n\\end{definition}\n'
  }
];

function replaceCommandArg(src, cmdRegex, placeholderFn) {
  let out = '';
  let last = 0;
  let m;
  cmdRegex.lastIndex = 0;
  while ((m = cmdRegex.exec(src))) {
    const bracePos = m.index + m[0].length - 1;
    const blk = readBalanced(src, bracePos, '{', '}');
    if (!blk) continue;
    out += src.slice(last, bracePos + 1) + placeholderFn(m, blk.content) + '}';
    last = blk.end;
    cmdRegex.lastIndex = blk.end;
  }
  out += src.slice(last);
  return out;
}

function anonymizePreamble(preamble) {
  let p = String(preamble || '');
  const metaPlaceholders = [
    [/\\title\s*(?:\[[^\]]*\])?\s*\{/g, () => 'Document Title'],
    [/\\subtitle\s*(?:\[[^\]]*\])?\s*\{/g, () => 'Subtitle or Course'],
    [/\\author\s*(?:\[[^\]]*\])?\s*\{/g, () => 'Author Name'],
    [/\\institute\s*(?:\[[^\]]*\])?\s*\{/g, () => 'Department / Institution']
  ];
  for (const [re, fn] of metaPlaceholders) p = replaceCommandArg(p, re, fn);

  // Anonymize personal metadata \newcommand / \renewcommand macros (e.g. \adviser, \cnsmdean, \program, \memberone)
  const macroRe = /\\(?:re)?newcommand\*?\s*\{\\([a-zA-Z]+)\}\s*\{/g;
  const META_LABEL_MAP = [
    [/advis/i, 'Adviser Name, MS'],
    [/dean/i, 'College Dean, PhD'],
    [/chair/i, 'Department Chair, MS'],
    [/memberone|panelone/i, 'Panel Member 1'],
    [/membertwo|paneltwo/i, 'Panel Member 2'],
    [/memberthree|panelthree/i, 'Panel Member 3'],
    [/member|panel/i, 'Panel Member'],
    [/program|degree/i, 'DEGREE PROGRAM'],
    [/author|student|researcher/i, 'YOUR NAME'],
    [/title/i, 'DOCUMENT TITLE'],
    [/date|month|year/i, 'MONTH YEAR']
  ];

  let out = '', last = 0, m;
  while ((m = macroRe.exec(p))) {
    const macroName = m[1];
    const bracePos = m.index + m[0].length - 1;
    const blk = readBalanced(p, bracePos, '{', '}');
    if (!blk) continue;
    const val = blk.content.trim();
    const isPlainText = /[A-Za-z]{2,}/.test(val) && !/\\(?:begin|end|mathbb|mathcal|mathscr|alpha|beta|gamma|operatorname|frac|sum|bigoplus|def|ref)/.test(val);
    const matched = META_LABEL_MAP.find(([rx]) => rx.test(macroName));
    if (matched && isPlainText && val.length < 180) {
      out += p.slice(last, bracePos + 1) + matched[1] + '}';
      last = blk.end;
      macroRe.lastIndex = blk.end;
    }
  }
  out += p.slice(last);
  return out;
}

function stripFragmentTex(raw, relPath) {
  const clean = String(raw || '').split(/\r?\n/).map(stripLineComment).join('\n');
  const hasDoubleSpace = /\\baselineskip\s*=\s*2\\baselineskip/.test(clean);

  const headings = [];
  const headRe = /\\(part|chapter|section|subsection)(\*?)\s*(?:\[[^\]]*\])?\s*\{/g;
  let m;
  while ((m = headRe.exec(clean))) {
    const bracePos = m.index + m[0].length - 1;
    const blk = readBalanced(clean, bracePos, '{', '}');
    if (!blk) continue;
    headings.push({ cmd: m[1], star: m[2], title: blk.content.trim() });
    headRe.lastIndex = blk.end;
  }

  const lines = [];
  if (!headings.length) {
    const base = path.posix.basename(relPath, '.tex').replace(/[_-]+/g, ' ');
    lines.push(`% Section file: ${base}`);
    lines.push('% Write your content here.');
    return lines.join('\n') + '\n';
  }

  const first = headings[0];
  lines.push(`\\${first.cmd}${first.star}{${first.title}}`);
  if (hasDoubleSpace) lines.push('{\\baselineskip=2\\baselineskip');

  if (headings.length === 1) {
    lines.push('');
    lines.push(`% Write content for ${first.title} here.`);
    lines.push('');
  } else {
    for (let i = 1; i < Math.min(headings.length, 8); i++) {
      const h = headings[i];
      lines.push('');
      lines.push(`\\${h.cmd}${h.star}{${h.title}}`);
      lines.push('% Write content here.');
    }
    lines.push('');
  }

  if (hasDoubleSpace) lines.push('\\par}');
  return lines.join('\n') + '\n';
}

function stripRootTex(raw, docClass, hasIncludes) {
  const src = String(raw || '');
  const beginM = src.match(/\\begin\s*\{document\}/);
  const endM = src.match(/\\end\s*\{document\}/);

  if (!beginM) return stripFragmentTex(src, 'main.tex');

  const preamble = anonymizePreamble(src.slice(0, beginM.index));
  const body = endM
    ? src.slice(beginM.index + beginM[0].length, endM.index)
    : src.slice(beginM.index + beginM[0].length);

  // 1. Beamer Presentation Skeleton
  if (docClass === 'beamer') {
    const hasTitlePage = /\\titlepage|\\maketitle/.test(body);
    const hasToc = /\\tableofcontents/.test(body);
    const out = [
      preamble.trimEnd(),
      '',
      '\\begin{document}',
      ''
    ];
    if (hasTitlePage) {
      out.push('\\begin{frame}[plain]', '  \\titlepage', '\\end{frame}', '');
    }
    if (hasToc) {
      out.push('\\begin{frame}{Outline}', '  \\tableofcontents', '\\end{frame}', '');
    }
    out.push(
      '\\section{Introduction}',
      '\\begin{frame}{Overview}',
      '  \\begin{itemize}',
      '    \\item First key point',
      '    \\item Second key point',
      '    \\item Third key point',
      '  \\end{itemize}',
      '\\end{frame}',
      '',
      '\\section{Main Results}',
      '\\begin{frame}{Main Result}',
      '  \\begin{block}{Key Statement}',
      '    State your main result or equation here.',
      '  \\end{block}',
      '\\end{frame}',
      '',
      '\\end{document}',
      ''
    );
    return out.join('\n');
  }

  // 2. Multi-file Thesis / Report Skeleton (preserve structural commands & \input/\include lines)
  if (hasIncludes) {
    const STRUCTURAL_RE = /^\s*(?:\\(?:maketitle|titlepage|frontmatter|mainmatter|backmatter|appendix|tableofcontents|listoffigures|listoftables|pagenumbering|pagestyle|thispagestyle|clearpage|cleardoublepage|newpage|addcontentsline|phantomsection|input|include|subfile|import|bibliographystyle|bibliography|printbibliography|onehalfspacing|doublespacing|singlespacing|setstretch|linespread|vspace|vfill|centering|begin\{titlepage\}|end\{titlepage\})\b)/;
    const bodyLines = body.split(/\r?\n/);
    const kept = [];
    let inTitlePage = false;

    for (const line of bodyLines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('%')) continue;
      if (/\\begin\{titlepage\}/.test(trimmed)) { inTitlePage = true; kept.push(line); continue; }
      if (/\\end\{titlepage\}/.test(trimmed)) { inTitlePage = false; kept.push(line); continue; }
      if (inTitlePage) {
        // Keep institutional titlepage layout & logos inside titlepage
        kept.push(line);
        continue;
      }
      if (STRUCTURAL_RE.test(line)) kept.push(line);
    }

    if (!kept.length) kept.push('\\maketitle', '\\tableofcontents');
    return [
      preamble.trimEnd(),
      '',
      '\\begin{document}',
      '',
      ...kept,
      '',
      '\\end{document}',
      ''
    ].join('\n');
  }

  // 3. Single-file Article / Report / Worksheet Skeleton
  const cleanBody = body.split(/\r?\n/).map(stripLineComment).join('\n');
  const hasMaketitle = /\\maketitle/.test(cleanBody);
  const hasToc = /\\tableofcontents/.test(cleanBody);
  const hasAbstract = /\\begin\{abstract\}/.test(cleanBody);
  const bibStyleM = cleanBody.match(/\\bibliographystyle\{[^}]+\}/);
  const bibM = cleanBody.match(/\\bibliography\{[^}]+\}/);
  const printBib = /\\printbibliography/.test(cleanBody);

  const secs = [];
  const secRe = /\\(chapter|section)(\*?)\s*(?:\[[^\]]*\])?\s*\{/g;
  let m;
  while ((m = secRe.exec(cleanBody))) {
    const bracePos = m.index + m[0].length - 1;
    const blk = readBalanced(cleanBody, bracePos, '{', '}');
    if (!blk) continue;
    secs.push({ cmd: m[1], star: m[2], title: blk.content.trim() });
    secRe.lastIndex = blk.end;
  }

  const out = [preamble.trimEnd(), '', '\\begin{document}', ''];
  if (hasMaketitle) out.push('\\maketitle', '');
  if (hasAbstract) {
    out.push('\\begin{abstract}', 'Write a concise summary of your work here.', '\\end{abstract}', '');
  }
  if (hasToc) out.push('\\tableofcontents', '');

  if (secs.length) {
    for (const s of secs.slice(0, 6)) {
      out.push(`\\${s.cmd}${s.star}{${s.title}}`, '% Write content here.', '');
    }
  } else if (/\\begin\{enumerate\}/.test(cleanBody)) {
    out.push('\\begin{enumerate}', '  \\item Problem 1 statement here.', '  \\item Problem 2 statement here.', '\\end{enumerate}', '');
  } else {
    out.push('\\section{Introduction}', '% Write your content here.', '');
  }

  if (bibStyleM) out.push(bibStyleM[0]);
  if (bibM) out.push(bibM[0]);
  if (printBib) out.push('\\printbibliography');
  out.push('', '\\end{document}', '');
  return out.join('\n');
}

function classifyAndAnalyzeProject(projDir, projectName, listFilesRecursive) {
  const allFiles = listFilesRecursive(projDir).filter(f => !f.split('/').some(isJunk));
  const texFiles = allFiles.filter(f => f.toLowerCase().endsWith('.tex'));
  const clsStyFiles = allFiles.filter(f => /\.(cls|sty|bst)$/i.test(f));
  const bibFiles = allFiles.filter(f => f.toLowerCase().endsWith('.bib'));
  const compiledPdfs = new Set(texFiles.map(f => f.replace(/\.tex$/i, '.pdf').toLowerCase()));
  const assetFiles = allFiles.filter(f => {
    const low = f.toLowerCase();
    if (low.endsWith('.tex') || low.endsWith('.bib') || /\.(cls|sty|bst)$/i.test(low)) return false;
    if (compiledPdfs.has(low)) return false; // skip compiled thesis/slide PDF output
    return /\.(png|jpg|jpeg|webp|svg|eps|pdf|ttf|otf)$/i.test(low);
  });

  let rootFile = texFiles.includes('main.tex') ? 'main.tex' : (texFiles[0] || null);
  let includedFiles = [];
  if (analyzeTexRoots) {
    try {
      const a = analyzeTexRoots(projDir, listFilesRecursive);
      if (a.recommended) rootFile = a.recommended;
      if (rootFile && a.details[rootFile]) includedFiles = a.details[rootFile].includes || [];
    } catch {}
  }

  const rootRaw = rootFile && fs.existsSync(path.join(projDir, rootFile))
    ? fs.readFileSync(path.join(projDir, rootFile), 'utf8')
    : '';
  const rootClean = rootRaw.split(/\r?\n/).map(stripLineComment).join('\n');

  const dcM = rootClean.match(/\\documentclass\s*(?:\[([^\]]*)\])?\s*\{([^}]+)\}/);
  const classOpts = dcM && dcM[1] ? dcM[1].trim() : '';
  const docClass = dcM ? dcM[2].trim().toLowerCase() : 'article';

  const pkgs = new Set();
  const pkgRe = /\\usepackage(?:\[[^\]]*\])?\{([^}]+)\}/g;
  let m;
  while ((m = pkgRe.exec(rootClean))) {
    m[1].split(',').map(s => s.trim().toLowerCase()).filter(Boolean).forEach(p => pkgs.add(p));
  }

  const themeM = rootClean.match(/\\usetheme(?:\[[^\]]*\])?\{([^}]+)\}/);
  const beamerTheme = themeM ? themeM[1].trim() : '';
  const has169 = /aspectratio\s*=\s*169/.test(classOpts);
  const hasMath = pkgs.has('amsmath') || pkgs.has('amsthm') || pkgs.has('amssymb') || /\\newtheorem/.test(rootClean);
  const hasTikz = pkgs.has('tikz') || pkgs.has('tikz-cd') || /\\usetikzlibrary/.test(rootClean);
  const hasThesisCues = /\\(?:adviser|cnsmdean|deptchair|memberone|committee|frontmatter|listoftables)\b/i.test(rootRaw) ||
    /thesis|dissertation|manuscript|undergraduate/i.test(projectName + ' ' + rootRaw.slice(0, 4000));
  const hasDefenseCues = /defense|proposal|colloquium|seminar/i.test(projectName + ' ' + rootRaw.slice(0, 3500));
  const hasWorksheetCues = /worksheet|problem\s*set|quiz|exam|score|name:/i.test(projectName + ' ' + rootRaw.slice(0, 3000)) || docClass === 'exam';
  const hasLogos = assetFiles.some(f => /logo|seal|emblem|crest/i.test(f));

  // Smart Category & Auto-Naming
  let category = 'Document';
  let suggestedName = 'LaTeX Document Template';
  let description = '';
  const tags = [];

  if (docClass === 'beamer') {
    category = 'Presentation';
    const ratio = has169 ? '16:9 ' : '';
    const themePart = beamerTheme ? ` (${beamerTheme})` : '';
    if (hasDefenseCues) {
      suggestedName = `Beamer ${ratio}Defense Deck${themePart}`.trim();
      description = `Widescreen Beamer presentation scaffold${beamerTheme ? ` using ${beamerTheme} theme` : ''}${hasLogos ? ' with institutional logos' : ''}.`;
    } else if (hasMath) {
      suggestedName = `Math Beamer ${ratio}Slides${themePart}`.trim();
      description = `Mathematics Beamer template${beamerTheme ? ` (${beamerTheme})` : ''} with theorem/math packages ready.`;
    } else {
      suggestedName = `Beamer ${ratio}Presentation${themePart}`.trim();
      description = `Clean Beamer slide template${beamerTheme ? ` using ${beamerTheme}` : ''}.`;
    }
    tags.push('Beamer');
    if (has169) tags.push('16:9');
    if (beamerTheme) tags.push(beamerTheme);
  } else if (hasThesisCues || ((docClass === 'report' || docClass === 'book') && includedFiles.length >= 2)) {
    category = 'Thesis';
    const mathPart = hasMath ? 'Math ' : '';
    suggestedName = includedFiles.length >= 2
      ? `Multi-Chapter ${mathPart}Thesis (${docClass})`
      : `${mathPart}Thesis / Monograph (${docClass})`;
    description = `Full thesis layout (${docClass}) with ${includedFiles.length ? includedFiles.length + ' chapter skeletons' : 'chapters'}, preamble macros, and bibliography setup — all writings stripped.`;
    tags.push('Thesis', docClass);
    if (includedFiles.length) tags.push(`${includedFiles.length} chapters`);
  } else if (hasWorksheetCues) {
    category = 'Worksheet';
    suggestedName = docClass === 'exam' ? 'Exam / Test Paper' : 'Math Problem Set / Worksheet';
    description = 'Clean numbered problem set / exam template with layout and math macros preserved.';
    tags.push('Worksheet');
  } else if (docClass === 'article' && hasMath) {
    category = 'Research Paper';
    suggestedName = bibFiles.length ? 'Math Research Paper (with BibTeX)' : 'Math Research Article';
    description = 'Academic mathematics article with amsthm/amsmath preamble, theorem styles, and blank section structure.';
    tags.push('Article', 'Math');
  } else if (docClass === 'report' || docClass === 'book') {
    category = 'Report';
    suggestedName = `Formal ${docClass.charAt(0).toUpperCase() + docClass.slice(1)} Template`;
    description = `Multi-section ${docClass} template with preamble styling preserved and body text cleared.`;
    tags.push(docClass);
  } else {
    category = 'Custom';
    suggestedName = `Custom ${docClass.charAt(0).toUpperCase() + docClass.slice(1)} Template`;
    description = `Reusable ${docClass} LaTeX template stripped of written content.`;
    tags.push(docClass);
  }

  if (hasTikz) tags.push('TikZ');
  if (hasLogos) tags.push('Logos');
  if (clsStyFiles.length) tags.push('Custom .cls/.sty');

  // Structural Fingerprint Tokens (ignores written text, focuses on layout/packages/structure)
  const macroNames = [];
  const mcRe = /\\(?:re)?newcommand\*?\s*\{\\([a-zA-Z]+)\}/g;
  while ((m = mcRe.exec(rootClean))) macroNames.push(m[1]);

  const sigTokens = new Set([
    `cls:${docClass}`,
    ...(has169 ? ['opt:169'] : []),
    ...(beamerTheme ? [`theme:${beamerTheme.toLowerCase()}`] : []),
    ...[...pkgs].map(p => `pkg:${p}`),
    ...clsStyFiles.map(f => `sty:${path.posix.basename(f).toLowerCase()}`),
    ...(includedFiles.length >= 2 ? ['struct:multi-chapter'] : ['struct:single']),
    ...(hasLogos ? ['assets:logos'] : []),
    ...macroNames.slice(0, 20).map(n => `mac:${n.toLowerCase()}`)
  ]);
  const sortedSig = [...sigTokens].sort();
  const fingerprint = crypto.createHash('sha256').update(sortedSig.join('|')).digest('hex').slice(0, 16);

  // Build stripped file contents
  const strippedFiles = {};
  const keepTexSet = new Set([rootFile, ...includedFiles].filter(Boolean));

  if (rootFile && fs.existsSync(path.join(projDir, rootFile))) {
    strippedFiles[rootFile] = stripRootTex(rootRaw, docClass, includedFiles.length > 0);
  }
  for (const inc of includedFiles) {
    const full = path.join(projDir, inc);
    if (!fs.existsSync(full)) continue;
    try {
      const raw = fs.readFileSync(full, 'utf8');
      strippedFiles[inc] = stripFragmentTex(raw, inc);
    } catch {}
  }
  // Include any remaining non-included .tex fragments if small count (<= 6)
  for (const f of texFiles) {
    if (keepTexSet.has(f)) continue;
    if (Object.keys(strippedFiles).length >= 12) break;
    try {
      strippedFiles[f] = stripFragmentTex(fs.readFileSync(path.join(projDir, f), 'utf8'), f);
    } catch {}
  }
  // Clean .bib skeleton
  for (const bf of bibFiles) {
    strippedFiles[bf] = `@article{sample2026,\n  author  = {Author Name},\n  title   = {Sample Reference Entry},\n  journal = {Journal of Mathematics},\n  year    = {2026},\n  volume  = {1},\n  pages   = {1--10}\n}\n`;
  }

  return {
    sourceProject: projectName,
    mainFile: rootFile || 'main.tex',
    docClass,
    category,
    suggestedName,
    description,
    tags: tags.slice(0, 5),
    fingerprint,
    sigTokens: sortedSig,
    strippedFiles,
    passthroughFiles: [...clsStyFiles, ...assetFiles]
  };
}

function jaccardSimilarity(arrA, arrB) {
  const a = new Set(arrA || []);
  const b = new Set(arrB || []);
  if (!a.size && !b.size) return 1;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter;
  return union ? inter / union : 0;
}

module.exports = function registerPack13Routes(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive }) {
  const TEMPLATES_DIR = path.join(__dirname, 'templates');
  const HISTORY_DIR = path.join(__dirname, 'history');
  const SNIPPETS_FILE = path.join(__dirname, 'custom-snippets.json');
  fs.mkdirSync(TEMPLATES_DIR, { recursive: true });

  // =========================================================================
  // 1. FOLDER TREE, MKDIR, RENAME/MOVE & DUPLICATE FILE
  // =========================================================================
  function listDirsRecursive(baseDir, prefix = '') {
    let dirs = [];
    if (!fs.existsSync(baseDir)) return dirs;
    for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
      if (isJunk(entry.name)) continue;
      if (entry.isDirectory()) {
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        dirs.push(rel);
        dirs = dirs.concat(listDirsRecursive(path.join(baseDir, entry.name), rel));
      }
    }
    return dirs;
  }

  app.get('/api/projects/:project/tree', (req, res) => {
    const project = safeNameStrict(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const dir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(dir)) return res.status(404).json({ error: 'Project not found' });
    res.json({
      files: listFilesRecursive(dir),
      dirs: listDirsRecursive(dir)
    });
  });

  app.post('/api/projects/:project/mkdir', (req, res) => {
    const project = safeNameStrict(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const body = req.body || {};
    const rawFolder = String(body.folderPath || '').trim();
    if (!rawFolder || rawFolder.includes('\\') || /[\x00-\x1f<>:"|?*]/.test(rawFolder) || rawFolder.split('/').some(s => s.trim() === '..' || s.trim() === '.')) {
      return res.status(400).json({ error: 'Invalid folder name. Avoid "..", "\\", or special characters.' });
    }
    const folderPath = rawFolder.replace(/^\/+|\/+$/g, '');
    if (!folderPath) return res.status(400).json({ error: 'Folder name is required.' });
    const full = resolveInProject(project, folderPath);
    if (!full) return res.status(400).json({ error: 'Invalid folder path.' });
    fs.mkdirSync(full, { recursive: true });
    res.json({ ok: true, folderPath });
  });

  app.post('/api/projects/:project/rename', (req, res) => {
    const project = safeNameStrict(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const body = req.body || {};
    const rawOld = String(body.oldPath || '').trim();
    const rawNew = String(body.newPath || '').trim();
    if (!rawOld || !rawNew) return res.status(400).json({ error: 'Old and new paths are required.' });
    if (rawNew.includes('\\') || /[\x00-\x1f<>:"|?*]/.test(rawNew) || rawNew.split('/').some(s => s.trim() === '..' || s.trim() === '.')) {
      return res.status(400).json({ error: 'Invalid destination path. Avoid "..", "\\", or special characters.' });
    }
    const oldPath = rawOld.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    const newPath = rawNew.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (!oldPath || !newPath) return res.status(400).json({ error: 'Old and new paths are required.' });
    if (oldPath === newPath) return res.json({ ok: true, oldPath, newPath });
    if (newPath.startsWith(oldPath + '/')) {
      return res.status(400).json({ error: 'Cannot move a folder inside itself.' });
    }

    const src = resolveInProject(project, oldPath);
    const dest = resolveInProject(project, newPath);
    if (!src || !dest) return res.status(400).json({ error: 'Invalid path.' });
    if (!fs.existsSync(src)) return res.status(404).json({ error: 'Item not found.' });
    if (fs.existsSync(dest)) return res.status(409).json({ error: `"${newPath}" already exists.` });

    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.renameSync(src, dest);
    if (renameManualRootIfMatches) renameManualRootIfMatches(path.join(PROJECTS_DIR, project), oldPath, newPath);
    res.json({ ok: true, oldPath, newPath });
  });

  app.post('/api/projects/:project/duplicate-file', (req, res) => {
    const project = safeNameStrict(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const body = req.body || {};
    const filePath = String(body.filePath || '').trim().replace(/\\/g, '/').replace(/^\/+/, '');
    const src = resolveInProject(project, filePath);
    if (!src || !fs.existsSync(src) || fs.statSync(src).isDirectory()) {
      return res.status(404).json({ error: 'File not found.' });
    }
    const ext = path.posix.extname(filePath);
    const base = ext ? filePath.slice(0, -ext.length) : filePath;
    let cand = `${base}_copy${ext}`;
    let n = 2;
    while (fs.existsSync(resolveInProject(project, cand))) cand = `${base}_copy${n++}${ext}`;
    const dest = resolveInProject(project, cand);
    fs.copyFileSync(src, dest);
    res.json({ ok: true, newPath: cand });
  });

  app.delete('/api/projects/:project/rmdir', (req, res) => {
    const project = safeNameStrict(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const folderPath = String(req.query.path || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (!folderPath) return res.status(400).json({ error: 'Folder path required.' });
    const full = resolveInProject(project, folderPath);
    if (!full || !fs.existsSync(full)) return res.status(404).json({ error: 'Folder not found.' });
    fs.rmSync(full, { recursive: true, force: true });
    if (clearManualRootIfMatches) clearManualRootIfMatches(path.join(PROJECTS_DIR, project), folderPath);
    res.json({ ok: true });
  });

  // =========================================================================
  // 2. PERSISTENT CUSTOM SNIPPET MANAGER
  // =========================================================================
  function readSnippets() {
    if (!fs.existsSync(SNIPPETS_FILE)) {
      atomicWriteFileSync(SNIPPETS_FILE, JSON.stringify(DEFAULT_SNIPPETS, null, 2), 'utf8');
      return [...DEFAULT_SNIPPETS];
    }
    try {
      const arr = JSON.parse(fs.readFileSync(SNIPPETS_FILE, 'utf8'));
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }
  function writeSnippets(arr) {
    atomicWriteFileSync(SNIPPETS_FILE, JSON.stringify(arr, null, 2), 'utf8');
  }

  app.get('/api/snippets', (req, res) => res.json(readSnippets()));

  app.post('/api/snippets', (req, res) => {
    const body = req.body || {};
    const title = String(body.title || '').trim().slice(0, 60);
    const category = String(body.category || 'Custom').trim().slice(0, 30) || 'Custom';
    const snipBody = String(body.body || '');
    if (!title || !snipBody.trim()) return res.status(400).json({ error: 'Title and LaTeX snippet body are required.' });
    const list = readSnippets();
    const item = { id: 'snip_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), title, category, body: snipBody };
    list.unshift(item);
    writeSnippets(list);
    res.json(item);
  });

  app.put('/api/snippets/:id', (req, res) => {
    const body = req.body || {};
    const list = readSnippets();
    const item = list.find(s => s.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Snippet not found.' });
    if (body.title !== undefined) item.title = String(body.title).trim().slice(0, 60) || item.title;
    if (body.category !== undefined) item.category = String(body.category).trim().slice(0, 30) || 'Custom';
    if (body.body !== undefined) item.body = String(body.body);
    writeSnippets(list);
    res.json(item);
  });

  app.delete('/api/snippets/:id', (req, res) => {
    const list = readSnippets().filter(s => s.id !== req.params.id);
    writeSnippets(list);
    res.json({ ok: true });
  });

  // =========================================================================
  // 3. SMART REUSABLE TEMPLATES (Strip Writings + Fingerprint + Auto-Name)
  // =========================================================================
  function listSavedTemplates() {
    if (!fs.existsSync(TEMPLATES_DIR)) return [];
    const items = [];
    for (const entry of fs.readdirSync(TEMPLATES_DIR, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const metaPath = path.join(TEMPLATES_DIR, entry.name, 'template.json');
      if (!fs.existsSync(metaPath)) continue;
      try {
        items.push(JSON.parse(fs.readFileSync(metaPath, 'utf8')));
      } catch {}
    }
    return items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  function findBestTemplateMatch(analysis, existing) {
    let best = null, bestScore = 0;
    for (const tpl of existing) {
      if (tpl.fingerprint && tpl.fingerprint === analysis.fingerprint) {
        return { template: tpl, similarity: 1 };
      }
      const sim = jaccardSimilarity(analysis.sigTokens, tpl.sigTokens);
      if (sim > bestScore) { bestScore = sim; best = tpl; }
    }
    return bestScore >= 0.72 ? { template: best, similarity: Number(bestScore.toFixed(2)) } : null;
  }

  app.get('/api/templates', (req, res) => res.json(listSavedTemplates()));

  // Analyze a single project as a potential smart template (preview without saving)
  app.post('/api/templates/analyze/:project', (req, res) => {
    const project = safeNameStrict(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const projDir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });
    try {
      const analysis = classifyAndAnalyzeProject(projDir, project, listFilesRecursive);
      const existing = listSavedTemplates();
      const match = findBestTemplateMatch(analysis, existing);
      res.json({
        ...analysis,
        isNewTemplate: !match,
        matchedTemplate: match ? { id: match.template.id, name: match.template.name, similarity: match.similarity } : null,
        previewCode: analysis.strippedFiles[analysis.mainFile] || '',
        fileSummary: [
          ...Object.keys(analysis.strippedFiles),
          ...analysis.passthroughFiles
        ]
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Scan ALL projects to automatically discover new templates not yet saved
  app.get('/api/templates/discover', (req, res) => {
    const existing = listSavedTemplates();
    const projectNames = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })
      .filter(d => d.isDirectory() && !d.name.startsWith('.'))
      .map(d => d.name);

    const discoveries = [];
    const seenFingerprints = new Set();

    for (const proj of projectNames) {
      try {
        const analysis = classifyAndAnalyzeProject(path.join(PROJECTS_DIR, proj), proj, listFilesRecursive);
        const match = findBestTemplateMatch(analysis, existing);
        const dupInBatch = seenFingerprints.has(analysis.fingerprint);
        seenFingerprints.add(analysis.fingerprint);
        discoveries.push({
          project: proj,
          suggestedName: analysis.suggestedName,
          category: analysis.category,
          description: analysis.description,
          tags: analysis.tags,
          mainFile: analysis.mainFile,
          fileCount: Object.keys(analysis.strippedFiles).length + analysis.passthroughFiles.length,
          isNewTemplate: !match && !dupInBatch,
          matchedTemplate: match ? { id: match.template.id, name: match.template.name, similarity: match.similarity } : null,
          dupInBatch
        });
      } catch {}
    }
    res.json(discoveries);
  });

  // Save (or update) a stripped reusable template from a project
  app.post('/api/templates/from-project/:project', (req, res) => {
    const project = safeNameStrict(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const projDir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });

    try {
      const body = req.body || {};
      const analysis = classifyAndAnalyzeProject(projDir, project, listFilesRecursive);
      const updateId = body.updateId ? safeNameStrict(body.updateId) : null;
      const name = String(body.name || analysis.suggestedName).trim().slice(0, 80) || analysis.suggestedName;
      const description = String(body.description || analysis.description).trim().slice(0, 220);

      const id = updateId || ('tpl_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6));
      const tplDir = path.join(TEMPLATES_DIR, id);
      const filesDir = path.join(tplDir, 'files');

      if (fs.existsSync(filesDir)) fs.rmSync(filesDir, { recursive: true, force: true });
      fs.mkdirSync(filesDir, { recursive: true });

      // Write stripped .tex / .bib skeletons
      for (const [rel, content] of Object.entries(analysis.strippedFiles)) {
        const dest = path.join(filesDir, rel);
        atomicWriteFileSync(dest, content, 'utf8');
      }
      // Copy passthrough assets (.sty, .cls, .bst, logos/images)
      for (const rel of analysis.passthroughFiles) {
        const src = path.join(projDir, rel);
        if (!fs.existsSync(src)) continue;
        const dest = path.join(filesDir, rel);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(src, dest);
      }

      const meta = {
        id,
        name,
        category: analysis.category,
        description,
        tags: analysis.tags,
        docClass: analysis.docClass,
        mainFile: analysis.mainFile,
        sourceProject: project,
        fingerprint: analysis.fingerprint,
        sigTokens: analysis.sigTokens,
        fileCount: Object.keys(analysis.strippedFiles).length + analysis.passthroughFiles.length,
        createdAt: Date.now()
      };
      atomicWriteFileSync(path.join(tplDir, 'template.json'), JSON.stringify(meta, null, 2), 'utf8');
      res.json({ ok: true, template: meta });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create a brand-new project from a saved reusable template
  app.post('/api/templates/:id/instantiate', (req, res) => {
    const id = safeNameStrict(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid template id.' });
    const tplDir = path.join(TEMPLATES_DIR, id);
    const metaPath = path.join(tplDir, 'template.json');
    const filesDir = path.join(tplDir, 'files');
    if (!fs.existsSync(metaPath) || !fs.existsSync(filesDir)) {
      return res.status(404).json({ error: 'Template not found.' });
    }

    const body = req.body || {};
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    const rawBase = String(body.name || meta.name || 'New_Project').trim();
    const clean = safeNameStrict(rawBase).replace(/\s+/g, '_').replace(/^_+|_+$/g, '') || 'New_Project';
    let projName = clean, n = 2;
    while (fs.existsSync(path.join(PROJECTS_DIR, projName))) projName = `${clean}_${n++}`;

    const destDir = path.join(PROJECTS_DIR, projName);
    fs.cpSync(filesDir, destDir, { recursive: true });
    res.json({ ok: true, name: projName, mainFile: meta.mainFile || 'main.tex' });
  });

  app.delete('/api/templates/:id', (req, res) => {
    const id = safeNameStrict(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid template id.' });
    const tplDir = path.join(TEMPLATES_DIR, id);
    if (fs.existsSync(tplDir)) fs.rmSync(tplDir, { recursive: true, force: true });
    res.json({ ok: true });
  });

  // =========================================================================
  // 4. ONE-TAP FULL WORKSPACE BACKUP & RESTORE
  // =========================================================================
  app.get('/api/workspace/stats', (req, res) => {
    const projCount = fs.existsSync(PROJECTS_DIR)
      ? fs.readdirSync(PROJECTS_DIR, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('.')).length
      : 0;
    const tplCount = listSavedTemplates().length;
    const snipCount = readSnippets().length;
    res.json({ projects: projCount, templates: tplCount, snippets: snipCount });
  });

  app.get('/api/workspace/backup', (req, res) => {
    try {
      const zip = new AdmZip();
      const projNames = fs.existsSync(PROJECTS_DIR)
        ? fs.readdirSync(PROJECTS_DIR, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('.')).map(d => d.name)
        : [];

      const addCleanDirToZip = (diskDir, zipPrefix) => {
        if (!fs.existsSync(diskDir)) return;
        for (const entry of fs.readdirSync(diskDir, { withFileTypes: true })) {
          if (isJunk(entry.name)) continue;
          const full = path.join(diskDir, entry.name);
          const nextPrefix = zipPrefix ? `${zipPrefix}/${entry.name}` : entry.name;
          if (entry.isDirectory()) addCleanDirToZip(full, nextPrefix);
          else zip.addFile(nextPrefix, fs.readFileSync(full));
        }
      };

      for (const p of projNames) addCleanDirToZip(path.join(PROJECTS_DIR, p), `projects/${p}`);
      addCleanDirToZip(TEMPLATES_DIR, 'templates');
      if (fs.existsSync(HISTORY_DIR)) addCleanDirToZip(HISTORY_DIR, 'history');
      if (fs.existsSync(SNIPPETS_FILE)) zip.addFile('custom-snippets.json', fs.readFileSync(SNIPPETS_FILE));

      const manifest = {
        app: 'LoTusX Studio',
        createdAt: new Date().toISOString(),
        projects: projNames,
        templateCount: listSavedTemplates().length,
        snippetCount: readSnippets().length
      };
      zip.addFile('backup-manifest.json', Buffer.from(JSON.stringify(manifest, null, 2), 'utf8'));

      const stamp = new Date().toISOString().slice(0, 10);
      const buf = zip.toBuffer();
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="LaTeX_Studio_Backup_${stamp}.zip"`);
      res.send(buf);
    } catch (err) {
      res.status(500).json({ ok: false, error: 'Backup failed: ' + err.message });
    }
  });

  const backupMulter = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, ensureTmpDir()),
      filename: (_req, _file, cb) => cb(null, `ls_backup_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.zip`)
    }),
    limits: { fileSize: MAX_ZIP_BYTES }
  });
  app.post('/api/workspace/restore', wrapMulter(backupMulter.single('backup')), (req, res) => {
    if (!req.file) return res.status(400).json({ ok: false, error: 'Please choose a backup .zip file.' });
    try {
      const scan = analyzeZipFile(req.file.path, req.file.originalname, PROJECTS_DIR, true);
      const result = commitZipScan(scan, req.file.path, {
        selectAll: true,
        collisionMode: 'rename',
        includeTemplates: true,
        includeSnippets: true,
        includeHistory: true
      }, {
        PROJECTS_DIR,
        TEMPLATES_DIR,
        HISTORY_DIR,
        SNIPPETS_FILE,
        createSafetySnapshot: app.locals.createProjectSnapshot
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({ ok: false, error: 'Restore failed: ' + err.message });
    } finally {
      fs.unlink(req.file.path, () => {});
    }
  });

  app.get('/api/workspace/backup-json', (_req, res) => {
    try {
      const TEXT_EXT_RE = /\.(tex|ltx|bib|sty|cls|txt|md|cfg|def|bst|json|csv|svg|xml|yml|yaml|js|css|html|sh|py|lua|mp|asy|tikz|pgf)$/i;
      const isTextFile = (relPath, buf) => {
        if (!TEXT_EXT_RE.test(String(relPath || ''))) return false;
        const limit = Math.min(buf.length, 4096);
        for (let i = 0; i < limit; i++) {
          if (buf[i] === 0) return false;
        }
        return true;
      };
      const collectDir = (diskDir, relPrefix, outFiles) => {
        if (!fs.existsSync(diskDir)) return;
        for (const entry of fs.readdirSync(diskDir, { withFileTypes: true })) {
          if (isJunk(entry.name)) continue;
          const full = path.join(diskDir, entry.name);
          const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
          if (entry.isDirectory()) {
            collectDir(full, rel, outFiles);
          } else if (entry.isFile()) {
            const buf = fs.readFileSync(full);
            const st = fs.statSync(full);
            if (isTextFile(rel, buf)) {
              outFiles[rel] = { encoding: 'utf8', text: buf.toString('utf8'), mtimeMs: st.mtimeMs };
            } else {
              outFiles[rel] = { encoding: 'base64', data: buf.toString('base64'), mtimeMs: st.mtimeMs };
            }
          }
        }
      };

      const projects = [];
      const projNames = fs.existsSync(PROJECTS_DIR)
        ? fs.readdirSync(PROJECTS_DIR, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('.')).map(d => d.name)
        : [];
      for (const name of projNames) {
        const files = {};
        collectDir(path.join(PROJECTS_DIR, name), '', files);
        const history = [];
        const pHistDir = path.join(HISTORY_DIR, name);
        if (fs.existsSync(pHistDir)) {
          for (const hf of fs.readdirSync(pHistDir)) {
            if (!hf.endsWith('.json')) continue;
            try {
              const row = JSON.parse(fs.readFileSync(path.join(pHistDir, hf), 'utf8'));
              if (row && row.id) history.push(row);
            } catch {}
          }
        }
        projects.push({ name, meta: { name }, files, history });
      }

      const templates = [];
      if (fs.existsSync(TEMPLATES_DIR)) {
        for (const entry of fs.readdirSync(TEMPLATES_DIR, { withFileTypes: true })) {
          if (!entry.isDirectory()) continue;
          const tplDir = path.join(TEMPLATES_DIR, entry.name);
          const metaPath = path.join(tplDir, 'template.json');
          if (!fs.existsSync(metaPath)) continue;
          try {
            const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
            const files = {};
            collectDir(path.join(tplDir, 'files'), '', files);
            templates.push({ id: meta.id || entry.name, meta, files });
          } catch {}
        }
      }

      const snippets = readSnippets();
      res.json({
        ok: true,
        format: 'lotusx-studio-backup-v1',
        app: 'LoTusX Studio',
        version: '1.1.0',
        exportedAt: new Date().toISOString(),
        projects,
        templates,
        snippets
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: 'JSON backup failed: ' + err.message });
    }
  });

  app.post('/api/workspace/restore-json', express.json({ limit: '50mb' }), (req, res) => {
    try {
      const body = req.body || {};
      const hasProjects = Array.isArray(body.projects);
      const hasTemplates = Array.isArray(body.templates);
      const hasSnippets = Array.isArray(body.snippets);
      if (!hasProjects && !hasTemplates && !hasSnippets) {
        return res.status(400).json({ ok: false, error: 'Invalid backup JSON payload.' });
      }

      const writeInsideRoot = (baseDir, relPath, entry) => {
        const cleanRel = String(relPath || '').replace(/\\/g, '/').replace(/^\/+/, '');
        if (!cleanRel || cleanRel.includes('\0')) return false;
        const resolvedBase = path.resolve(baseDir);
        const dest = path.resolve(resolvedBase, cleanRel);
        if (dest !== resolvedBase && !dest.startsWith(resolvedBase + path.sep)) return false;
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        if (entry && entry.encoding === 'base64') {
          fs.writeFileSync(dest, Buffer.from(String(entry.data || ''), 'base64'));
        } else {
          const text = typeof entry === 'string' ? entry : String((entry && entry.text) || '');
          fs.writeFileSync(dest, text, 'utf8');
        }
        return true;
      };

      if (hasProjects) {
        for (const p of body.projects) {
          if (!p || typeof p !== 'object' || Array.isArray(p) || !safeNameStrict(p.name)) {
            return res.status(400).json({ ok: false, error: 'Backup JSON contains an invalid project entry.' });
          }
          if (p.files !== undefined && (!p.files || typeof p.files !== 'object' || Array.isArray(p.files))) {
            return res.status(400).json({ ok: false, error: `Invalid files map in project "${p.name}".` });
          }
          for (const [rel, entry] of Object.entries(p.files || {})) {
            if (entry && typeof entry === 'object' && entry.encoding === 'base64') {
              const rawB64 = String(entry.data || '');
              if (rawB64 && !/^[A-Za-z0-9+/=\r\n]+$/.test(rawB64)) {
                return res.status(400).json({ ok: false, error: `Corrupted base64 data in "${p.name}/${rel}".` });
              }
            }
          }
        }
      }

      let projectsRestored = 0;
      let templatesRestored = 0;
      let snippetsRestored = 0;
      let historyRestored = 0;

      if (hasProjects) {
        for (const p of body.projects) {
          const cleanName = safeNameStrict(p && p.name);
          if (!cleanName) continue;
          const projDir = path.join(PROJECTS_DIR, cleanName);
          fs.mkdirSync(projDir, { recursive: true });
          const filesObj = (p && p.files && typeof p.files === 'object') ? p.files : {};
          for (const [rel, entry] of Object.entries(filesObj)) {
            writeInsideRoot(projDir, rel, entry);
          }
          if (Array.isArray(p.history) && p.history.length > 0) {
            const pHistDir = path.join(HISTORY_DIR, cleanName);
            fs.mkdirSync(pHistDir, { recursive: true });
            for (const h of p.history) {
              const hid = safeNameStrict(h && h.id);
              if (!hid) continue;
              atomicWriteFileSync(path.join(pHistDir, `${hid}.json`), JSON.stringify(h), 'utf8');
              historyRestored++;
            }
          }
          projectsRestored++;
        }
      }

      if (hasTemplates) {
        for (const t of body.templates) {
          const tid = safeNameStrict((t && (t.id || (t.meta && t.meta.id))) || '');
          if (!tid || !t.meta) continue;
          const tplDir = path.join(TEMPLATES_DIR, tid);
          const filesDir = path.join(tplDir, 'files');
          fs.mkdirSync(filesDir, { recursive: true });
          atomicWriteFileSync(path.join(tplDir, 'template.json'), JSON.stringify(t.meta, null, 2), 'utf8');
          const filesObj = (t.files && typeof t.files === 'object') ? t.files : {};
          for (const [rel, entry] of Object.entries(filesObj)) {
            writeInsideRoot(filesDir, rel, entry);
          }
          templatesRestored++;
        }
      }

      if (hasSnippets) {
        atomicWriteFileSync(SNIPPETS_FILE, JSON.stringify(body.snippets, null, 2), 'utf8');
        snippetsRestored = body.snippets.length;
      }

      if (projectsRestored === 0 && templatesRestored === 0 && snippetsRestored === 0) {
        return res.status(400).json({ ok: false, error: 'No valid projects, templates, or snippets found in backup JSON.' });
      }

      res.json({ ok: true, projectsRestored, templatesRestored, snippetsRestored, historyRestored });
    } catch (err) {
      res.status(400).json({ ok: false, error: 'JSON restore failed: ' + err.message });
    }
  });
};
