const fs = require('fs');
const os = require('os');
const path = require('path');
const multer = require('multer');

const BUILD_JUNK_RE = /\.(aux|bbl|blg|toc|out|nav|snm|vrb|lof|lot|fls|fdb_latexmk|log|bcf|run\.xml|synctex\.gz|xdv|idx|ilg|ind|glo|gls|acn|acr|alg)$/i;
const ASSET_DIR_RE = /^(?:fig|figs|figure|figures|img|imgs|image|images|assets|media|bib|bibliography|styles|style|cls|sty|fonts|font|data|tables|diagrams|tikz|chapters|sections|frontmatter|backmatter|appendices|appendix|parts|src|tex|include|includes)$/i;

function isLocalhostReq(req) {
  const ip = String(req.ip || req.socket?.remoteAddress || '');
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

function isHiddenOrSystem(seg) {
  return !seg || seg.startsWith('.') || seg === '__MACOSX' || seg === 'node_modules' || seg === 'Thumbs.db' || seg === 'desktop.ini';
}

function cleanProjectName(raw, safeName) {
  const cleaned = safeName(String(raw || 'Imported_Project').trim())
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'Imported_Project';
}

function moveTempFileSafe(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    fs.renameSync(src, dest);
  } catch (err) {
    if (err && err.code === 'EXDEV') {
      fs.copyFileSync(src, dest);
      fs.unlinkSync(src);
    } else {
      throw err;
    }
  }
}

// =========================================================================
// SMART MULTI-PROJECT DETECTOR FOR LOCAL DISK PATHS (Zero-Upload Copy)
// =========================================================================
function collectFilesInDir(dirPath, skipJunk, relPrefix = '') {
  const out = [];
  let entries;
  try { entries = fs.readdirSync(dirPath, { withFileTypes: true }); }
  catch { return out; }

  for (const e of entries) {
    if (isHiddenOrSystem(e.name)) continue;
    const full = path.join(dirPath, e.name);
    const rel = relPrefix ? `${relPrefix}/${e.name}` : e.name;
    if (e.isDirectory()) {
      out.push(...collectFilesInDir(full, skipJunk, rel));
    } else if (e.isFile()) {
      if (skipJunk && BUILD_JUNK_RE.test(e.name)) continue;
      let size = 0;
      try { size = fs.statSync(full).size; } catch {}
      out.push({ rel, full, size });
    }
  }
  return out;
}

function dirHasTex(dirPath, depth = 0) {
  if (depth > 4) return false;
  let entries;
  try { entries = fs.readdirSync(dirPath, { withFileTypes: true }); }
  catch { return false; }
  for (const e of entries) {
    if (isHiddenOrSystem(e.name)) continue;
    if (e.isFile() && e.name.toLowerCase().endsWith('.tex')) return true;
    if (e.isDirectory() && dirHasTex(path.join(dirPath, e.name), depth + 1)) return true;
  }
  return false;
}

function detectLocalProjects(rootDir, skipJunk = true) {
  const projects = [];

  function walk(dirPath, depth = 0) {
    if (depth > 5) return;
    let entries;
    try { entries = fs.readdirSync(dirPath, { withFileTypes: true }); }
    catch { return; }

    const directFiles = entries.filter(e => e.isFile() && !isHiddenOrSystem(e.name));
    const subDirs = entries.filter(e => e.isDirectory() && !isHiddenOrSystem(e.name));
    const hasDirectTex = directFiles.some(f => f.name.toLowerCase().endsWith('.tex'));

    // 1. Direct .tex files here -> this folder IS a project root!
    if (hasDirectTex) {
      const files = collectFilesInDir(dirPath, skipJunk);
      if (files.length) {
        const texList = files.filter(f => f.rel.toLowerCase().endsWith('.tex')).map(f => f.rel);
        const mainTex = texList.find(f => /(?:^|\/)(?:main|thesis|index)\.tex$/i.test(f)) || texList[0] || '';
        projects.push({
          name: path.basename(dirPath),
          sourceDir: dirPath,
          fileCount: files.length,
          totalBytes: files.reduce((a, b) => a + b.size, 0),
          mainTex
        });
      }
      return;
    }

    // 2. No direct .tex files -> inspect subdirectories
    const texSubDirs = subDirs.filter(d => dirHasTex(path.join(dirPath, d.name)));

    // Multiple subdirectories have .tex -> this is a container folder of multiple projects!
    if (texSubDirs.length >= 2) {
      for (const d of subDirs) {
        const subFull = path.join(dirPath, d.name);
        if (dirHasTex(subFull)) {
          walk(subFull, depth + 1);
        } else {
          // Include non-empty sibling project folders (e.g. a draft with .bib/.md)
          const files = collectFilesInDir(subFull, skipJunk);
          if (files.length && !ASSET_DIR_RE.test(d.name)) {
            projects.push({
              name: d.name,
              sourceDir: subFull,
              fileCount: files.length,
              totalBytes: files.reduce((a, b) => a + b.size, 0),
              mainTex: ''
            });
          }
        }
      }
      return;
    }

    // Single wrapper folder (e.g. Prism_Export/projects/...) -> unwrap
    if (texSubDirs.length === 1 && subDirs.length === 1 && directFiles.length === 0) {
      walk(path.join(dirPath, texSubDirs[0].name), depth + 1);
      return;
    }

    // Single .tex subdir alongside asset dirs (e.g. Project/src/main.tex + Project/figures/) -> treat parent as 1 project
    if (texSubDirs.length === 1 && subDirs.every(d => d === texSubDirs[0] || ASSET_DIR_RE.test(d.name))) {
      const files = collectFilesInDir(dirPath, skipJunk);
      if (files.length) {
        const texList = files.filter(f => f.rel.toLowerCase().endsWith('.tex')).map(f => f.rel);
        projects.push({
          name: path.basename(dirPath),
          sourceDir: dirPath,
          fileCount: files.length,
          totalBytes: files.reduce((a, b) => a + b.size, 0),
          mainTex: texList[0] || ''
        });
      }
      return;
    }

    // Recurse into remaining subdirectories
    for (const d of subDirs) walk(path.join(dirPath, d.name), depth + 1);
  }

  walk(rootDir, 0);
  return projects.sort((a, b) => a.name.localeCompare(b.name));
}

