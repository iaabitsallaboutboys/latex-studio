require('./pack21-turbo-compile').patchChildProcess();
const express = require('express');
const multer = require('multer');
const AdmZip = require('adm-zip');
const fs = require('fs');
const { createLanMiddleware, registerPack14Routes, attachPack14Ws } = require('./pack14-share-docx');
const { resolveCompileTarget, registerPack9Routes, clearManualRootIfMatches } = require('./pack9-root-detect');
const zlib = require('zlib');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { createLogger } = require('./lib/debug');
const dbg = createLogger('server');

const app = express();
app.use(createLanMiddleware());
const PORT = 3000;
const PROJECTS_DIR = path.join(__dirname, 'projects');
const CONFIG_FILE = path.join(__dirname, 'config.json');

if (!fs.existsSync(PROJECTS_DIR)) fs.mkdirSync(PROJECTS_DIR, { recursive: true });

app.use(express.json({ limit: '25mb' }));
app.use(require('./pack21-turbo-compile').createTurboMiddleware());
app.use(express.static(path.join(__dirname, 'public')));

const safeName = (str) => path.basename(String(str || '')).replace(/[^a-zA-Z0-9._ -]/g, '_');

function resolveInProject(project, relPath) {
  const projDir = path.resolve(PROJECTS_DIR, safeName(project));
  const cleaned = String(relPath || '').replace(/\\/g, '/').replace(/^\/+/, '');
  if (!cleaned) return null;
  const full = path.resolve(projDir, cleaned);
  if (!full.startsWith(projDir + path.sep)) return null;
  return full;
}

const HIDDEN_BUILD_RE = /\.(aux|bbl|blg|toc|out|nav|snm|vrb|lof|lot|fls|fdb_latexmk|log|bcf|run\.xml|synctex\.gz|xdv|idx|ilg|ind|glo|gls|acn|acr|alg)$/i;
const isHiddenBuildFile = (name) => !name || name.startsWith('.') || name.startsWith('_turbo_') || name === '__MACOSX' || HIDDEN_BUILD_RE.test(name);

function listFilesRecursive(baseDir, currentDir = baseDir) {
  let results = [];
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (isHiddenBuildFile(entry.name)) continue;
    const full = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(listFilesRecursive(baseDir, full));
    } else if (entry.isFile()) {
      results.push(path.relative(baseDir, full).replace(/\\/g, '/'));
    }
  }
  return results.sort();
}

function readConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  } catch (err) {
    dbg('readConfig failed', err);
  }
  return { apiKey: '', model: 'gemini-3.5-flash-lite' };
}

function writeConfig(cfg) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

const TEMPLATES = {
  beamer: `\\documentclass{beamer}
\\usepackage{amsmath, amssymb}
\\usetheme{Madrid}
\\title{Presentation Title}
\\author{Your Name}
\\date{\\today}

\\begin{document}
\\begin{frame}
  \\titlepage
\\end{frame}

\\begin{frame}{First Slide}
  \\begin{itemize}
    \\item Write your Beamer slides here.
    \\item Press \\textbf{Ctrl+S} or tap \\textbf{Compile}.
  \\end{itemize}
  \\[
    e^{i\\pi} + 1 = 0
  \\]
\\end{frame}
\\end{document}
`,
  article: `\\documentclass[12pt]{article}
\\usepackage{amsmath, amssymb, graphicx}
\\usepackage[margin=1in]{geometry}
\\title{Document Title}
\\author{Your Name}
\\date{\\today}

\\begin{document}
\\maketitle

\\section{Introduction}
Start writing your document here. You can upload images, \\texttt{.bib}, or \\texttt{.sty} files from the left sidebar.

\\end{document}
`,
  blank: `\\documentclass{article}
\\begin{document}
Hello, LaTeX!
\\end{document}
`
};

if (fs.readdirSync(PROJECTS_DIR).length === 0) {
  const starter = path.join(PROJECTS_DIR, 'Welcome_Beamer');
  fs.mkdirSync(starter, { recursive: true });
  fs.writeFileSync(path.join(starter, 'main.tex'), TEMPLATES.beamer);
}

app.use('/files', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
}, express.static(PROJECTS_DIR));

// Projects
app.get('/api/projects', (req, res) => {
  const dirs = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort();
  res.json(dirs);
});

