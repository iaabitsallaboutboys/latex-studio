const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { createLogger } = require('./lib/debug');
const dbg = createLogger('synctex');

module.exports = function registerPack6Sync(app, { PROJECTS_DIR, safeName, listFilesRecursive }) {
  const synctexCache = new Map();

  function buildProjectTexIndex(projDir) {
    const all = listFilesRecursive(projDir);
    const tex = all.filter(f => f.toLowerCase().endsWith('.tex'));
    const lowerMap = new Map();
    for (const f of all) lowerMap.set(f.toLowerCase(), f);
    let realProj = projDir;
    try { realProj = fs.realpathSync(projDir); } catch (err) { dbg('realpathSync failed', err); }
    return { all, tex, lowerMap, realProj };
  }

  function resolveInputPath(rawPath, projDir, idx) {
    let p = String(rawPath || '').trim().replace(/\\/g, '/');
    if (!p) return null;
    while (p.startsWith('./')) p = p.slice(2);
    p = p.replace(/\/+/g, '/');

    const tryDirect = (cand) => {
      if (!cand) return null;
      const low = cand.toLowerCase();
      if (idx.lowerMap.has(low)) return idx.lowerMap.get(low);
      if (!low.endsWith('.tex') && idx.lowerMap.has(low + '.tex')) return idx.lowerMap.get(low + '.tex');
      return null;
    };

    // 1. Direct relative match
    let hit = tryDirect(p);
    if (hit) return hit;

    // 2. Realpath match (handles Android symlink /storage/emulated/0 vs ~/storage/shared)
    for (const suffix of ['', '.tex']) {
      try {
        const abs = path.resolve(projDir, p + suffix);
        if (fs.existsSync(abs)) {
          const realAbs = fs.realpathSync(abs);
          const rel = path.relative(idx.realProj, realAbs).replace(/\\/g, '/');
          if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) {
            hit = tryDirect(rel);
            if (hit) return hit;
          }
        }
      } catch {}
    }

    // 3. Suffix match against all project files (longest path wins)
    const pLow = p.toLowerCase();
    const pLowTex = pLow.endsWith('.tex') ? pLow : pLow + '.tex';
    let best = null;
    for (const rel of idx.all) {
      const rLow = rel.toLowerCase();
      if (pLow.endsWith('/' + rLow) || pLowTex.endsWith('/' + rLow)) {
        if (!best || rel.length > best.length) best = rel;
      }
    }
    return best;
  }

  function loadSynctex(projDir, mainFile) {
    const gzRel = mainFile.replace(/\.tex$/i, '.synctex.gz');
    const gzPath = path.join(projDir, gzRel);
    if (!fs.existsSync(gzPath)) return null;

    const stat = fs.statSync(gzPath);
    const cached = synctexCache.get(gzPath);
    if (cached && cached.mtimeMs === stat.mtimeMs) return cached.data;

    const idx = buildProjectTexIndex(projDir);
    const text = zlib.gunzipSync(fs.readFileSync(gzPath)).toString('utf8');
    const lines = text.split(/\r?\n/);

    let stagedFiles = {};
    try {
      const stFile = path.join(projDir, '.turbo_state.json');
      if (fs.existsSync(stFile)) {
        const parsed = JSON.parse(fs.readFileSync(stFile, 'utf8'));
        if (parsed && parsed.lastStagedFiles && typeof parsed.lastStagedFiles === 'object') {
          stagedFiles = parsed.lastStagedFiles;
        }
      }
    } catch (err) {
      dbg('failed reading .turbo_state.json', err);
    }

    const inputs = new Map();
    let unit = 1, mag = 1000, xOff = 0, yOff = 0;
    let currentPage = 0, lastH = 0, lastV = 0;
    const byPage = new Map();
    const byFile = new Map();

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (!ln) continue;

      if (ln.startsWith('Input:')) {
        const m = ln.match(/^Input:(\d+):(.+)$/);
        if (m) {
          const rawIn = m[2].replace(/\\/g, '/');
          const base = path.posix.basename(rawIn);
          const matched = /(?:^|\/)_turbo_build\.tex$/i.test(rawIn)
            ? mainFile
            : (stagedFiles[base]
                ? (resolveInputPath(stagedFiles[base], projDir, idx) || stagedFiles[base])
                : resolveInputPath(rawIn, projDir, idx));
          if (matched) inputs.set(m[1], matched);
        }
        continue;
      }
      if (ln.startsWith('Unit:')) { unit = parseFloat(ln.slice(5)) || 1; continue; }
      if (ln.startsWith('Magnification:')) { mag = parseFloat(ln.slice(14)) || 1000; continue; }
      if (ln.startsWith('X Offset:')) { xOff = parseFloat(ln.slice(9)) || 0; continue; }
      if (ln.startsWith('Y Offset:')) { yOff = parseFloat(ln.slice(9)) || 0; continue; }

      if (ln[0] === '{') {
        currentPage = parseInt(ln.slice(1), 10) || 0;
        if (currentPage > 0 && !byPage.has(currentPage)) byPage.set(currentPage, []);
        continue;
      }
      if (ln[0] === '}') { currentPage = 0; continue; }
      if (currentPage <= 0) continue;

      const c = ln[0];
      if (c !== '[' && c !== '(' && c !== 'h' && c !== 'v' && c !== 'x' && c !== 'k' && c !== 'g' && c !== '$') continue;
      const m = ln.match(/^([\[(hvkgx$])(\d+),(\d+)(?:,-?\d+)?:(-?\d+|=),(-?\d+|=)(?::(-?\d+|=)(?:,(-?\d+|=),(-?\d+|=))?)?/);
      if (!m) continue;

      const h = m[4] === '=' ? lastH : parseInt(m[4], 10);
      const v = m[5] === '=' ? lastV : parseInt(m[5], 10);
      lastH = h;
      lastV = v;

      const file = inputs.get(m[2]);
      if (!file) continue;

      // Exact PDF big-point (bp) scale: 1 bp = 65536 * (72.27 / 72) = 65781.76 sp
      const scale = (unit * (mag / 1000)) / 65781.76;
      const W = m[6] && m[6] !== '=' ? parseInt(m[6], 10) : 0;
      const H = m[7] && m[7] !== '=' ? parseInt(m[7], 10) : 0;
      const D = m[8] && m[8] !== '=' ? parseInt(m[8], 10) : 0;

      const rec = {
        type: c,
        file,
        line: parseInt(m[3], 10),
        page: currentPage,
        x: (h + xOff) * scale,
        y: (v + yOff) * scale,
        w: Math.max(0, W * scale),
        ht: Math.max(0, H * scale),
        dp: Math.max(0, D * scale)
      };
      byPage.get(currentPage).push(rec);
      if (!byFile.has(file)) byFile.set(file, []);
      byFile.get(file).push(rec);
    }

    const data = { byPage, byFile, totalPages: byPage.size || 1 };
    synctexCache.set(gzPath, { mtimeMs: stat.mtimeMs, data });
    return data;
  }

  // Follow \input / \include / \subfile from main.tex so we search chapters in true document order
  function getOrderedTexFiles(projDir, mainFile) {
    const idx = buildProjectTexIndex(projDir);
    const ordered = [];
    const visited = new Set();

    function walk(rel) {
      if (!rel || visited.has(rel)) return;
      const full = path.join(projDir, rel);
      if (!fs.existsSync(full)) return;
      visited.add(rel);
      ordered.push(rel);
      try {
        const raw = fs.readFileSync(full, 'utf8').replace(/(^|[^\\])%.*$/gm, '$1');
        const re = /\\(?:input|include|subfile|import\{[^}]*\})\{([^}]+)\}/g;
        let m;
        while ((m = re.exec(raw))) {
          const target = m[1].trim();
          const fromDir = path.dirname(rel);
          const cand1 = fromDir === '.' ? target : path.posix.join(fromDir, target);
          const resolved = resolveInputPath(target, projDir, idx) || resolveInputPath(cand1, projDir, idx);
          if (resolved) walk(resolved);
        }
      } catch {}
    }

    walk(resolveInputPath(mainFile, projDir, idx) || mainFile);
    for (const f of idx.tex) {
      if (!visited.has(f)) ordered.push(f);
    }
    return ordered;
  }

  function cleanLatexForSearch(str) {
    return String(str || '')
      .replace(/(^|[^\\])%.*$/gm, '$1')
      .replace(/\\(?:cite|citep|citet|ref|eqref|label|pageref|autoref|cref|index|hspace|vspace|usepackage|documentclass|bibliographystyle|bibliography)\*?(?:\[[^\]]*\])?\{[^}]*\}/g, ' ')
      .replace(/\\(?:begin|end)\{[^}]*\}/g, ' ')
      .replace(/\\[a-zA-Z]+\*?/g, ' ')
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .toLowerCase()
      .trim();
  }

  function extractTokens(str) {
    const cleaned = cleanLatexForSearch(str);
    return cleaned ? cleaned.split(/\s+/).filter(w => w.length >= 2) : [];
  }

  function textMatchesNear(projDir, file, lineNo, queryTokens) {
    if (!queryTokens.length) return true;
    try {
      const lines = fs.readFileSync(path.join(projDir, file), 'utf8').split(/\r?\n/);
      const lo = Math.max(0, lineNo - 8);
      const hi = Math.min(lines.length, lineNo + 8);
      const win = cleanLatexForSearch(lines.slice(lo, hi).join(' '));
      let hits = 0;
      for (const tok of queryTokens) {
        if (win.includes(tok)) hits++;
      }
      return hits >= Math.min(2, queryTokens.length);
    } catch {
      return false;
    }
  }

  function isWrapperLine(projDir, file, lineNo) {
    try {
      const lines = fs.readFileSync(path.join(projDir, file), 'utf8').split(/\r?\n/);
      const ln = (lines[lineNo - 1] || '').trim();
      return !ln || /^\\(?:input|include|subfile|begin\{document\}|end\{document\}|maketitle)\b/.test(ln);
    } catch {
      return false;
    }
  }

  function searchTextAcrossThesis(projDir, mainFile, clickedText, pageRatio = 0.5) {
    const tokens = extractTokens(clickedText);
    const sigTokens = tokens.filter(t => t.length >= 3);
    const useTokens = sigTokens.length >= 2 ? sigTokens : tokens;
    if (useTokens.length < 2) return null;

    const orderedFiles = getOrderedTexFiles(projDir, mainFile);
    const candidates = [];

    for (let fIdx = 0; fIdx < orderedFiles.length; fIdx++) {
      const file = orderedFiles[fIdx];
      let lines;
      try { lines = fs.readFileSync(path.join(projDir, file), 'utf8').split(/\r?\n/); }
      catch { continue; }

      const cleanedLines = lines.map(cleanLatexForSearch);
      for (let i = 0; i < lines.length; i++) {
        if (!cleanedLines[i]) continue;
        // Check a 3-line window starting at line i
        const win = (cleanedLines[i] + ' ' + (cleanedLines[i + 1] || '') + ' ' + (cleanedLines[i + 2] || '')).trim();
        let matched = 0;
        let streak = 0, maxStreak = 0;
        let lastPos = -1;

        for (const tok of useTokens) {
          const p = win.indexOf(tok, lastPos + 1);
          if (p !== -1) {
            matched++;
            streak++;
            if (streak > maxStreak) maxStreak = streak;
            lastPos = p;
          } else if (win.includes(tok)) {
            matched += 0.65;
            streak = 0;
          } else {
            streak = 0;
          }
        }

        const ratio = matched / useTokens.length;
        if ((matched >= 3 && ratio >= 0.52) || (useTokens.length === 2 && matched >= 2 && maxStreak >= 2)) {
          // Refine exact line inside the 3-line window
          let bestLine = i + 1;
          let bestLineScore = -1;
          for (let k = 0; k < 3 && i + k < lines.length; k++) {
            let ls = 0;
            for (const tok of useTokens) if (cleanedLines[i + k].includes(tok)) ls++;
            if (ls > bestLineScore) { bestLineScore = ls; bestLine = i + k + 1; }
          }
          const posRatio = (fIdx + (bestLine / Math.max(1, lines.length))) / Math.max(1, orderedFiles.length);
          const distPenalty = Math.abs(posRatio - pageRatio) * 0.15;
          const score = ratio * 10 + maxStreak * 2.2 - distPenalty;
          candidates.push({ file, line: bestLine, score });
        }
      }
    }

    if (!candidates.length) return null;
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0];
  }

  // SyncTeX Inverse (PDF click -> .tex file & line across ALL multi-file chapters)
  app.post('/api/projects/:project/synctex/inverse', (req, res) => {
    const project = safeName(req.params.project);
    const projDir = path.join(PROJECTS_DIR, project);
    const mainFile = String(req.body.mainFile || 'main.tex').replace(/\\/g, '/').replace(/^\/+/, '');
    const page = parseInt(req.body.page, 10) || 1;
    const totalPages = parseInt(req.body.totalPages, 10) || 1;
    const cx = Number(req.body.x) || 0;
    const cy = Number(req.body.y) || 0;
    const clickedText = String(req.body.clickedText || '').trim();
    const pageRatio = Math.max(0, Math.min(1, (page - 0.5) / Math.max(1, totalPages)));

    try {
      const st = loadSynctex(projDir, mainFile);
      let syncHit = null;

      if (st) {
        const recs = st.byPage.get(page) || [];
        let bestLeaf = null, bestLeafDist = Infinity;
        let bestBox = null, bestBoxArea = Infinity;
        let bestNear = null, bestNearDist = Infinity;

        for (const r of recs) {
          const isTex = r.file.toLowerCase().endsWith('.tex');
          const filePenalty = isTex ? 1 : 4;
          const isBox = r.w > 0 && (r.ht + r.dp) > 0;

          if (!isBox) {
            // Point/baseline records: x, g, k, $
            const dx = Math.abs(cx - r.x);
            const dy = (cy >= r.y - 14 && cy <= r.y + 6) ? 0 : Math.abs(cy - (r.y - 5));
            const d = (dx * 0.6 + dy * 3.2) * filePenalty;
            if (d < bestLeafDist) { bestLeafDist = d; bestLeaf = r; }
          } else {
            const top = r.y - r.ht;
            const bot = r.y + r.dp;
            const right = r.x + r.w;
            if (cx >= r.x - 6 && cx <= right + 6 && cy >= top - 6 && cy <= bot + 6) {
              const typeWeight = r.type === '[' ? 4 : 1;
              const area = r.w * (r.ht + r.dp) * typeWeight * filePenalty;
              if (area < bestBoxArea) { bestBoxArea = area; bestBox = r; }
            }
            const dx = cx < r.x ? r.x - cx : cx > right ? cx - right : 0;
            const dy = cy < top ? top - cy : cy > bot ? cy - bot : 0;
            const d = (dx + dy * 3) * filePenalty;
            if (d < bestNearDist) { bestNearDist = d; bestNear = r; }
          }
        }

        if (bestLeaf && bestLeafDist < 42) syncHit = bestLeaf;
        else if (bestBox) syncHit = bestBox;
        else if (bestLeaf && bestLeafDist < bestNearDist) syncHit = bestLeaf;
        else syncHit = bestNear;
      }

      // Verify SyncTeX hit against clicked PDF text; fall back to cross-file thesis scanner if needed
      const queryTokens = extractTokens(clickedText).filter(t => t.length >= 3);
      if (syncHit) {
        const wrapper = isWrapperLine(projDir, syncHit.file, syncHit.line);
        const textOk = !queryTokens.length || textMatchesNear(projDir, syncHit.file, syncHit.line, queryTokens);
        if (!wrapper && textOk) {
          return res.json({ ok: true, file: syncHit.file, line: syncHit.line, via: 'synctex' });
        }
        const scanned = searchTextAcrossThesis(projDir, mainFile, clickedText, pageRatio);
        if (scanned) {
          return res.json({ ok: true, file: scanned.file, line: scanned.line, via: 'text-scan' });
        }
        return res.json({ ok: true, file: syncHit.file, line: syncHit.line, via: 'synctex' });
      }

      // No SyncTeX hit (e.g. not compiled yet or unmapped) -> scan all thesis .tex files
      const scanned = searchTextAcrossThesis(projDir, mainFile, clickedText, pageRatio);
      if (scanned) {
        return res.json({ ok: true, file: scanned.file, line: scanned.line, via: 'text-scan' });
      }

      return res.json({ ok: false, error: 'Compile once to refresh SyncTeX, or tap directly on body text.' });
    } catch (err) {
      res.json({ ok: false, error: err.message });
    }
  });

  // SyncTeX Forward (Code line in ANY .tex chapter -> PDF page & box)
  app.post('/api/projects/:project/synctex/forward', (req, res) => {
    const project = safeName(req.params.project);
    const projDir = path.join(PROJECTS_DIR, project);
    const mainFile = String(req.body.mainFile || 'main.tex').replace(/\\/g, '/').replace(/^\/+/, '');
    const rawTarget = String(req.body.file || mainFile).replace(/\\/g, '/').replace(/^\/+/, '');
    const targetLine = parseInt(req.body.line, 10) || 1;

    try {
      const st = loadSynctex(projDir, mainFile);
      if (!st) return res.json({ ok: false, error: 'Compile once to generate SyncTeX data.' });

      const idx = buildProjectTexIndex(projDir);
      const resolvedTarget = resolveInputPath(rawTarget, projDir, idx) || rawTarget;
      let recs = st.byFile.get(resolvedTarget) || st.byFile.get(rawTarget) || [];
      if (!recs.length) {
        const low = resolvedTarget.toLowerCase();
        for (const [k, v] of st.byFile.entries()) {
          if (k.toLowerCase() === low || k.toLowerCase().endsWith('/' + low)) { recs = v; break; }
        }
      }
      if (!recs.length) {
        return res.json({ ok: false, error: `No SyncTeX records for ${rawTarget}. Make sure it is \\input from ${mainFile} and recompile.` });
      }

      let best = null, bestScore = Infinity;
      for (const r of recs) {
        const diff = Math.abs(r.line - targetLine);
        const dirPenalty = r.line < targetLine ? 0.35 : 0;
        const typePenalty = (r.type === '(' || r.type === 'h') && r.w > 0 ? 0 : 0.2;
        const score = diff + dirPenalty + typePenalty;
        if (score < bestScore) { bestScore = score; best = r; }
      }

      if (!best) return res.json({ ok: false, error: 'No matching PDF position found.' });
      res.json({
        ok: true,
        page: best.page,
        x: Math.max(0, best.x),
        y: Math.max(0, best.y - (best.ht || 10)),
        w: Math.max(best.w, 130),
        h: Math.max((best.ht + best.dp) || 0, 16),
        matchedLine: best.line
      });
    } catch (err) {
      res.json({ ok: false, error: err.message });
    }
  });
};
