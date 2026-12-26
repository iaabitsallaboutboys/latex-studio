'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile, spawn } = require('child_process');
const multer = require('multer');
const AdmZip = require('adm-zip');

const DEFAULT_REPO = 'iaabitsallaboutboys/latex-studio';
const PRESERVE_TOP = new Set([
  'projects', 'history', 'collab-history', '.git', 'android', '.github',
  'config.json', 'shares.json', 'custom-snippets.json', 'project-activity.json',
  '.apk_bundle_id', '.bundle_id'
]);

const ENGINE_KITS = [
  {
    id: 'core',
    name: 'Core Engine & Articles',
    desc: 'Builds native XeTeX format + article, geometry, lmodern, hyperref',
    required: true,
    tex: [
      '\\documentclass[12pt]{article}',
      '\\usepackage[margin=1in]{geometry}',
      '\\usepackage{lmodern, hyperref, graphicx, xcolor}',
      '\\begin{document}',
      '\\section{Ready} LaTeX Studio core engine is ready.',
      '\\end{document}'
    ].join('\n')
  },
  {
    id: 'beamer',
    name: 'Beamer Presentations',
    desc: 'Slide decks, Madrid theme, amsmath & amssymb equations',
    required: false,
    tex: [
      '\\documentclass{beamer}',
      '\\usetheme{Madrid}',
      '\\usepackage{amsmath, amssymb}',
      '\\title{Ready}\\author{LaTeX Studio}\\date{\\today}',
      '\\begin{document}',
      '\\begin{frame}\\titlepage\\end{frame}',
      '\\begin{frame}{Slide}\\begin{itemize}\\item $e^{i\\pi}+1=0$\\end{itemize}\\end{frame}',
      '\\end{document}'
    ].join('\n')
  },
  {
    id: 'math',
    name: 'Math Proofs & TikZ-CD',
    desc: 'amsthm, mathtools, bm, mathrsfs, tikz, tikz-cd, booktabs, enumitem',
    required: false,
    tex: [
      '\\documentclass[12pt]{article}',
      '\\usepackage{amsmath, amssymb, amsthm, mathtools, bm, mathrsfs, cancel}',
      '\\usepackage{booktabs, enumitem, array, multirow, tabularx, float, tikz, tikz-cd}',
      '\\newtheorem{theorem}{Theorem}',
      '\\begin{document}',
      '\\begin{theorem}$\\mathscr{A}=\\bm{x}$, $\\mathbb{R}\\cong\\bigoplus A_i$\\end{theorem}',
      '\\[\\begin{tikzcd}A \\arrow[r,"f"] & B\\end{tikzcd}\\]',
      '\\end{document}'
    ].join('\n')
  },
  {
    id: 'book',
    name: 'Books, PDFs & Layouts',
    desc: 'pdfpages, textpos, tcolorbox, listings, caption, subcaption, natbib',
    required: false,
    tex: [
      '\\documentclass[12pt]{article}',
      '\\usepackage[margin=1in]{geometry}',
      '\\usepackage{pdfpages, listings, caption, subcaption, natbib, tcolorbox, setspace, fancyhdr}',
      '\\usepackage[absolute,overlay]{textpos}',
      '\\begin{document}',
      '\\begin{tcolorbox}Colloquium Book Ready\\end{tcolorbox}',
      '\\end{document}'
    ].join('\n')
  }
];

function isLocalhostReq(req) {
  const ip = String(req.ip || req.socket?.remoteAddress || '');
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

function normalizeManifestUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return `https://github.com/${DEFAULT_REPO}/releases/latest/download/update.json`;
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s)) {
    return `https://github.com/${s}/releases/latest/download/update.json`;
  }
  return s;
}

