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
const { ensureTmpDir, atomicWriteFileSync, safeNameStrict, wrapMulter } = require('./lib/fs-safe');
const { registerZipImporterRoutes, cleanupAllZipSessions, MAX_ZIP_BYTES } = require('./lib/zip-importer');
const dbg = createLogger('server');

const app = express();
app.use(createLanMiddleware());
const PORT = Number(process.env.PORT) || 3000;
const PROJECTS_DIR = path.join(__dirname, 'projects');
const CONFIG_FILE = path.join(__dirname, 'config.json');
const ACTIVITY_FILE = path.join(__dirname, 'project-activity.json');
const DEFAULT_GEMINI_MODEL = 'gemini-helium';

const GEMINI_MODEL_CATALOG = [
  { id: 'gemini-helium', label: 'Gemini Helium', group: 'Free Tier (Recommended)', tag: 'Free · Default', tier: 'free', desc: 'Latest Gemini 4 — best everyday LaTeX & coding' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', group: 'Free Tier (Recommended)', tag: 'Free · Fastest', tier: 'free', desc: 'Ultra-fast, high-limit quick error fixes' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', group: 'Free Tier (Recommended)', tag: 'Free · Strong', tier: 'free', desc: 'Great for complex TikZ, proofs & long files' },
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', group: 'Free Tier (Recommended)', tag: 'Free · Gen 4', tier: 'free', desc: 'General-purpose Gemini 4 with 1M context' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon', group: 'Paid API Tier (Billing)', tag: 'Paid', tier: 'paid', desc: 'Frontier math & code engineering (paid billing)' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon', group: 'Paid API Tier (Billing)', tag: 'Paid · Flagship', tier: 'paid', desc: 'Deepest reasoning for hardest proofs (paid billing)' }
];

const EXCLUDED_LIVE_MODEL_RE = /(?:embedding|imagen|veo|lyria|tts|transcribe|live|audio|image|robotics|computer-use|aqa|decision|genie|deep-research|antigravity|bisociat|gemini-1\.|gemini-2\.0|gemini-2\.5-(?:flash|pro)(?:$|-(?!lite))|gemini-4-argon|gemini-3-pro-preview|gemini-3\.1-flash-lite-preview)/i;

let activityCache = null;
function readActivity() {
  if (activityCache) return activityCache;
  try {
    if (fs.existsSync(ACTIVITY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ACTIVITY_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        activityCache = parsed;
        return activityCache;
      }
    }
  } catch (err) {
    dbg('readActivity failed', err);
  }
  activityCache = {};
  return activityCache;
}

function writeActivity(data) {
  activityCache = data;
  try {
    atomicWriteFileSync(ACTIVITY_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    dbg('writeActivity failed', err);
  }
}

function recordProjectOpen(project, file = null, ts = Date.now()) {
  const safeProj = safeName(project);
  if (!safeProj) return null;
  const act = readActivity();
  const prev = (act[safeProj] && typeof act[safeProj] === 'object') ? act[safeProj] : { files: {} };
  if (!prev.files || typeof prev.files !== 'object') prev.files = {};
  prev.lastOpenedAt = Number(ts) || Date.now();
  const cleanFile = file ? String(file).replace(/\\/g, '/').replace(/^\/+/, '') : '';
  if (cleanFile) {
    prev.lastOpenedFile = cleanFile;
    prev.files[cleanFile] = prev.lastOpenedAt;
  }
  act[safeProj] = prev;
  writeActivity(act);
  return prev;
}

function renameProjectActivity(oldName, newName) {
  const oldKey = safeName(oldName);
  const newKey = safeName(newName);
  if (!oldKey || !newKey) return;
  const act = readActivity();
  if (act[oldKey]) {
    act[newKey] = act[oldKey];
    delete act[oldKey];
    writeActivity(act);
  }
}

function deleteProjectActivity(name) {
  const key = safeName(name);
  if (!key) return;
  const act = readActivity();
  if (act[key]) {
    delete act[key];
    writeActivity(act);
  }
}

if (!fs.existsSync(PROJECTS_DIR)) fs.mkdirSync(PROJECTS_DIR, { recursive: true });

// Allow pack14's 150MB /export-docx-pages route to use its own body limit
const defaultJsonParser = express.json({ limit: '25mb' });
app.use((req, res, next) => {
  if (req.path && /\/export-docx-pages$/.test(req.path)) return next();
  return defaultJsonParser(req, res, next);
});
app.use(require('./pack21-turbo-compile').createTurboMiddleware());
app.use(express.static(path.join(__dirname, 'public')));

const safeName = safeNameStrict;

function resolveInProject(project, relPath) {
  const safeProj = safeName(project);
  if (!safeProj) return null;
  const projDir = path.resolve(PROJECTS_DIR, safeProj);
  const cleaned = String(relPath || '').replace(/\\/g, '/').replace(/^\/+/, '');
  if (!cleaned) return null;
  const full = path.resolve(projDir, cleaned);
  if (!full.startsWith(projDir + path.sep)) return null;
  return full;
}

// Fast cached internet reachability check (used by top-bar indicator & offline compile gate)
const NET_PROBE_URLS = [
  'https://connectivitycheck.gstatic.com/generate_204',
  'https://github.com/robots.txt',
  'https://api.github.com'
];
let lastNetResult = null;
let inFlightNetCheck = null;

async function probeUrlReachable(url, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: ctrl.signal });
    return { ok: true, status: r.status, url };
  } finally {
    clearTimeout(timer);
  }
}

