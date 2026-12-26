'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AdmZip = require('adm-zip');
const { ensureTmpDir, atomicWriteFileSync, safeNameStrict, wrapMulter } = require('./fs-safe');

const BUILD_JUNK_RE = /\.(aux|bbl|blg|toc|out|nav|snm|vrb|lof|lot|fls|fdb_latexmk|log|bcf|run\.xml|synctex\.gz|xdv|idx|ilg|ind|glo|gls|acn|acr|alg)$/i;
const ASSET_DIR_RE = /^(?:fig|figs|figure|figures|img|imgs|image|images|assets|media|bib|bibliography|styles|style|cls|sty|fonts|font|data|tables|diagrams|tikz|chapters|sections|frontmatter|backmatter|appendices|appendix|parts|src|tex|include|includes)$/i;
const MAX_ZIP_BYTES = 1024 * 1024 * 1024; // 1 GB — supports large workspace backups with PDFs/images
const SESSION_TTL_MS = 25 * 60 * 1000;

function isLocalhostReq(req) {
  const ip = String(req.ip || req.socket?.remoteAddress || '');
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

function isSystemJunkSegment(seg) {
  if (!seg) return true;
  if (seg === '__MACOSX' || seg === '.DS_Store' || seg === 'Thumbs.db' || seg === 'desktop.ini' || seg === 'node_modules') return true;
  if (seg.startsWith('._')) return true;
  if (seg === '.draft_bg_cache' || seg === '.tikz_sandbox' || seg === '.git') return true;
  if (seg.startsWith('_turbo_')) return true;
  return false;
}

function isHiddenNonMetaSegment(seg) {
  if (!seg) return true;
  if (seg === '.latex-studio.json') return false; // Preserve Pack 9 manual root setting!
  return seg.startsWith('.');
}

function normalizeEntryPath(raw) {
  return String(raw || '').replace(/\\/g, '/').replace(/^\/+/, '').replace(/\/+$/, '');
}

function cleanProjectName(raw, fallback = 'Imported_Project') {
  const base = safeNameStrict(String(raw || '').replace(/\.zip$/i, '').trim())
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '');
  return base || fallback;
}

function safeJoinUnder(baseDir, relPath) {
  const clean = normalizeEntryPath(relPath);
  if (!clean) return null;
  const segs = clean.split('/');
  if (segs.some(s => !s || s === '.' || s === '..')) return null;
  const root = path.resolve(baseDir);
  const full = path.resolve(root, clean);
  if (!full.startsWith(root + path.sep)) return null;
  return full;
}

function detectMainTexFromRelList(relPaths) {
  const texList = relPaths.filter(f => f.toLowerCase().endsWith('.tex'));
  if (!texList.length) return '';
  const rootTex = texList.filter(f => !f.includes('/'));
  const preferred = rootTex.find(f => /^(?:main|thesis|manuscript|paper|index|document|root)\.tex$/i.test(f));
  if (preferred) return preferred;
  const nestedPref = texList.find(f => /(?:^|\/)(?:main|thesis|index)\.tex$/i.test(f));
  return nestedPref || rootTex[0] || texList[0] || '';
}

function getEntryUncompressedSize(entry) {
  try {
    if (entry && entry.header && typeof entry.header.size === 'number' && entry.header.size >= 0) {
      return entry.header.size;
    }
  } catch {}
  return 0;
}

/**
 * Inspect any ZIP archive and classify it as:
 * - 'workspace-backup': LoTusX / LaTeX Studio backup (projects/, templates/, history/, custom-snippets.json, backup-manifest.json)
 * - 'multi-project': Archive containing 2+ LaTeX project folders
 * - 'single-project': Single LaTeX project (Overleaf, Prism, or single export)
 */