app.post('/api/projects', (req, res) => {
  const name = safeName(req.body.name || 'Untitled').replace(/\s+/g, '_');
  const template = TEMPLATES[req.body.template] || TEMPLATES.article;
  const dir = path.join(PROJECTS_DIR, name);
  if (fs.existsSync(dir)) return res.status(400).json({ error: 'Project already exists' });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'main.tex'), template);
  res.json({ name });
});

app.delete('/api/projects/:project', (req, res) => {
  const dir = path.join(PROJECTS_DIR, safeName(req.params.project));
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  res.json({ ok: true });
});

// Files (supports subfolders like images/logo.png)
app.get('/api/projects/:project/files', (req, res) => {
  const dir = path.join(PROJECTS_DIR, safeName(req.params.project));
  if (!fs.existsSync(dir)) return res.status(404).json({ error: 'Not found' });
  res.json(listFilesRecursive(dir));
});

app.get('/api/projects/:project/file', (req, res) => {
  const filePath = resolveInProject(req.params.project, req.query.name);
  if (!filePath || !fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });
  res.json({ content: fs.readFileSync(filePath, 'utf8') });
});

app.put('/api/projects/:project/file', (req, res) => {
  const filePath = resolveInProject(req.params.project, (req.body && req.body.name) || req.query.name);
  if (!filePath) return res.status(400).json({ error: 'Invalid path' });
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, (req.body && req.body.content) ?? '', 'utf8');
  res.json({ ok: true });
});

app.delete('/api/projects/:project/file', (req, res) => {
  const filePath = resolveInProject(req.params.project, req.query.name);
  if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  clearManualRootIfMatches(path.join(PROJECTS_DIR, safeName(req.params.project)), req.query.name);
  res.json({ ok: true });
});

app.get('/api/projects/:project/download', (req, res) => {
  const filePath = resolveInProject(req.params.project, req.query.name);
  if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    return res.status(404).send('File not found');
  }
  res.setHeader('Cache-Control', 'no-store');
  res.download(filePath, path.basename(filePath));
});

// Multi-file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(PROJECTS_DIR, safeName(req.params.project));
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, safeName(file.originalname))
});
const upload = multer({ storage });

app.post('/api/projects/:project/upload', upload.array('files'), (req, res) => {
  res.json({ uploaded: req.files.map(f => f.filename) });
});

// Import Overleaf / Prism .zip into current project
const zipUpload = multer({ dest: os.tmpdir() });
app.post('/api/projects/:project/import-zip', zipUpload.single('zip'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No zip uploaded' });
  try {
    const zip = new AdmZip(req.file.path);
    const entries = zip.getEntries().filter(e =>
      !e.isDirectory &&
      !e.entryName.startsWith('__MACOSX/') &&
      !path.basename(e.entryName).startsWith('._')
    );

    // Strip single wrapper folder if all files share one
    let stripPrefix = '';
    if (entries.length > 0 && entries.every(e => e.entryName.includes('/'))) {
      const firstSeg = entries[0].entryName.split('/')[0] + '/';
      if (entries.every(e => e.entryName.startsWith(firstSeg))) stripPrefix = firstSeg;
    }

    let count = 0;
    for (const entry of entries) {
      const rel = stripPrefix ? entry.entryName.slice(stripPrefix.length) : entry.entryName;
      const dest = resolveInProject(req.params.project, rel);
      if (!dest) continue;
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, entry.getData());
      count++;
    }
    res.json({ ok: true, count });
  } catch (err) {
    res.status(500).json({ error: 'Failed to extract zip: ' + err.message });
  } finally {
    fs.unlink(req.file.path, () => {});
  }
});

// Export project as .zip
app.get('/api/projects/:project/export-zip', (req, res) => {
  const project = safeName(req.params.project);
  const projDir = path.join(PROJECTS_DIR, project);
  if (!fs.existsSync(projDir)) return res.status(404).send('Project not found');
  const zip = new AdmZip();
  zip.addLocalFolder(projDir, '', (f) => !isHiddenBuildFile(path.basename(f)));
  const buf = zip.toBuffer();
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${project}.zip"`);
  res.send(buf);
});