async function checkInternetReachable(forceFresh = false, timeoutMs = 3500) {
  const now = Date.now();
  if (!forceFresh && lastNetResult && (now - lastNetResult.checkedAt < 6000)) {
    return lastNetResult;
  }
  if (inFlightNetCheck) return inFlightNetCheck;

  inFlightNetCheck = (async () => {
    const t0 = Date.now();
    try {
      await Promise.any(NET_PROBE_URLS.map(u => probeUrlReachable(u, timeoutMs)));
      lastNetResult = { online: true, checkedAt: Date.now(), latencyMs: Date.now() - t0 };
    } catch (err) {
      lastNetResult = {
        online: false,
        checkedAt: Date.now(),
        latencyMs: Date.now() - t0,
        reason: 'No internet connection detected'
      };
    } finally {
      inFlightNetCheck = null;
    }
    return lastNetResult;
  })();

  return inFlightNetCheck;
}
app.locals.checkInternetReachable = checkInternetReachable;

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
  return { apiKey: '', model: DEFAULT_GEMINI_MODEL };
}

function writeConfig(cfg) {
  atomicWriteFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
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

const PROJECTS_INIT_MARKER = path.join(PROJECTS_DIR, '.projects_initialized');
const existingProjectDirs = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })
  .filter(d => d.isDirectory() && !d.name.startsWith('.'));
if (existingProjectDirs.length > 0) {
  try {
    if (!fs.existsSync(PROJECTS_INIT_MARKER)) fs.writeFileSync(PROJECTS_INIT_MARKER, String(Date.now()));
  } catch {}
} else if (!fs.existsSync(PROJECTS_INIT_MARKER)) {
  const starter = path.join(PROJECTS_DIR, 'Welcome_Beamer');
  fs.mkdirSync(starter, { recursive: true });
  fs.writeFileSync(path.join(starter, 'main.tex'), TEMPLATES.beamer);
  try { fs.writeFileSync(PROJECTS_INIT_MARKER, String(Date.now())); } catch {}
}

app.use('/files', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
}, express.static(PROJECTS_DIR));

// Network connectivity check for Online/Offline top-bar indicator
app.get('/api/net-status', async (req, res) => {
  const fresh = req.query.fresh === '1';
  const status = await checkInternetReachable(fresh);
  res.json({ ok: true, ...status });
});

// Projects
app.get('/api/projects', (req, res) => {
  const dirs = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith('.'))
    .map(d => d.name)
    .sort();
  res.json(dirs);
});

app.post('/api/projects', (req, res) => {
  const body = req.body || {};
  const rawName = String(body.name ?? '').trim();
  if (!rawName || rawName === '.' || rawName === '..' || /[\\/]/.test(rawName) || rawName.includes('..') || /[\x00-\x1f<>:"|?*]/.test(rawName)) {
    return res.status(400).json({ error: 'Project name cannot be empty or contain /, \\, .., or invalid characters.' });
  }
  const name = safeName(rawName).replace(/\s+/g, '_');
  if (!name) return res.status(400).json({ error: 'Invalid project name' });
  const template = TEMPLATES[body.template] || TEMPLATES.article;
  const dir = path.join(PROJECTS_DIR, name);
  if (fs.existsSync(dir)) return res.status(400).json({ error: 'Project already exists' });
  fs.mkdirSync(dir, { recursive: true });
  atomicWriteFileSync(path.join(dir, 'main.tex'), template, 'utf8');
  res.json({ name });
});

app.delete('/api/projects/:project', (req, res) => {
  const project = safeName(req.params.project);
  if (!project) return res.status(400).json({ error: 'Invalid project name' });
  const dir = path.join(PROJECTS_DIR, project);
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  deleteProjectActivity(project);
  // Clean up associated history & compile cache cleanly
  try {
    const hDir = path.join(__dirname, 'history', project);
    if (fs.existsSync(hDir)) fs.rmSync(hDir, { recursive: true, force: true });
    if (typeof app.locals.invalidateHistoryCache === 'function') app.locals.invalidateHistoryCache(project);
  } catch {}
  try {
    const chDir = path.join(__dirname, 'collab-history', project.replace(/[^a-zA-Z0-9._-]/g, '_'));
    if (fs.existsSync(chDir)) fs.rmSync(chDir, { recursive: true, force: true });
  } catch {}
  try {
    const p21 = require('./pack21-turbo-compile');
    if (typeof p21.clearProjectCompileCache === 'function') p21.clearProjectCompileCache(project);
  } catch {}
  res.json({ ok: true });
});

app.post('/api/projects/:project/touch', (req, res) => {
  const project = safeName(req.params.project);
  if (!project) return res.status(400).json({ error: 'Invalid project name' });
  const dir = path.join(PROJECTS_DIR, project);
  if (!fs.existsSync(dir)) return res.status(404).json({ error: 'Project not found' });
  const file = (req.body && typeof req.body.file === 'string') ? req.body.file : null;
  const rec = recordProjectOpen(project, file, Date.now());
  res.json({ ok: true, lastOpenedAt: rec?.lastOpenedAt || null, lastOpenedFile: rec?.lastOpenedFile || null });
});

// Files (supports subfolders like images/logo.png)
app.get('/api/projects/:project/files', (req, res) => {
  const project = safeName(req.params.project);
  if (!project) return res.status(400).json({ error: 'Invalid project name' });
  const dir = path.join(PROJECTS_DIR, project);
  if (!fs.existsSync(dir)) return res.status(404).json({ error: 'Not found' });
  res.json(listFilesRecursive(dir));
});

app.get('/api/projects/:project/file', (req, res) => {
  const filePath = resolveInProject(req.params.project, req.query.name);
  if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    return res.status(404).json({ error: 'File not found' });
  }
  res.json({ content: fs.readFileSync(filePath, 'utf8') });
});