function analyzeZipFile(zipPath, originalFilename, PROJECTS_DIR, skipJunk = true) {
  let zip;
  try {
    zip = new AdmZip(zipPath);
  } catch (err) {
    throw new Error('This file is not a valid or complete .zip archive (' + (err.message || 'corrupted header') + ').');
  }

  const rawEntries = zip.getEntries().filter(e => !e.isDirectory);
  const validEntries = [];
  let skippedJunkCount = 0;

  for (const entry of rawEntries) {
    const norm = normalizeEntryPath(entry.entryName);
    if (!norm) continue;
    const segs = norm.split('/');
    if (segs.some(s => s === '..' || s === '.' || isSystemJunkSegment(s))) {
      skippedJunkCount++;
      continue;
    }
    const base = segs[segs.length - 1];
    if (skipJunk && BUILD_JUNK_RE.test(base)) {
      skippedJunkCount++;
      continue;
    }
    validEntries.push({
      entry,
      norm,
      segs,
      size: getEntryUncompressedSize(entry)
    });
  }

  if (!validEntries.length) {
    throw new Error('This .zip archive does not contain any usable project files.');
  }

  // Unwrap a single outer wrapper directory if ALL valid entries share one
  // (e.g. "LaTeX_Studio_Backup_2026-12-26/projects/..." or "MyProject/main.tex")
  let outerWrapper = '';
  let entries = validEntries;
  if (entries.every(x => x.segs.length >= 2)) {
    const firstTop = entries[0].segs[0];
    if (entries.every(x => x.segs[0] === firstTop)) {
      // Keep track of wrapper name in case it's a single project!
      outerWrapper = firstTop;
      entries = entries.map(x => ({
        ...x,
        rel: x.segs.slice(1).join('/'),
        relSegs: x.segs.slice(1)
      }));
    }
  }
  if (!outerWrapper) {
    entries = entries.map(x => ({ ...x, rel: x.norm, relSegs: x.segs }));
  }

  const existingProjects = new Set();
  try {
    if (fs.existsSync(PROJECTS_DIR)) {
      for (const d of fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })) {
        if (d.isDirectory() && !d.name.startsWith('.')) existingProjects.add(d.name);
      }
    }
  } catch {}

  const hasManifest = entries.some(x => x.rel === 'backup-manifest.json');
  const hasProjectsDir = entries.some(x => x.rel.startsWith('projects/') && x.relSegs.length >= 3);
  const hasTemplatesDir = entries.some(x => x.rel.startsWith('templates/'));
  const hasSnippetsFile = entries.some(x => x.rel === 'custom-snippets.json');
  const hasHistoryDir = entries.some(x => x.rel.startsWith('history/') && x.relSegs.length >= 3);

  // -----------------------------------------------------------------------
  // CASE 1: WORKSPACE BACKUP ARCHIVE (projects/, templates/, history/, snippets)
  // -----------------------------------------------------------------------
  if (hasManifest || (hasProjectsDir && (hasTemplatesDir || hasSnippetsFile || hasHistoryDir || entries.every(x => /^(?:projects|templates|history)\/|^backup-manifest\.json$|^custom-snippets\.json$/.test(x.rel))))) {
    let manifest = null;
    const manifestItem = entries.find(x => x.rel === 'backup-manifest.json');
    if (manifestItem) {
      try { manifest = JSON.parse(manifestItem.entry.getData().toString('utf8')); } catch {}
    }

    const projMap = new Map();
    const templateEntries = [];
    const templateFolders = new Set();
    const historyByProj = new Map();
    let snippetsEntry = null;
    let snippetsCount = 0;
    let templateJsonCount = 0;

    for (const item of entries) {
      if (item.rel.startsWith('projects/') && item.relSegs.length >= 3) {
        const projName = item.relSegs[1];
        const innerRel = item.relSegs.slice(2).join('/');
        if (!projName || !innerRel || item.relSegs.slice(2).some(isHiddenNonMetaSegment)) continue;
        if (!projMap.has(projName)) projMap.set(projName, []);
        projMap.get(projName).push({ entryName: item.entry.entryName, rel: innerRel, size: item.size });
      } else if (item.rel.startsWith('templates/') && item.relSegs.length >= 2) {
        const tplRel = item.relSegs.slice(1).join('/');
        templateEntries.push({ entryName: item.entry.entryName, rel: tplRel, size: item.size });
        if (item.relSegs[1]) templateFolders.add(item.relSegs[1]);
        if (tplRel.endsWith('/template.json')) templateJsonCount++;
      } else if (item.rel.startsWith('history/') && item.relSegs.length >= 3) {
        const hProj = item.relSegs[1];
        const hRel = item.relSegs.slice(2).join('/');
        if (!historyByProj.has(hProj)) historyByProj.set(hProj, []);
        historyByProj.get(hProj).push({ entryName: item.entry.entryName, rel: hRel, size: item.size });
      } else if (item.rel === 'custom-snippets.json') {
        snippetsEntry = item.entry.entryName;
        try {
          const arr = JSON.parse(item.entry.getData().toString('utf8'));
          if (Array.isArray(arr)) snippetsCount = arr.length;
        } catch {}
      }
    }
    const templatesCount = templateJsonCount || templateFolders.size;

    const projects = [];
    let idx = 0;
    for (const [origName, files] of [...projMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const cleanName = cleanProjectName(origName);
      const relList = files.map(f => f.rel);
      projects.push({
        id: `p_${idx++}`,
        origName,
        name: cleanName,
        fileCount: files.length,
        totalBytes: files.reduce((s, f) => s + f.size, 0),
        mainTex: detectMainTexFromRelList(relList),
        existsLocally: existingProjects.has(cleanName),
        hasHistory: historyByProj.has(origName) || historyByProj.has(cleanName),
        files
      });
    }

    return {
      kind: 'workspace-backup',
      archiveName: originalFilename || 'backup.zip',
      manifest: manifest ? {
        app: manifest.app || 'LoTusX Studio',
        createdAt: manifest.createdAt || null
      } : null,
      skippedJunkCount,
      projects,
      extras: {
        templatesCount,
        templateEntries,
        snippetsCount,
        snippetsEntry,
        historyProjectCount: historyByProj.size,
        historyByProj: Object.fromEntries(historyByProj.entries())
      }
    };
  }

  // -----------------------------------------------------------------------
  // CASE 2 / 3: DETECT SINGLE vs MULTI-PROJECT ARCHIVE (Tree Walk)
  // -----------------------------------------------------------------------
  const root = { name: '', dirs: new Map(), files: [] };
  const ensureDir = (segs) => {
    let cur = root;
    for (const s of segs) {
      if (!cur.dirs.has(s)) cur.dirs.set(s, { name: s, dirs: new Map(), files: [] });
      cur = cur.dirs.get(s);
    }
    return cur;
  };

  for (const item of entries) {
    if (item.relSegs.some(isHiddenNonMetaSegment)) continue;
    const dirNode = ensureDir(item.relSegs.slice(0, -1));
    dirNode.files.push({
      name: item.relSegs[item.relSegs.length - 1],
      entryName: item.entry.entryName,
      size: item.size
    });
  }

  const collectNode = (node, prefix = '') => {
    let out = [];
    for (const f of node.files) {
      out.push({ entryName: f.entryName, rel: prefix ? `${prefix}/${f.name}` : f.name, size: f.size });
    }
    for (const [dn, child] of node.dirs.entries()) {
      out = out.concat(collectNode(child, prefix ? `${prefix}/${dn}` : dn));
    }
    return out;
  };

  const nodeHasTex = (node) => {
    if (node.files.some(f => f.name.toLowerCase().endsWith('.tex'))) return true;
    for (const child of node.dirs.values()) if (nodeHasTex(child)) return true;
    return false;
  };

  const detected = [];
  const usedNames = new Map();
  const pushNode = (rawName, node) => {
    const files = collectNode(node);
    if (!files.length) return;
    let clean = cleanProjectName(rawName, cleanProjectName(originalFilename, 'Imported_Project'));
    const count = (usedNames.get(clean) || 0) + 1;
    usedNames.set(clean, count);
    const displayName = count > 1 ? `${clean}_${count}` : clean;
    const relList = files.map(f => f.rel);
    detected.push({
      id: `p_${detected.length}`,
      origName: rawName || displayName,
      name: displayName,
      fileCount: files.length,
      totalBytes: files.reduce((s, f) => s + f.size, 0),
      mainTex: detectMainTexFromRelList(relList),
      existsLocally: existingProjects.has(displayName),
      hasHistory: false,
      files
    });
  };

  const fallbackSingleName = cleanProjectName(
    outerWrapper && !/^(?:archive|export|backup|projects|files|download|downloads)$/i.test(outerWrapper)
      ? outerWrapper
      : originalFilename,
    'Imported_Project'
  );

  function walkTree(node, nameHint) {
    const hasDirectTex = node.files.some(f => f.name.toLowerCase().endsWith('.tex'));
    const childEntries = [...node.dirs.entries()];

    if (hasDirectTex) {
      pushNode(nameHint || fallbackSingleName, node);
      return;
    }

    const texChildren = childEntries.filter(([, c]) => nodeHasTex(c));

    if (texChildren.length >= 2) {
      for (const [dn, child] of childEntries) {
        if (nodeHasTex(child)) {
          walkTree(child, dn);
        } else if (!ASSET_DIR_RE.test(dn)) {
          const files = collectNode(child);
          if (files.length) pushNode(dn, child);
        }
      }
      return;
    }

    if (texChildren.length === 1 && childEntries.length === 1 && node.files.length === 0) {
      walkTree(texChildren[0][1], texChildren[0][0]);
      return;
    }

    if (texChildren.length === 1 && childEntries.every(([dn, c]) => c === texChildren[0][1] || ASSET_DIR_RE.test(dn))) {
      pushNode(nameHint || fallbackSingleName, node);
      return;
    }

    for (const [dn, child] of childEntries) walkTree(child, dn);
  }

  walkTree(root, fallbackSingleName);

  // Fallback if archive contains files with no .tex at all (e.g. image/bib pack)
  if (!detected.length) {
    const allFiles = collectNode(root);
    if (allFiles.length) {
      pushNode(fallbackSingleName, root);
    }
  }

  detected.sort((a, b) => a.name.localeCompare(b.name));

  return {
    kind: detected.length > 1 ? 'multi-project' : 'single-project',
    archiveName: originalFilename || 'archive.zip',
    manifest: null,
    skippedJunkCount,
    projects: detected,
    extras: {
      templatesCount: 0,
      templateEntries: [],
      snippetsCount: 0,
      snippetsEntry: null,
      historyProjectCount: 0,
      historyByProj: {}
    }
  };
}