function readCurrentMeta(appDir) {
  let fileMeta = {};
  try {
    const p = path.join(appDir, 'bundle-meta.json');
    if (fs.existsSync(p)) fileMeta = JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {}
  return {
    appMode: process.env.STUDIO_APP_MODE || 'termux',
    versionName: fileMeta.versionName || process.env.STUDIO_VERSION_NAME || '1.0.0',
    versionCode: Number(fileMeta.versionCode || process.env.STUDIO_VERSION_CODE || 0),
    bundleId: fileMeta.bundleId || process.env.STUDIO_BUNDLE_ID || 'local-dev',
    builtAt: fileMeta.builtAt || '',
    defaultRepo: DEFAULT_REPO
  };
}

function applyBundleZipBuffer(buf, appDir) {
  const zip = new AdmZip(buf);
  const entries = zip.getEntries();
  const names = new Set(entries.map(e => e.entryName.replace(/\\/g, '/').replace(/^\/+/, '')));
  if (!names.has('server.js') || !names.has('public/index.html')) {
    throw new Error('Invalid update zip: missing server.js or public/index.html');
  }

  const rootReal = path.resolve(appDir) + path.sep;
  let updatedCount = 0;

  for (const entry of entries) {
    const rel = entry.entryName.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!rel || rel.includes('..')) continue;
    const top = rel.split('/')[0];
    if (PRESERVE_TOP.has(top)) continue;

    const target = path.resolve(appDir, rel);
    if (!target.startsWith(rootReal)) continue;

    if (entry.isDirectory) {
      fs.mkdirSync(target, { recursive: true });
    } else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, entry.getData());
      updatedCount++;
    }
  }
  return { updatedCount, meta: readCurrentMeta(appDir) };
}