app.put('/api/projects/:project/file', (req, res) => {
  const body = req.body || {};
  const project = safeName(req.params.project);
  if (!project) return res.status(400).json({ error: 'Invalid project name' });
  const projDir = path.join(PROJECTS_DIR, project);
  if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });

  const relName = String(body.name || req.query.name || '').replace(/\\/g, '/').replace(/^\/+/, '');
  // Enforce single-file LAN share scope even if caller supplied name in JSON body
  if (req.activeShare && req.activeShare.scope !== 'project') {
    const allowed = Array.isArray(req.activeShare.files) && req.activeShare.files.includes(relName);
    if (!allowed) return res.status(403).json({ error: 'This file is not included in the shared link.' });
  }

  const filePath = resolveInProject(project, relName);
  if (!filePath) return res.status(400).json({ error: 'Invalid path' });
  if (typeof body.content !== 'string') {
    return res.status(400).json({ error: 'Missing file content payload' });
  }
  const nextContent = body.content;
  const exclusive = req.query.exclusive === '1' || body.exclusive === true;
  const existed = fs.existsSync(filePath);
  if (exclusive && existed) {
    return res.status(409).json({ ok: false, error: `File "${relName}" already exists.` });
  }
  if (existed && fs.statSync(filePath).isDirectory()) {
    return res.status(400).json({ error: 'Target path is a directory' });
  }

  let prevContent = '';
  try {
    if (existed) {
      prevContent = fs.readFileSync(filePath, 'utf8');
      if (typeof app.locals.autoSnapshotPreSave === 'function') {
        app.locals.autoSnapshotPreSave(project, relName, prevContent, nextContent);
      }
    }
  } catch (err) {
    dbg('pre-save history check failed', err);
  }

  atomicWriteFileSync(filePath, nextContent, 'utf8');

  try {
    if (typeof app.locals.autoSnapshotPostSave === 'function') {
      app.locals.autoSnapshotPostSave(project, relName, prevContent, nextContent);
    }
  } catch (err) {
    dbg('post-save history check failed', err);
  }
  try {
    if (typeof app.locals.syncCollabRoomFromDisk === 'function') {
      app.locals.syncCollabRoomFromDisk(project, relName, nextContent);
    }
  } catch (err) {
    dbg('syncCollabRoomFromDisk failed', err);
  }

  res.json({ ok: true });
});

app.delete('/api/projects/:project/file', (req, res) => {
  const project = safeName(req.params.project);
  if (!project) return res.status(400).json({ error: 'Invalid project name' });
  const filePath = resolveInProject(project, req.query.name);
  if (filePath && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    fs.unlinkSync(filePath);
  }
  clearManualRootIfMatches(path.join(PROJECTS_DIR, project), req.query.name);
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

// Multi-file upload (supports optional ?folder=sub/dir and ?unique=1)
function resolveUploadFolder(project, rawFolder) {
  const safeProj = safeName(project);
  if (!safeProj) return null;
  const cleaned = String(rawFolder || '').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (!cleaned) {
    const dir = path.resolve(PROJECTS_DIR, safeProj);
    return { relFolder: '', destDir: dir };
  }
  const destDir = resolveInProject(safeProj, cleaned);
  if (!destDir) return null;
  const projDir = path.resolve(PROJECTS_DIR, safeProj);
  return { relFolder: path.relative(projDir, destDir).replace(/\\/g, '/'), destDir };
}

function makeUniqueFilename(dir, rawName) {
  const base = safeName(rawName || 'file') || `file_${Date.now()}`;
  if (!fs.existsSync(path.join(dir, base))) return base;
  const ext = path.extname(base);
  const stem = ext ? base.slice(0, -ext.length) : base;
  let i = 2;
  while (fs.existsSync(path.join(dir, `${stem}-${i}${ext}`))) i++;
  return `${stem}-${i}${ext}`;
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const safeProj = safeName(req.params.project);
    if (!safeProj || !fs.existsSync(path.join(PROJECTS_DIR, safeProj))) {
      return cb(new Error('Project not found'));
    }
    const target = resolveUploadFolder(safeProj, req.query.folder);
    if (!target) return cb(new Error('Invalid folder path'));
    try {
      fs.mkdirSync(target.destDir, { recursive: true });
      req._uploadTarget = target;
      cb(null, target.destDir);
    } catch (err) {
      cb(err);
    }
  },
  filename: (req, file, cb) => {
    const target = req._uploadTarget || resolveUploadFolder(req.params.project, req.query.folder);
    const base = safeName(file.originalname) || `upload_${Date.now()}`;
    if (req.query.unique === '1' && target && target.destDir) {
      return cb(null, makeUniqueFilename(target.destDir, base));
    }
    cb(null, base);
  }
});
const upload = multer({ storage, limits: { fileSize: 250 * 1024 * 1024 } });

app.post('/api/projects/:project/upload', wrapMulter(upload.array('files')), (req, res) => {
  const relFolder = req._uploadTarget ? req._uploadTarget.relFolder : '';
  const uploaded = (req.files || []).map(f => relFolder ? `${relFolder}/${f.filename}` : f.filename);
  res.json({ ok: true, uploaded });
});

