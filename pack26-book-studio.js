const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { PDFDocument } = require('pdf-lib');

let resolveProjectAsset = null;
try {
  ({ resolveProjectAsset } = require('./pack23-compat'));
} catch {}

const BG_CACHE_DIR = '.draft_bg_cache';
const pageCountCache = new Map(); // fullPath -> { mtimeMs, size, pages }
const mergedTokens = new Map();   // token -> { filePath, downloadName, createdAt, isTemp }

function isLocalhostReq(req) {
  const ip = String(req.ip || req.socket?.remoteAddress || '');
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

function splitLineComment(line) {
  let esc = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\') { esc = !esc; continue; }
    if (line[i] === '%' && !esc) return [line.slice(0, i), line.slice(i)];
    esc = false;
  }
  return [line, ''];
}

// =========================================================================
// 1. CURSOR-PAGE (\includepdf) & CURSOR-SLIDE (Beamer) DRAFT ISOLATION
// =========================================================================
function findIncludePdfEntries(lines) {
  let beginIdx = -1;
  let endIdx = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const [code] = splitLineComment(lines[i]);
    if (beginIdx === -1 && /\\begin\s*\{document\}/.test(code)) beginIdx = i;
    else if (beginIdx !== -1 && /\\end\s*\{document\}/.test(code)) { endIdx = i; break; }
  }
  if (beginIdx === -1) return { beginIdx: -1, endIdx, entries: [] };

  const entries = [];
  for (let i = beginIdx + 1; i < endIdx; i++) {
    const [code] = splitLineComment(lines[i]);
    const m = code.match(/\\includepdf\s*(?:\[([^\]]*)\])?\s*\{([^}]+)\}/);
    if (m) {
      const opts = m[1] || '';
      const pm = opts.match(/\bpages\s*=\s*\{?\s*(\d+)\s*\}?/);
      entries.push({
        lineIdx: i,
        lineNum: i + 1,
        pageNum: pm ? parseInt(pm[1], 10) : null,
        pdfRef: m[2].trim(),
        seqNum: entries.length + 1
      });
    }
  }
  return { beginIdx, endIdx, entries };
}

function findBeamerFrames(lines) {
  const full = lines.join('\n');
  if (!/\\documentclass\s*(?:\[[^\]]*\])?\s*\{beamer\}/.test(full)) return null;

  let beginIdx = -1;
  let endIdx = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const [code] = splitLineComment(lines[i]);
    if (beginIdx === -1 && /\\begin\s*\{document\}/.test(code)) beginIdx = i;
    else if (beginIdx !== -1 && /\\end\s*\{document\}/.test(code)) { endIdx = i; break; }
  }
  if (beginIdx === -1) return null;

  const frames = [];
  let curStart = -1;
  let lastSecLine = '';
  for (let i = beginIdx + 1; i < endIdx; i++) {
    const [code] = splitLineComment(lines[i]);
    if (/\\(?:sub)?section\*?(?:\[[^\]]*\])?\{/.test(code) && curStart === -1) {
      lastSecLine = lines[i];
    }
    if (curStart === -1 && /\\begin\s*\{frame\}/.test(code)) {
      curStart = i;
    }
    if (curStart !== -1 && /\\end\s*\{frame\}/.test(code)) {
      frames.push({
        startIdx: curStart,
        endIdx: i,
        startLine: curStart + 1,
        endLine: i + 1,
        secLine: lastSecLine,
        slideNum: frames.length + 1
      });
      curStart = -1;
    }
  }
  return { beginIdx, endIdx, frames };
}

function detectDraftCursorSlot(projDir, targetFile, cursorLine) {
  if (!cursorLine || cursorLine < 1) return '';
  const full = path.join(projDir, targetFile);
  if (!fs.existsSync(full)) return '';
  let raw = '';
  try { raw = fs.readFileSync(full, 'utf8'); } catch { return ''; }
  const lines = raw.split(/\r?\n/);

  const inc = findIncludePdfEntries(lines);
  if (inc.entries.length >= 2) {
    const picked = inc.entries.find(e => e.lineNum >= cursorLine) || inc.entries[inc.entries.length - 1];
    return `includepdf:${picked.seqNum}:p${picked.pageNum || picked.seqNum}`;
  }

  const bf = findBeamerFrames(lines);
  if (bf && bf.frames.length >= 2) {
    const hit = bf.frames.find(f => cursorLine >= f.startLine && cursorLine <= f.endLine);
    if (hit) return `slide:${hit.slideNum}`;
  }
  return '';
}

