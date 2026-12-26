const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

let resolveCompileTarget = null;
try {
  ({ resolveCompileTarget } = require('./pack9-root-detect'));
} catch {}

const SKIP_PKGS = new Set([
  'geometry', 'fancyhdr', 'titlesec', 'setspace', 'tocloft', 'hyperref', 'cleveref',
  'biblatex', 'natbib', 'cite', 'caption', 'subcaption', 'footmisc', 'lineno',
  'parskip', 'indentfirst', 'microtype', 'multicol', 'longtable', 'supertabular',
  'appendix', 'etoc', 'minitoc', 'epigraph', 'pdfpages', 'lscape', 'pdflscape',
  'rotating', 'float', 'wrapfig', 'algorithm', 'algorithmic', 'algorithm2e',
  'listings', 'minted', 'lipsum', 'blindtext', 'babel', 'polyglossia', 'csquotes',
  'fontspec', 'unicode-math', 'beamer', 'subfiles', 'standalone', 'preview', 'crop'
]);

const UNSAFE_MACRO_RE = /\\(?:begin|end|chapter|section|subsection|vspace|hspace|baselineskip|fontsize|textwidth|linewidth|includegraphics|centering|newpage|clearpage|pagestyle|thispagestyle|addcontentsline|setcounter|newtheorem|leavevmode|title|author|date|maketitle|tableofcontents)\b/;

function stripLineComment(line) {
  let esc = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\') { esc = !esc; continue; }
    if (line[i] === '%' && !esc) return line.slice(0, i);
    esc = false;
  }
  return line;
}

function readBalanced(str, startIdx, openCh = '{', closeCh = '}') {
  if (str[startIdx] !== openCh) return null;
  let depth = 0;
  for (let i = startIdx; i < str.length; i++) {
    if (str[i] === '\\') { i++; continue; }
    if (str[i] === openCh) depth++;
    else if (str[i] === closeCh) {
      depth--;
      if (depth === 0) return { content: str.slice(startIdx + 1, i), end: i + 1 };
    }
  }
  return null;
}

function extractSafePreamble(projDir, mainFile, listFilesRecursive) {
  let rootFile = mainFile || 'main.tex';
  if (resolveCompileTarget) {
    try {
      const r = resolveCompileTarget(projDir, rootFile, listFilesRecursive);
      if (r && r.targetFile) rootFile = r.targetFile;
    } catch {}
  }

  const fullPath = path.join(projDir, rootFile);
  if (!fs.existsSync(fullPath)) return { pkgs: [], libs: [], defs: [] };

  let raw = '';
  try { raw = fs.readFileSync(fullPath, 'utf8'); } catch { return { pkgs: [], libs: [], defs: [] }; }
  const docIdx = raw.indexOf('\\begin{document}');
  const preRaw = docIdx !== -1 ? raw.slice(0, docIdx) : raw.slice(0, 12000);
  const pre = preRaw.split(/\r?\n/).map(stripLineComment).join('\n');

  const pkgs = [];
  const pkgSeen = new Set(['amsmath', 'amssymb', 'mathtools', 'xcolor', 'tikz', 'tikz-cd', 'mathrsfs']);
  const pkgRe = /\\usepackage(?:\[([^\]]*)\])?\{([^}]+)\}/g;
  let m;
  while ((m = pkgRe.exec(pre))) {
    const opts = m[1] ? `[${m[1].trim()}]` : '';
    const names = m[2].split(',').map(s => s.trim()).filter(Boolean);
    for (const name of names) {
      const low = name.toLowerCase();
      if (SKIP_PKGS.has(low) || pkgSeen.has(low)) continue;
      if (/^(amsthm|amsfonts|bm|dsfont|bbm|stmaryrd|upgreek|wasysym|pifont|array|booktabs|pgfplots|tkz-.*|forest|dynkin-diagrams|quiver|braids|knots|circuitikz|chemfig)$/.test(low)) {
        pkgSeen.add(low);
        pkgs.push(`\\usepackage${opts}{${name}}`);
      }
    }
  }

  const libs = new Set(['arrows.meta', 'positioning', 'calc', 'decorations.markings', 'shapes.geometric', 'cd']);
  const libRe = /\\usetikzlibrary\{([^}]+)\}/g;
  while ((m = libRe.exec(pre))) {
    m[1].split(',').map(s => s.trim()).filter(Boolean).forEach(l => libs.add(l));
  }

  const defs = [];
  // Colors & tikzset
  const colorRe = /\\(?:definecolor|colorlet)\{[^}]+\}(?:\{[^}]+\}){1,2}/g;
  while ((m = colorRe.exec(pre))) defs.push(m[0]);

  const tsRe = /\\tikzset\s*\{/g;
  while ((m = tsRe.exec(pre))) {
    const blk = readBalanced(pre, m.index + m[0].length - 1, '{', '}');
    if (blk && blk.content.length < 2500) defs.push(`\\tikzset{${blk.content}}`);
  }

  // Safe math macros (\newcommand, \DeclareMathOperator)
  const ncRe = /\\(newcommand|providecommand)\*?\s*\{\\([a-zA-Z]+)\}/g;
  while ((m = ncRe.exec(pre))) {
    let pos = ncRe.lastIndex;
    let optArgs = '';
    while (pos < pre.length && /\s/.test(pre[pos])) pos++;
    if (pre[pos] === '[') {
      const b = readBalanced(pre, pos, '[', ']');
      if (b) { optArgs += `[${b.content}]`; pos = b.end; }
    }
    while (pos < pre.length && /\s/.test(pre[pos])) pos++;
    if (pre[pos] === '[') {
      const b = readBalanced(pre, pos, '[', ']');
      if (b) { optArgs += `[${b.content}]`; pos = b.end; }
    }
    while (pos < pre.length && /\s/.test(pre[pos])) pos++;
    const body = readBalanced(pre, pos, '{', '}');
    if (!body) continue;
    const defText = body.content.trim();
    if (!defText || defText.length > 260 || UNSAFE_MACRO_RE.test(defText)) continue;
    // Skip plain-text metadata macros (e.g. \adviser, \program)
    if (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(defText) && !/[\\^_$]/.test(defText)) continue;
    defs.push(`\\providecommand{\\${m[2]}}${optArgs}{${defText}}`);
  }

  const opRe = /\\DeclareMathOperator(\*?)\s*\{\\([a-zA-Z]+)\}\s*\{([^}]+)\}/g;
  while ((m = opRe.exec(pre))) {
    defs.push(`\\DeclareMathOperator${m[1]}{\\${m[2]}}{${m[3].trim()}}`);
  }

  return { pkgs, libs: [...libs], defs };
}