// Import Overleaf / Prism .zip into current project
const zipUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, ensureTmpDir()),
    filename: (_req, _file, cb) => cb(null, `ls_projzip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.zip`)
  }),
  limits: { fileSize: MAX_ZIP_BYTES }
});
app.post('/api/projects/:project/import-zip', wrapMulter(zipUpload.single('zip')), (req, res) => {
  const project = safeName(req.params.project);
  if (!project || !fs.existsSync(path.join(PROJECTS_DIR, project))) {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    return res.status(404).json({ ok: false, error: 'Project not found' });
  }
  if (!req.file) return res.status(400).json({ ok: false, error: 'No zip uploaded' });
  try {
    const zip = new AdmZip(req.file.path);
    const entries = zip.getEntries().filter(e => {
      if (e.isDirectory) return false;
      const norm = String(e.entryName || '').replace(/\\/g, '/').replace(/^\/+/, '');
      const segs = norm.split('/');
      if (segs.some(s => !s || s === '.' || s === '..' || s === '__MACOSX' || s === '.git' || s.startsWith('._'))) return false;
      const base = segs[segs.length - 1];
      if (base === '.DS_Store' || base === 'Thumbs.db') return false;
      return true;
    });

    // Safety snapshot before merging files into existing project
    if (typeof app.locals.createProjectSnapshot === 'function') {
      try { app.locals.createProjectSnapshot(project, `Before ZIP import (${req.file.originalname || 'archive.zip'})`, 'safety', true); } catch {}
    }

    // Strip single wrapper folder if all files share one
    let stripPrefix = '';
    if (entries.length > 0 && entries.every(e => e.entryName.replace(/\\/g, '/').includes('/'))) {
      const firstSeg = entries[0].entryName.replace(/\\/g, '/').split('/')[0] + '/';
      if (entries.every(e => e.entryName.replace(/\\/g, '/').startsWith(firstSeg))) stripPrefix = firstSeg;
    }

    let count = 0;
    for (const entry of entries) {
      const norm = entry.entryName.replace(/\\/g, '/');
      const rel = stripPrefix ? norm.slice(stripPrefix.length) : norm;
      const dest = resolveInProject(project, rel);
      if (!dest) continue;
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, entry.getData());
      count++;
    }
    res.json({ ok: true, count });
  } catch (err) {
    res.status(400).json({ ok: false, error: 'Failed to extract zip: ' + err.message });
  } finally {
    fs.unlink(req.file.path, () => {});
  }
});

// Export project as .zip
app.get('/api/projects/:project/export-zip', (req, res) => {
  const project = safeName(req.params.project);
  if (!project) return res.status(400).json({ error: 'Invalid project name' });
  const projDir = path.join(PROJECTS_DIR, project);
  if (!fs.existsSync(projDir)) return res.status(404).send('Project not found');
  const zip = new AdmZip();
  zip.addLocalFolder(projDir, '', (fullOrRel) => {
    const rel = path.relative(projDir, path.resolve(projDir, fullOrRel)).replace(/\\/g, '/');
    const segs = rel.split('/').filter(Boolean);
    return segs.every(seg => seg === '.latex-studio.json' || !isHiddenBuildFile(seg));
  });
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
  if (!project) return res.status(400).json({ ok: false, log: 'Invalid project name', diagnostics: [] });
  const body = req.body || {};
  let mainFile = String(body.mainFile || 'main.tex').replace(/\\/g, '/').replace(/^\/+/, '');
  const wantFast = Boolean(body.fast);
  const projDir = path.join(PROJECTS_DIR, project);
  if (!fs.existsSync(projDir)) {
    return res.status(404).json({ ok: false, log: 'Project not found', diagnostics: [] });
  }
  const rootCheck = resolveCompileTarget(projDir, mainFile, listFilesRecursive);
  const autoSwitchedFrom = rootCheck.autoSwitched ? mainFile : null;
  mainFile = rootCheck.targetFile;
  const fullMain = resolveInProject(project, mainFile);

  if (!fullMain || !fs.existsSync(fullMain)) {
    return res.status(400).json({ ok: false, log: `File not found: ${mainFile}`, diagnostics: [] });
  }

  const startMs = Date.now();
  const baseArgs = ['--synctex', '--keep-intermediates', mainFile];
  const mainFileAbs = resolveInProject(project, mainFile);
  if (mainFileAbs && fs.existsSync(mainFileAbs) && fs.statSync(mainFileAbs).isFile()) {
    const srcText = fs.readFileSync(mainFileAbs, 'utf8');
    if (!srcText.trim()) {
      return res.status(200).json({
        ok: false,
        durationMs: 0,
        log: 'Cannot compile an empty file. Add \\documentclass{...} and \\begin{document}...\\end{document} first.',
        diagnostics: [{ file: mainFile, line: 1, severity: 'error', message: 'File is empty — add \\documentclass and \\begin{document} to compile.' }],
        pdfUrl: null,
        pdfName: path.basename(mainFile).replace(/\.tex$/i, '.pdf'),
        actualMainFile: mainFile,
        autoSwitchedFrom
      });
    }
  }
  const { err, log } = await runTectonicOnce(projDir, baseArgs);
  const mode = body.compileMode === 'full' ? 'full' : (wantFast ? 'fast' : 'full');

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
  const project = safeName(req.params.project);
  if (!project) return res.status(400).json({ error: 'Invalid project name' });
  const projDir = path.join(PROJECTS_DIR, project);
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
  const buildCacheDir = path.join(projDir, '.lotusx-build');
  if (fs.existsSync(buildCacheDir)) {
    const cacheRes = removeCacheDir(buildCacheDir);
    removed += cacheRes.removedFiles;
  }
  try {
    const p21 = require('./pack21-turbo-compile');
    if (typeof p21.clearProjectCompileCache === 'function') {
      p21.clearProjectCompileCache(project, projDir);
    }
  } catch (err) { dbg('clearProjectCompileCache on /clean failed', err); }
  res.json({ ok: true, removed });
});

// Storage stats & cache cleanup helpers
function measureDir(dirPath) {
  let files = 0;
  let bytes = 0;
  if (!dirPath || !fs.existsSync(dirPath)) return { files, bytes };
  const walk = (d) => {
    let entries = [];
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) {
        try {
          bytes += fs.statSync(full).size;
          files++;
        } catch {}
      }
    }
  };
  walk(dirPath);
  return { files, bytes };
}

