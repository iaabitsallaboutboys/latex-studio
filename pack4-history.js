const fs = require('fs');
const path = require('path');
const { createLogger } = require('./lib/debug');
const { atomicWriteFileSync, safeNameStrict } = require('./lib/fs-safe');
const dbg = createLogger('history');

const TEXT_EXT = /\.(tex|bib|sty|cls|txt|md|cfg|def|bst|json|csv)$/i;
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_SNAPSHOTS = 120;
const MAX_SAFETY_SNAPSHOTS = 35;

module.exports = function registerPack4Routes(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive }) {
  const HISTORY_DIR = path.join(__dirname, 'history');
  if (!fs.existsSync(HISTORY_DIR)) fs.mkdirSync(HISTORY_DIR, { recursive: true });

  const cleanSeg = (s) => safeNameStrict(s);
  const projHistDir = (project) => {
    const clean = cleanSeg(project);
    return clean ? path.join(HISTORY_DIR, clean) : null;
  };

  // In-memory metadata index per project to avoid re-parsing 120 JSON files on every save
  const indexCache = new Map(); // safeProj -> { dirMtimeMs, fileCount, items }
  const lastAutoSnapByProject = new Map();

  function invalidateIndex(project) {
    const clean = cleanSeg(project);
    if (clean) {
      indexCache.delete(clean);
      lastAutoSnapByProject.delete(clean);
    }
  }

  function readProjectTextFiles(project) {
    const clean = cleanSeg(project);
    if (!clean) return {};
    const dir = path.join(PROJECTS_DIR, clean);
    if (!fs.existsSync(dir)) return {};
    const files = listFilesRecursive(dir).filter(f => TEXT_EXT.test(f));
    const map = {};
    for (const f of files) {
      try {
        const full = path.join(dir, f);
        const st = fs.statSync(full);
        if (st.size <= MAX_FILE_BYTES) {
          map[f] = fs.readFileSync(full, 'utf8');
        }
      } catch (err) {
        dbg(`readProjectTextFiles skipped ${f}`, err);
      }
    }
    return map;
  }

  function listSnapshots(project) {
    const clean = cleanSeg(project);
    if (!clean) return [];
    const dir = path.join(HISTORY_DIR, clean);
    if (!fs.existsSync(dir)) {
      indexCache.delete(clean);
      return [];
    }

    let dirMtimeMs = 0;
    let jsonNames = [];
    try {
      dirMtimeMs = fs.statSync(dir).mtimeMs;
      jsonNames = fs.readdirSync(dir).filter(n => n.endsWith('.json'));
    } catch {
      return [];
    }

    const cached = indexCache.get(clean);
    if (cached && cached.dirMtimeMs === dirMtimeMs && cached.fileCount === jsonNames.length) {
      return cached.items;
    }

    const items = [];
    for (const name of jsonNames) {
      try {
        const raw = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
        const fileNames = Object.keys(raw.files || {}).sort();
        items.push({
          id: raw.id || name.slice(0, -5),
          label: raw.label || 'Snapshot',
          reason: raw.reason || 'manual',
          createdAt: raw.createdAt || 0,
          fileCount: fileNames.length,
          fileNames
        });
      } catch (err) {
        dbg(`listSnapshots skipped ${name}`, err);
      }
    }
    items.sort((a, b) => b.createdAt - a.createdAt);
    indexCache.set(clean, { dirMtimeMs, fileCount: jsonNames.length, items });
    return items;
  }

  function createProjectSnapshot(project, label, reason = 'manual', skipIfIdentical = false) {
    const clean = cleanSeg(project);
    if (!clean) return null;
    const dir = path.join(HISTORY_DIR, clean);
    fs.mkdirSync(dir, { recursive: true });
    const files = readProjectTextFiles(clean);

    if (skipIfIdentical) {
      const existing = listSnapshots(clean);
      if (existing.length) {
        try {
          const latestPath = path.join(dir, existing[0].id + '.json');
          if (fs.existsSync(latestPath)) {
            const latest = JSON.parse(fs.readFileSync(latestPath, 'utf8'));
            if (JSON.stringify(latest.files || {}) === JSON.stringify(files)) {
              return {
                id: latest.id,
                label: latest.label,
                reason: latest.reason,
                createdAt: latest.createdAt,
                fileCount: Object.keys(latest.files || {}).length,
                deduplicated: true
              };
            }
          }
        } catch (err) {
          dbg('dedupe snapshot read failed', err);
        }
      }
    }

    const now = Date.now();
    const id = `${now}_${Math.random().toString(36).slice(2, 7)}`;
    const snap = {
      id,
      label: String(label || 'Snapshot').trim().slice(0, 80) || 'Snapshot',
      reason: ['manual', 'auto', 'safety', 'ai', 'restore'].includes(reason) ? reason : 'manual',
      createdAt: now,
      files
    };
    atomicWriteFileSync(path.join(dir, id + '.json'), JSON.stringify(snap), 'utf8');
    invalidateIndex(clean);

    // Prune oldest auto snapshots (and overflow safety snapshots) if over limit
    const all = listSnapshots(clean);
    if (all.length > MAX_SNAPSHOTS) {
      let over = all.length - MAX_SNAPSHOTS;
      const autos = all.filter(s => s.reason === 'auto').reverse();
      for (let i = 0; i < autos.length && over > 0; i++) {
        try { fs.unlinkSync(path.join(dir, autos[i].id + '.json')); over--; } catch (err) { dbg('prune auto unlink failed', err); }
      }
      if (over > 0) {
        const safeties = all.filter(s => s.reason === 'safety').reverse();
        const canDrop = Math.max(0, safeties.length - MAX_SAFETY_SNAPSHOTS);
        for (let i = 0; i < Math.min(over, canDrop); i++) {
          try { fs.unlinkSync(path.join(dir, safeties[i].id + '.json')); } catch (err) { dbg('prune safety unlink failed', err); }
        }
      }
      invalidateIndex(clean);
    }

    return {
      id: snap.id,
      label: snap.label,
      reason: snap.reason,
      createdAt: snap.createdAt,
      fileCount: Object.keys(files).length
    };
  }

  // Expose helpers for server.js & zip-importer
  app.locals.createProjectSnapshot = createProjectSnapshot;
  app.locals.invalidateHistoryCache = invalidateIndex;

  // Google Docs-style automatic revision tracker + Pre-Overwrite Safety Guard
  const AUTO_SNAP_INTERVAL_MS = 2 * 60 * 1000;

  function isMajorEdit(prev, next) {
    if (prev === next) return false;
    const prevLines = prev ? prev.split(/\r?\n/).length : 0;
    const nextLines = next ? next.split(/\r?\n/).length : 0;
    const lenDelta = Math.abs(next.length - prev.length);
    return prev.length > 200 && (
      (lenDelta / Math.max(1, prev.length) > 0.30) ||
      Math.abs(nextLines - prevLines) >= 30
    );
  }

  // Called BEFORE disk write: captures the OLD disk state if a major overwrite/wipe is about to happen
  app.locals.autoSnapshotPreSave = function(projectRaw, relFile, prevContent, nextContent) {
    try {
      const project = cleanSeg(projectRaw);
      if (!project || !TEXT_EXT.test(String(relFile || ''))) return false;
      const prev = String(prevContent || '');
      const next = String(nextContent || '');
      if (prev === next) return false;

      if (isMajorEdit(prev, next)) {
        const shortName = String(relFile || 'file').split('/').pop();
        createProjectSnapshot(project, `Before major edit (${shortName})`, 'safety', true);
        return true;
      }
      return false;
    } catch (err) {
      dbg('autoSnapshotPreSave error', err);
      return false;
    }
  };

  // Called AFTER disk write: captures the NEW saved content every 2 minutes so the latest edits are preserved
  app.locals.autoSnapshotPostSave = function(projectRaw, relFile, prevContent, nextContent) {
    try {
      const project = cleanSeg(projectRaw);
      if (!project || !TEXT_EXT.test(String(relFile || ''))) return;
      if (String(prevContent || '') === String(nextContent || '')) return;

      const now = Date.now();
      const lastTs = lastAutoSnapByProject.get(project) || 0;
      if (now - lastTs >= AUTO_SNAP_INTERVAL_MS) {
        const shortName = String(relFile || 'file').split('/').pop();
        const hhmm = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        createProjectSnapshot(project, `Auto-saved · ${hhmm} (${shortName})`, 'auto', true);
        lastAutoSnapByProject.set(project, now);
      }
    } catch (err) {
      dbg('autoSnapshotPostSave error', err);
    }
  };

  // Legacy alias
  app.locals.autoSnapshotFileChange = app.locals.autoSnapshotPreSave;

  // List snapshots
  app.get('/api/projects/:project/history', (req, res) => {
    const project = cleanSeg(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    res.json(listSnapshots(project));
  });

  // Create snapshot
  app.post('/api/projects/:project/history', (req, res) => {
    const project = cleanSeg(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const dir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(dir)) return res.status(404).json({ error: 'Project not found' });
    const body = req.body || {};
    const snap = createProjectSnapshot(
      project,
      body.label || 'Manual Snapshot',
      body.reason || 'manual',
      Boolean(body.skipIfIdentical)
    );
    res.json(snap);
  });

  // Get snapshot + current files for diffing
  app.get('/api/projects/:project/history/:id', (req, res) => {
    const project = cleanSeg(req.params.project);
    const id = cleanSeg(req.params.id);
    if (!project || !id) return res.status(400).json({ error: 'Invalid snapshot id' });
    const dir = projHistDir(project);
    const filePath = dir ? path.join(dir, id + '.json') : null;
    if (!filePath || !fs.existsSync(filePath)) return res.status(404).json({ error: 'Snapshot not found' });
    try {
      const snap = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const currentFiles = readProjectTextFiles(project);
      res.json({ snapshot: snap, currentFiles });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Restore a single file or entire snapshot (always saves a pre-restore safety backup)
  app.post('/api/projects/:project/history/:id/restore', (req, res) => {
    const project = cleanSeg(req.params.project);
    const id = cleanSeg(req.params.id);
    if (!project || !id) return res.status(400).json({ error: 'Invalid snapshot id' });
    const dir = projHistDir(project);
    const filePath = dir ? path.join(dir, id + '.json') : null;
    if (!filePath || !fs.existsSync(filePath)) return res.status(404).json({ error: 'Snapshot not found' });

    try {
      const snap = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const body = req.body || {};
      const targetFile = body.file ? String(body.file) : null;
      const restoreAll = Boolean(body.all);

      // Automatic safety snapshot before restoring
      createProjectSnapshot(
        project,
        targetFile ? `Before restoring ${targetFile}` : `Before restoring "${snap.label}"`,
        'restore',
        true
      );

      const restored = [];
      if (restoreAll) {
        for (const [rel, content] of Object.entries(snap.files || {})) {
          const dest = resolveInProject(project, rel);
          if (!dest) continue;
          atomicWriteFileSync(dest, content, 'utf8');
          if (typeof app.locals.syncCollabRoomFromDisk === 'function') {
            app.locals.syncCollabRoomFromDisk(project, rel, content);
          }
          restored.push(rel);
        }
      } else if (targetFile) {
        if (!(targetFile in (snap.files || {}))) {
          return res.status(404).json({ error: 'File not present in this snapshot' });
        }
        const dest = resolveInProject(project, targetFile);
        if (!dest) return res.status(400).json({ error: 'Invalid file path' });
        atomicWriteFileSync(dest, snap.files[targetFile], 'utf8');
        if (typeof app.locals.syncCollabRoomFromDisk === 'function') {
          app.locals.syncCollabRoomFromDisk(project, targetFile, snap.files[targetFile]);
        }
        restored.push(targetFile);
      } else {
        return res.status(400).json({ error: 'Specify a file or all: true' });
      }

      res.json({ ok: true, restored });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Delete snapshot
  app.delete('/api/projects/:project/history/:id', (req, res) => {
    const project = cleanSeg(req.params.project);
    const id = cleanSeg(req.params.id);
    if (!project || !id) return res.status(400).json({ error: 'Invalid snapshot id' });
    const dir = projHistDir(project);
    const filePath = dir ? path.join(dir, id + '.json') : null;
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      invalidateIndex(project);
    }
    res.json({ ok: true });
  });
};
