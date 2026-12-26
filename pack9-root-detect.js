const fs = require('fs');
const path = require('path');
const { stripComments: stripTexComments } = require('./lib/tex-utils');
const { createLogger } = require('./lib/debug');
const dbg = createLogger('root');

function normalizeIncludeTarget(rawTarget, fromRel, lowerMap) {
  let p = String(rawTarget || '').trim().replace(/\\/g, '/').replace(/^\.\//, '');
  if (!p) return null;
  const dir = path.posix.dirname(fromRel || '');
  const cands = [p, p + '.tex', p.replace(/\//g, '-'), p.replace(/\//g, '-') + '.tex', p.replace(/\//g, '_'), p.replace(/\//g, '_') + '.tex'];
  if (dir && dir !== '.') cands.push(path.posix.join(dir, p), path.posix.join(dir, p + '.tex'));
  for (const c of cands) {
    const hit = lowerMap.get(c.toLowerCase());
    if (hit) return hit;
  }
  return null;
}

const META_FILE = '.latex-studio.json';

function normalizeRelTex(relPath) {
  return String(relPath || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '').replace(/^\.\//, '');
}

function readProjectMeta(projDir) {
  try {
    const p = path.join(projDir, META_FILE);
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8')) || {};
  } catch (err) {
    dbg(`readProjectMeta failed in ${projDir}`, err);
  }
  return {};
}

function writeProjectMeta(projDir, meta) {
  const p = path.join(projDir, META_FILE);
  fs.writeFileSync(p, JSON.stringify(meta || {}, null, 2), 'utf8');
}

function getManualRoot(projDir, texFiles) {
  const meta = readProjectMeta(projDir);
  const raw = normalizeRelTex(meta.rootFile || '');
  if (!raw) return null;
  if (Array.isArray(texFiles)) {
    return texFiles.includes(raw) ? raw : null;
  }
  const full = path.resolve(projDir, raw);
  if (!full.startsWith(path.resolve(projDir) + path.sep)) return null;
  return fs.existsSync(full) ? raw : null;
}

function setManualRoot(projDir, rootFile) {
  const meta = readProjectMeta(projDir);
  const clean = rootFile ? normalizeRelTex(rootFile) : null;
  if (clean) meta.rootFile = clean;
  else delete meta.rootFile;
  meta.updatedAt = Date.now();
  writeProjectMeta(projDir, meta);
  return clean;
}

function clearManualRootIfMatches(projDir, relPath) {
  if (!projDir || !relPath) return false;
  const clean = normalizeRelTex(relPath);
  if (!clean) return false;
  const meta = readProjectMeta(projDir);
  const cur = normalizeRelTex(meta.rootFile || '');
  if (cur && (cur === clean || cur.startsWith(clean + '/'))) {
    delete meta.rootFile;
    meta.updatedAt = Date.now();
    try { writeProjectMeta(projDir, meta); } catch (err) { dbg('clearManualRoot write failed', err); }
    return true;
  }
  return false;
}

function renameManualRootIfMatches(projDir, oldPath, newPath) {
  if (!projDir || !oldPath || !newPath) return false;
  const oldClean = normalizeRelTex(oldPath);
  const newClean = normalizeRelTex(newPath);
  if (!oldClean || !newClean || oldClean === newClean) return false;
  const meta = readProjectMeta(projDir);
  const cur = normalizeRelTex(meta.rootFile || '');
  if (!cur) return false;
  if (cur === oldClean) {
    meta.rootFile = newClean;
  } else if (cur.startsWith(oldClean + '/')) {
    meta.rootFile = newClean + cur.slice(oldClean.length);
  } else {
    return false;
  }
  meta.updatedAt = Date.now();
  try { writeProjectMeta(projDir, meta); } catch (err) { dbg('renameManualRoot write failed', err); }
  return true;
}

function analyzeTexRoots(projDir, listFilesRecursive) {
  const all = listFilesRecursive(projDir);
  const texFiles = all.filter(f => f.toLowerCase().endsWith('.tex'));
  const lowerMap = new Map(all.map(f => [f.toLowerCase(), f]));

  const details = {};
  const roots = [];
  const fragments = [];

  for (const file of texFiles) {
    let raw = '';
    try { raw = fs.readFileSync(path.join(projDir, file), 'utf8').slice(0, 80000); } catch (err) { dbg(`analyzeTexRoots read failed: ${file}`, err); }
    const clean = stripTexComments(raw);

    const magicM = raw.match(/^\s*%\s*!TEX\s+root\s*=\s*(.+)$/im);
    const magicRoot = magicM ? normalizeIncludeTarget(magicM[1], file, lowerMap) : null;

    const docClassM = clean.match(/\\documentclass\s*(?:\[[\s\S]*?\])?\s*\{([^}]+)\}/);
    const hasDocClass = Boolean(docClassM);
    const docClassName = docClassM ? docClassM[1].trim().toLowerCase() : '';
    const isSubfile = hasDocClass && /^subfiles?$/.test(docClassName);
    const hasBeginDoc = /\\begin\s*\{document\}/.test(clean);

    const includes = [];
    const incRe = /\\(?:input|include|subfile|import\{[^}]*\})\{([^}]+)\}/g;
    let im;
    while ((im = incRe.exec(clean))) {
      const target = normalizeIncludeTarget(im[1], file, lowerMap);
      if (target && !includes.includes(target)) includes.push(target);
    }

    const baseLow = path.posix.basename(file).toLowerCase();
    let score = 0;
    if (hasDocClass) {
      score += isSubfile ? 45 : 120;
      if (hasBeginDoc) score += 40;
      if (!file.includes('/')) score += 25;
      score += Math.min(includes.length, 8) * 18;
      if (/^(main|thesis|manuscript|paper|root|document|dissertation|proposal)\.tex$/.test(baseLow)) {
        score += 14;
      }
      if (baseLow === 'main.tex') score += 6;
    }

    const info = {
      file,
      hasDocClass,
      isSubfile,
      hasBeginDoc,
      docClass: docClassName,
      magicRoot,
      includes,
      score
    };
    details[file] = info;
    if (hasDocClass) roots.push(info);
    else fragments.push(info);
  }

  roots.sort((a, b) => b.score - a.score || a.file.localeCompare(b.file));
  fragments.sort((a, b) => a.file.localeCompare(b.file));

  const autoRecommended = roots.length ? roots[0].file : (texFiles[0] || null);
  const manualRoot = getManualRoot(projDir, texFiles);
  const rootList = roots.map(r => r.file);
  const fragList = fragments.map(f => f.file);
  let recommended = autoRecommended;

  if (manualRoot) {
    recommended = manualRoot;
    const rIdx = rootList.indexOf(manualRoot);
    if (rIdx !== -1) rootList.splice(rIdx, 1);
    const fIdx = fragList.indexOf(manualRoot);
    if (fIdx !== -1) fragList.splice(fIdx, 1);
    rootList.unshift(manualRoot);
  }

  return {
    recommended,
    autoRecommended,
    manualRoot,
    roots: rootList,
    fragments: fragList,
    details
  };
}

function resolveCompileTarget(projDir, requestedMainFile, listFilesRecursive) {
  const analysis = analyzeTexRoots(projDir, listFilesRecursive);
  const req = normalizeRelTex(requestedMainFile || '');
  const info = analysis.details[req];

  // 1. Honor explicit "% !TEX root = ..." magic comment if valid
  if (info && info.magicRoot && analysis.details[info.magicRoot]) {
    const target = info.magicRoot;
    return { targetFile: target, autoSwitched: target !== req, reason: 'magic-root', analysis };
  }

  // 1.5. Honor explicit manual root override saved in project metadata
  if (analysis.manualRoot && req === analysis.manualRoot && info) {
    return { targetFile: req, autoSwitched: false, reason: 'manual-root', analysis };
  }

  // 2. If requested file is already a valid root (\documentclass), compile it directly
  if (info && info.hasDocClass && !info.isSubfile) {
    return { targetFile: req, autoSwitched: false, reason: 'direct', analysis };
  }

  // 3. Requested file is a fragment (or missing): find a master root that \input/\includes it
  for (const rootFile of analysis.roots) {
    const rInfo = analysis.details[rootFile];
    if (rInfo && !rInfo.isSubfile && rInfo.includes.includes(req)) {
      return { targetFile: rootFile, autoSwitched: rootFile !== req, reason: 'parent-root', analysis };
    }
  }

  // 4. Otherwise route to the highest-ranked root file in the project
  if (analysis.recommended && analysis.roots.length > 0) {
    return {
      targetFile: analysis.recommended,
      autoSwitched: analysis.recommended !== req,
      reason: 'detected-root',
      analysis
    };
  }

  return { targetFile: req || 'main.tex', autoSwitched: false, reason: 'fallback', analysis };
}

function formatRootResponse(result) {
  return {
    recommended: result.recommended,
    autoRecommended: result.autoRecommended,
    manualRoot: result.manualRoot,
    roots: result.roots,
    fragments: result.fragments,
    standaloneRoots: Object.values(result.details).filter(d => d.hasDocClass).map(d => d.file)
  };
}

function registerPack9Routes(app, { PROJECTS_DIR, safeName, listFilesRecursive }) {
  app.get('/api/projects/:project/root-tex', (req, res) => {
    const projDir = path.join(PROJECTS_DIR, safeName(req.params.project));
    if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });
    const result = analyzeTexRoots(projDir, listFilesRecursive);
    res.json(formatRootResponse(result));
  });

  app.post('/api/projects/:project/root-tex', (req, res) => {
    const projDir = path.resolve(PROJECTS_DIR, safeName(req.params.project));
    if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });

    const rawRoot = req.body ? req.body.rootFile : null;
    if (rawRoot === null || rawRoot === undefined || String(rawRoot).trim() === '') {
      setManualRoot(projDir, null);
      const result = analyzeTexRoots(projDir, listFilesRecursive);
      return res.json({ ok: true, ...formatRootResponse(result) });
    }

    const clean = normalizeRelTex(rawRoot);
    if (!clean || !clean.toLowerCase().endsWith('.tex')) {
      return res.status(400).json({ error: 'Root file must be a .tex file.' });
    }
    const full = path.resolve(projDir, clean);
    if (!full.startsWith(projDir + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
      return res.status(404).json({ error: 'Selected .tex file was not found in this project.' });
    }

    setManualRoot(projDir, clean);
    const result = analyzeTexRoots(projDir, listFilesRecursive);
    res.json({ ok: true, ...formatRootResponse(result) });
  });
}

module.exports = {
  analyzeTexRoots,
  resolveCompileTarget,
  registerPack9Routes,
  setManualRoot,
  clearManualRootIfMatches,
  renameManualRootIfMatches
};