function measureAuxFiles(projDir) {
  let files = 0;
  let bytes = 0;
  if (!projDir || !fs.existsSync(projDir)) return { files, bytes };
  const walk = (d) => {
    let entries = [];
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      if (entry.name === '.draft_bg_cache' || entry.name === '.tikz_sandbox') continue;
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && (HIDDEN_BUILD_RE.test(entry.name) || entry.name.startsWith('_turbo_'))) {
        try {
          bytes += fs.statSync(full).size;
          files++;
        } catch {}
      }
    }
  };
  walk(projDir);
  return { files, bytes };
}

function removeAuxFiles(projDir) {
  let removedFiles = 0;
  let freedBytes = 0;
  if (!projDir || !fs.existsSync(projDir)) return { removedFiles, freedBytes };
  const walk = (d) => {
    let entries = [];
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      if (entry.name === '.draft_bg_cache' || entry.name === '.tikz_sandbox') continue;
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && (HIDDEN_BUILD_RE.test(entry.name) || entry.name.startsWith('_turbo_'))) {
        try {
          freedBytes += fs.statSync(full).size;
          fs.unlinkSync(full);
          removedFiles++;
        } catch (err) { dbg(`removeAuxFiles unlink failed: ${full}`, err); }
      }
    }
  };
  walk(projDir);
  try {
    const buildCacheDir = path.join(projDir, '.lotusx-build');
    if (fs.existsSync(buildCacheDir) && fs.readdirSync(buildCacheDir).length === 0) {
      fs.rmdirSync(buildCacheDir);
    }
  } catch {}
  return { removedFiles, freedBytes };
}

function removeCacheDir(dirPath) {
  const stats = measureDir(dirPath);
  if (fs.existsSync(dirPath)) {
    try { fs.rmSync(dirPath, { recursive: true, force: true }); } catch (err) { dbg(`removeCacheDir failed: ${dirPath}`, err); return { removedFiles: 0, freedBytes: 0 }; }
  }
  return { removedFiles: stats.files, freedBytes: stats.bytes };
}

app.get('/api/projects/:project/storage-stats', (req, res) => {
  const project = safeName(req.params.project);
  if (!project) return res.status(400).json({ error: 'Invalid project name' });
  const projDir = path.join(PROJECTS_DIR, project);
  if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });
  const aux = measureAuxFiles(projDir);
  const draftBgCache = measureDir(path.join(projDir, '.draft_bg_cache'));
  const tikzSandbox = measureDir(path.join(projDir, '.tikz_sandbox'));
  const history = measureDir(path.join(__dirname, 'history', project));
  const collabKey = project.replace(/[^a-zA-Z0-9._-]/g, '_');
  const collabHistory = measureDir(path.join(__dirname, 'collab-history', collabKey));
  res.json({
    ok: true,
    aux,
    draftBgCache,
    tikzSandbox,
    history,
    collabHistory,
    totalCacheBytes: aux.bytes + draftBgCache.bytes + tikzSandbox.bytes,
    totalHistoryBytes: history.bytes + collabHistory.bytes
  });
});

app.post('/api/projects/:project/clear-caches', (req, res) => {
  const project = safeName(req.params.project);
  if (!project) return res.status(400).json({ error: 'Invalid project name' });
  const projDir = path.join(PROJECTS_DIR, project);
  if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });
  const body = req.body || {};
  const clearAux = body.aux !== undefined ? Boolean(body.aux) : true;
  const clearDraftBg = body.draftBg !== undefined ? Boolean(body.draftBg) : true;
  const clearTikz = body.tikz !== undefined ? Boolean(body.tikz) : true;
  const clearHistory = Boolean(body.history);
  const clearCollabHistory = Boolean(body.collabHistory);

  let removedFiles = 0;
  let freedBytes = 0;
  const add = (r) => { removedFiles += r.removedFiles; freedBytes += r.freedBytes; };

  if (clearAux) add(removeAuxFiles(projDir));
  if (clearDraftBg) add(removeCacheDir(path.join(projDir, '.draft_bg_cache')));
  if (clearTikz) add(removeCacheDir(path.join(projDir, '.tikz_sandbox')));
  if (clearHistory) {
    add(removeCacheDir(path.join(__dirname, 'history', project)));
    if (typeof app.locals.invalidateHistoryCache === 'function') app.locals.invalidateHistoryCache(project);
  }
  if (clearCollabHistory) {
    const collabKey = project.replace(/[^a-zA-Z0-9._-]/g, '_');
    add(removeCacheDir(path.join(__dirname, 'collab-history', collabKey)));
  }

  if (clearAux || clearDraftBg) {
    try {
      const p21 = require('./pack21-turbo-compile');
      if (typeof p21.clearProjectCompileCache === 'function') {
        p21.clearProjectCompileCache(project, projDir);
      }
    } catch (err) { dbg('clearProjectCompileCache failed', err); }
  }

  res.json({ ok: true, removedFiles, freedBytes });
});

// Gemini AI Settings & Live Model Discovery
const liveModelsCache = new Map(); // keyHash -> { ts, models }
const LIVE_MODELS_CACHE_MAX = 20;