function isolateDraftAtCursor(rawTex, cursorLine) {
  if (!cursorLine || cursorLine < 1) return null;
  const lines = String(rawTex || '').split(/\r?\n/);

  // Case A: Multi-\includepdf book layout (e.g. Colloquium Book Part 6)
  // Comments out all OTHER \includepdf lines so every macro/definition remains defined and only the cursor's page renders!
  const inc = findIncludePdfEntries(lines);
  if (inc.entries.length >= 2) {
    const picked = inc.entries.find(e => e.lineNum >= cursorLine) || inc.entries[inc.entries.length - 1];
    const nextLines = lines.map((ln, idx) => {
      if (idx === picked.lineIdx) return ln;
      if (inc.entries.some(e => e.lineIdx === idx)) {
        return `% [Draft-Isolated] ${ln}`;
      }
      return ln;
    });
    const label = picked.pageNum ? `p.${picked.pageNum}` : `Page ${picked.seqNum}`;
    return {
      content: nextLines.join('\n'),
      label,
      note: `Cursor page isolated (${label} of ${inc.entries.length})`,
      kind: 'includepdf'
    };
  }

  // Case B: Beamer multi-slide deck (isolates the exact frame containing the cursor)
  const bf = findBeamerFrames(lines);
  if (bf && bf.frames.length >= 2) {
    const hit = bf.frames.find(f => cursorLine >= f.startLine && cursorLine <= f.endLine);
    if (hit) {
      const out = [
        ...lines.slice(0, bf.beginIdx + 1),
        hit.secLine || '',
        ...lines.slice(hit.startIdx, hit.endIdx + 1),
        ...lines.slice(bf.endIdx)
      ];
      return {
        content: out.join('\n'),
        label: `Slide ${hit.slideNum}`,
        note: `Cursor slide isolated (Slide ${hit.slideNum} of ${bf.frames.length})`,
        kind: 'beamer'
      };
    }
  }

  return null;
}

// =========================================================================
// 2. AUTO-SPLIT SINGLE-PAGE PDF BACKGROUND CACHE (Strictly for Quick Draft)
// =========================================================================
async function getOrExtractSinglePdfPage(projDir, pdfFullPath, pageNumber1Based) {
  const st = fs.statSync(pdfFullPath);
  const hash = crypto
    .createHash('sha1')
    .update(`${pdfFullPath}|${st.size}|${Math.round(st.mtimeMs)}`)
    .digest('hex')
    .slice(0, 14);

  const cacheDir = path.join(projDir, BG_CACHE_DIR);
  fs.mkdirSync(cacheDir, { recursive: true });
  const cachedFile = path.join(cacheDir, `${hash}_p${pageNumber1Based}.pdf`);

  if (fs.existsSync(cachedFile) && fs.statSync(cachedFile).size > 200) {
    return { cachedFile, fromCache: true };
  }

  const srcBytes = fs.readFileSync(pdfFullPath);
  const srcDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();
  if (totalPages <= 1 || pageNumber1Based < 1 || pageNumber1Based > totalPages) {
    return null;
  }

  const singleDoc = await PDFDocument.create();
  const [copied] = await singleDoc.copyPages(srcDoc, [pageNumber1Based - 1]);
  singleDoc.addPage(copied);
  const outBytes = await singleDoc.save({ useObjectStreams: true });
  fs.writeFileSync(cachedFile, outBytes);
  return { cachedFile, fromCache: false };
}