// Compile with Tectonic
function parseTectonicDiagnostics(log, defaultFile, projectFiles = null) {
  const lines = String(log || '').split(/\r?\n/);
  const diags = [];
  const seen = new Set();

  const files = Array.isArray(projectFiles) ? projectFiles.map(f => String(f).replace(/\\/g, '/')) : [];
  const exactSet = new Set(files);
  const lowerMap = new Map(files.map(f => [f.toLowerCase(), f]));

  const resolveDiagFile = (rawFile) => {
    const clean = String(rawFile || defaultFile || 'main.tex').trim().replace(/\\/g, '/').replace(/^\.\//, '');
    const base = path.posix.basename(clean);
    if (/^_turbo_build\./i.test(base)) return defaultFile || 'main.tex';
    if (/^_turbo_/i.test(base)) return null;
    if (!files.length) return clean;
    if (exactSet.has(clean)) return clean;
    const low = clean.toLowerCase();
    if (lowerMap.has(low)) return lowerMap.get(low);
    let best = null;
    for (const f of files) {
      const fLow = f.toLowerCase();
      if (low.endsWith('/' + fLow) || fLow.endsWith('/' + low)) {
        if (!best || f.length > best.length) best = f;
      }
    }
    return best || clean;
  };

  const push = (severity, file, line, message) => {
    const ln = parseInt(line, 10);
    if (!ln || ln < 1) return;
    const cleanFile = resolveDiagFile(file);
    if (!cleanFile) return;
    const msg = String(message || '').trim() || (severity === 'error' ? 'LaTeX error' : 'Warning');
    const key = severity + ':' + cleanFile + ':' + ln + ':' + msg.slice(0, 40);
    if (seen.has(key)) return;
    seen.add(key);
    diags.push({ severity, file: cleanFile, line: ln, message: msg });
  };

  let pendingBang = null;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw) continue;

    let m = raw.match(/^(error|warning):\s+([^:\s][^:]*\.tex):(\d+):\s*(.*)$/i);
    if (m) {
      let msg = m[4];
      if (!msg && i + 1 < lines.length) msg = lines[i + 1].trim();
      push(m[1].toLowerCase(), m[2], m[3], msg);
      pendingBang = null;
      continue;
    }

    m = raw.match(/^([^:\s][^:]*\.tex):(\d+):\s*(.+)$/);
    if (m && !raw.startsWith('note:')) {
      push('error', m[1], m[2], m[3]);
      pendingBang = null;
      continue;
    }

    if (raw.startsWith('! ')) {
      pendingBang = raw.slice(2).trim();
      continue;
    }

    m = raw.match(/^l\.(\d+)\s*(.*)$/);
    if (m && pendingBang) {
      push('error', defaultFile, m[1], pendingBang + (m[2] ? ' (' + m[2].trim() + ')' : ''));
      pendingBang = null;
    }
  }
  return diags.slice(0, 120);
}

// Compile with Tectonic (--synctex)
function runTectonicOnce(projDir, args) {
  return new Promise((resolve) => {
    execFile('tectonic', args, { cwd: projDir, timeout: 360000, maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({ err, log: [stdout, stderr].filter(Boolean).join('\n') });
    });
  });
}

app.post('/api/projects/:project/compile', async (req, res) => {
  const project = safeName(req.params.project);
  let mainFile = String(req.body.mainFile || 'main.tex').replace(/\\/g, '/').replace(/^\/+/, '');
  const wantFast = Boolean(req.body.fast);
  const projDir = path.join(PROJECTS_DIR, project);
  const rootCheck = resolveCompileTarget(projDir, mainFile, listFilesRecursive);
  const autoSwitchedFrom = rootCheck.autoSwitched ? mainFile : null;
  mainFile = rootCheck.targetFile;
  const fullMain = resolveInProject(project, mainFile);

  if (!fullMain || !fs.existsSync(fullMain)) {
    return res.status(400).json({ ok: false, log: `File not found: ${mainFile}`, diagnostics: [] });
  }

  const startMs = Date.now();
  const baseArgs = ['--synctex', '--keep-intermediates', mainFile];
  const { err, log } = await runTectonicOnce(projDir, baseArgs);
  const mode = req.body.compileMode === 'full' ? 'full' : (wantFast ? 'fast' : 'full');

  const pdfRel = mainFile.replace(/\.tex$/i, '.pdf');
  const pdfFull = resolveInProject(project, pdfRel);
  const pdfExists = Boolean(pdfFull && fs.existsSync(pdfFull));
  const synctexFull = resolveInProject(project, mainFile.replace(/\.tex$/i, '.synctex.gz'));
  const encodedPdf = pdfRel.split('/').map(encodeURIComponent).join('/');
  const diagnostics = parseTectonicDiagnostics(log, mainFile, listFilesRecursive(projDir));

  res.json({
    ok: !err && pdfExists,
    mode,
    durationMs: Date.now() - startMs,
    log: log || (err ? err.message : 'Compiled successfully.'),
    diagnostics,
    hasSynctex: Boolean(synctexFull && fs.existsSync(synctexFull)),
    pdfUrl: pdfExists ? `/files/${encodeURIComponent(project)}/${encodedPdf}?t=${Date.now()}` : null,
    pdfName: path.basename(pdfRel),
    actualMainFile: mainFile,
    autoSwitchedFrom
  });
});