async function fetchWithTimeout(url, opts = {}, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function mergeLiveModels(liveList) {
  const catalogById = new Map(GEMINI_MODEL_CATALOG.map(m => [m.id, { ...m, available: false }]));
  if (Array.isArray(liveList)) {
    for (const raw of liveList) {
      const id = String(raw.name || raw.id || '').replace(/^models\//, '').trim();
      if (!id) continue;
      const methods = raw.supportedGenerationMethods || [];
      if (!methods.includes('generateContent')) continue;
      if (EXCLUDED_LIVE_MODEL_RE.test(id)) continue;
      if (catalogById.has(id)) {
        const entry = catalogById.get(id);
        entry.available = true;
        if (raw.displayName && !entry.displayName) entry.displayName = raw.displayName;
      }
    }
  }
  const all = [...catalogById.values()];
  const matched = all.filter(m => m.available);
  return matched.length ? matched : GEMINI_MODEL_CATALOG.map(m => ({ ...m }));
}

async function fetchLiveGeminiModels(apiKey, forceRefresh = false) {
  if (!apiKey) return { liveFetched: false, liveCount: 0, liveError: null, models: GEMINI_MODEL_CATALOG.map(m => ({ ...m })) };
  const crypto = require('crypto');
  const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex').slice(0, 16);
  const hit = liveModelsCache.get(keyHash);
  if (!forceRefresh && hit && (Date.now() - hit.ts < 10 * 60 * 1000)) {
    return { liveFetched: true, liveCount: hit.rawCount, liveError: null, models: hit.models };
  }
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(apiKey)}`;
    const apiRes = await fetchWithTimeout(url, { method: 'GET' }, 15000);
    const data = await apiRes.json().catch(() => ({}));
    if (!apiRes.ok) {
      const msg = (data && data.error && data.error.message) || ('HTTP ' + apiRes.status);
      return { liveFetched: false, liveCount: 0, liveError: msg, models: GEMINI_MODEL_CATALOG.map(m => ({ ...m })) };
    }
    const rawModels = Array.isArray(data.models) ? data.models : [];
    const merged = mergeLiveModels(rawModels);
    const liveCount = merged.filter(m => m.available).length;
    if (liveModelsCache.size >= LIVE_MODELS_CACHE_MAX) {
      const oldestKey = liveModelsCache.keys().next().value;
      if (oldestKey) liveModelsCache.delete(oldestKey);
    }
    liveModelsCache.set(keyHash, { ts: Date.now(), rawCount: liveCount, models: merged });
    return { liveFetched: true, liveCount, liveError: null, models: merged };
  } catch (err) {
    const msg = err && err.name === 'AbortError' ? 'Timed out contacting Gemini API' : err.message;
    return { liveFetched: false, liveCount: 0, liveError: msg, models: GEMINI_MODEL_CATALOG.map(m => ({ ...m })) };
  }
}

app.get('/api/config', (req, res) => {
  const cfg = readConfig();
  res.json({ hasKey: Boolean(cfg.apiKey), model: cfg.model || DEFAULT_GEMINI_MODEL, defaultModel: DEFAULT_GEMINI_MODEL });
});

app.get('/api/ai/models', async (req, res) => {
  const cfg = readConfig();
  const force = req.query.live === '1';
  const currentModel = cfg.model || DEFAULT_GEMINI_MODEL;
  if (cfg.apiKey) {
    const result = await fetchLiveGeminiModels(cfg.apiKey, force);
    return res.json({ ok: true, defaultModel: DEFAULT_GEMINI_MODEL, currentModel, ...result });
  }
  res.json({
    ok: true,
    defaultModel: DEFAULT_GEMINI_MODEL,
    currentModel,
    liveFetched: false,
    liveCount: 0,
    liveError: null,
    models: GEMINI_MODEL_CATALOG.map(m => ({ ...m }))
  });
});

app.post('/api/ai/models', async (req, res) => {
  const cfg = readConfig();
  const apiKey = String((req.body && req.body.apiKey) || '').trim() || String(cfg.apiKey || '').trim();
  const force = Boolean(req.body && req.body.force);
  const currentModel = cfg.model || DEFAULT_GEMINI_MODEL;
  if (!apiKey) {
    return res.json({
      ok: true,
      defaultModel: DEFAULT_GEMINI_MODEL,
      currentModel,
      liveFetched: false,
      liveCount: 0,
      liveError: 'No API key provided or saved.',
      models: GEMINI_MODEL_CATALOG.map(m => ({ ...m }))
    });
  }
  const result = await fetchLiveGeminiModels(apiKey, force);
  res.json({ ok: true, defaultModel: DEFAULT_GEMINI_MODEL, currentModel, ...result });
});

app.post('/api/config', (req, res) => {
  const body = req.body || {};
  const cfg = readConfig();
  if (typeof body.apiKey === 'string' && body.apiKey.trim()) {
    cfg.apiKey = body.apiKey.trim();
  }
  if (typeof body.model === 'string' && body.model.trim()) {
    cfg.model = body.model.trim();
  }
  writeConfig(cfg);
  res.json({ ok: true, hasKey: Boolean(cfg.apiKey), model: cfg.model || DEFAULT_GEMINI_MODEL });
});

app.post('/api/config/test', async (req, res) => {
  const cfg = readConfig();
  const apiKey = String((req.body && req.body.apiKey) || '').trim() || String(cfg.apiKey || '').trim();
  const model = String((req.body && req.body.model) || '').trim() || cfg.model || DEFAULT_GEMINI_MODEL;
  if (!apiKey) {
    return res.status(400).json({ ok: false, error: 'No API key provided or saved.' });
  }
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}?key=${encodeURIComponent(apiKey)}`;
    const apiRes = await fetchWithTimeout(url, { method: 'GET' }, 15000);
    const data = await apiRes.json().catch(() => ({}));
    if (!apiRes.ok) {
      return res.status(apiRes.status).json({
        ok: false,
        error: (data && data.error && data.error.message) || ('HTTP ' + apiRes.status)
      });
    }
    res.json({ ok: true, model, displayName: data.displayName || model });
  } catch (err) {
    const msg = err && err.name === 'AbortError' ? 'Connection timed out' : err.message;
    res.status(500).json({ ok: false, error: 'Network error: ' + msg });
  }
});