/**
 * Commit selected projects and optional workspace extras (templates, snippets, history) from a scanned ZIP.
 */
function commitZipScan(scan, zipPath, opts, deps) {
  const { PROJECTS_DIR, TEMPLATES_DIR, HISTORY_DIR, SNIPPETS_FILE, createSafetySnapshot } = deps;
  const zip = new AdmZip(zipPath);
  const entryMap = new Map(zip.getEntries().map(e => [e.entryName, e]));

  const collisionMode = ['rename', 'skip', 'overwrite'].includes(opts.collisionMode) ? opts.collisionMode : 'rename';
  const intoProject = opts.intoProject ? safeNameStrict(opts.intoProject) : '';
  const includeTemplates = Boolean(opts.includeTemplates);
  const includeSnippets = Boolean(opts.includeSnippets);
  const includeHistory = Boolean(opts.includeHistory);

  // Build selected project map
  let selectedList = [];
  if (Array.isArray(opts.selectedProjects) && opts.selectedProjects.length) {
    const byId = new Map(scan.projects.map(p => [p.id, p]));
    for (const sel of opts.selectedProjects) {
      const id = typeof sel === 'string' ? sel : sel?.id;
      const proj = byId.get(id);
      if (!proj) continue;
      const customName = (typeof sel === 'object' && sel && sel.targetName) ? cleanProjectName(sel.targetName, proj.name) : proj.name;
      selectedList.push({ proj, desiredName: customName });
    }
  } else if (opts.selectAll !== false) {
    selectedList = scan.projects.map(p => ({ proj: p, desiredName: p.name }));
  }

  const imported = [];
  const skipped = [];
  let totalFiles = 0;
  let templatesRestored = 0;
  let snippetsMerged = 0;
  let historyRestored = 0;

  // Special mode: import single project files directly into an existing open project
  if (intoProject && selectedList.length === 1) {
    const targetDir = path.join(PROJECTS_DIR, intoProject);
    if (!fs.existsSync(targetDir)) throw new Error(`Target project "${intoProject}" not found.`);
    if (typeof createSafetySnapshot === 'function') {
      try { createSafetySnapshot(intoProject, `Before ZIP import (${scan.archiveName})`, 'safety', true); } catch {}
    }
    const { proj } = selectedList[0];
    for (const f of proj.files) {
      const entry = entryMap.get(f.entryName);
      if (!entry) continue;
      const dest = safeJoinUnder(targetDir, f.rel);
      if (!dest) continue;
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, entry.getData());
      totalFiles++;
    }
    imported.push({ name: intoProject, origName: proj.origName, mainTex: proj.mainTex, fileCount: totalFiles, mergedInto: true });
  } else {
    const reserved = new Set();
    const renamedMap = new Map(); // origName -> finalName (for matching history/)

    for (const { proj, desiredName } of selectedList) {
      const base = cleanProjectName(desiredName || proj.name);
      let target = base;
      const existsOnDisk = fs.existsSync(path.join(PROJECTS_DIR, target));

      if (existsOnDisk || reserved.has(target)) {
        if (collisionMode === 'skip' && existsOnDisk && !reserved.has(target)) {
          skipped.push(target);
          continue;
        }
        if (collisionMode === 'overwrite' && !reserved.has(target)) {
          const full = path.join(PROJECTS_DIR, target);
          if (fs.existsSync(full)) {
            if (typeof createSafetySnapshot === 'function') {
              try { createSafetySnapshot(target, `Before overwrite by ZIP import`, 'safety', true); } catch {}
            }
            fs.rmSync(full, { recursive: true, force: true });
          }
        } else {
          const suffixBase = scan.kind === 'workspace-backup' ? `${base}_restored` : `${base}_2`;
          if (!fs.existsSync(path.join(PROJECTS_DIR, suffixBase)) && !reserved.has(suffixBase)) {
            target = suffixBase;
          } else {
            let n = 2;
            const stem = scan.kind === 'workspace-backup' ? `${base}_restored` : base;
            while (fs.existsSync(path.join(PROJECTS_DIR, `${stem}_${n}`)) || reserved.has(`${stem}_${n}`)) n++;
            target = `${stem}_${n}`;
          }
        }
      }

      reserved.add(target);
      renamedMap.set(proj.origName, target);
      renamedMap.set(proj.name, target);

      const projDir = path.join(PROJECTS_DIR, target);
      fs.mkdirSync(projDir, { recursive: true });

      let count = 0;
      for (const f of proj.files) {
        const entry = entryMap.get(f.entryName);
        if (!entry) continue;
        const dest = safeJoinUnder(projDir, f.rel);
        if (!dest) continue;
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, entry.getData());
        count++;
        totalFiles++;
      }

      imported.push({
        name: target,
        origName: proj.origName,
        mainTex: proj.mainTex || 'main.tex',
        fileCount: count
      });
    }

    // Optional: Restore version history for imported projects
    if (includeHistory && HISTORY_DIR && scan.extras && scan.extras.historyByProj) {
      for (const [hProj, hFiles] of Object.entries(scan.extras.historyByProj)) {
        const finalProj = renamedMap.get(hProj) || renamedMap.get(cleanProjectName(hProj));
        if (!finalProj) continue;
        const hDestBase = path.join(HISTORY_DIR, safeNameStrict(finalProj));
        if (!safeNameStrict(finalProj)) continue;
        for (const hf of hFiles) {
          const entry = entryMap.get(hf.entryName);
          if (!entry) continue;
          const dest = safeJoinUnder(hDestBase, hf.rel);
          if (!dest) continue;
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.writeFileSync(dest, entry.getData());
          historyRestored++;
        }
      }
    }
  }

  // Optional: Restore Smart Templates
  if (includeTemplates && TEMPLATES_DIR && scan.extras && Array.isArray(scan.extras.templateEntries)) {
    for (const te of scan.extras.templateEntries) {
      const entry = entryMap.get(te.entryName);
      if (!entry) continue;
      const dest = safeJoinUnder(TEMPLATES_DIR, te.rel);
      if (!dest) continue;
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, entry.getData());
      if (te.rel.endsWith('/template.json')) templatesRestored++;
    }
  }

  // Optional: Merge Custom Snippets (non-destructive)
  if (includeSnippets && SNIPPETS_FILE && scan.extras && scan.extras.snippetsEntry) {
    const entry = entryMap.get(scan.extras.snippetsEntry);
    if (entry) {
      try {
        const incoming = JSON.parse(entry.getData().toString('utf8'));
        if (Array.isArray(incoming)) {
          let cur = [];
          try {
            if (fs.existsSync(SNIPPETS_FILE)) {
              const parsed = JSON.parse(fs.readFileSync(SNIPPETS_FILE, 'utf8'));
              if (Array.isArray(parsed)) cur = parsed;
            }
          } catch {}
          const ids = new Set(cur.map(s => s && s.id).filter(Boolean));
          for (const s of incoming) {
            if (s && s.id && !ids.has(s.id)) {
              cur.push(s);
              ids.add(s.id);
              snippetsMerged++;
            }
          }
          atomicWriteFileSync(SNIPPETS_FILE, JSON.stringify(cur, null, 2), 'utf8');
        }
      } catch {}
    }
  }

  return {
    ok: true,
    kind: scan.kind,
    imported,
    importedNames: imported.map(x => x.name),
    skipped,
    projectsRestored: imported.length,
    totalFiles,
    templatesRestored,
    snippetsMerged,
    historyRestored
  };
}