async function optimizeDraftPdfBackgrounds(ctx, listFilesRecursive) {
  if (!ctx || ctx.compileMode !== 'draft' || !ctx.shadowWrap || !ctx.shadowWrap.wrapperFull) return;
  const { projDir, targetFile, shadowWrap } = ctx;
  if (!fs.existsSync(shadowWrap.wrapperFull)) return;

  let tex = '';
  try { tex = fs.readFileSync(shadowWrap.wrapperFull, 'utf8'); } catch { return; }

  const lines = tex.split(/\r?\n/);
  const projFiles = listFilesRecursive ? listFilesRecursive(projDir) : [];
  let bgCounter = 0;
  let changed = false;

  for (let i = 0; i < lines.length; i++) {
    const [code, comment] = splitLineComment(lines[i]);
    if (!code.includes('\\includepdf')) continue;

    const m = code.match(/(\\includepdf\s*\[)([^\]]*)(\]\s*\{)([^}]+)(\})/);
    if (!m) continue;

    const opts = m[2];
    const pdfArg = m[4].trim();
    const pm = opts.match(/\bpages\s*=\s*\{?\s*(\d+)\s*\}?/);
    // Only split when a single integer page is requested (e.g. pages={5} or pages=5)
    if (!pm || /pages\s*=\s*\{[^}]*[-,]/.test(opts)) continue;

    const pageNum = parseInt(pm[1], 10);
    if (!pageNum || pageNum < 1) continue;

    // Locate the actual background PDF on disk
    let pdfFull = path.join(shadowWrap.wrapperDir, pdfArg);
    if (!fs.existsSync(pdfFull)) pdfFull = path.join(projDir, pdfArg);
    if (!fs.existsSync(pdfFull) && resolveProjectAsset) {
      const hit = resolveProjectAsset(pdfArg, targetFile, projFiles, ['.pdf']);
      if (hit) pdfFull = path.join(projDir, hit.rel);
    }
    if (!fs.existsSync(pdfFull)) continue;

    // Skip tiny PDFs (< 1.5 MB) since they are already instant
    const stat = fs.statSync(pdfFull);
    if (stat.size < 1.5 * 1024 * 1024) continue;

    try {
      const extracted = await getOrExtractSinglePdfPage(projDir, pdfFull, pageNum);
      if (!extracted) continue;

      const stageName = `_turbo_bg_${++bgCounter}.pdf`;
      const stageDest = path.join(shadowWrap.wrapperDir, stageName);
      try { if (fs.existsSync(stageDest)) fs.unlinkSync(stageDest); } catch {}
      try { fs.linkSync(extracted.cachedFile, stageDest); }
      catch { fs.copyFileSync(extracted.cachedFile, stageDest); }

      const newOpts = opts.replace(/\bpages\s*=\s*\{?\s*\d+\s*\}?/, 'pages={1}');
      const replacedCode = code.replace(m[0], `${m[1]}${newOpts}${m[3]}${stageName}${m[5]}`);
      lines[i] = replacedCode + comment;
      changed = true;

      const note = extracted.fromCache
        ? `1-page bg cache hit (p.${pageNum})`
        : `1-page bg extracted & cached (p.${pageNum})`;
      ctx.draftNotes = [...(ctx.draftNotes || []), note];
    } catch {}
  }

  if (changed) {
    fs.writeFileSync(shadowWrap.wrapperFull, lines.join('\n'), 'utf8');
  }
}

// =========================================================================
// 3. 1-CLICK BOOK PDF MERGER API
// =========================================================================
async function getPdfPageCountFast(fullPath) {
  try {
    const st = fs.statSync(fullPath);
    const cached = pageCountCache.get(fullPath);
    if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size) {
      return cached.pages;
    }
    const bytes = fs.readFileSync(fullPath);
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    const pages = doc.getPageCount();
    pageCountCache.set(fullPath, { mtimeMs: st.mtimeMs, size: st.size, pages });
    return pages;
  } catch {
    return null;
  }
}

function parsePageSpec(spec, totalPages) {
  const s = String(spec || '').trim().toLowerCase();
  if (!s || s === 'all' || s === '*') {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  const indices = [];
  for (const part of s.split(',')) {
    const t = part.trim();
    if (!t) continue;
    const rangeM = t.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeM) {
      let a = Math.max(1, parseInt(rangeM[1], 10));
      let b = Math.min(totalPages, parseInt(rangeM[2], 10));
      if (a <= b) {
        for (let p = a; p <= b; p++) indices.push(p - 1);
      } else {
        for (let p = a; p >= b; p--) indices.push(p - 1);
      }
    } else if (/^\d+$/.test(t)) {
      const p = parseInt(t, 10);
      if (p >= 1 && p <= totalPages) indices.push(p - 1);
    }
  }
  return indices;
}