// Gemini AI Assistant Endpoint
app.post('/api/ai', async (req, res) => {
  const cfg = readConfig();
  if (!cfg.apiKey) {
    return res.status(400).json({ error: 'No Gemini API key saved yet. Tap the gear icon (⚙) in the AI panel to add your key.' });
  }

  const body = req.body || {};
  const { prompt, currentFile, fileContent, compilerLog, includeFile, history } = body;
  const reqModel = typeof body.model === 'string' ? body.model.trim() : '';
  const model = reqModel || cfg.model || DEFAULT_GEMINI_MODEL;
  const t0 = Date.now();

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
    const apiRes = await fetchWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents
      })
    }, 90000);
    const data = await apiRes.json().catch(() => ({}));
    if (!apiRes.ok) {
      let errMsg = data.error?.message || 'Gemini API request failed.';
      const meta = GEMINI_MODEL_CATALOG.find(m => m.id === model);
      if (meta && meta.tier === 'paid' && (apiRes.status === 429 || /quota|billing|free tier|limit:\s*0/i.test(errMsg))) {
        errMsg += ' — Tip: This model requires Gemini API billing. Switch to Gemini Helium or Gemini 3.5 Flash-Lite for the Free tier.';
      }
      return res.status(apiRes.status).json({ error: errMsg });
    }
    const reply = data.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || 'No response returned.';
    res.json({ reply, model, durationMs: Date.now() - t0 });
  } catch (err) {
    const msg = err && err.name === 'AbortError' ? 'Gemini request timed out after 90s.' : ('Network error calling Gemini: ' + err.message);
    res.status(500).json({ error: msg });
  }
});


// Project Dashboard Summary (metadata, snippet, accurate open time & PDF preview URL)
app.get('/api/projects-summary', (req, res) => {
  const dirs = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith('.'))
    .map(d => d.name);

  let pack18Home = null;
  try { pack18Home = require('./pack18-home'); } catch {}
  const enrichCached = pack18Home && typeof pack18Home.enrichProjectCached === 'function'
    ? pack18Home.enrichProjectCached
    : null;
  const activity = readActivity();

  const summary = dirs.map(name => {
    const dir = path.join(PROJECTS_DIR, name);
    const files = listFilesRecursive(dir);
    let updatedAt = 0;
    for (const f of files) {
      try {
        const st = fs.statSync(path.join(dir, f));
        if (st.mtimeMs > updatedAt) updatedAt = st.mtimeMs;
      } catch (err) {
        dbg(`projects-summary stat failed: ${name}/${f}`, err);
      }
    }
    if (!updatedAt) {
      try { updatedAt = fs.statSync(dir).mtimeMs; } catch {}
    }

    let enriched = null;
    if (enrichCached) {
      try { enriched = enrichCached(dir, name, listFilesRecursive); } catch (err) { dbg(`enrichCached failed: ${name}`, err); }
    }

    const texFiles = files.filter(f => f.endsWith('.tex'));
    const rootFile = (enriched && enriched.rootFile && files.includes(enriched.rootFile))
      ? enriched.rootFile
      : (texFiles.includes('main.tex') ? 'main.tex' : (texFiles[0] || null));
    let docType = (enriched && enriched.badge) ? enriched.badge : 'LaTeX';
    let title = (enriched && enriched.docTitle) ? enriched.docTitle : '';
    let snippet = '';
    if (rootFile) {
      try {
        const raw = fs.readFileSync(path.join(dir, rootFile), 'utf8').slice(0, 6000);
        if (!enriched || !enriched.badge) {
          const cm = raw.match(/\\documentclass(?:\[[^\]]*\])?\{([^}]+)\}/);
          if (cm) docType = cm[1].charAt(0).toUpperCase() + cm[1].slice(1);
        }
        if (!title) {
          const tm = raw.match(/\\title(?:\[[^\]]*\])?\{([^}\n]+)\}/);
          if (tm) title = tm[1].replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1').trim();
        }
        snippet = raw.split(/\r?\n/).filter(l => l.trim()).slice(0, 11).join('\n');
      } catch (err) {
        dbg(`projects-summary read failed: ${name}/${rootFile}`, err);
      }
    }
    const preferredPdfs = [];
    try {
      const metaPath = path.join(dir, '.latex-studio.json');
      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        const savedRoot = meta && typeof meta.rootFile === 'string'
          ? meta.rootFile.trim().replace(/\\/g, '/').replace(/^\/+/, '').replace(/^\.\//, '')
          : '';
        if (savedRoot) {
          preferredPdfs.push(savedRoot.replace(/\.tex$/i, '.pdf'));
          preferredPdfs.push(path.posix.basename(savedRoot).replace(/\.tex$/i, '.pdf'));
        }
      }
    } catch {}
    if (rootFile) {
      preferredPdfs.push(rootFile.replace(/\.tex$/i, '.pdf'));
      preferredPdfs.push(path.posix.basename(rootFile).replace(/\.tex$/i, '.pdf'));
    }

    const pdfFiles = files.filter(f => f.toLowerCase().endsWith('.pdf'));
    const pdfLowerMap = new Map(pdfFiles.map(f => [f.toLowerCase(), f]));
    let pdfRel = null;
    for (const cand of preferredPdfs) {
      const hit = pdfLowerMap.get(String(cand || '').toLowerCase());
      if (hit) { pdfRel = hit; break; }
    }
    if (!pdfRel) {
      pdfRel = pdfLowerMap.get('main.pdf') || pdfFiles.find(f => f.toLowerCase().endsWith('/main.pdf')) || null;
    }
    let pdfMtime = updatedAt;
    if (!pdfRel && pdfFiles.length) {
      let newestMs = -1;
      for (const f of pdfFiles) {
        try {
          const st = fs.statSync(path.join(dir, f));
          if (st.size > 0 && st.mtimeMs >= newestMs) {
            newestMs = st.mtimeMs;
            pdfRel = f;
            pdfMtime = st.mtimeMs;
          }
        } catch {}
      }
    }
    let pdfUrl = null;
    if (pdfRel) {
      try { pdfMtime = fs.statSync(path.join(dir, pdfRel)).mtimeMs || pdfMtime || updatedAt; } catch {}
      const enc = pdfRel.split('/').map(encodeURIComponent).join('/');
      pdfUrl = `/files/${encodeURIComponent(name)}/${enc}?t=${Math.floor(pdfMtime)}`;
    }

    const act = activity[safeName(name)] || activity[name] || null;
    const lastOpenedAt = act && Number(act.lastOpenedAt) ? Number(act.lastOpenedAt) : null;
    const lastOpenedFile = (act && typeof act.lastOpenedFile === 'string') ? act.lastOpenedFile : null;
    const activityAt = Math.max(lastOpenedAt || 0, updatedAt || 0);

    return {
      name,
      fileCount: files.length,
      updatedAt,
      lastOpenedAt,
      lastOpenedFile,
      activityAt,
      mainTex: rootFile,
      rootFile: rootFile || '',
      docType,
      title,
      snippet,
      pdfUrl
    };
  }).sort((a, b) => (b.activityAt || 0) - (a.activityAt || 0));

  res.json(summary);
});