function registerPack29Routes(app, opts = {}) {
  const appDir = opts.APP_DIR || __dirname;
  const uploadZip = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 80 * 1024 * 1024 }
  });

  let cachedUserCacheDir = null;
  function runProbe(args, cwd, timeout = 10000) {
    const tecBin = process.env.TECTONIC_BIN || 'tectonic';
    return new Promise((resolve) => {
      const t0 = Date.now();
      execFile(tecBin, args, { cwd, timeout, maxBuffer: 2 * 1024 * 1024 }, (err, stdout, stderr) => {
        resolve({
          ok: !err,
          ms: Date.now() - t0,
          stdout: String(stdout || '').trim(),
          stderr: String(stderr || '').trim(),
          error: err ? String(err.message || err) : ''
        });
      });
    });
  }

  async function resolveCacheDir() {
    if (cachedUserCacheDir) return cachedUserCacheDir;
    const res = await runProbe(['-X', 'show', 'user-cache-dir'], appDir, 8000);
    if (res.ok && res.stdout) {
      cachedUserCacheDir = res.stdout;
      return cachedUserCacheDir;
    }
    const fallback = path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'Tectonic');
    cachedUserCacheDir = fallback;
    return fallback;
  }

  function kitsStampPath(cacheDir) {
    return path.join(cacheDir, 'studio-kits-ready.json');
  }

  function readKitsStamp(cacheDir) {
    try {
      const p = kitsStampPath(cacheDir);
      if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8')) || {};
    } catch {}
    return {};
  }

  function writeKitsStamp(cacheDir, data) {
    try {
      fs.mkdirSync(cacheDir, { recursive: true });
      fs.writeFileSync(kitsStampPath(cacheDir), JSON.stringify(data, null, 2), 'utf8');
    } catch {}
  }

  function scanStorageStats(cacheDir) {
    let cachedFiles = 0;
    let totalBytes = 0;
    let hasFormat = false;
    const walk = (d) => {
      let entries;
      try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const full = path.join(d, e.name);
        if (e.isDirectory()) walk(full);
        else {
          cachedFiles++;
          try { totalBytes += fs.statSync(full).size; } catch {}
        }
      }
    };
    try {
      if (fs.existsSync(path.join(cacheDir, 'files'))) walk(path.join(cacheDir, 'files'));
      const fmtDir = path.join(cacheDir, 'formats');
      if (fs.existsSync(fmtDir)) {
        const fmts = fs.readdirSync(fmtDir);
        hasFormat = fmts.length > 0;
        for (const f of fmts) {
          try { totalBytes += fs.statSync(path.join(fmtDir, f)).size; } catch {}
        }
      }
    } catch {}
    return {
      cachedFiles,
      cacheSizeMb: Number((totalBytes / (1024 * 1024)).toFixed(1)),
      hasFormat
    };
  }

  // Background sequential engine kit installer state
  let setupChild = null;
  const setupState = {
    running: false,
    cancelled: false,
    queue: [],
    completed: [],
    failed: [],
    currentKitId: null,
    currentKitName: '',
    phase: '',
    downloads: 0,
    percent: 0,
    startedAt: 0,
    error: ''
  };

  async function runSetupQueue(kitIds) {
    const cacheDir = await resolveCacheDir();
    const stamp = readKitsStamp(cacheDir);
    const selected = ENGINE_KITS.filter(k => kitIds.includes(k.id));
    if (!selected.length) return;

    setupState.running = true;
    setupState.cancelled = false;
    setupState.queue = selected.map(k => k.id);
    setupState.completed = [];
    setupState.failed = [];
    setupState.downloads = 0;
    setupState.percent = 4;
    setupState.startedAt = Date.now();
    setupState.error = '';

    const tecBin = process.env.TECTONIC_BIN || 'tectonic';
    const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'ls-setup-'));

    try {
      for (let i = 0; i < selected.length; i++) {
        if (setupState.cancelled) break;
        const kit = selected[i];
        setupState.currentKitId = kit.id;
        setupState.currentKitName = kit.name;
        setupState.phase = `Preparing ${kit.name}...`;
        setupState.percent = Math.round(((i + 0.1) / selected.length) * 100);

        const kitDir = path.join(tmpBase, kit.id);
        fs.mkdirSync(kitDir, { recursive: true });
        const texPath = path.join(kitDir, 'kit.tex');
        fs.writeFileSync(texPath, kit.tex, 'utf8');

        const exitCode = await new Promise((resolve) => {
          const child = spawn(tecBin, ['--reruns', '0', 'kit.tex'], { cwd: kitDir });
          setupChild = child;
          let errTail = '';

          const handleChunk = (buf) => {
            const text = buf.toString('utf8');
            errTail = (errTail + text).slice(-1200);
            for (const raw of text.split(/\r?\n/)) {
              const line = raw.trim();
              if (!line) continue;
              if (/downloading\s+/i.test(line)) {
                setupState.downloads++;
                const m = line.match(/downloading\s+([^\s]+)/i);
                setupState.phase = m
                  ? `Downloading ${m[1]} (${setupState.downloads} files)...`
                  : `Downloading packages (${setupState.downloads} files)...`;
              } else if (/generating format/i.test(line)) {
                setupState.phase = 'Building native XeTeX format (one-time)...';
              } else if (/running tex/i.test(line)) {
                setupState.phase = `Verifying ${kit.name}...`;
              } else if (/running xdvipdfmx/i.test(line)) {
                setupState.phase = `Finalizing ${kit.name}...`;
              }
            }
          };

          if (child.stdout) child.stdout.on('data', handleChunk);
          if (child.stderr) child.stderr.on('data', handleChunk);
          child.on('error', (err) => {
            setupState.error = err.message;
            resolve(1);
          });
          child.on('close', (code) => {
            setupChild = null;
            if (code !== 0 && !setupState.cancelled) {
              const firstErr = errTail.split(/\r?\n/).find(l => /error:/i.test(l)) || errTail.slice(-220);
              setupState.error = `${kit.name}: ${firstErr.trim()}`;
            }
            resolve(code || 0);
          });
        });

        if (setupState.cancelled) break;
        if (exitCode === 0) {
          setupState.completed.push(kit.id);
          stamp[kit.id] = { readyAt: new Date().toISOString() };
          writeKitsStamp(cacheDir, stamp);
        } else {
          setupState.failed.push(kit.id);
        }
        setupState.percent = Math.round(((i + 1) / selected.length) * 100);
      }
    } finally {
      try { fs.rmSync(tmpBase, { recursive: true, force: true }); } catch {}
      setupChild = null;
      setupState.running = false;
      setupState.currentKitId = null;
      if (setupState.cancelled) {
        setupState.phase = 'Setup paused.';
      } else if (setupState.failed.length) {
        setupState.phase = 'Finished with some errors (check internet & retry).';
      } else {
        setupState.percent = 100;
        setupState.phase = 'All selected kits are ready for offline compiling!';
      }
    }
  }

  app.get('/api/studio/setup-status', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    try {
      const cacheDir = await resolveCacheDir();
      const stats = scanStorageStats(cacheDir);
      const stamp = readKitsStamp(cacheDir);
      const isTermuxWarm = (process.env.STUDIO_APP_MODE || 'termux') !== 'android' && stats.hasFormat && stats.cachedFiles > 80;

      const kits = ENGINE_KITS.map(k => ({
        id: k.id,
        name: k.name,
        desc: k.desc,
        required: k.required,
        ready: Boolean((stamp[k.id] && stats.hasFormat) || (k.id === 'core' && stats.hasFormat && stats.cachedFiles > 50) || isTermuxWarm)
      }));

      const coreReady = kits.find(k => k.id === 'core')?.ready;
      const beamerReady = kits.find(k => k.id === 'beamer')?.ready;
      const needsSetup = !stats.hasFormat || !coreReady || !beamerReady;

      res.json({
        ok: true,
        appMode: process.env.STUDIO_APP_MODE || 'termux',
        cacheDir,
        ...stats,
        needsSetup,
        kits,
        setup: { ...setupState }
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.post('/api/studio/setup-run', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    if (setupState.running) return res.json({ ok: true, alreadyRunning: true });
    const reqKits = Array.isArray(req.body?.kits) && req.body.kits.length
      ? req.body.kits.map(String)
      : ENGINE_KITS.map(k => k.id);
    // Ensure 'core' always goes first if selected
    const ordered = ENGINE_KITS.map(k => k.id).filter(id => reqKits.includes(id));
    if (!ordered.length) return res.status(400).json({ ok: false, error: 'Select at least one kit' });
    runSetupQueue(ordered).catch(err => {
      setupState.running = false;
      setupState.error = err.message;
    });
    res.json({ ok: true, started: true, kits: ordered });
  });

  app.post('/api/studio/setup-cancel', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    setupState.cancelled = true;
    if (setupChild && !setupChild.killed) {
      try { setupChild.kill('SIGTERM'); } catch {}
    }
    res.json({ ok: true });
  });

  app.get('/api/studio/diag', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    (async () => {
      const ver = await runProbe(['--version'], appDir, 8000);
      const cacheDir = await resolveCacheDir();
      const stats = scanStorageStats(cacheDir);

      let testCompile = null;
      if (req.query.test === '1') {
        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ls-diag-'));
        try {
          fs.writeFileSync(path.join(tmp, 'test.tex'), '\\documentclass{article}\\begin{document}OK\\end{document}\n');
          testCompile = await runProbe(['--only-cached', '--reruns', '0', 'test.tex'], tmp, 45000);
        } finally {
          try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
        }
      }

      res.json({
        ok: true,
        appMode: process.env.STUDIO_APP_MODE || 'termux',
        tectonicBin: process.env.TECTONIC_BIN || 'tectonic',
        tectonicVersion: ver.stdout || ver.stderr || ver.error,
        tectonicOk: ver.ok,
        cacheDir,
        cachedFiles: stats.cachedFiles,
        cacheSizeMb: stats.cacheSizeMb,
        hasFormats: stats.hasFormat,
        sslCertExists: Boolean(process.env.SSL_CERT_FILE && fs.existsSync(process.env.SSL_CERT_FILE)),
        testCompile
      });
    })().catch(err => res.status(500).json({ ok: false, error: err.message }));
  });

  app.get('/api/studio/version', (_req, res) => {
    res.json({ ok: true, ...readCurrentMeta(appDir) });
  });

  app.get('/api/studio/check-update', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    const current = readCurrentMeta(appDir);
    const feedUrl = normalizeManifestUrl(req.query.feed);
    try {
      const r = await fetch(feedUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': 'LaTeX-Studio-Updater/1.0', 'Accept': 'application/json' }
      });
      if (r.status === 404) {
        return res.json({
          ok: true,
          current,
          feedUrl,
          reachable: false,
          privateOrMissing: true,
          message: 'Online updates are not published yet. If you received an update file directly, tap Install Local Update (.zip) below.'
        });
      }
      if (!r.ok) throw new Error(`Update server responded HTTP ${r.status}`);
      const remote = await r.json();
      const remoteCode = Number(remote.versionCode || 0);
      const remoteBundleId = String(remote.bundleId || '');
      const hasUpdate = (remoteCode > current.versionCode) ||
        (remoteBundleId && current.bundleId !== 'local-dev' && remoteBundleId !== current.bundleId);

      res.json({ ok: true, reachable: true, current, feedUrl, remote, hasUpdate });
    } catch (err) {
      res.status(500).json({ ok: false, current, feedUrl, error: err.message });
    }
  });

  app.post('/api/studio/apply-update-url', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    const bundleUrl = String(req.body?.bundleUrl || '').trim();
    if (!/^https:\/\/(?:github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)\//i.test(bundleUrl)) {
      return res.status(400).json({ ok: false, error: 'Valid GitHub Release HTTPS bundleUrl required' });
    }
    try {
      const r = await fetch(bundleUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': 'LaTeX-Studio-Updater/1.0' }
      });
      if (!r.ok) throw new Error(`Download failed (HTTP ${r.status})`);
      const buf = Buffer.from(await r.arrayBuffer());
      const out = applyBundleZipBuffer(buf, appDir);
      res.json({ ok: true, ...out, needsRestart: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.post('/api/studio/apply-update-zip', uploadZip.single('bundle'), (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ ok: false, error: 'No .zip update bundle uploaded' });
    }
    try {
      const out = applyBundleZipBuffer(req.file.buffer, appDir);
      res.json({ ok: true, ...out, needsRestart: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message });
    }
  });
}

module.exports = { registerPack29Routes };
