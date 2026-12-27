'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile, spawn } = require('child_process');
const multer = require('multer');
const AdmZip = require('adm-zip');
const { ensureTmpDir, wrapMulter, atomicWriteFileSync } = require('./lib/fs-safe');

const DEFAULT_REPO = 'lotusxstudio/lotusxstudio.github.io';
const PRESERVE_TOP = new Set([
  'projects', 'templates', 'history', 'collab-history', '.git', 'android', '.github',
  'config.json', 'shares.json', 'custom-snippets.json', 'project-activity.json',
  'studio-kits-ready.json', '.apk_bundle_id', '.bundle_id'
]);

const ENGINE_KITS = [
  {
    id: 'core',
    name: 'Core Engine & Articles',
    desc: 'Native XeTeX format + article, geometry, lmodern, hyperref',
    required: true,
    tex: [
      '\\documentclass[12pt]{article}',
      '\\usepackage[margin=1in]{geometry}',
      '\\usepackage{lmodern, hyperref, graphicx, xcolor}',
      '\\begin{document}',
      '\\section{Ready} LoTusX Studio core engine is ready.',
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
      '\\title{Ready}\\author{LoTusX Studio}\\date{\\today}',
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

  let cachedCliCacheDir = null;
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

  async function getCandidateCacheDirs() {
    if (cachedCliCacheDir === null) {
      const res = await runProbe(['-X', 'show', 'user-cache-dir'], appDir, 8000);
      cachedCliCacheDir = (res.ok && res.stdout) ? res.stdout : '';
    }
    const home = process.env.HOME || os.homedir();
    const xdg = process.env.XDG_CACHE_HOME || path.join(home, '.cache');
    const raw = [
      cachedCliCacheDir,
      path.join(xdg, 'Tectonic'),
      path.join(xdg, 'tectonic'),
      path.join(home, '.cache', 'Tectonic'),
      path.join(home, '.cache', 'tectonic'),
      path.join(home, '.local', 'share', 'Tectonic')
    ].filter(Boolean);

    const uniq = [];
    const seen = new Set();
    for (const d of raw) {
      let key = d;
      try { if (fs.existsSync(d)) key = fs.realpathSync(d); } catch {}
      if (!seen.has(key)) {
        seen.add(key);
        uniq.push(d);
      }
    }
    return uniq;
  }

  // Always store persistent kit stamp inside appDir (preserved across OTA updates)
  const appStampFile = path.join(appDir, 'studio-kits-ready.json');

  function readKitsStamp(candidateDirs = []) {
    const merged = {};
    const paths = [appStampFile, ...candidateDirs.map(d => path.join(d, 'studio-kits-ready.json'))];
    for (const p of paths) {
      try {
        if (fs.existsSync(p)) {
          const d = JSON.parse(fs.readFileSync(p, 'utf8'));
          if (d && typeof d === 'object') Object.assign(merged, d);
        }
      } catch {}
    }
    return merged;
  }

  function writeKitsStamp(data) {
    try {
      atomicWriteFileSync(appStampFile, JSON.stringify(data, null, 2), 'utf8');
    } catch {}
  }

  function scanStorageStats(candidateDirs) {
    let bestDir = candidateDirs[0] || '';
    let bestFiles = 0;
    let bestBytes = 0;
    let anyFormat = false;

    for (const dir of candidateDirs) {
      if (!fs.existsSync(dir)) continue;
      let files = 0;
      let bytes = 0;
      let hasFmt = false;

      const walk = (d, depth = 0) => {
        if (depth > 5) return;
        let entries;
        try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
        for (const e of entries) {
          if (e.name === 'studio-kits-ready.json') continue;
          const full = path.join(d, e.name);
          if (e.isDirectory()) {
            if (e.name === 'formats') {
              try {
                const sub = fs.readdirSync(full);
                if (sub.length > 0) hasFmt = true;
              } catch {}
            }
            walk(full, depth + 1);
          } else {
            files++;
            if (e.name.endsWith('.fmt')) hasFmt = true;
            try { bytes += fs.statSync(full).size; } catch {}
          }
        }
      };

      walk(dir, 0);
      if (hasFmt) anyFormat = true;
      if (files > bestFiles || (hasFmt && bestFiles === 0)) {
        bestDir = dir;
        bestFiles = files;
        bestBytes = bytes;
      }
    }

    return {
      cacheDir: bestDir,
      cachedFiles: bestFiles,
      cacheSizeMb: Number((bestBytes / (1024 * 1024)).toFixed(1)),
      hasFormat: anyFormat
    };
  }

  // Sequential engine kit installer state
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
    finishedAt: 0,
    error: ''
  };

  function runTectonicKit(tecBin, kitDir, onlyCached, kitName) {
    return new Promise((resolve) => {
      const args = onlyCached ? ['--only-cached', '--reruns', '0', 'kit.tex'] : ['--reruns', '0', 'kit.tex'];
      const child = spawn(tecBin, args, { cwd: kitDir });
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
              ? `Downloading ${m[1]} (${setupState.downloads})...`
              : `Downloading packages (${setupState.downloads})...`;
          } else if (/generating format/i.test(line)) {
            setupState.phase = 'Building native XeTeX format (one-time)...';
          } else if (/running tex/i.test(line)) {
            setupState.phase = `Verifying ${kitName}...`;
          } else if (/running xdvipdfmx/i.test(line)) {
            setupState.phase = `Finalizing ${kitName}...`;
          }
        }
      };

      let settled = false;
      const done = (code, tail) => {
        if (settled) return;
        settled = true;
        if (setupChild === child) setupChild = null;
        resolve({ code, errTail: tail });
      };
      if (child.stdout) child.stdout.on('data', handleChunk);
      if (child.stderr) child.stderr.on('data', handleChunk);
      child.on('error', (err) => done(1, err.message));
      child.on('close', (code) => done(code || 0, errTail));
    });
  }

  async function runSetupQueue(kitIds, force = false) {
    const candDirs = await getCandidateCacheDirs();
    const stamp = readKitsStamp(candDirs);

    // Filter out already-ready kits unless force=true so we NEVER repeatedly re-download
    const selected = ENGINE_KITS.filter(k => kitIds.includes(k.id) && (force || !stamp[k.id]));
    if (!selected.length) {
      setupState.running = false;
      setupState.percent = 100;
      setupState.phase = 'All selected kits are already ready for offline compiling!';
      setupState.finishedAt = Date.now();
      return;
    }

    setupState.running = true;
    setupState.cancelled = false;
    setupState.queue = selected.map(k => k.id);
    setupState.completed = [];
    setupState.failed = [];
    setupState.downloads = 0;
    setupState.percent = 4;
    setupState.startedAt = Date.now();
    setupState.finishedAt = 0;
    setupState.error = '';

    const tecBin = process.env.TECTONIC_BIN || 'tectonic';
    const tmpBase = fs.mkdtempSync(path.join(ensureTmpDir(), 'ls-setup-'));

    try {
      for (let i = 0; i < selected.length; i++) {
        if (setupState.cancelled) break;
        const kit = selected[i];
        setupState.currentKitId = kit.id;
        setupState.currentKitName = kit.name;
        setupState.phase = `Checking ${kit.name}...`;
        setupState.percent = Math.round(((i + 0.15) / selected.length) * 100);

        const kitDir = path.join(tmpBase, kit.id);
        fs.mkdirSync(kitDir, { recursive: true });
        fs.writeFileSync(path.join(kitDir, 'kit.tex'), kit.tex, 'utf8');

        // 1. Try instant offline verification first (zero network!)
        let res = await runTectonicKit(tecBin, kitDir, true, kit.name);
        // 2. Only fetch from internet if a package is missing from local cache
        if (res.code !== 0 && !setupState.cancelled) {
          setupState.phase = `Downloading ${kit.name}...`;
          res = await runTectonicKit(tecBin, kitDir, false, kit.name);
        }

        if (setupState.cancelled) break;
        if (res.code === 0) {
          setupState.completed.push(kit.id);
          stamp[kit.id] = { readyAt: new Date().toISOString(), verified: true };
          writeKitsStamp(stamp);
        } else {
          setupState.failed.push(kit.id);
          const firstErr = res.errTail.split(/\r?\n/).find(l => /error:/i.test(l)) || res.errTail.slice(-220);
          setupState.error = `${kit.name}: ${firstErr.trim() || 'Failed to prepare'}`;
        }
        setupState.percent = Math.round(((i + 1) / selected.length) * 100);
      }
    } finally {
      try { fs.rmSync(tmpBase, { recursive: true, force: true }); } catch {}
      setupChild = null;
      setupState.running = false;
      setupState.currentKitId = null;
      setupState.finishedAt = Date.now();
      if (setupState.cancelled) {
        setupState.phase = 'Setup paused.';
      } else if (setupState.failed.length) {
        setupState.phase = 'Finished with some errors (check connection & retry).';
      } else {
        setupState.percent = 100;
        setupState.phase = 'All selected kits are ready for offline compiling!';
      }
    }
  }

  app.get('/api/studio/setup-status', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    try {
      const candDirs = await getCandidateCacheDirs();
      const stats = scanStorageStats(candDirs);
      const stamp = readKitsStamp(candDirs);
      const appMode = process.env.STUDIO_APP_MODE || 'termux';
      const isTermuxWarm = appMode !== 'android' && stats.hasFormat && stats.cachedFiles > 50;
      const isPrewarmedCache = stats.hasFormat && stats.cachedFiles > 120;

      const kits = ENGINE_KITS.map(k => ({
        id: k.id,
        name: k.name,
        desc: k.desc,
        required: k.required,
        ready: Boolean(
          stamp[k.id]?.verified ||
          stamp[k.id]?.readyAt ||
          (k.id === 'core' && stats.hasFormat && stats.cachedFiles > 40) ||
          (k.id === 'beamer' && isPrewarmedCache) ||
          isTermuxWarm
        )
      }));

      const coreReady = kits.find(k => k.id === 'core')?.ready;
      const beamerReady = kits.find(k => k.id === 'beamer')?.ready;
      const needsSetup = !coreReady || !beamerReady;

      res.json({
        ok: true,
        appMode,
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
    const force = Boolean(req.body?.force);
    const reqKits = Array.isArray(req.body?.kits) && req.body.kits.length
      ? req.body.kits.map(String)
      : ENGINE_KITS.map(k => k.id);
    const ordered = ENGINE_KITS.map(k => k.id).filter(id => reqKits.includes(id));
    if (!ordered.length) return res.status(400).json({ ok: false, error: 'Select at least one kit' });
    runSetupQueue(ordered, force).catch(err => {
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
      const candDirs = await getCandidateCacheDirs();
      const stats = scanStorageStats(candDirs);

      let testCompile = null;
      if (req.query.test === '1') {
        const tmp = fs.mkdtempSync(path.join(ensureTmpDir(), 'ls-diag-'));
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
        cacheDir: stats.cacheDir,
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

  async function fetchWithTimeout(url, opts = {}, timeoutMs = 15000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(url, { ...opts, signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  app.get('/api/studio/check-update', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    const current = readCurrentMeta(appDir);
    const officialUrl = normalizeManifestUrl('');
    try {
      const r = await fetchWithTimeout(officialUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': 'LoTusX-Studio-Updater/1.0', 'Accept': 'application/json' }
      }, 15000);
      if (r.status === 404) {
        return res.json({
          ok: true,
          current,
          reachable: false,
          message: 'No update release is available right now. You can also install a local .zip update under Advanced options.'
        });
      }
      if (!r.ok) throw new Error(`Update service unavailable (HTTP ${r.status})`);
      const remote = await r.json();
      const remoteCode = Number(remote.versionCode || 0);
      const remoteBundleId = String(remote.bundleId || '');
      const hasUpdate = (remoteCode > current.versionCode) ||
        (remoteBundleId && current.bundleId !== 'local-dev' && remoteBundleId !== current.bundleId);

      // Expose ONLY clean metadata (zero repo URLs or usernames)
      res.json({
        ok: true,
        reachable: true,
        current,
        hasUpdate,
        remote: {
          versionName: remote.versionName || '',
          versionCode: remoteCode,
          bundleId: remoteBundleId,
          notes: remote.notes || '',
          publishedAt: remote.publishedAt || '',
          hasBundle: Boolean(remote.bundleUrl),
          hasApk: Boolean(remote.apkUrl)
        }
      });
    } catch (err) {
      res.status(500).json({ ok: false, current, error: 'Could not reach the official update service.' });
    }
  });

  app.get('/api/studio/download-apk', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).send('Host only');
    try {
      const r = await fetchWithTimeout(normalizeManifestUrl(''), {
        redirect: 'follow',
        headers: { 'User-Agent': 'LoTusX-Studio-Updater/1.0', 'Accept': 'application/json' }
      }, 15000);
      if (!r.ok) return res.status(502).send('Update service unavailable');
      const remote = await r.json();
      const apkUrl = String(remote.apkUrl || '');
      if (!/^https:\/\/(?:github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)\//i.test(apkUrl)) {
        return res.status(404).send('APK download unavailable');
      }
      const apkRes = await fetchWithTimeout(apkUrl, { redirect: 'follow', headers: { 'User-Agent': 'LoTusX-Studio-Updater/1.0' } }, 180000);
      if (!apkRes.ok) return res.status(502).send('Could not fetch APK');
      const buf = Buffer.from(await apkRes.arrayBuffer());
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', 'attachment; filename="LoTusX-Studio-arm64.apk"');
      res.send(buf);
    } catch {
      res.status(500).send('APK download failed');
    }
  });

  app.post('/api/studio/apply-update-url', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    try {
      let bundleUrl = String(req.body?.bundleUrl || '').trim();
      if (!bundleUrl) {
        const mr = await fetchWithTimeout(normalizeManifestUrl(''), {
          redirect: 'follow',
          headers: { 'User-Agent': 'LoTusX-Studio-Updater/1.0', 'Accept': 'application/json' }
        }, 15000);
        if (!mr.ok) return res.status(502).json({ ok: false, error: 'Could not reach update service' });
        const manifest = await mr.json();
        bundleUrl = String(manifest.bundleUrl || '').trim();
      }
      if (!/^https:\/\/(?:github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)\//i.test(bundleUrl)) {
        return res.status(400).json({ ok: false, error: 'Official update package unavailable' });
      }
      const r = await fetchWithTimeout(bundleUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': 'LoTusX-Studio-Updater/1.0' }
      }, 120000);
      if (!r.ok) throw new Error(`Download failed (HTTP ${r.status})`);
      const buf = Buffer.from(await r.arrayBuffer());
      const out = applyBundleZipBuffer(buf, appDir);
      res.json({ ok: true, ...out, needsRestart: true });
    } catch (err) {
      const msg = err && err.name === 'AbortError' ? 'Update download timed out.' : err.message;
      res.status(500).json({ ok: false, error: msg });
    }
  });

  app.post('/api/studio/apply-update-zip', wrapMulter(uploadZip.single('bundle')), (req, res) => {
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
