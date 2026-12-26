const fs = require('fs');
const path = require('path');
const { createLogger } = require('./lib/debug');
const dbg = createLogger('history');

const TEXT_EXT = /\.(tex|bib|sty|cls|txt|md|cfg|def|bst|json|csv)$/i;
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_SNAPSHOTS = 120;

module.exports = function registerPack4Routes(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive }) {
  const HISTORY_DIR = path.join(__dirname, 'history');
  if (!fs.existsSync(HISTORY_DIR)) fs.mkdirSync(HISTORY_DIR, { recursive: true });

  const projHistDir = (project) => path.join(HISTORY_DIR, safeName(project));

  function readProjectTextFiles(project) {
    const dir = path.join(PROJECTS_DIR, safeName(project));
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
    const dir = projHistDir(project);
    if (!fs.existsSync(dir)) return [];
    const items = [];
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.json')) continue;
      try {
        const raw = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
        items.push({
          id: raw.id,
          label: raw.label || 'Snapshot',
          reason: raw.reason || 'manual',
          createdAt: raw.createdAt || 0,
          fileCount: Object.keys(raw.files || {}).length,
          fileNames: Object.keys(raw.files || {}).sort()
        });
      } catch (err) {
        dbg(`listSnapshots skipped ${name}`, err);
      }
    }
    return items.sort((a, b) => b.createdAt - a.createdAt);
  }

  function createProjectSnapshot(project, label, reason = 'manual', skipIfIdentical = false) {
    const dir = projHistDir(project);
    fs.mkdirSync(dir, { recursive: true });
    const files = readProjectTextFiles(project);

    if (skipIfIdentical) {
      const existing = listSnapshots(project);
      if (existing.length) {
        try {
          const latest = JSON.parse(fs.readFileSync(path.join(dir, existing[0].id + '.json'), 'utf8'));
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
    fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(snap), 'utf8');

    // Prune oldest auto snapshots if over limit
    const all = listSnapshots(project);
    if (all.length > MAX_SNAPSHOTS) {
      const autos = all.filter(s => s.reason === 'auto').reverse();
      const toRemove = all.length - MAX_SNAPSHOTS;
      for (let i = 0; i < Math.min(toRemove, autos.length); i++) {
        try { fs.unlinkSync(path.join(dir, autos[i].id + '.json')); } catch (err) { dbg('prune snapshot unlink failed', err); }
      }
    }

    return {
      id: snap.id,
      label: snap.label,
      reason: snap.reason,
      createdAt: snap.createdAt,
      fileCount: Object.keys(files).length
    };
  }

  // Google Docs-style automatic revision tracker + Pre-Overwrite Safety Guard
  const lastAutoSnapByProject = new Map();
  const AUTO_SNAP_INTERVAL_MS = 2 * 60 * 1000;

  app.locals.autoSnapshotFileChange = function(projectRaw, relFile, prevContent, nextContent) {
    try {
      const project = safeName(projectRaw);
      const prev = String(prevContent || '');
      const next = String(nextContent || '');
      if (prev === next) return;
      if (!TEXT_EXT.test(String(relFile || ''))) return;

      const shortName = String(relFile || 'file').split('/').pop();
      const prevLines = prev ? prev.split(/\r?\n/).length : 0;
      const nextLines = next ? next.split(/\r?\n/).length : 0;
      const lenDelta = Math.abs(next.length - prev.length);
      const isMajorOverwrite = prev.length > 200 && (
        (lenDelta / Math.max(1, prev.length) > 0.30) ||
        Math.abs(nextLines - prevLines) >= 30
      );

      if (isMajorOverwrite) {
        // Capture OLD disk state right BEFORE major overwrite/wipe
        createProjectSnapshot(project, `Before major edit (${shortName})`, 'safety', true);
        lastAutoSnapByProject.set(project, Date.now());
        return;
      }

      const now = Date.now();
      const lastTs = lastAutoSnapByProject.get(project) || 0;
      if (now - lastTs >= AUTO_SNAP_INTERVAL_MS) {
        const hhmm = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        createProjectSnapshot(project, `Auto-saved · ${hhmm} (${shortName})`, 'auto', true);
        lastAutoSnapByProject.set(project, now);
      }
    } catch (err) {
      dbg('autoSnapshotFileChange error', err);
    }
  };

    // List snapshots
  app.get('/api/projects/:project/history', (req, res) => {
    res.json(listSnapshots(req.params.project));
  });

  // Create snapshot
  app.post('/api/projects/:project/history', (req, res) => {
    const project = safeName(req.params.project);
    const dir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(dir)) return res.status(404).json({ error: 'Project not found' });
    const snap = createProjectSnapshot(
      project,
      req.body.label || 'Manual Snapshot',
      req.body.reason || 'manual',
      Boolean(req.body.skipIfIdentical)
    );
    res.json(snap);
  });

  // Get snapshot + current files for diffing
  app.get('/api/projects/:project/history/:id', (req, res) => {
    const id = safeName(req.params.id);
    const filePath = path.join(projHistDir(req.params.project), id + '.json');
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Snapshot not found' });
    try {
      const snap = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const currentFiles = readProjectTextFiles(req.params.project);
      res.json({ snapshot: snap, currentFiles });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Restore a single file or entire snapshot (always saves a pre-restore safety backup)
  app.post('/api/projects/:project/history/:id/restore', (req, res) => {
    const project = safeName(req.params.project);
    const id = safeName(req.params.id);
    const filePath = path.join(projHistDir(project), id + '.json');
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Snapshot not found' });

    try {
      const snap = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const targetFile = req.body.file ? String(req.body.file) : null;
      const restoreAll = Boolean(req.body.all);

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
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.writeFileSync(dest, content, 'utf8');
          restored.push(rel);
        }
      } else if (targetFile) {
        if (!(targetFile in (snap.files || {}))) {
          return res.status(404).json({ error: 'File not present in this snapshot' });
        }
        const dest = resolveInProject(project, targetFile);
        if (!dest) return res.status(400).json({ error: 'Invalid file path' });
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, snap.files[targetFile], 'utf8');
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
    const id = safeName(req.params.id);
    const filePath = path.join(projHistDir(req.params.project), id + '.json');
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    res.json({ ok: true });
  });
};