function getAccessibleStorageRoots() {
  const candidates = [
    { label: 'Downloads', dir: path.join(os.homedir(), 'storage', 'downloads') },
    { label: 'Downloads (/sdcard)', dir: '/sdcard/Download' },
    { label: 'Documents', dir: path.join(os.homedir(), 'storage', 'shared', 'Documents') },
    { label: 'Internal Storage', dir: path.join(os.homedir(), 'storage', 'shared') },
    { label: 'Termux Home', dir: os.homedir() }
  ];
  const seenReal = new Set();
  const avail = [];
  for (const c of candidates) {
    try {
      if (!fs.existsSync(c.dir) || !fs.statSync(c.dir).isDirectory()) continue;
      fs.readdirSync(c.dir); // confirm read permission
      const real = fs.realpathSync(c.dir);
      if (seenReal.has(real)) continue;
      seenReal.add(real);
      avail.push({ label: c.label, dir: c.dir });
    } catch {}
  }
  return avail;
}

module.exports = function registerPack22Routes(app, { PROJECTS_DIR, safeName, resolveInProject }) {
  const { ensureTmpDir, wrapMulter } = require('./lib/fs-safe');
  const uploadMulter = multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => cb(null, ensureTmpDir()),
      filename: (req, file, cb) => cb(null, `ls_bi_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`)
    }),
    limits: {
      files: 80,
      fileSize: 250 * 1024 * 1024,
      fieldSize: 10 * 1024 * 1024
    }
  });

  // 1. Prepare target project folders (resolves Rename / Skip / Overwrite ONCE per project)
  app.post('/api/bulk-import/prepare', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    const body = req.body || {};
    const itemsInput = Array.isArray(body.items) && body.items.length
      ? body.items.map((it, idx) => ({ key: String(it?.id ?? idx), orig: String(it?.name || '').trim() }))
      : (Array.isArray(body.projectNames) ? body.projectNames.map((n) => ({ key: String(n || '').trim(), orig: String(n || '').trim() })) : []);
    const mode = ['rename', 'skip', 'overwrite'].includes(body.collisionMode) ? body.collisionMode : 'rename';

    const plan = {};
    const planList = [];
    const reserved = new Set();

    for (const entry of itemsInput) {
      const { key, orig } = entry;
      if (!orig) continue;
      const base = cleanProjectName(orig, safeName);
      let target = base;
      const existsOnDisk = fs.existsSync(path.join(PROJECTS_DIR, target));

      if (existsOnDisk || reserved.has(target)) {
        if (mode === 'skip' && existsOnDisk && !reserved.has(target)) {
          const rec = { key, orig, action: 'skip', targetName: target };
          plan[key] = rec;
          planList.push(rec);
          continue;
        }
        if (mode === 'overwrite' && !reserved.has(target)) {
          const full = path.join(PROJECTS_DIR, target);
          if (fs.existsSync(full)) {
            if (typeof app.locals.createProjectSnapshot === 'function') {
              try { app.locals.createProjectSnapshot(target, 'Before bulk import overwrite', 'safety', true); } catch {}
            }
            fs.rmSync(full, { recursive: true, force: true });
          }
        } else {
          let n = 2;
          while (fs.existsSync(path.join(PROJECTS_DIR, `${base}_${n}`)) || reserved.has(`${base}_${n}`)) n++;
          target = `${base}_${n}`;
        }
      }

      reserved.add(target);
      fs.mkdirSync(path.join(PROJECTS_DIR, target), { recursive: true });
      const rec = { key, orig, action: 'create', targetName: target };
      plan[key] = rec;
      planList.push(rec);
    }

    res.json({ ok: true, plan, planList });
  });

  // 2. Receive one streamed chunk of files for a prepared project
  app.post('/api/bulk-import/upload-chunk', wrapMulter(uploadMulter.array('files', 80)), (req, res) => {
    if (!isLocalhostReq(req)) {
      for (const f of req.files || []) fs.unlink(f.path, () => {});
      return res.status(403).json({ error: 'Host only' });
    }

    const uploaded = req.files || [];
    try {
      const body = req.body || {};
      const targetName = cleanProjectName(body.projectName, safeName);
      const projDir = path.join(PROJECTS_DIR, targetName);
      if (!fs.existsSync(projDir)) fs.mkdirSync(projDir, { recursive: true });

      let relPaths = [];
      try { relPaths = JSON.parse(body.relPaths || '[]'); } catch {}

      let written = 0;
      for (let i = 0; i < uploaded.length; i++) {
        const f = uploaded[i];
        const rawRel = String(relPaths[i] || f.originalname || '').replace(/\\/g, '/').replace(/^\/+/, '');
        const segs = rawRel.split('/').filter(Boolean);
        if (!segs.length || segs.some(s => s === '..' || s === '.' || isHiddenOrSystem(s))) continue;

        const cleanRel = segs.join('/');
        const dest = resolveInProject(targetName, cleanRel);
        if (!dest) continue;

        moveTempFileSafe(f.path, dest);
        f._moved = true;
        written++;
      }

      res.json({ ok: true, targetName, written });
    } catch (err) {
      res.status(500).json({ ok: false, error: 'Chunk import failed: ' + err.message });
    } finally {
      for (const f of uploaded) {
        if (!f._moved) fs.unlink(f.path, () => {});
      }
    }
  });

  // 3. Bonus: Direct Local Storage Discovery & Zero-Upload Copy (for massive Termux/Downloads folders)
  app.get('/api/bulk-import/local-roots', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    const roots = getAccessibleStorageRoots();
    const quickFolders = [];
    for (const r of roots.slice(0, 2)) {
      try {
        for (const e of fs.readdirSync(r.dir, { withFileTypes: true })) {
          if (e.isDirectory() && !isHiddenOrSystem(e.name)) {
            quickFolders.push({ name: e.name, parentLabel: r.label, fullPath: path.join(r.dir, e.name) });
          }
        }
      } catch {}
    }
    res.json({ roots, quickFolders: quickFolders.slice(0, 40) });
  });

  app.post('/api/bulk-import/scan-local', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    const body = req.body || {};
    let dirPath = String(body.folderPath || '').trim();
    if (!dirPath) return res.status(400).json({ error: 'Enter a folder path to scan.' });
    if (dirPath.startsWith('~/')) dirPath = path.join(os.homedir(), dirPath.slice(2));
    if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
      return res.status(404).json({ error: `Folder not found: ${dirPath}` });
    }
    const skipJunk = body.skipJunk !== false;
    const projects = detectLocalProjects(dirPath, skipJunk);
    res.json({ ok: true, folderPath: dirPath, projects });
  });

  app.post('/api/bulk-import/copy-local', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    const body = req.body || {};
    const items = Array.isArray(body.projects) ? body.projects : [];
    const mode = ['rename', 'skip', 'overwrite'].includes(body.collisionMode) ? body.collisionMode : 'rename';
    const skipJunk = body.skipJunk !== false;
    if (!items.length) return res.status(400).json({ error: 'Select at least one project to import.' });

    try {
      const imported = [];
      const skipped = [];
      let totalFiles = 0;

      for (const it of items) {
        const srcDir = String(it?.sourceDir || '').trim();
        if (!srcDir || !fs.existsSync(srcDir) || !fs.statSync(srcDir).isDirectory()) continue;

        const base = cleanProjectName(it.name || path.basename(srcDir), safeName);
        let target = base;
        const exists = fs.existsSync(path.join(PROJECTS_DIR, target));
        if (exists) {
          if (mode === 'skip') { skipped.push(target); continue; }
          if (mode === 'overwrite') {
            if (typeof app.locals.createProjectSnapshot === 'function') {
              try { app.locals.createProjectSnapshot(target, 'Before local import overwrite', 'safety', true); } catch {}
            }
            fs.rmSync(path.join(PROJECTS_DIR, target), { recursive: true, force: true });
          } else {
            let n = 2;
            while (fs.existsSync(path.join(PROJECTS_DIR, `${base}_${n}`))) n++;
            target = `${base}_${n}`;
          }
        }

        const files = collectFilesInDir(srcDir, skipJunk);
        fs.mkdirSync(path.join(PROJECTS_DIR, target), { recursive: true });
        for (const f of files) {
          const dest = resolveInProject(target, f.rel);
          if (!dest) continue;
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.copyFileSync(f.full, dest);
          totalFiles++;
        }
        imported.push(target);
      }

      res.json({ ok: true, imported, skipped, totalFiles });
    } catch (err) {
      res.status(500).json({ ok: false, error: 'Local import failed: ' + err.message });
    }
  });
};