// Clean cached intermediate build files (.aux, .bbl, .toc, etc.)
app.post('/api/projects/:project/clean', (req, res) => {
  const projDir = path.join(PROJECTS_DIR, safeName(req.params.project));
  if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });
  let removed = 0;
  function walkClean(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkClean(full);
      else if (HIDDEN_BUILD_RE.test(entry.name) || entry.name.startsWith('_turbo_')) {
        try { fs.unlinkSync(full); removed++; } catch (err) { dbg(`walkClean unlink failed: ${full}`, err); }
      }
    }
  }
  walkClean(projDir);
  res.json({ ok: true, removed });
});

// Gemini AI Settings
app.get('/api/config', (req, res) => {
  const cfg = readConfig();
  res.json({ hasKey: Boolean(cfg.apiKey), model: cfg.model || 'gemini-3.5-flash-lite' });
});

app.post('/api/config', (req, res) => {
  const cfg = readConfig();
  if (typeof req.body.apiKey === 'string' && req.body.apiKey.trim()) {
    cfg.apiKey = req.body.apiKey.trim();
  }
  if (typeof req.body.model === 'string' && req.body.model.trim()) {
    cfg.model = req.body.model.trim();
  }
  writeConfig(cfg);
  res.json({ ok: true, hasKey: Boolean(cfg.apiKey), model: cfg.model });
});

// Gemini AI Assistant Endpoint
app.post('/api/ai', async (req, res) => {
  const cfg = readConfig();
  if (!cfg.apiKey) {
    return res.status(400).json({ error: 'No Gemini API key saved yet. Tap the gear icon (⚙) in the AI panel to add your key.' });
  }

  const { prompt, currentFile, fileContent, compilerLog, includeFile, history } = req.body;
  const model = cfg.model || 'gemini-3.5-flash-lite';

  const systemText = [
    'You are an expert LaTeX, Beamer, TikZ, and mathematics assistant embedded inside a local Tectonic (XeTeX) LaTeX editor.',
    'Keep explanations concise and practical.',
    'When providing LaTeX snippets or full corrected documents, ALWAYS put them in fenced ```latex ... ``` code blocks so the user can apply them in one tap.',
    'Keep Tectonic/XeTeX compatibility in mind (avoid pdftex-only hacks).'
  ].join(' ');

  let contextBlock = '';
  if (includeFile && fileContent) {
    contextBlock += `\n\n--- ACTIVE FILE: ${currentFile || 'main.tex'} ---\n${fileContent}\n--- END FILE ---`;
  }
  if (compilerLog) {
    contextBlock += `\n\n--- RECENT TECTONIC COMPILER LOG ---\n${compilerLog.slice(-3000)}\n--- END LOG ---`;
  }

  const contents = [];
  if (Array.isArray(history)) {
    for (const msg of history.slice(-8)) {
      contents.push({
        role: msg.role === 'model' ? 'model' : 'user',
        parts: [{ text: String(msg.text || '') }]
      });
    }
  }
  contents.push({
    role: 'user',
    parts: [{ text: String(prompt || '') + contextBlock }]
  });

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const apiRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents
      })
    });
    const data = await apiRes.json();
    if (!apiRes.ok) {
      return res.status(apiRes.status).json({ error: data.error?.message || 'Gemini API request failed.' });
    }
    const reply = data.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || 'No response returned.';
    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: 'Network error calling Gemini: ' + err.message });
  }
});