// =========================================================================
// EXPRESS ROUTE REGISTRATION
// =========================================================================
const zipSessions = new Map(); // token -> { zipPath, originalName, scan, createdAt }

function removeSession(token) {
  const s = zipSessions.get(token);
  if (!s) return;
  zipSessions.delete(token);
  if (s.zipPath) {
    fs.unlink(s.zipPath, () => {});
  }
}

function purgeExpiredSessions() {
  const now = Date.now();
  for (const [token, s] of zipSessions.entries()) {
    if (now - s.createdAt > SESSION_TTL_MS) removeSession(token);
  }
}

function cleanupAllZipSessions() {
  for (const token of [...zipSessions.keys()]) removeSession(token);
}

function registerZipImporterRoutes(app, { PROJECTS_DIR, APP_DIR }) {
  const TEMPLATES_DIR = path.join(APP_DIR, 'templates');
  const HISTORY_DIR = path.join(APP_DIR, 'history');
  const SNIPPETS_FILE = path.join(APP_DIR, 'custom-snippets.json');

  const cleanupTimer = setInterval(purgeExpiredSessions, 5 * 60 * 1000);
  if (typeof cleanupTimer.unref === 'function') cleanupTimer.unref();

  const smartZipMulter = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, ensureTmpDir()),
      filename: (_req, _file, cb) => cb(null, `ls_zip_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.zip`)
    }),
    limits: { fileSize: MAX_ZIP_BYTES }
  });

  // 1. Scan any ZIP file (Workspace Backup, Multi-Project Archive, or Single Project)
  app.post('/api/import/scan-zip', wrapMulter(smartZipMulter.single('zip')), (req, res) => {
    if (!isLocalhostReq(req)) {
      if (req.file?.path) fs.unlink(req.file.path, () => {});
      return res.status(403).json({ ok: false, error: 'Host only' });
    }
    if (!req.file) {
      return res.status(400).json({ ok: false, error: 'Please select a .zip file to inspect.' });
    }
    purgeExpiredSessions();
    const skipJunk = req.body?.skipJunk !== '0' && req.body?.skipJunk !== false;
    try {
      const scan = analyzeZipFile(req.file.path, req.file.originalname, PROJECTS_DIR, skipJunk);
      const token = crypto.randomBytes(12).toString('hex');
      zipSessions.set(token, {
        zipPath: req.file.path,
        originalName: req.file.originalname,
        scan,
        createdAt: Date.now()
      });

      return res.json({
        ok: true,
        token,
        kind: scan.kind,
        archiveName: scan.archiveName,
        archiveBytes: req.file.size || 0,
        manifest: scan.manifest,
        skippedJunkCount: scan.skippedJunkCount,
        projects: scan.projects.map(p => ({
          id: p.id,
          origName: p.origName,
          name: p.name,
          fileCount: p.fileCount,
          totalBytes: p.totalBytes,
          mainTex: p.mainTex,
          existsLocally: p.existsLocally,
          hasHistory: p.hasHistory
        })),
        extras: {
          templatesCount: scan.extras.templatesCount,
          snippetsCount: scan.extras.snippetsCount,
          historyProjectCount: scan.extras.historyProjectCount
        }
      });
    } catch (err) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ ok: false, error: err.message || 'Could not inspect this .zip file.' });
    }
  });

  // 2. Commit selected projects & optional extras from a scanned ZIP session
  app.post('/api/import/commit-zip', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    const body = req.body || {};
    const token = String(body.token || '').trim();
    const session = zipSessions.get(token);
    if (!session || !fs.existsSync(session.zipPath)) {
      removeSession(token);
      return res.status(404).json({ ok: false, error: 'Scan session expired. Please pick the .zip file again.' });
    }

    try {
      const result = commitZipScan(session.scan, session.zipPath, body, {
        PROJECTS_DIR,
        TEMPLATES_DIR,
        HISTORY_DIR,
        SNIPPETS_FILE,
        createSafetySnapshot: app.locals.createProjectSnapshot
      });
      removeSession(token);
      return res.json(result);
    } catch (err) {
      return res.status(500).json({ ok: false, error: 'Import failed: ' + err.message });
    }
  });

  // 3. Cancel & clean up temporary scanned ZIP
  app.post('/api/import/cancel-zip', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ ok: false, error: 'Host only' });
    const token = String(req.body?.token || '').trim();
    if (token) removeSession(token);
    return res.json({ ok: true });
  });
}

module.exports = {
  analyzeZipFile,
  commitZipScan,
  registerZipImporterRoutes,
  cleanupAllZipSessions,
  MAX_ZIP_BYTES
};
