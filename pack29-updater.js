'use strict';

const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AdmZip = require('adm-zip');

const DEFAULT_REPO = 'iaabitsallaboutboys/latex-studio';
const PRESERVE_TOP = new Set([
  'projects', 'history', 'collab-history', '.git', 'android', '.github',
  'config.json', 'shares.json', 'custom-snippets.json', 'project-activity.json',
  '.apk_bundle_id', '.bundle_id'
]);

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
          message: 'No public release found at this URL (if your GitHub repo is Private, either make it Public or use "Install from .zip" below).'
        });
      }
      if (!r.ok) throw new Error(`Update server responded HTTP ${r.status}`);
      const remote = await r.json();
      const remoteCode = Number(remote.versionCode || 0);
      const remoteBundleId = String(remote.bundleId || '');
      const hasUpdate = (remoteCode > current.versionCode) ||
        (remoteBundleId && current.bundleId !== 'local-dev' && remoteBundleId !== current.bundleId);

      res.json({
        ok: true,
        reachable: true,
        current,
        feedUrl,
        remote,
        hasUpdate
      });
    } catch (err) {
      res.status(500).json({ ok: false, current, feedUrl, error: err.message });
    }
  });

  app.post('/api/studio/apply-update-url', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    const bundleUrl = String(req.body?.bundleUrl || '').trim();
    if (!/^https:\/\/(?:github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)\//i.test(bundleUrl)) {
      return res.status(400).json({ ok: false, error: 'Valid HTTPS bundleUrl required' });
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