// Project Dashboard Summary (metadata, snippet & PDF preview URL)
app.get('/api/projects-summary', (req, res) => {
  const dirs = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);

  const summary = dirs.map(name => {
    const dir = path.join(PROJECTS_DIR, name);
    const files = listFilesRecursive(dir);
    let updatedAt = fs.statSync(dir).mtimeMs;
    for (const f of files) {
      try {
        const st = fs.statSync(path.join(dir, f));
        if (st.mtimeMs > updatedAt) updatedAt = st.mtimeMs;
      } catch (err) {
        dbg(`projects-summary stat failed: ${name}/${f}`, err);
      }
    }
    const texFiles = files.filter(f => f.endsWith('.tex'));
    const mainTex = texFiles.includes('main.tex') ? 'main.tex' : (texFiles[0] || null);
    let docType = 'LaTeX', title = '', snippet = '';
    if (mainTex) {
      try {
        const raw = fs.readFileSync(path.join(dir, mainTex), 'utf8').slice(0, 6000);
        const cm = raw.match(/\\documentclass(?:\[[^\]]*\])?\{([^}]+)\}/);
        if (cm) docType = cm[1].charAt(0).toUpperCase() + cm[1].slice(1);
        const tm = raw.match(/\\title(?:\[[^\]]*\])?\{([^}\n]+)\}/);
        if (tm) title = tm[1].replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1').trim();
        snippet = raw.split(/\r?\n/).filter(l => l.trim()).slice(0, 11).join('\n');
      } catch (err) {
        dbg(`projects-summary read failed: ${name}/${mainTex}`, err);
      }
    }
    const preferredPdf = mainTex ? mainTex.replace(/\.tex$/i, '.pdf') : null;
    const pdfRel = (preferredPdf && files.includes(preferredPdf))
      ? preferredPdf
      : (files.find(f => f.endsWith('.pdf')) || null);
    let pdfUrl = null;
    if (pdfRel) {
      const enc = pdfRel.split('/').map(encodeURIComponent).join('/');
      pdfUrl = `/files/${encodeURIComponent(name)}/${enc}?t=${Math.floor(updatedAt)}`;
    }
    return { name, fileCount: files.length, updatedAt, mainTex, docType, title, snippet, pdfUrl };
  }).sort((a, b) => b.updatedAt - a.updatedAt);

  res.json(summary);
});

app.post('/api/projects/:project/rename', (req, res, next) => {
  if (req.body && req.body.oldPath && req.body.newPath) return next();
  const oldName = safeName(req.params.project);
  const newName = safeName(req.body.newName || '').replace(/\s+/g, '_');
  if (!newName) return res.status(400).json({ error: 'Invalid project name' });
  const oldDir = path.join(PROJECTS_DIR, oldName);
  const newDir = path.join(PROJECTS_DIR, newName);
  if (!fs.existsSync(oldDir)) return res.status(404).json({ error: 'Project not found' });
  if (fs.existsSync(newDir)) return res.status(400).json({ error: 'A project with that name already exists' });
  fs.renameSync(oldDir, newDir);
  res.json({ ok: true, name: newName });
});

require('./pack3-routes')(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive });

require('./pack4-history')(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive });

require('./pack5-projects')(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive });

require('./pack6-synctex')(app, { PROJECTS_DIR, safeName, listFilesRecursive });

require('./pack8-math-research')(app, { PROJECTS_DIR, safeName, listFilesRecursive });

registerPack9Routes(app, { PROJECTS_DIR, safeName, listFilesRecursive });

require('./pack12-tikz')(app, { PROJECTS_DIR, safeName, listFilesRecursive });

require('./pack13-workspace')(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive });

registerPack14Routes(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive, PORT });

require('./pack18-home')(app, { PROJECTS_DIR, listFilesRecursive });

require('./pack21-turbo-compile').initPack21(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive });

require('./pack22-bulk-import')(app, { PROJECTS_DIR, safeName, resolveInProject });

require('./pack24-smart-lint')(app, { PROJECTS_DIR, safeName, listFilesRecursive });

require('./pack26-book-studio').registerPack26Routes(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive });

const httpServer = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\nLaTeX Studio is running at http://localhost:${PORT}\n`);
});
httpServer.requestTimeout = 0;
attachPack14Ws(httpServer, { PROJECTS_DIR, safeName, resolveInProject });