function runTectonic(cwd, args) {
  return new Promise((resolve) => {
    execFile('tectonic', args, { cwd, timeout: 60000, maxBuffer: 6 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({ err, log: [stdout, stderr].filter(Boolean).join('\n') });
    });
  });
}

module.exports = function registerPack12Routes(app, { PROJECTS_DIR, safeName, listFilesRecursive }) {
  app.post('/api/projects/:project/tikz-sandbox', async (req, res) => {
    const project = safeName(req.params.project);
    const projDir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(projDir)) return res.status(404).json({ ok: false, error: 'Project not found' });

    const code = String(req.body.code || '').trim();
    const mainFile = String(req.body.mainFile || 'main.tex');
    const borderPt = Math.max(2, Math.min(40, parseInt(req.body.border, 10) || 10));
    if (!code) return res.status(400).json({ ok: false, error: 'Diagram code is empty.' });

    const sandboxDir = path.join(projDir, '.tikz_sandbox');
    fs.mkdirSync(sandboxDir, { recursive: true });

    const { pkgs, libs, defs } = extractSafePreamble(projDir, mainFile, listFilesRecursive);
    const needsCd = /\\begin\{tikzcd\}|tikzcd|\\arrow/.test(code);
    const innerTikzMatch = code.match(/\\begin\{(tikzpicture|tikzcd)\b[\s\S]*?\\end\{\1\}/);
    const wrapped = innerTikzMatch
      ? innerTikzMatch[0]
      : `\\begin{tikzpicture}\n${code}\n\\end{tikzpicture}`;

    const texDoc = [
      `\\documentclass[tikz,border=${borderPt}pt]{standalone}`,
      '\\usepackage{amsmath,amssymb,mathtools,mathrsfs,xcolor}',
      '\\usepackage{tikz}',
      needsCd ? '\\usepackage{tikz-cd}' : '',
      ...pkgs,
      `\\usetikzlibrary{${libs.join(', ')}}`,
      ...defs,
      '\\begin{document}',
      wrapped,
      '\\end{document}',
      ''
    ].filter(Boolean).join('\n');

    const texPath = path.join(sandboxDir, 'sandbox.tex');
    const pdfPath = path.join(sandboxDir, 'sandbox.pdf');
    fs.writeFileSync(texPath, texDoc, 'utf8');

    const t0 = Date.now();
    // Try fast offline cached pass first; auto-fallback online if standalone/tikz-cd needs downloading once
    let { err, log } = await runTectonic(sandboxDir, ['--reruns', '0', '--only-cached', 'sandbox.tex']);
    if (err && /offline|cached|cannot be found|failed to open|bundle/i.test(log)) {
      ({ err, log } = await runTectonic(sandboxDir, ['--reruns', '0', 'sandbox.tex']));
    }

    const pdfExists = fs.existsSync(pdfPath);
    res.json({
      ok: !err && pdfExists,
      durationMs: Date.now() - t0,
      log: log || (err ? err.message : 'Compiled successfully.'),
      pdfUrl: pdfExists ? `/api/projects/${encodeURIComponent(project)}/tikz-sandbox.pdf?t=${Date.now()}` : null
    });
  });

  app.get('/api/projects/:project/tikz-sandbox.pdf', (req, res) => {
    const project = safeName(req.params.project);
    const pdfPath = path.join(PROJECTS_DIR, project, '.tikz_sandbox', 'sandbox.pdf');
    if (!fs.existsSync(pdfPath)) return res.status(404).send('No sandbox preview compiled yet.');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Cache-Control', 'no-store');
    fs.createReadStream(pdfPath).pipe(res);
  });
};