function registerPack26Routes(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive }) {
  // List PDFs in active project (or across all projects)
  app.get('/api/book-merger/pdfs', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    try {
      const scopeAll = req.query.all === '1';
      const reqProj = req.query.project ? safeName(String(req.query.project)) : '';
      const projNames = scopeAll
        ? fs.readdirSync(PROJECTS_DIR, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('.')).map(d => d.name).sort()
        : (reqProj ? [reqProj] : []);

      const pdfs = [];
      for (const proj of projNames) {
        const dir = path.join(PROJECTS_DIR, proj);
        if (!fs.existsSync(dir)) continue;
        const files = listFilesRecursive(dir).filter(f => f.toLowerCase().endsWith('.pdf'));
        for (const rel of files) {
          const full = path.join(dir, rel);
          let st;
          try { st = fs.statSync(full); } catch { continue; }
          const pages = await getPdfPageCountFast(full);
          pdfs.push({
            project: proj,
            file: rel,
            sizeBytes: st.size,
            mtimeMs: st.mtimeMs,
            pages
          });
        }
      }

      pdfs.sort((a, b) => a.project.localeCompare(b.project) || a.file.localeCompare(b.file, undefined, { numeric: true }));
      res.json({ ok: true, pdfs });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Merge selected PDFs in exact order
  app.post('/api/book-merger/merge', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    try {
      const items = Array.isArray(req.body.items) ? req.body.items : [];
      if (!items.length) return res.status(400).json({ error: 'Select at least one PDF to merge.' });

      let outBase = String(req.body.outputName || 'Merged_Book').trim().replace(/[\\/:*?"<>|]+/g, '_');
      if (!outBase.toLowerCase().endsWith('.pdf')) outBase += '.pdf';
      const saveToProj = req.body.saveToProject ? safeName(String(req.body.saveToProject)) : '';

      const mergedDoc = await PDFDocument.create();
      let totalPages = 0;

      for (const it of items) {
        const proj = safeName(String(it.project || ''));
        const file = String(it.file || '').replace(/\\/g, '/').replace(/^\/+/, '');
        const full = resolveInProject(proj, file);
        if (!full || !fs.existsSync(full)) {
          return res.status(404).json({ error: `PDF not found: ${proj}/${file}` });
        }
        const bytes = fs.readFileSync(full);
        const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const indices = parsePageSpec(it.pages, srcDoc.getPageCount());
        if (!indices.length) continue;
        const copied = await mergedDoc.copyPages(srcDoc, indices);
        for (const page of copied) {
          mergedDoc.addPage(page);
          totalPages++;
        }
      }

      if (totalPages === 0) {
        return res.status(400).json({ error: 'No valid pages matched your selection.' });
      }

      const outBytes = await mergedDoc.save({ useObjectStreams: true });
      const token = crypto.randomBytes(10).toString('hex');
      let destPath = path.join(os.tmpdir(), `ls_merged_${token}.pdf`);
      let isTemp = true;
      let savedRel = null;

      if (saveToProj) {
        const savedFull = resolveInProject(saveToProj, outBase);
        if (savedFull) {
          fs.mkdirSync(path.dirname(savedFull), { recursive: true });
          fs.writeFileSync(savedFull, outBytes);
          destPath = savedFull;
          isTemp = false;
          savedRel = outBase;
        }
      }
      if (isTemp) {
        fs.writeFileSync(destPath, outBytes);
      }

      mergedTokens.set(token, { filePath: destPath, downloadName: outBase, createdAt: Date.now(), isTemp });
      // Auto-expire temp files after 15 minutes
      setTimeout(() => {
        const rec = mergedTokens.get(token);
        if (rec) {
          mergedTokens.delete(token);
          if (rec.isTemp) fs.unlink(rec.filePath, () => {});
        }
      }, 15 * 60 * 1000);

      res.json({
        ok: true,
        totalPages,
        sizeBytes: outBytes.length,
        downloadName: outBase,
        downloadUrl: `/api/book-merger/download/${token}`,
        savedRel
      });
    } catch (err) {
      res.status(500).json({ error: 'PDF merge failed: ' + err.message });
    }
  });

  // Stream merged PDF download cleanly
  app.get('/api/book-merger/download/:token', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).send('Host only');
    const rec = mergedTokens.get(req.params.token);
    if (!rec || !fs.existsSync(rec.filePath)) return res.status(404).send('Merged PDF expired.');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${rec.downloadName.replace(/"/g, '')}"`);
    const stream = fs.createReadStream(rec.filePath);
    stream.pipe(res);
  });

  // Clear cached 1-page draft backgrounds for a project
  app.post('/api/projects/:project/clear-draft-bg-cache', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    const projDir = path.join(PROJECTS_DIR, safeName(req.params.project));
    const cacheDir = path.join(projDir, BG_CACHE_DIR);
    let removed = 0;
    if (fs.existsSync(cacheDir)) {
      try {
        removed = fs.readdirSync(cacheDir).length;
        fs.rmSync(cacheDir, { recursive: true, force: true });
      } catch {}
    }
    res.json({ ok: true, removed });
  });
}

module.exports = {
  detectDraftCursorSlot,
  isolateDraftAtCursor,
  optimizeDraftPdfBackgrounds,
  registerPack26Routes
};