app.post('/api/projects/:project/rename', (req, res, next) => {
  const body = req.body || {};
  if (body.oldPath && body.newPath) return next();
  const oldName = safeName(req.params.project);
  const rawNew = String(body.newName ?? '').trim();
  if (!rawNew || rawNew === '.' || rawNew === '..' || /[\\/]/.test(rawNew) || rawNew.includes('..') || /[\x00-\x1f<>:"|?*]/.test(rawNew)) {
    return res.status(400).json({ error: 'Project name cannot be empty or contain /, \\, .., or invalid characters.' });
  }
  const newName = safeName(rawNew).replace(/\s+/g, '_');
  if (!oldName || !newName) return res.status(400).json({ error: 'Invalid project name' });
  if (newName === oldName) return res.json({ ok: true, name: oldName });
  const oldDir = path.join(PROJECTS_DIR, oldName);
  const newDir = path.join(PROJECTS_DIR, newName);
  if (!fs.existsSync(oldDir)) return res.status(404).json({ error: 'Project not found' });
  if (fs.existsSync(newDir)) return res.status(400).json({ error: 'A project with that name already exists' });
  fs.renameSync(oldDir, newDir);
  renameProjectActivity(oldName, newName);
  // Keep history & collab history attached to renamed project
  try {
    const oldHist = path.join(__dirname, 'history', oldName);
    const newHist = path.join(__dirname, 'history', newName);
    if (fs.existsSync(oldHist) && !fs.existsSync(newHist)) fs.renameSync(oldHist, newHist);
    if (typeof app.locals.invalidateHistoryCache === 'function') {
      app.locals.invalidateHistoryCache(oldName);
      app.locals.invalidateHistoryCache(newName);
    }
  } catch {}
  try {
    const oldCh = path.join(__dirname, 'collab-history', oldName.replace(/[^a-zA-Z0-9._-]/g, '_'));
    const newCh = path.join(__dirname, 'collab-history', newName.replace(/[^a-zA-Z0-9._-]/g, '_'));
    if (fs.existsSync(oldCh) && !fs.existsSync(newCh)) fs.renameSync(oldCh, newCh);
  } catch {}
  try {
    const p21 = require('./pack21-turbo-compile');
    if (typeof p21.clearProjectCompileCache === 'function') p21.clearProjectCompileCache(oldName);
  } catch {}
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

require('./pack28-power-suite').registerPack28Routes(app, { REPO_DIR: __dirname });

require('./pack29-updater').registerPack29Routes(app, { APP_DIR: __dirname });

// Smart ZIP & Backup Scanner / Selective Project Importer
registerZipImporterRoutes(app, { PROJECTS_DIR, APP_DIR: __dirname });

// Always return JSON for unknown /api/* routes (never Express default HTML 404!)
app.use('/api', (req, res) => {
  res.status(404).json({ ok: false, error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Global Express error handler — guarantees API errors ALWAYS return JSON, never <!DOCTYPE html>
app.use((err, req, res, next) => {
  dbg('express error', err);
  if (res.headersSent) return next(err);
  const status = (err && (err.status || err.statusCode)) || (err && err.type === 'entity.too.large' ? 413 : 500);
  const message = err && err.type === 'entity.too.large'
    ? 'The uploaded data exceeds the server size limit.'
    : (err && err.type === 'entity.parse.failed'
        ? 'Invalid JSON request payload.'
        : (err && err.message ? err.message : 'Internal server error'));
  if (req.path && req.path.startsWith('/api')) {
    return res.status(status).json({ ok: false, error: message });
  }
  return res.status(status).type('text/plain').send(message);
});

const httpServer = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\nLoTusX Studio is running at http://localhost:${PORT}\n`);
});
httpServer.requestTimeout = 0;
attachPack14Ws(httpServer, { PROJECTS_DIR, safeName, resolveInProject });
app.locals.syncCollabRoomFromDisk = (project, relFile, nextContent) => {
  if (typeof attachPack14Ws.syncFromDisk === 'function') {
    attachPack14Ws.syncFromDisk(project, relFile, nextContent);
  }
};

process.on('uncaughtException', (err) => {
  console.error('[server] uncaughtException:', err && err.stack ? err.stack : err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[server] unhandledRejection:', reason && reason.stack ? reason.stack : reason);
});

let shuttingDown = false;
function gracefulShutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n[server] Received ${signal}, shutting down...`);
  try { cleanupAllZipSessions(); } catch {}
  try {
    const p21 = require('./pack21-turbo-compile');
    if (typeof p21.killAllActiveProcesses === 'function') p21.killAllActiveProcesses();
  } catch (err) {
    dbg('killAllActiveProcesses failed', err);
  }
  const safety = setTimeout(() => process.exit(0), 3000);
  if (typeof safety.unref === 'function') safety.unref();
  httpServer.close(() => process.exit(0));
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
