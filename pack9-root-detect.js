const fs = require('fs');
const path = require('path');

function stripTexComments(src) {
  return String(src || '')
    .split(/\r?\n/)
    .map(line => {
      let esc = false;
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '\\') { esc = !esc; continue; }
        if (line[i] === '%' && !esc) return line.slice(0, i);
        esc = false;
      }
      return line;
    })
    .join('\n');
}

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

function analyzeTexRoots(projDir, listFilesRecursive) {
  const all = listFilesRecursive(projDir);
  const texFiles = all.filter(f => f.toLowerCase().endsWith('.tex'));
  const lowerMap = new Map(all.map(f => [f.toLowerCase(), f]));

  const details = {};
  const roots = [];
  const fragments = [];

  for (const file of texFiles) {
    let raw = '';
    try { raw = fs.readFileSync(path.join(projDir, file), 'utf8').slice(0, 80000); } catch {}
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

  const recommended = roots.length ? roots[0].file : (texFiles[0] || null);
  return {
    recommended,
    roots: roots.map(r => r.file),
    fragments: fragments.map(f => f.file),
    details
  };
}

function resolveCompileTarget(projDir, requestedMainFile, listFilesRecursive) {
  const analysis = analyzeTexRoots(projDir, listFilesRecursive);
  const req = String(requestedMainFile || '').replace(/\\/g, '/').replace(/^\/+/, '');
  const info = analysis.details[req];

  // 1. Honor explicit "% !TEX root = ..." magic comment if valid
  if (info && info.magicRoot && analysis.details[info.magicRoot]) {
    const target = info.magicRoot;
    return { targetFile: target, autoSwitched: target !== req, reason: 'magic-root', analysis };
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

function registerPack9Routes(app, { PROJECTS_DIR, safeName, listFilesRecursive }) {
  app.get('/api/projects/:project/root-tex', (req, res) => {
    const projDir = path.join(PROJECTS_DIR, safeName(req.params.project));
    if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });
    const result = analyzeTexRoots(projDir, listFilesRecursive);
    res.json({
      recommended: result.recommended,
      roots: result.roots,
      fragments: result.fragments
    });
  });
}

module.exports = {
  analyzeTexRoots,
  resolveCompileTarget,
  registerPack9Routes
};
