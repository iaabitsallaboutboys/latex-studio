/**
 * LoTusX Studio Web WASM Edition — Virtual Local Backend Shim
 *
 * Loaded BEFORE all public/ scripts inside docs/app/.
 * Intercepts /api/... and /files/... requests locally in the browser using:
 *   - IndexedDB virtual filesystem (lotusx_studio_web_fs_v1) for projects,
 *     text/binary files, compiled PDFs, Google Docs version history, custom
 *     templates, and snippets (keeping LotusDB's TeX Live WASM cache intact).
 *   - Existing SwiftLaTeX pdfTeX WebAssembly compiler (window.LotusCompiler)
 *     for /compile and /tikz-sandbox / /tikz-preview.
 *   - Direct browser REST calls to Gemini API using the user's private key
 *     stored in localStorage.
 *   - In-browser pure-JS ports of Root Detection, Smart Lint, BibTeX/Search,
 *     Math Research Tools, Home Enrichment, and pdf-lib Book PDF Merger.
 *   - Graceful Web Mode UI cleanup (hiding Wi-Fi LAN Share, Termux Git Sync,
 *     and Android APK Updater) plus a live WASM Readiness Badge.
 */
(function (global) {
  'use strict';

  if (global.__lsWebModeInstalled) return;
  global.__lsWebModeInstalled = true;

  const origFetch = global.fetch.bind(global);
  global.__lsWebMode = true;
  global.__lsOrigFetch = origFetch;

  /* =========================================================================
   * 1. iOS / iPadOS DETECTION & SAFE PDF DPR HELPERS
   * ========================================================================= */
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  const platform = (typeof navigator !== 'undefined' && navigator.platform) || '';
  const maxTouch = (typeof navigator !== 'undefined' && navigator.maxTouchPoints) || 0;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (platform === 'MacIntel' && maxTouch > 1);

  global.__lsIsIOS = isIOS;
  global.__lsSafePdfDpr = function () {
    const d = global.devicePixelRatio || 1;
    return isIOS ? Math.min(d, 1.5) : Math.min(d, 2.25);
  };
  global.__lsSafePdfOutputScale = function (dpr) {
    const d = dpr || global.devicePixelRatio || 1;
    return isIOS ? Math.min(1.75, Math.max(1.25, d)) : Math.min(3.0, Math.max(2.25, d * 1.5));
  };

  /* =========================================================================
   * 2. UTILITIES: ENCODING, MIME, PATHS, SAFE HTML
   * ========================================================================= */
  const textEncoder = new TextEncoder();
  const textDecoder = new TextDecoder('utf-8', { fatal: false });

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;'
    }[c]));
  }

  function safeName(raw) {
    const s = String(raw || '')
      .replace(/\\/g, '')
      .replace(/\//g, '')
      .replace(/\.\./g, '')
      .replace(/[\x00-\x1f<>:"|?*]/g, '')
      .trim();
    return s && s !== '.' && s !== '..' ? s : '';
  }

  function normalizePath(rawPath) {
    const parts = String(rawPath || '')
      .replace(/\\/g, '/')
      .split('/')
      .map((s) => s.trim())
      .filter((s) => s && s !== '.' && s !== '..');
    return parts.join('/');
  }

  function posixDirname(p) {
    const i = String(p || '').lastIndexOf('/');
    return i <= 0 ? '.' : p.slice(0, i);
  }

  function posixBasename(p) {
    const s = String(p || '');
    const i = s.lastIndexOf('/');
    return i === -1 ? s : s.slice(i + 1);
  }

  function posixJoin(a, b) {
    const parts = (String(a || '') + '/' + String(b || '')).replace(/\\/g, '/').split('/');
    const out = [];
    for (const seg of parts) {
      if (!seg || seg === '.') continue;
      if (seg === '..') out.pop();
      else out.push(seg);
    }
    return out.join('/');
  }

  function posixExtname(p) {
    const base = posixBasename(p);
    const i = base.lastIndexOf('.');
    return i <= 0 ? '' : base.slice(i);
  }

  const HIDDEN_BUILD_RE = /\.(aux|bbl|blg|toc|out|nav|snm|vrb|lof|lot|fls|fdb_latexmk|log|bcf|run\.xml|synctex\.gz|xdv|idx|ilg|ind|glo|gls|acn|acr|alg)$/i;
  const TEXT_EXT_RE = /\.(tex|ltx|bib|sty|cls|txt|md|cfg|def|bst|json|csv|svg|xml|yml|yaml|js|css|html|sh|py|lua|mp|asy|tikz|pgf)$/i;
  const HISTORY_TEXT_EXT_RE = /\.(tex|bib|sty|cls|txt|md|cfg|def|bst|json|csv)$/i;
  const MAX_HISTORY_SNAPSHOTS = 120;
  const MAX_SAFETY_SNAPSHOTS = 35;
  const AUTO_SNAP_INTERVAL_MS = 2 * 60 * 1000;

  function isHiddenBuildFile(name) {
    if (!name) return true;
    if (name === '.latex-studio.json') return false;
    return (
      name.startsWith('.') ||
      name.startsWith('_turbo_') ||
      name === '__MACOSX' ||
      name === '.tikz_sandbox' ||
      name === '.draft_bg_cache' ||
      HIDDEN_BUILD_RE.test(name)
    );
  }

  function isVisibleRelPath(relPath) {
    const segs = normalizePath(relPath).split('/').filter(Boolean);
    if (!segs.length) return false;
    return segs.every((s) => !isHiddenBuildFile(s));
  }

  function getMimeType(filePath) {
    const ext = posixExtname(filePath).toLowerCase();
    const map = {
      '.pdf': 'application/pdf',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.bmp': 'image/bmp',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
      '.tex': 'text/plain; charset=utf-8',
      '.ltx': 'text/plain; charset=utf-8',
      '.bib': 'text/plain; charset=utf-8',
      '.sty': 'text/plain; charset=utf-8',
      '.cls': 'text/plain; charset=utf-8',
      '.txt': 'text/plain; charset=utf-8',
      '.md': 'text/markdown; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.csv': 'text/csv; charset=utf-8',
      '.zip': 'application/zip',
      '.ttf': 'font/ttf',
      '.otf': 'font/otf',
      '.woff': 'font/woff',
      '.woff2': 'font/woff2'
    };
    return map[ext] || 'application/octet-stream';
  }

  function looksLikeTextBytes(bytes, filePath) {
    if (TEXT_EXT_RE.test(String(filePath || ''))) return true;
    if (/\.(png|jpe?g|gif|webp|bmp|pdf|eps|ttf|otf|woff2?|zip|gz|ico)$/i.test(String(filePath || ''))) return false;
    const len = Math.min(bytes.byteLength, 2048);
    if (len === 0) return true;
    let nonPrint = 0;
    for (let i = 0; i < len; i++) {
      const b = bytes[i];
      if (b === 0) return false;
      if (b < 9 || (b > 13 && b < 32)) nonPrint++;
    }
    return nonPrint / len < 0.08;
  }

  function jsonResponse(data, status = 200, extraHeaders = {}) {
    return new Response(JSON.stringify(data), {
      status,
      headers: Object.assign({
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      }, extraHeaders)
    });
  }

  function textResponse(body, status = 200, contentType = 'text/plain; charset=utf-8', extraHeaders = {}) {
    return new Response(body, {
      status,
      headers: Object.assign({
        'Content-Type': contentType,
        'Cache-Control': 'no-store'
      }, extraHeaders)
    });
  }

  function binaryResponse(bytesOrBlob, contentType, status = 200, downloadName = '') {
    const headers = {
      'Content-Type': contentType || 'application/octet-stream',
      'Cache-Control': 'no-store'
    };
    if (downloadName) {
      headers['Content-Disposition'] = `attachment; filename="${String(downloadName).replace(/"/g, '')}"`;
    }
    return new Response(bytesOrBlob, { status, headers });
  }

  function fastHashString(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16);
  }

  function fastHashBytes(bytes) {
    let h = 2166136261 >>> 0;
    const step = Math.max(1, Math.floor(bytes.byteLength / 4096));
    for (let i = 0; i < bytes.byteLength; i += step) {
      h ^= bytes[i];
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= bytes.byteLength;
    return (h >>> 0).toString(16);
  }

  function makeId(prefix = 'id') {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return `${prefix}_${global.crypto.randomUUID().slice(0, 12)}`;
    }
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function bytesToBase64(bytes) {
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
    const chunkSize = 0x8000;
    const parts = [];
    for (let i = 0; i < arr.length; i += chunkSize) {
      const sub = arr.subarray(i, Math.min(i + chunkSize, arr.length));
      parts.push(String.fromCharCode.apply(null, sub));
    }
    return btoa(parts.join(''));
  }

  function base64ToBytes(b64) {
    const binStr = atob(String(b64 || ''));
    const out = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      out[i] = binStr.charCodeAt(i);
    }
    return out;
  }

  async function readRequestJson(init) {
    if (!init || init.body == null) return {};
    if (typeof init.body === 'string') {
      try { return JSON.parse(init.body || '{}'); } catch { return {}; }
    }
    if (init.body instanceof URLSearchParams) {
      const obj = {};
      for (const [k, v] of init.body.entries()) obj[k] = v;
      return obj;
    }
    return {};
  }

  function stripLineComment(line) {
    if (global.__lsWebAnalyzers && typeof global.__lsWebAnalyzers.stripLineComment === 'function') {
      return global.__lsWebAnalyzers.stripLineComment(line);
    }
    const s = String(line || '');
    let esc = false;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '\\') { esc = !esc; continue; }
      if (s[i] === '%' && !esc) return s.slice(0, i);
      esc = false;
    }
    return s;
  }

  function stripComments(src) {
    return String(src || '').split(/\r?\n/).map(stripLineComment).join('\n');
  }

  function readBalanced(str, startIdx, openCh = '{', closeCh = '}') {
    if (global.__lsWebAnalyzers && typeof global.__lsWebAnalyzers.readBalanced === 'function') {
      return global.__lsWebAnalyzers.readBalanced(str, startIdx, openCh, closeCh);
    }
    if (!str || str[startIdx] !== openCh) return null;
    let depth = 0;
    for (let i = startIdx; i < str.length; i++) {
      if (str[i] === '\\') { i++; continue; }
      if (str[i] === openCh) depth++;
      else if (str[i] === closeCh) {
        depth--;
        if (depth === 0) return { content: str.slice(startIdx + 1, i), end: i + 1 };
      }
    }
    return null;
  }

  /* =========================================================================
   * 3. INDEXEDDB VIRTUAL FILESYSTEM (lotusx_studio_web_fs_v1)
   * ========================================================================= */
  const FS_DB_NAME = 'lotusx_studio_web_fs_v1';
  const FS_DB_VERSION = 1;
  const STORES = {
    PROJECTS: 'projects',
    FILES: 'files',
    HISTORY: 'history',
    TEMPLATES: 'templates',
    KV: 'kv'
  };

  const DEFAULT_SNIPPETS = [
    {
      id: 'snip_thm_proof',
      title: 'Theorem + Proof',
      category: 'Environments',
      body: '\\begin{theorem}\\label{thm:$0}\n  $SEL\n\\end{theorem}\n\\begin{proof}\n  \n\\end{proof}\n'
    },
    {
      id: 'snip_align',
      title: 'Align*',
      category: 'Math',
      body: '\\begin{align*}\n  $SEL$0 &= \\\\\n  &= \n\\end{align*}\n'
    },
    {
      id: 'snip_cases',
      title: 'Cases',
      category: 'Math',
      body: '\\begin{cases}\n  $0 & \\text{if } , \\\\\n  & \\text{otherwise.}\n\\end{cases}'
    },
    {
      id: 'snip_def',
      title: 'Definition',
      category: 'Environments',
      body: '\\begin{definition}\\label{def:$0}\n  $SEL\n\\end{definition}\n'
    }
  ];

  let fsDbPromise = null;
  let initPromise = null;
  const summaryBlobUrlCache = new Map(); // `${project}::${pdfRel}::${mtimeMs}` -> blobUrl
  const lastAutoSnapByProject = new Map();

  function openFsDb() {
    if (fsDbPromise) return fsDbPromise;
    fsDbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(FS_DB_NAME, FS_DB_VERSION);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(STORES.PROJECTS)) {
          db.createObjectStore(STORES.PROJECTS, { keyPath: 'name' });
        }
        if (!db.objectStoreNames.contains(STORES.FILES)) {
          const fs = db.createObjectStore(STORES.FILES, { keyPath: 'key' });
          fs.createIndex('project', 'project', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.HISTORY)) {
          const hs = db.createObjectStore(STORES.HISTORY, { keyPath: 'key' });
          hs.createIndex('project', 'project', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.TEMPLATES)) {
          db.createObjectStore(STORES.TEMPLATES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.KV)) {
          db.createObjectStore(STORES.KV, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        fsDbPromise = null;
        reject(req.error || new Error('Failed to open Web FS IndexedDB'));
      };
    });
    return fsDbPromise;
  }

  function reqP(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB request failed'));
    });
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    });
  }

  function fileKey(project, relPath) {
    return `${project}::${normalizePath(relPath)}`;
  }

  function historyKey(project, id) {
    return `${project}::${id}`;
  }

  async function kvGet(key, fallback = null) {
    const db = await openFsDb();
    const tx = db.transaction(STORES.KV, 'readonly');
    const row = await reqP(tx.objectStore(STORES.KV).get(key));
    return row ? row.value : fallback;
  }

  async function kvSet(key, value) {
    const db = await openFsDb();
    const tx = db.transaction(STORES.KV, 'readwrite');
    tx.objectStore(STORES.KV).put({ key, value });
    await txDone(tx);
  }

  async function listProjectsRaw() {
    const db = await openFsDb();
    const tx = db.transaction(STORES.PROJECTS, 'readonly');
    const rows = await reqP(tx.objectStore(STORES.PROJECTS).getAll());
    return Array.isArray(rows) ? rows : [];
  }

  async function getProjectMeta(name) {
    const clean = safeName(name);
    if (!clean) return null;
    const db = await openFsDb();
    const tx = db.transaction(STORES.PROJECTS, 'readonly');
    return (await reqP(tx.objectStore(STORES.PROJECTS).get(clean))) || null;
  }

  async function putProjectMeta(meta) {
    const db = await openFsDb();
    const tx = db.transaction(STORES.PROJECTS, 'readwrite');
    tx.objectStore(STORES.PROJECTS).put(meta);
    await txDone(tx);
    return meta;
  }

  async function getProjectFileEntry(project, relPath) {
    const cleanProj = safeName(project);
    const cleanPath = normalizePath(relPath);
    if (!cleanProj || !cleanPath) return null;
    const db = await openFsDb();
    const tx = db.transaction(STORES.FILES, 'readonly');
    const row = await reqP(tx.objectStore(STORES.FILES).get(fileKey(cleanProj, cleanPath)));
    if (!row) return null;
    return {
      project: row.project,
      path: row.path,
      isBinary: !!row.isBinary,
      text: row.isBinary ? '' : String(row.text || ''),
      binary: row.isBinary && row.binary ? new Uint8Array(row.binary) : null,
      size: row.size || 0,
      mtimeMs: row.mtimeMs || Date.now()
    };
  }

  async function getProjectFilesMap(project, includeHidden = false) {
    const cleanProj = safeName(project);
    if (!cleanProj) return {};
    const db = await openFsDb();
    const tx = db.transaction(STORES.FILES, 'readonly');
    const rows = await reqP(tx.objectStore(STORES.FILES).index('project').getAll(cleanProj));
    const map = {};
    for (const row of rows || []) {
      if (!includeHidden && !isVisibleRelPath(row.path)) continue;
      map[row.path] = {
        path: row.path,
        isBinary: !!row.isBinary,
        text: row.isBinary ? '' : String(row.text || ''),
        binary: row.isBinary && row.binary ? new Uint8Array(row.binary) : null,
        size: row.size || 0,
        mtimeMs: row.mtimeMs || Date.now()
      };
    }
    return map;
  }

  async function putProjectFile(project, relPath, content, isBinary) {
    const cleanProj = safeName(project);
    const cleanPath = normalizePath(relPath);
    if (!cleanProj || !cleanPath) throw new Error('Invalid file path');
    const now = Date.now();
    let bin = null;
    let txt = '';
    let size = 0;
    const treatBin = Boolean(isBinary || content instanceof Uint8Array || content instanceof ArrayBuffer);
    if (treatBin) {
      bin = content instanceof Uint8Array ? new Uint8Array(content) : new Uint8Array(content || 0);
      size = bin.byteLength;
    } else {
      txt = String(content == null ? '' : content);
      size = textEncoder.encode(txt).byteLength;
    }
    const db = await openFsDb();
    const tx = db.transaction([STORES.FILES, STORES.PROJECTS], 'readwrite');
    tx.objectStore(STORES.FILES).put({
      key: fileKey(cleanProj, cleanPath),
      project: cleanProj,
      path: cleanPath,
      isBinary: treatBin,
      text: treatBin ? '' : txt,
      binary: treatBin ? bin : null,
      size,
      mtimeMs: now
    });
    const projReq = tx.objectStore(STORES.PROJECTS).get(cleanProj);
    projReq.onsuccess = () => {
      if (projReq.result) {
        projReq.result.updatedAt = now;
        tx.objectStore(STORES.PROJECTS).put(projReq.result);
      }
    };
    await txDone(tx);
    if (cleanPath.toLowerCase().endsWith('.pdf')) {
      revokeSummaryBlobsForProject(cleanProj, cleanPath);
    }
    return { path: cleanPath, isBinary: treatBin, text: txt, binary: bin, size, mtimeMs: now };
  }

  async function deleteProjectFile(project, relPath) {
    const cleanProj = safeName(project);
    const cleanPath = normalizePath(relPath);
    if (!cleanProj || !cleanPath) return;
    const db = await openFsDb();
    const tx = db.transaction([STORES.FILES, STORES.PROJECTS], 'readwrite');
    tx.objectStore(STORES.FILES).delete(fileKey(cleanProj, cleanPath));
    const projReq = tx.objectStore(STORES.PROJECTS).get(cleanProj);
    projReq.onsuccess = () => {
      const meta = projReq.result;
      if (meta) {
        meta.updatedAt = Date.now();
        if (meta.manualRoot === cleanPath) meta.manualRoot = null;
        tx.objectStore(STORES.PROJECTS).put(meta);
      }
    };
    await txDone(tx);
    if (cleanPath.toLowerCase().endsWith('.pdf')) {
      revokeSummaryBlobsForProject(cleanProj, cleanPath);
    }
  }

  function revokeSummaryBlobsForProject(project, specificRel = null) {
    const prefix = specificRel ? `${project}::${specificRel}::` : `${project}::`;
    for (const [k, url] of summaryBlobUrlCache.entries()) {
      if (k.startsWith(prefix)) {
        try { URL.revokeObjectURL(url); } catch {}
        summaryBlobUrlCache.delete(k);
      }
    }
  }

  function getOrCreateSummaryPdfBlobUrl(project, pdfRel, entry) {
    if (!entry || !entry.binary || !entry.binary.byteLength) return null;
    const cacheKey = `${project}::${pdfRel}::${entry.mtimeMs || 0}`;
    if (summaryBlobUrlCache.has(cacheKey)) {
      return summaryBlobUrlCache.get(cacheKey);
    }
    revokeSummaryBlobsForProject(project, pdfRel);
    const url = URL.createObjectURL(new Blob([entry.binary], { type: 'application/pdf' }));
    summaryBlobUrlCache.set(cacheKey, url);
    return url;
  }

  async function createProjectWithFiles(rawName, filesMap, opts = {}) {
    const cleanName = safeName(rawName || 'Untitled').replace(/\s+/g, '_') || 'Untitled';
    const existing = await getProjectMeta(cleanName);
    if (existing && !opts.allowOverwrite) {
      throw new Error('Project already exists');
    }
    const now = Date.now();
    const meta = {
      name: cleanName,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: opts.lastOpenedAt || null,
      lastOpenedFile: opts.lastOpenedFile || null,
      manualRoot: opts.manualRoot || null,
      emptyDirs: Array.isArray(opts.emptyDirs) ? opts.emptyDirs : []
    };
    const db = await openFsDb();
    const tx = db.transaction([STORES.PROJECTS, STORES.FILES], 'readwrite');
    tx.objectStore(STORES.PROJECTS).put(meta);
    const fStore = tx.objectStore(STORES.FILES);
    for (const [rawPath, val] of Object.entries(filesMap || {})) {
      const p = normalizePath(rawPath);
      if (!p) continue;
      if (val instanceof Uint8Array) {
        fStore.put({
          key: fileKey(cleanName, p),
          project: cleanName,
          path: p,
          isBinary: true,
          text: '',
          binary: new Uint8Array(val),
          size: val.byteLength,
          mtimeMs: now
        });
      } else if (val && typeof val === 'object' && val.isBinary && val.binary) {
        const b = val.binary instanceof Uint8Array ? new Uint8Array(val.binary) : new Uint8Array(val.binary);
        fStore.put({
          key: fileKey(cleanName, p),
          project: cleanName,
          path: p,
          isBinary: true,
          text: '',
          binary: b,
          size: b.byteLength,
          mtimeMs: val.mtimeMs || now
        });
      } else {
        const txt = typeof val === 'string' ? val : String((val && val.text) || '');
        fStore.put({
          key: fileKey(cleanName, p),
          project: cleanName,
          path: p,
          isBinary: false,
          text: txt,
          binary: null,
          size: textEncoder.encode(txt).byteLength,
          mtimeMs: (val && val.mtimeMs) || now
        });
      }
    }
    await txDone(tx);
    return meta;
  }

  async function uniqueProjectName(rawBase) {
    const clean = safeName(String(rawBase || 'Imported_Project').replace(/\.zip$/i, ''))
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Imported_Project';
    let candidate = clean;
    let n = 2;
    while (await getProjectMeta(candidate)) {
      candidate = `${clean}_${n++}`;
    }
    return candidate;
  }

  async function deleteProjectAll(project) {
    const clean = safeName(project);
    if (!clean) return;
    const db = await openFsDb();
    const tx = db.transaction([STORES.PROJECTS, STORES.FILES, STORES.HISTORY], 'readwrite');
    tx.objectStore(STORES.PROJECTS).delete(clean);

    const fIdx = tx.objectStore(STORES.FILES).index('project');
    const fReq = fIdx.getAllKeys(clean);
    fReq.onsuccess = () => {
      const fStore = tx.objectStore(STORES.FILES);
      for (const k of fReq.result || []) fStore.delete(k);
    };

    const hIdx = tx.objectStore(STORES.HISTORY).index('project');
    const hReq = hIdx.getAllKeys(clean);
    hReq.onsuccess = () => {
      const hStore = tx.objectStore(STORES.HISTORY);
      for (const k of hReq.result || []) hStore.delete(k);
    };
    await txDone(tx);
    revokeSummaryBlobsForProject(clean);
    compileHashCache.delete(clean);
    tikzPdfMap.delete(clean);
    lastAutoSnapByProject.delete(clean);
  }

  function getTemplatesSource() {
    const wt = global.__LS_WEB_TEMPLATES || {};
    const rich = wt.RICH_TEMPLATES || {};
    const basic = wt.TEMPLATES || {};
    return { rich, basic };
  }

  function fallbackTemplate(name) {
    return {
      'main.tex': `\\documentclass[11pt]{article}\n\\usepackage{amsmath, amssymb}\n\\title{${name || 'Document Title'}}\n\\begin{document}\n\\maketitle\nHello from LoTusX Studio!\n\\end{document}\n`
    };
  }

  let storagePersistedState = null;

  async function requestPersistentStorage() {
    try {
      if (navigator.storage && typeof navigator.storage.persisted === 'function') {
        let persisted = await navigator.storage.persisted();
        if (!persisted && typeof navigator.storage.persist === 'function') {
          persisted = await navigator.storage.persist();
        }
        storagePersistedState = Boolean(persisted);
        return storagePersistedState;
      }
    } catch {}
    storagePersistedState = false;
    return false;
  }

  global.__lsGetStorageStatus = async function () {
    let persisted = storagePersistedState;
    let usageBytes = 0;
    let quotaBytes = 0;
    try {
      if (navigator.storage && typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
        storagePersistedState = Boolean(persisted);
      }
      if (navigator.storage && typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate();
        usageBytes = est && typeof est.usage === 'number' ? est.usage : 0;
        quotaBytes = est && typeof est.quota === 'number' ? est.quota : 0;
      }
    } catch {}
    return { persisted: Boolean(persisted), usageBytes, quotaBytes, mode: 'web' };
  };

  async function ensureInitialized() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      await openFsDb();
      requestPersistentStorage().catch(() => {});
      const seeded = await kvGet('seeded_v1', false);
      const existing = await listProjectsRaw();
      if (existing.length > 0) {
        if (!seeded) await kvSet('seeded_v1', true);
      } else if (!seeded) {
        let migratedCount = 0;
        // Migrate any existing projects from legacy mini docs/app IndexedDB (LotusDB)
        if (global.LotusDB && typeof global.LotusDB.listProjects === 'function') {
          try {
            const legacyProjs = await global.LotusDB.listProjects();
            for (const lp of legacyProjs || []) {
              const pname = await uniqueProjectName(lp.name || 'Imported');
              const lfiles = await global.LotusDB.getProjectFiles(lp.id);
              const outMap = {};
              for (const [fPath, fObj] of Object.entries(lfiles || {})) {
                if (fObj.isBinary && fObj.binary) {
                  outMap[fPath] = { isBinary: true, binary: fObj.binary };
                } else {
                  outMap[fPath] = { isBinary: false, text: String(fObj.text || '') };
                }
              }
              try {
                const lpdf = await global.LotusDB.getProjectPdf(lp.id);
                if (lpdf && lpdf.pdf && lpdf.pdf.byteLength) {
                  const root = lp.rootFile || 'main.tex';
                  outMap[root.replace(/\.tex$/i, '.pdf')] = { isBinary: true, binary: lpdf.pdf };
                }
              } catch {}
              await createProjectWithFiles(pname, outMap, {
                manualRoot: lp.rootFile || null,
                lastOpenedAt: lp.openedAt || Date.now()
              });
              migratedCount++;
            }
          } catch (_) {}
        }

        if (migratedCount === 0) {
          const { rich, basic } = getTemplatesSource();
          const beamerFiles = rich.beamer_defense || (basic.beamer ? { 'main.tex': basic.beamer } : fallbackTemplate('Welcome Beamer'));
          const articleFiles = rich.academic_article || (basic.article ? { 'main.tex': basic.article } : fallbackTemplate('Welcome Article'));
          await createProjectWithFiles('Welcome_Beamer', beamerFiles, { allowOverwrite: false, lastOpenedAt: Date.now() });
          await createProjectWithFiles('Welcome_Article', articleFiles, { allowOverwrite: false, lastOpenedAt: Date.now() - 1000 });
        }

        await kvSet('seeded_v1', true);
      }

      const snips = await kvGet('snippets', null);
      if (!Array.isArray(snips)) {
        await kvSet('snippets', DEFAULT_SNIPPETS.slice());
      }
    })();
    return initPromise;
  }

  /* =========================================================================
   * 4. PURE-JS PORTS: ROOT DETECT, HOME ENRICH, SMART LINT, BIB, TIKZ PREAMBLE
   * ========================================================================= */
  function normalizeRelTex(relPath) {
    return String(relPath || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '').replace(/^\.\//, '');
  }

  function normalizeIncludeTarget(rawTarget, fromRel, lowerMap) {
    const p = String(rawTarget || '').trim().replace(/\\/g, '/').replace(/^\.\//, '');
    if (!p) return null;
    const dir = posixDirname(fromRel || '');
    const cands = [p, p + '.tex', p.replace(/\//g, '-'), p.replace(/\//g, '-') + '.tex', p.replace(/\//g, '_'), p.replace(/\//g, '_') + '.tex'];
    if (dir && dir !== '.') cands.push(posixJoin(dir, p), posixJoin(dir, p + '.tex'));
    for (const c of cands) {
      const hit = lowerMap.get(c.toLowerCase());
      if (hit) return hit;
    }
    return null;
  }

  function resolveTexIncludePath(rawTarget, fromRel, allFiles) {
    const clean = String(rawTarget || '').trim().replace(/\\/g, '/').replace(/^\.\//, '');
    if (!clean) return null;
    const lowerMap = new Map(allFiles.map((f) => [f.toLowerCase(), f]));
    const baseDir = fromRel ? posixDirname(fromRel) : '';
    const exact = [clean, clean + '.tex'];
    if (baseDir && baseDir !== '.') exact.push(posixJoin(baseDir, clean), posixJoin(baseDir, clean + '.tex'));
    for (const c of exact) {
      const hit = lowerMap.get(c.toLowerCase());
      if (hit) return { rel: hit, flattened: false };
    }
    if (clean.includes('/')) {
      const dash = clean.replace(/\//g, '-');
      const under = clean.replace(/\//g, '_');
      const flatCands = [dash, dash + '.tex', under, under + '.tex'];
      if (baseDir && baseDir !== '.') {
        flatCands.push(posixJoin(baseDir, dash), posixJoin(baseDir, dash + '.tex'));
      }
      for (const c of flatCands) {
        const hit = lowerMap.get(c.toLowerCase());
        if (hit) return { rel: hit, flattened: true };
      }
    }
    return null;
  }

  function analyzeTexRoots(filesMap, manualRootRaw) {
    const all = Object.keys(filesMap || {}).filter(isVisibleRelPath).sort();
    const texFiles = all.filter((f) => f.toLowerCase().endsWith('.tex'));
    const lowerMap = new Map(all.map((f) => [f.toLowerCase(), f]));

    const details = {};
    const roots = [];
    const fragments = [];

    for (const file of texFiles) {
      const entry = filesMap[file];
      const raw = entry && !entry.isBinary ? String(entry.text || '').slice(0, 80000) : '';
      const clean = stripComments(raw);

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

      const baseLow = posixBasename(file).toLowerCase();
      let score = 0;
      if (hasDocClass) {
        score += isSubfile ? 45 : 120;
        if (hasBeginDoc) score += 40;
        if (!file.includes('/')) score += 25;
        score += Math.min(includes.length, 8) * 18;
        if (/^(main|thesis|manuscript|paper|root|document|dissertation|proposal)\.tex$/.test(baseLow)) score += 14;
        if (baseLow === 'main.tex') score += 6;
      }

      const info = { file, hasDocClass, isSubfile, hasBeginDoc, docClass: docClassName, magicRoot, includes, score };
      details[file] = info;
      if (hasDocClass) roots.push(info);
      else fragments.push(info);
    }

    roots.sort((a, b) => b.score - a.score || a.file.localeCompare(b.file));
    fragments.sort((a, b) => a.file.localeCompare(b.file));

    const autoRecommended = roots.length ? roots[0].file : (texFiles[0] || null);
    const manualRoot = manualRootRaw && texFiles.includes(normalizeRelTex(manualRootRaw)) ? normalizeRelTex(manualRootRaw) : null;
    const rootList = roots.map((r) => r.file);
    const fragList = fragments.map((f) => f.file);
    let recommended = autoRecommended;

    if (manualRoot) {
      recommended = manualRoot;
      const rIdx = rootList.indexOf(manualRoot);
      if (rIdx !== -1) rootList.splice(rIdx, 1);
      const fIdx = fragList.indexOf(manualRoot);
      if (fIdx !== -1) fragList.splice(fIdx, 1);
      rootList.unshift(manualRoot);
    }

    return { recommended, autoRecommended, manualRoot, roots: rootList, fragments: fragList, details };
  }

  function formatRootResponse(result) {
    return {
      recommended: result.recommended,
      autoRecommended: result.autoRecommended,
      manualRoot: result.manualRoot,
      roots: result.roots,
      fragments: result.fragments,
      standaloneRoots: Object.values(result.details).filter((d) => d.hasDocClass).map((d) => d.file)
    };
  }

  function resolveCompileTarget(filesMap, requestedMainFile, manualRootRaw) {
    const analysis = analyzeTexRoots(filesMap, manualRootRaw);
    const req = normalizeRelTex(requestedMainFile || '');
    const info = analysis.details[req];

    if (info && info.magicRoot && analysis.details[info.magicRoot]) {
      return { targetFile: info.magicRoot, autoSwitched: info.magicRoot !== req, reason: 'magic-root', analysis };
    }
    if (analysis.manualRoot && req === analysis.manualRoot && info) {
      return { targetFile: req, autoSwitched: false, reason: 'manual-root', analysis };
    }
    if (info && info.hasDocClass && !info.isSubfile) {
      return { targetFile: req, autoSwitched: false, reason: 'direct', analysis };
    }
    for (const rootFile of analysis.roots) {
      const rInfo = analysis.details[rootFile];
      if (rInfo && !rInfo.isSubfile && rInfo.includes.includes(req)) {
        return { targetFile: rootFile, autoSwitched: rootFile !== req, reason: 'parent-root', analysis };
      }
    }
    if (analysis.recommended && analysis.roots.length > 0) {
      return { targetFile: analysis.recommended, autoSwitched: analysis.recommended !== req, reason: 'detected-root', analysis };
    }
    return { targetFile: req || 'main.tex', autoSwitched: false, reason: 'fallback', analysis };
  }

  // Home Enrichment (ported from pack18-home.js)
  const STOP_TITLE_WORDS = new Set(['of', 'the', 'and', 'in', 'on', 'for', 'to', 'a', 'an', 'by', 'with', 'at', 'from', 'as', 'into', 'via']);
  const IGNORE_TITLE_LINE_RE = /^(?:republic of the philippines|mindanao state university|college of |faculty of |department of |an undergraduate thesis|a thesis |in partial fulfillment|of the requirements|bachelor of science|master of science|approval sheet|table of contents|abstract|acknowledgment|list of |general santos|presented to|submitted by|-oo0oo-|\d{4}|(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4})$/i;

  function toSmartTitleCase(str) {
    const clean = String(str || '').replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    const letters = clean.replace(/[^A-Za-z]/g, '');
    if (!letters || letters.replace(/[^A-Z]/g, '').length / letters.length < 0.78) return clean;
    return clean.toLowerCase().split(' ').map((w, idx) => {
      if (!w) return w;
      if (idx > 0 && STOP_TITLE_WORDS.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }

  function cleanLatexText(raw) {
    const s = String(raw || '')
      .replace(/\\texorpdfstring\{([^}]*)\}\{[^}]*\}/g, '$1')
      .replace(/\\\\(?:\[[^\]]*\])?/g, ' ')
      .replace(/\\(?:textbf|textit|emph|underline|MakeUppercase|uppercase|Large|LARGE|large|huge|Huge|bfseries|bf|it|sc|rm|centering|noindent)\b/g, ' ')
      .replace(/\\(?:mathbb|mathcal|mathscr|mathbf|mathrm)\{([^}]*)\}/g, '$1')
      .replace(/\\[a-zA-Z]+\*?/g, ' ')
      .replace(/[{}$~]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return toSmartTitleCase(s);
  }

  function enrichProject(projectName, filesMap, manualRootRaw) {
    const allFiles = Object.keys(filesMap || {}).filter(isVisibleRelPath).sort();
    const texFiles = allFiles.filter((f) => f.toLowerCase().endsWith('.tex'));
    const analysis = analyzeTexRoots(filesMap, manualRootRaw);
    const rootFile = analysis.recommended || (texFiles.includes('main.tex') ? 'main.tex' : (texFiles[0] || ''));
    const includedFiles = (rootFile && analysis.details[rootFile]) ? analysis.details[rootFile].includes : [];

    const rootEntry = rootFile ? filesMap[rootFile] : null;
    const rootRaw = rootEntry && !rootEntry.isBinary ? stripComments(rootEntry.text || '') : '';

    const tpCand = includedFiles.find((f) => /title|front|cover/i.test(f)) || texFiles.find((f) => /titlepage|front/i.test(f));
    const tpEntry = tpCand ? filesMap[tpCand] : null;
    const titlePageRaw = tpEntry && !tpEntry.isBinary ? stripComments(tpEntry.text || '') : '';

    const combined = rootRaw + '\n' + titlePageRaw;
    const dcM = rootRaw.match(/\\documentclass\s*(?:\[[\s\S]*?\])?\s*\{([^}]+)\}/);
    const docClass = dcM ? dcM[1].trim().toLowerCase() : '';
    const probe = (projectName + ' ' + rootRaw.slice(0, 4500) + ' ' + titlePageRaw.slice(0, 2500)).toLowerCase();

    let badge = 'LaTeX';
    if (docClass === 'beamer') badge = 'Beamer';
    else if (/\b(?:thesis|dissertation|undergraduate thesis|approval sheet|bachelor of science)\b|\\adviser|\\cnsmdean/.test(probe) || ((docClass === 'report' || docClass === 'book') && includedFiles.length >= 2)) badge = 'Thesis';
    else if (docClass === 'exam' || /\b(?:worksheet|problem set|quiz|midterm|final exam)\b/.test(probe)) badge = 'Worksheet';
    else if (docClass === 'article') badge = 'Article';
    else if (docClass === 'report') badge = 'Report';
    else if (docClass === 'book') badge = 'Book';

    let docTitle = '';
    const tm = combined.match(/\\title\s*(?:\[[^\]]*\])?\s*\{/);
    if (tm) {
      const blk = readBalanced(combined, tm.index + tm[0].length - 1, '{', '}');
      if (blk) {
        const c = cleanLatexText(blk.content);
        if (c && c.length >= 3 && !/^document title$/i.test(c)) docTitle = c;
      }
    }
    if (!docTitle) {
      const boldRe = /\\textbf\s*\{|\\MakeUppercase\s*\{|\{\\bf\b|\{\\(?:Large|LARGE|huge|Huge)\b/g;
      let m;
      while ((m = boldRe.exec(titlePageRaw || rootRaw))) {
        const src = titlePageRaw || rootRaw;
        const braceIdx = src.indexOf('{', m.index);
        if (braceIdx === -1) break;
        const blk = readBalanced(src, braceIdx, '{', '}');
        if (!blk) break;
        const cand = cleanLatexText(blk.content);
        if (cand.length >= 8 && cand.length <= 160 && !IGNORE_TITLE_LINE_RE.test(cand)) {
          docTitle = cand;
          break;
        }
        boldRe.lastIndex = blk.end;
      }
    }

    return { name: projectName, rootFile: rootFile || '', badge, docTitle: docTitle || rootFile || '', fileCount: allFiles.length };
  }

  // Smart Lint Context (ported from pack24-smart-lint.js)
  function collectProjectLintContext(filesMap) {
    const allFiles = Object.keys(filesMap || {}).filter(isVisibleRelPath).sort();
    const texFiles = allFiles.filter((f) => f.toLowerCase().endsWith('.tex'));
    const bibFiles = allFiles.filter((f) => f.toLowerCase().endsWith('.bib'));
    const allTexContents = new Map();

    for (const tf of texFiles) {
      const entry = filesMap[tf];
      if (entry && !entry.isBinary) allTexContents.set(tf, stripComments(entry.text || ''));
    }

    const tcbPrefixByEnv = new Map();
    for (const clean of allTexContents.values()) {
      const re = /\\newtcbtheorem(?:\s*\[[^\]]*\])?\s*\{([^}]+)\}\s*\{/g;
      let m;
      while ((m = re.exec(clean))) {
        const envName = m[1].trim();
        let pos = m.index + m[0].length - 1;
        const a2 = readBalanced(clean, pos, '{', '}'); if (!a2) continue;
        pos = a2.end; while (pos < clean.length && /\s/.test(clean[pos])) pos++;
        const a3 = readBalanced(clean, pos, '{', '}'); if (!a3) continue;
        pos = a3.end; while (pos < clean.length && /\s/.test(clean[pos])) pos++;
        const a4 = readBalanced(clean, pos, '{', '}'); if (!a4) continue;
        tcbPrefixByEnv.set(envName, a4.content.trim());
        re.lastIndex = a4.end;
      }
    }

    for (const clean of allTexContents.values()) {
      const re = /\\(?:New|Renew|Provide|Declare)DocumentEnvironment\s*\{([^}]+)\}\s*\{([^}]*)\}\s*\{/g;
      let m;
      while ((m = re.exec(clean))) {
        const wrapEnv = m[1].trim();
        const beginBlock = readBalanced(clean, m.index + m[0].length - 1, '{', '}');
        if (!beginBlock) continue;
        const innerM = beginBlock.content.match(/\\begin\{([^}]+)\}/);
        if (innerM && tcbPrefixByEnv.has(innerM[1].trim())) {
          tcbPrefixByEnv.set(wrapEnv, tcbPrefixByEnv.get(innerM[1].trim()));
        }
        re.lastIndex = beginBlock.end;
      }
    }

    const labels = new Set();
    const cites = new Set();
    const flattenedIncludes = [];

    for (const [tf, clean] of allTexContents.entries()) {
      let m;
      const labRe = /\\label\s*\{([^}]+)\}/g;
      while ((m = labRe.exec(clean))) labels.add(m[1].trim());

      for (const [envName, prefix] of tcbPrefixByEnv.entries()) {
        const envEsc = envName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const eRe = new RegExp(`\\\\begin\\{${envEsc}\\}\\s*\\{`, 'g');
        while ((m = eRe.exec(clean))) {
          const titleBlk = readBalanced(clean, m.index + m[0].length - 1, '{', '}');
          if (!titleBlk) continue;
          let pos = titleBlk.end;
          while (pos < clean.length && /\s/.test(clean[pos])) pos++;
          let key = '';
          if (clean[pos] === '[') {
            const kb = readBalanced(clean, pos, '[', ']');
            if (kb) key = kb.content.trim();
          } else if (clean[pos] === '{') {
            const kb = readBalanced(clean, pos, '{', '}');
            if (kb) key = kb.content.trim();
          }
          if (key) {
            labels.add(prefix ? `${prefix}:${key}` : key);
            labels.add(key);
          }
        }
      }

      const bibItemRe = /\\bibitem(?:\[[^\]]*\])?\{([^}]+)\}/g;
      while ((m = bibItemRe.exec(clean))) cites.add(m[1].trim());

      const incRe = /\\(include|input|subfile)\s*\{([^}]+)\}/g;
      while ((m = incRe.exec(clean))) {
        const hit = resolveTexIncludePath(m[2], tf, allFiles);
        if (hit && hit.flattened) {
          flattenedIncludes.push({ from: tf, ref: m[2].trim(), resolved: hit.rel });
        }
      }
    }

    for (const bf of bibFiles) {
      const entry = filesMap[bf];
      if (!entry || entry.isBinary) continue;
      const r = /@[a-zA-Z]+\s*\{\s*([^,\s]+)\s*,/g;
      let m;
      while ((m = r.exec(entry.text || ''))) cites.add(m[1].trim());
    }

    return {
      files: allFiles,
      labels: [...labels],
      cites: [...cites],
      tcbEnvs: Object.fromEntries(tcbPrefixByEnv.entries()),
      flattenedIncludes
    };
  }

  // BibTeX Parser (ported from pack3-routes.js)
  function parseBibEntries(content, fileName) {
    const entries = [];
    const src = String(content || '');
    const re = /@([a-zA-Z]+)\s*\{\s*([^,\s]+)\s*,/g;
    let m;
    while ((m = re.exec(src))) {
      const type = m[1].toLowerCase();
      if (type === 'comment' || type === 'preamble' || type === 'string') continue;
      const key = m[2].trim();
      let depth = 1, i = re.lastIndex;
      while (i < src.length && depth > 0) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') depth--;
        i++;
      }
      const body = src.slice(re.lastIndex, Math.max(re.lastIndex, i - 1));
      const getField = (field) => {
        const fr = new RegExp('\\b' + field + '\\s*=\\s*(?:\\{([\\s\\S]*?)\\}|"([^"]*)"|(\\d+))', 'i');
        const fm = body.match(fr);
        if (!fm) return '';
        return (fm[1] || fm[2] || fm[3] || '').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
      };
      entries.push({
        key, type, file: fileName,
        title: getField('title'),
        author: getField('author') || getField('editor'),
        year: getField('year') || getField('date').slice(0, 4)
      });
      re.lastIndex = i;
    }
    return entries;
  }

  // TikZ Sandbox Safe Preamble Extractor (ported from pack12-tikz.js)
  const TIKZ_SKIP_PKGS = new Set([
    'geometry', 'fancyhdr', 'titlesec', 'setspace', 'tocloft', 'hyperref', 'cleveref',
    'biblatex', 'natbib', 'cite', 'caption', 'subcaption', 'footmisc', 'lineno',
    'parskip', 'indentfirst', 'microtype', 'multicol', 'longtable', 'supertabular',
    'appendix', 'etoc', 'minitoc', 'epigraph', 'pdfpages', 'lscape', 'pdflscape',
    'rotating', 'float', 'wrapfig', 'algorithm', 'algorithmic', 'algorithm2e',
    'listings', 'minted', 'lipsum', 'blindtext', 'babel', 'polyglossia', 'csquotes',
    'fontspec', 'unicode-math', 'beamer', 'subfiles', 'standalone', 'preview', 'crop'
  ]);
  const UNSAFE_MACRO_RE = /\\(?:begin|end|chapter|section|subsection|vspace|hspace|baselineskip|fontsize|textwidth|linewidth|includegraphics|centering|newpage|clearpage|pagestyle|thispagestyle|addcontentsline|setcounter|newtheorem|leavevmode|title|author|date|maketitle|tableofcontents)\b/;

  function extractSafePreamble(filesMap, mainFile, manualRootRaw) {
    let rootFile = mainFile || 'main.tex';
    try {
      const r = resolveCompileTarget(filesMap, rootFile, manualRootRaw);
      if (r && r.targetFile) rootFile = r.targetFile;
    } catch {}
    const entry = filesMap[rootFile];
    if (!entry || entry.isBinary) return { pkgs: [], libs: ['arrows.meta', 'positioning', 'calc', 'decorations.markings', 'shapes.geometric', 'cd'], defs: [] };

    const raw = String(entry.text || '');
    const docIdx = raw.indexOf('\\begin{document}');
    const preRaw = docIdx !== -1 ? raw.slice(0, docIdx) : raw.slice(0, 12000);
    const pre = stripComments(preRaw);

    const pkgs = [];
    const pkgSeen = new Set(['amsmath', 'amssymb', 'mathtools', 'xcolor', 'tikz', 'tikz-cd', 'mathrsfs']);
    const pkgRe = /\\usepackage(?:\[([^\]]*)\])?\{([^}]+)\}/g;
    let m;
    while ((m = pkgRe.exec(pre))) {
      const opts = m[1] ? `[${m[1].trim()}]` : '';
      const names = m[2].split(',').map((s) => s.trim()).filter(Boolean);
      for (const name of names) {
        const low = name.toLowerCase();
        if (TIKZ_SKIP_PKGS.has(low) || pkgSeen.has(low)) continue;
        if (/^(amsthm|amsfonts|bm|dsfont|bbm|stmaryrd|upgreek|wasysym|pifont|array|booktabs|pgfplots|tkz-.*|forest|dynkin-diagrams|quiver|braids|knots|circuitikz|chemfig)$/.test(low)) {
          pkgSeen.add(low);
          pkgs.push(`\\usepackage${opts}{${name}}`);
        }
      }
    }

    const libs = new Set(['arrows.meta', 'positioning', 'calc', 'decorations.markings', 'shapes.geometric', 'cd']);
    const libRe = /\\usetikzlibrary\{([^}]+)\}/g;
    while ((m = libRe.exec(pre))) {
      m[1].split(',').map((s) => s.trim()).filter(Boolean).forEach((l) => libs.add(l));
    }

    const defs = [];
    const colorRe = /\\(?:definecolor|colorlet)\{[^}]+\}(?:\{[^}]+\}){1,2}/g;
    while ((m = colorRe.exec(pre))) defs.push(m[0]);

    const tsRe = /\\tikzset\s*\{/g;
    while ((m = tsRe.exec(pre))) {
      const blk = readBalanced(pre, m.index + m[0].length - 1, '{', '}');
      if (blk && blk.content.length < 2500) defs.push(`\\tikzset{${blk.content}}`);
    }

    const ncRe = /\\(newcommand|providecommand)\*?\s*\{\\([a-zA-Z]+)\}/g;
    while ((m = ncRe.exec(pre))) {
      let pos = ncRe.lastIndex;
      let optArgs = '';
      while (pos < pre.length && /\s/.test(pre[pos])) pos++;
      if (pre[pos] === '[') {
        const b = readBalanced(pre, pos, '[', ']');
        if (b) { optArgs += `[${b.content}]`; pos = b.end; }
      }
      while (pos < pre.length && /\s/.test(pre[pos])) pos++;
      if (pre[pos] === '[') {
        const b = readBalanced(pre, pos, '[', ']');
        if (b) { optArgs += `[${b.content}]`; pos = b.end; }
      }
      while (pos < pre.length && /\s/.test(pre[pos])) pos++;
      const body = readBalanced(pre, pos, '{', '}');
      if (!body) continue;
      const defText = body.content.trim();
      if (!defText || defText.length > 260 || UNSAFE_MACRO_RE.test(defText)) continue;
      if (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(defText) && !/[\\^_$]/.test(defText)) continue;
      defs.push(`\\providecommand{\\${m[2]}}${optArgs}{${defText}}`);
    }

    const opRe = /\\DeclareMathOperator(\*?)\s*\{\\([a-zA-Z]+)\}\s*\{([^}]+)\}/g;
    while ((m = opRe.exec(pre))) {
      defs.push(`\\DeclareMathOperator${m[1]}{\\${m[2]}}{${m[3].trim()}}`);
    }

    return { pkgs, libs: [...libs], defs };
  }

  // Diagnostics parser matching server.js parseTectonicDiagnostics
  function parseDiagnostics(log, defaultFile, projectFiles) {
    const lines = String(log || '').split(/\r?\n/);
    const diags = [];
    const seen = new Set();
    const files = Array.isArray(projectFiles) ? projectFiles : [];
    const exactSet = new Set(files);
    const lowerMap = new Map(files.map((f) => [f.toLowerCase(), f]));

    const resolveFile = (rawFile) => {
      const clean = String(rawFile || defaultFile || 'main.tex').trim().replace(/\\/g, '/').replace(/^\.\//, '');
      if (exactSet.has(clean)) return clean;
      const hit = lowerMap.get(clean.toLowerCase());
      return hit || clean;
    };

    const push = (severity, file, line, message) => {
      const ln = parseInt(line, 10);
      if (!ln || ln < 1) return;
      const cleanFile = resolveFile(file);
      const msg = String(message || '').trim() || (severity === 'error' ? 'LaTeX error' : 'Warning');
      const key = `${severity}:${cleanFile}:${ln}:${msg.slice(0, 40)}`;
      if (seen.has(key)) return;
      seen.add(key);
      diags.push({ severity, file: cleanFile, line: ln, message: msg });
    };

    let pendingBang = null;
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i].trim();
      if (!raw) continue;
      let m = raw.match(/^(error|warning):\s+([^:\s][^:]*\.tex):(\d+):\s*(.*)$/i);
      if (m) {
        push(m[1].toLowerCase(), m[2], m[3], m[4] || (lines[i + 1] || '').trim());
        pendingBang = null;
        continue;
      }
      m = raw.match(/^([^:\s][^:]*\.tex):(\d+):\s*(.+)$/);
      if (m && !raw.startsWith('note:')) {
        push('error', m[1], m[2], m[3]);
        pendingBang = null;
        continue;
      }
      if (raw.startsWith('! ')) {
        pendingBang = raw.slice(2).trim();
        continue;
      }
      m = raw.match(/^l\.(\d+)\s*(.*)$/);
      if (m && pendingBang) {
        push('error', defaultFile, m[1], pendingBang + (m[2] ? ' (' + m[2].trim() + ')' : ''));
        pendingBang = null;
        continue;
      }
      m = raw.match(/(?:LaTeX|Package\s+\S+)\s+Warning:\s*(.+)/i);
      if (m) {
        const lm = raw.match(/input line (\d+)/i);
        if (lm) push('warning', defaultFile, lm[1], m[1]);
      }
    }
    return diags.slice(0, 120);
  }

  /* =========================================================================
   * 5. GOOGLE DOCS VERSION HISTORY (IndexedDB)
   * ========================================================================= */
  async function readProjectTextFiles(project) {
    const map = await getProjectFilesMap(project, false);
    const out = {};
    for (const [p, entry] of Object.entries(map)) {
      if (!entry.isBinary && HISTORY_TEXT_EXT_RE.test(p) && entry.size <= 2 * 1024 * 1024) {
        out[p] = entry.text;
      }
    }
    return out;
  }

  async function listHistoryRows(project) {
    const clean = safeName(project);
    if (!clean) return [];
    const db = await openFsDb();
    const tx = db.transaction(STORES.HISTORY, 'readonly');
    const rows = await reqP(tx.objectStore(STORES.HISTORY).index('project').getAll(clean));
    return (Array.isArray(rows) ? rows : []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  async function createProjectSnapshot(project, label, reason = 'manual', skipIfIdentical = false) {
    const clean = safeName(project);
    if (!clean) return null;
    const files = await readProjectTextFiles(clean);

    if (skipIfIdentical) {
      const existing = await listHistoryRows(clean);
      if (existing.length && JSON.stringify(existing[0].files || {}) === JSON.stringify(files)) {
        return {
          id: existing[0].id,
          label: existing[0].label,
          reason: existing[0].reason,
          createdAt: existing[0].createdAt,
          fileCount: Object.keys(existing[0].files || {}).length,
          deduplicated: true
        };
      }
    }

    const now = Date.now();
    const id = `${now}_${Math.random().toString(36).slice(2, 7)}`;
    const validReasons = ['manual', 'auto', 'safety', 'ai', 'restore'];
    const row = {
      key: historyKey(clean, id),
      project: clean,
      id,
      label: String(label || 'Snapshot').trim().slice(0, 80) || 'Snapshot',
      reason: validReasons.includes(reason) ? reason : 'manual',
      createdAt: now,
      files
    };

    const db = await openFsDb();
    const tx = db.transaction(STORES.HISTORY, 'readwrite');
    tx.objectStore(STORES.HISTORY).put(row);
    await txDone(tx);

    // Prune oldest auto/safety snapshots if over limit
    const all = await listHistoryRows(clean);
    if (all.length > MAX_HISTORY_SNAPSHOTS) {
      let over = all.length - MAX_HISTORY_SNAPSHOTS;
      const toDel = [];
      const autos = all.filter((s) => s.reason === 'auto').reverse();
      for (let i = 0; i < autos.length && over > 0; i++, over--) toDel.push(autos[i].key);
      if (over > 0) {
        const safeties = all.filter((s) => s.reason === 'safety').reverse();
        const canDrop = Math.max(0, safeties.length - MAX_SAFETY_SNAPSHOTS);
        for (let i = 0; i < Math.min(over, canDrop); i++) toDel.push(safeties[i].key);
      }
      if (toDel.length) {
        const ptx = db.transaction(STORES.HISTORY, 'readwrite');
        for (const k of toDel) ptx.objectStore(STORES.HISTORY).delete(k);
        await txDone(ptx);
      }
    }

    return { id: row.id, label: row.label, reason: row.reason, createdAt: row.createdAt, fileCount: Object.keys(files).length };
  }

  function isMajorEdit(prev, next) {
    if (prev === next) return false;
    const prevLines = prev ? prev.split(/\r?\n/).length : 0;
    const nextLines = next ? next.split(/\r?\n/).length : 0;
    const lenDelta = Math.abs(next.length - prev.length);
    return prev.length > 200 && ((lenDelta / Math.max(1, prev.length) > 0.30) || Math.abs(nextLines - prevLines) >= 30);
  }

  /* =========================================================================
   * 6. WASM COMPILER CONTROLLER & PROGRESS / STATS
   * ========================================================================= */
  const wasmCompiler = global.LotusCompiler ? new global.LotusCompiler() : null;
  global.__lsWasmCompiler = wasmCompiler;

  const compileProgressMap = new Map();
  const compileHashCache = new Map();
  const turboStatsMap = new Map();
  const tikzPdfMap = new Map();
  const wasmPrewarmState = { running: false, phase: '', percent: 0, error: '' };
  let wasmBadgeState = { text: 'WASM Ready', state: 'ready', count: 0, bytes: 0 };

  function getOrCreateTurboStats(project) {
    if (!turboStatsMap.has(project)) {
      turboStatsMap.set(project, { lastMs: 0, avgMs: 0, cacheHits: 0, builds: 0, recent: [], lastCompatFixes: [] });
    }
    return turboStatsMap.get(project);
  }

  function recordTurboBuild(project, entry) {
    const st = getOrCreateTurboStats(project);
    st.lastMs = entry.ms;
    if (entry.cacheHit) {
      st.cacheHits++;
    } else {
      st.builds++;
      st.avgMs = st.builds === 1 ? entry.ms : Math.round(((st.avgMs * (st.builds - 1)) + entry.ms) / st.builds);
    }
    st.recent.unshift(entry);
    if (st.recent.length > 8) st.recent.pop();
  }

  function computeProjectHash(filesMap, mainFile, compileMode) {
    const keys = Object.keys(filesMap).filter((k) => !k.toLowerCase().endsWith('.pdf') && isVisibleRelPath(k)).sort();
    const parts = [mainFile, compileMode];
    for (const k of keys) {
      const e = filesMap[k];
      if (!e) continue;
      parts.push(k, e.isBinary ? ('B:' + (e.binary ? fastHashBytes(e.binary) : '0')) : ('T:' + fastHashString(e.text)));
    }
    return fastHashString(parts.join('|'));
  }

  async function refreshWasmBadge() {
    let count = 0;
    let bytes = 0;
    if (global.LotusDB && typeof global.LotusDB.getTexCacheStats === 'function') {
      try {
        const s = await global.LotusDB.getTexCacheStats();
        count = s.fileCount || 0;
        bytes = s.totalBytes || 0;
      } catch {}
    }
    wasmBadgeState.count = count;
    wasmBadgeState.bytes = bytes;
    if (wasmCompiler && wasmCompiler.status === 'compiling') {
      wasmBadgeState.state = 'compiling';
      wasmBadgeState.text = 'Compiling…';
    } else if (count > 0) {
      wasmBadgeState.state = 'ready';
      wasmBadgeState.text = `WASM · ${count} cached`;
    } else {
      wasmBadgeState.state = 'cold';
      wasmBadgeState.text = 'WASM Ready';
    }
    document.querySelectorAll('.ls-wasm-badge').forEach((el) => {
      el.classList.remove('ready', 'cold', 'compiling');
      el.classList.add(wasmBadgeState.state);
      const lbl = el.querySelector('.ls-wasm-lbl');
      if (lbl) lbl.textContent = wasmBadgeState.text;
    });
  }

  /* =========================================================================
   * 7. GEMINI AI (localStorage + Direct Browser REST API)
   * ========================================================================= */
  const GEMINI_CONFIG_KEY = 'ls_web_gemini_config_v1';
  const DEFAULT_GEMINI_MODEL = 'gemini-helium';
  const GEMINI_MODEL_CATALOG = [
    { id: 'gemini-helium', label: 'Gemini Helium', group: 'Free Tier (Recommended)', tag: 'Free · Default', tier: 'free', desc: 'Latest Gemini 4 — best everyday LaTeX & coding' },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', group: 'Free Tier (Recommended)', tag: 'Free · Fastest', tier: 'free', desc: 'Ultra-fast, high-limit quick error fixes' },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', group: 'Free Tier (Recommended)', tag: 'Free · Strong', tier: 'free', desc: 'Great for complex TikZ, proofs & long files' },
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', group: 'Free Tier (Recommended)', tag: 'Free · Gen 4', tier: 'free', desc: 'General-purpose Gemini 4 with 1M context' },
    { id: 'gemini-4-neon', label: 'Gemini 4 Neon', group: 'Paid API Tier (Billing)', tag: 'Paid', tier: 'paid', desc: 'Frontier math & code engineering (paid billing)' },
    { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon', group: 'Paid API Tier (Billing)', tag: 'Paid · Flagship', tier: 'paid', desc: 'Deepest reasoning for hardest proofs (paid billing)' }
  ];
  const EXCLUDED_LIVE_MODEL_RE = /(?:embedding|imagen|veo|lyria|tts|transcribe|live|audio|image|robotics|computer-use|aqa|decision|genie|deep-research|antigravity|bisociat|gemini-1\.|gemini-2\.0|gemini-2\.5-(?:flash|pro)(?:$|-(?!lite))|gemini-4-argon|gemini-3-pro-preview|gemini-3\.1-flash-lite-preview)/i;

  function readGeminiConfig() {
    try {
      const raw = localStorage.getItem(GEMINI_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return { apiKey: String(parsed.apiKey || ''), model: String(parsed.model || DEFAULT_GEMINI_MODEL) };
        }
      }
    } catch {}
    return { apiKey: '', model: DEFAULT_GEMINI_MODEL };
  }

  function writeGeminiConfig(cfg) {
    try { localStorage.setItem(GEMINI_CONFIG_KEY, JSON.stringify(cfg)); } catch {}
  }

  function mergeLiveModels(liveList) {
    const catalogById = new Map(GEMINI_MODEL_CATALOG.map((m) => [m.id, Object.assign({}, m, { available: false })]));
    if (Array.isArray(liveList)) {
      for (const raw of liveList) {
        const id = String(raw.name || raw.id || '').replace(/^models\//, '').trim();
        if (!id) continue;
        const methods = raw.supportedGenerationMethods || [];
        if (!methods.includes('generateContent')) continue;
        if (EXCLUDED_LIVE_MODEL_RE.test(id)) continue;
        if (catalogById.has(id)) {
          const entry = catalogById.get(id);
          entry.available = true;
          if (raw.displayName && !entry.displayName) entry.displayName = raw.displayName;
        }
      }
    }
    const matched = [...catalogById.values()].filter((m) => m.available);
    return matched.length ? matched : GEMINI_MODEL_CATALOG.map((m) => Object.assign({}, m));
  }

  let liveModelsCache = null;
  async function fetchLiveGeminiModels(apiKey, forceRefresh) {
    if (!apiKey) {
      return { liveFetched: false, liveCount: 0, liveError: null, models: GEMINI_MODEL_CATALOG.map((m) => Object.assign({}, m)) };
    }
    if (!forceRefresh && liveModelsCache && liveModelsCache.key === apiKey && Date.now() - liveModelsCache.ts < 600000) {
      return liveModelsCache.result;
    }
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(apiKey)}`;
      const apiRes = await origFetch(url, { method: 'GET' });
      const data = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok) {
        const msg = (data && data.error && data.error.message) || ('HTTP ' + apiRes.status);
        return { liveFetched: false, liveCount: 0, liveError: msg, models: GEMINI_MODEL_CATALOG.map((m) => Object.assign({}, m)) };
      }
      const merged = mergeLiveModels(data.models);
      const result = { liveFetched: true, liveCount: merged.filter((m) => m.available).length, liveError: null, models: merged };
      liveModelsCache = { key: apiKey, ts: Date.now(), result };
      return result;
    } catch (err) {
      return { liveFetched: false, liveCount: 0, liveError: err.message, models: GEMINI_MODEL_CATALOG.map((m) => Object.assign({}, m)) };
    }
  }

  /* =========================================================================
   * 8. BOOK PDF MERGER (lazy-loaded pdf-lib.min.js)
   * ========================================================================= */
  let pdfLibPromise = null;
  const mergedTokens = new Map();

  function ensurePdfLib() {
    if (global.PDFLib) return Promise.resolve(global.PDFLib);
    if (pdfLibPromise) return pdfLibPromise;
    pdfLibPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = './vendor/pdf-lib.min.js';
      s.async = true;
      s.onload = () => {
        if (global.PDFLib) resolve(global.PDFLib);
        else reject(new Error('pdf-lib failed to initialize.'));
      };
      s.onerror = () => {
        pdfLibPromise = null;
        reject(new Error('Could not load ./vendor/pdf-lib.min.js'));
      };
      document.head.appendChild(s);
    });
    return pdfLibPromise;
  }

  function parsePageSpec(spec, maxPages) {
    const raw = String(spec || 'all').trim().toLowerCase();
    if (!raw || raw === 'all' || raw === '*') {
      return Array.from({ length: maxPages }, (_, i) => i);
    }
    const indices = [];
    const tokens = raw.split(',').map((t) => t.trim()).filter(Boolean);
    for (const tok of tokens) {
      const m = tok.match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) {
        const a = Math.max(1, parseInt(m[1], 10));
        const b = Math.min(maxPages, parseInt(m[2], 10));
        if (a <= b) {
          for (let p = a; p <= b; p++) indices.push(p - 1);
        } else {
          for (let p = a; p >= b; p--) indices.push(p - 1);
        }
      } else if (/^\d+$/.test(tok)) {
        const p = parseInt(tok, 10);
        if (p >= 1 && p <= maxPages) indices.push(p - 1);
      }
    }
    return indices;
  }

  /* =========================================================================
   * 9. REUSABLE TEMPLATE ANALYZER (lightweight browser port of pack13)
   * ========================================================================= */
  function analyzeProjectAsTemplate(projectName, filesMap, manualRootRaw) {
    const allFiles = Object.keys(filesMap || {}).filter(isVisibleRelPath).sort();
    const analysis = analyzeTexRoots(filesMap, manualRootRaw);
    const mainFile = analysis.recommended || allFiles.find((f) => f.endsWith('.tex')) || 'main.tex';
    const rootEntry = filesMap[mainFile];
    const rootSrc = rootEntry && !rootEntry.isBinary ? String(rootEntry.text || '') : '';
    const dcM = rootSrc.match(/\\documentclass\s*(?:\[([^\]]*)\])?\s*\{([^}]+)\}/);
    const docClass = dcM ? dcM[2].trim().toLowerCase() : 'article';
    const category = docClass === 'beamer' ? 'Presentation' : docClass === 'report' ? 'Thesis / Report' : docClass === 'book' ? 'Book' : 'Article';

    const strippedFiles = {};
    const passthroughFiles = [];
    for (const rel of allFiles) {
      if (rel.toLowerCase().endsWith('.pdf')) continue;
      const e = filesMap[rel];
      if (!e) continue;
      if (e.isBinary) {
        passthroughFiles.push(rel);
      } else if (rel.toLowerCase().endsWith('.tex')) {
        const docIdx = e.text.indexOf('\\begin{document}');
        if (docIdx !== -1 && rel === mainFile) {
          const pre = e.text.slice(0, docIdx)
            .replace(/\\title(?:\[[^\]]*\])?\{[^}]*\}/g, '\\title{Document Title}')
            .replace(/\\author(?:\[[^\]]*\])?\{[^}]*\}/g, '\\author{Author Name}');
          strippedFiles[rel] = `${pre}\\begin{document}\n${docClass === 'beamer' ? '\\begin{frame}\n  \\titlepage\n\\end{frame}\n' : '\\maketitle\n\n\\section{Introduction}\nStart writing here.\n'}\\end{document}\n`;
        } else {
          strippedFiles[rel] = e.text;
        }
      } else {
        passthroughFiles.push(rel);
      }
    }

    const sigTokens = [...new Set((rootSrc.match(/\\(?:usepackage|usetheme|newtheorem|usetikzlibrary)\{[^}]+\}/g) || []))];
    const fingerprint = fastHashString(docClass + '|' + sigTokens.sort().join('|'));

    return {
      project: projectName,
      suggestedName: `${projectName} Template`,
      category,
      description: `Reusable ${docClass} template created from ${projectName}`,
      tags: [docClass, category],
      docClass,
      mainFile,
      strippedFiles,
      passthroughFiles,
      sigTokens,
      fingerprint
    };
  }

  /* =========================================================================
   * 10. ZIP SCAN SESSIONS (pack5 / pack13 smart ZIP importer)
   * ========================================================================= */
  const zipSessions = new Map();

  async function scanZipBlobOrFile(fileObj, originalName) {
    if (!global.LotusZip) throw new Error('ZIP module not loaded.');
    const buf = await fileObj.arrayBuffer();
    const extracted = await global.LotusZip.extractZipBuffer(buf);
    const entries = extracted.files || {};
    const paths = Object.keys(entries);

    const hasManifest = paths.includes('backup-manifest.json');
    const hasProjectsDir = paths.some((p) => p.startsWith('projects/') && p.split('/').length >= 3);

    const existingList = await listProjectsRaw();
    const existingSet = new Set(existingList.map((p) => p.name));

    let kind = 'single-project';
    const projects = [];
    const extras = { templatesCount: 0, snippetsCount: 0, historyProjectCount: 0 };

    if (hasManifest || hasProjectsDir) {
      kind = 'workspace-backup';
      const byProj = new Map();
      const histProjs = new Set();
      const tplIds = new Set();
      for (const p of paths) {
        const segs = p.split('/');
        if (p.startsWith('projects/') && segs.length >= 3) {
          const pn = segs[1];
          const inner = segs.slice(2).join('/');
          if (!byProj.has(pn)) byProj.set(pn, {});
          byProj.get(pn)[inner] = entries[p];
        } else if (p.startsWith('history/') && segs.length >= 3) {
          histProjs.add(segs[1]);
        } else if (p.startsWith('templates/') && segs.length >= 2) {
          tplIds.add(segs[1]);
        } else if (p === 'custom-snippets.json') {
          try {
            const arr = JSON.parse(entries[p].text || '[]');
            if (Array.isArray(arr)) extras.snippetsCount = arr.length;
          } catch {}
        }
      }
      extras.templatesCount = tplIds.size;
      extras.historyProjectCount = histProjs.size;
      let idx = 0;
      for (const [origName, files] of byProj.entries()) {
        const clean = safeName(origName).replace(/\s+/g, '_') || 'Imported_Project';
        const fkeys = Object.keys(files);
        projects.push({
          id: `p_${idx++}`,
          origName,
          name: clean,
          fileCount: fkeys.length,
          totalBytes: fkeys.reduce((s, k) => s + (files[k].size || 0), 0),
          mainTex: fkeys.find((k) => /^main\.tex$/i.test(k)) || fkeys.find((k) => k.endsWith('.tex')) || '',
          existsLocally: existingSet.has(clean),
          hasHistory: histProjs.has(origName),
          files
        });
      }
    } else {
      const baseName = extracted.suggestedName || String(originalName || 'Imported_Project').replace(/\.zip$/i, '');
      const clean = safeName(baseName).replace(/\s+/g, '_') || 'Imported_Project';
      projects.push({
        id: 'p_0',
        origName: baseName,
        name: clean,
        fileCount: paths.length,
        totalBytes: paths.reduce((s, k) => s + (entries[k].size || 0), 0),
        mainTex: paths.find((k) => /^main\.tex$/i.test(k)) || paths.find((k) => k.endsWith('.tex')) || '',
        existsLocally: existingSet.has(clean),
        hasHistory: false,
        files: entries
      });
    }

    const token = makeId('zip');
    zipSessions.set(token, { kind, originalName, rawEntries: entries, projects, createdAt: Date.now() });
    return {
      ok: true,
      token,
      kind,
      archiveName: originalName || 'archive.zip',
      archiveBytes: buf.byteLength,
      manifest: hasManifest ? JSON.parse((entries['backup-manifest.json'] && entries['backup-manifest.json'].text) || '{}') : null,
      skippedJunkCount: 0,
      projects: projects.map((p) => ({
        id: p.id, origName: p.origName, name: p.name, fileCount: p.fileCount,
        totalBytes: p.totalBytes, mainTex: p.mainTex, existsLocally: p.existsLocally, hasHistory: p.hasHistory
      })),
      extras
    };
  }

  /* =========================================================================
   * 11. MAIN VIRTUAL API ROUTER
   * ========================================================================= */
  async function handleVirtualRequest(pathname, searchParams, method, init) {
    await ensureInitialized();

    // ----- /files/:project/* -----
    if (pathname.startsWith('/files/')) {
      const rest = pathname.slice('/files/'.length);
      const slash = rest.indexOf('/');
      if (slash === -1) return textResponse('Not found', 404);
      const project = decodeURIComponent(rest.slice(0, slash));
      const relPath = rest.slice(slash + 1).split('/').map(decodeURIComponent).join('/');
      const entry = await getProjectFileEntry(project, relPath);
      if (!entry) return textResponse('File not found', 404);
      const mime = getMimeType(relPath);
      if (entry.isBinary && entry.binary) {
        return binaryResponse(entry.binary, mime, 200);
      }
      return textResponse(entry.text, 200, mime);
    }

    // ----- /api/net-status -----
    if (pathname === '/api/net-status') {
      return jsonResponse({ ok: true, online: navigator.onLine !== false, checkedAt: Date.now(), latencyMs: 0 });
    }

    // ----- /api/share/me, /api/shares, /api/docx/status -----
    if (pathname === '/api/share/me') {
      return jsonResponse({ isHost: true, role: 'host', scope: 'project' });
    }
    if (pathname === '/api/shares') {
      return jsonResponse({ ok: true, webMode: true, lanIp: null, shares: [] });
    }
    if (pathname.startsWith('/api/shares/')) {
      return jsonResponse({ ok: true });
    }
    if (pathname === '/api/docx/status') {
      return jsonResponse({
        ok: true,
        available: false,
        pandoc: false,
        reason: 'Word (.docx) export requires the local desktop/Android Studio server. Use PDF or ZIP export in Web Mode.'
      });
    }

    // ----- /api/studio/* -----
    if (pathname === '/api/studio/version') {
      return jsonResponse({ ok: true, version: '1.1.5', versionName: '1.1.5', webMode: true });
    }
    if (pathname === '/api/studio/check-update') {
      return jsonResponse({
        ok: true,
        reachable: true,
        hasUpdate: false,
        currentVersion: '1.1.5',
        current: { versionName: '1.1.5', versionCode: 115 },
        remote: { versionName: '1.1.5', versionCode: 115 }
      });
    }
    if (pathname === '/api/studio/diag') {
      const stats = global.LotusDB ? await global.LotusDB.getTexCacheStats() : { fileCount: 0, totalBytes: 0 };
      return jsonResponse({
        ok: true,
        engine: 'WebAssembly pdfTeX (SwiftLaTeX)',
        storage: 'IndexedDB',
        cachedFiles: stats.fileCount,
        cachedBytes: stats.totalBytes
      });
    }
    if (pathname === '/api/studio/setup-status') {
      const stats = global.LotusDB ? await global.LotusDB.getTexCacheStats() : { fileCount: 0, totalBytes: 0 };
      const mb = (stats.totalBytes / (1024 * 1024)).toFixed(1);
      return jsonResponse({
        ok: true,
        needsSetup: false,
        ready: true,
        cachedFiles: stats.fileCount,
        cacheSizeMb: mb,
        hasFormat: true,
        storage: { summary: `${stats.fileCount} cached TeX Live files (${mb} MB)` },
        kits: [{
          id: 'starter',
          name: 'Offline Starter Pack (Article, Beamer, TikZ & tcolorbox)',
          ready: stats.fileCount > 0,
          installed: stats.fileCount > 0,
          desc: 'Pre-cache core Article, Beamer, Math, TikZ & tcolorbox packages for fast offline compiles.'
        }],
        setup: wasmPrewarmState
      });
    }
    if (pathname === '/api/studio/setup-run' && method === 'POST') {
      if (!wasmCompiler) return jsonResponse({ ok: false, error: 'WASM compiler unavailable' }, 500);
      if (!wasmPrewarmState.running) {
        wasmPrewarmState.running = true;
        wasmPrewarmState.error = '';
        wasmPrewarmState.phase = 'Pre-caching starter packages…';
        wasmPrewarmState.percent = 10;
        wasmCompiler.prewarmStarterTemplates((step) => {
          wasmPrewarmState.phase = `Caching ${step.name}${step.detail ? ' — ' + step.detail : ''}`;
          wasmPrewarmState.percent = Math.min(98, Math.round((step.index / step.total) * 100));
        }).then(() => {
          wasmPrewarmState.running = false;
          wasmPrewarmState.percent = 100;
          wasmPrewarmState.phase = 'Starter pack cached for offline use!';
          refreshWasmBadge();
        }).catch((err) => {
          wasmPrewarmState.running = false;
          wasmPrewarmState.error = err.message || String(err);
        });
      }
      return jsonResponse({ ok: true, started: true });
    }
    if (pathname === '/api/studio/setup-cancel' && method === 'POST') {
      if (wasmCompiler && wasmPrewarmState.running) wasmCompiler.terminate();
      wasmPrewarmState.running = false;
      wasmPrewarmState.phase = 'Cancelled';
      wasmPrewarmState.error = '';
      return jsonResponse({ ok: true });
    }

    // ----- /api/git/* (disabled gracefully in Web Mode) -----
    if (pathname === '/api/git/status') {
      return jsonResponse({ ok: false, available: false, error: 'GitHub Termux Sync is unavailable in static browser mode.' });
    }
    if (pathname === '/api/git/sync') {
      return jsonResponse({ ok: false, error: 'GitHub Termux Sync is unavailable in static browser mode.' }, 400);
    }

    // ----- /api/config & /api/ai/* & /api/gemini/* -----
    if (pathname === '/api/config' && method === 'GET') {
      const cfg = readGeminiConfig();
      return jsonResponse({ hasKey: Boolean(cfg.apiKey), model: cfg.model || DEFAULT_GEMINI_MODEL, defaultModel: DEFAULT_GEMINI_MODEL });
    }
    if (pathname === '/api/config' && method === 'POST') {
      const body = await readRequestJson(init);
      const cfg = readGeminiConfig();
      if (typeof body.apiKey === 'string' && body.apiKey.trim()) cfg.apiKey = body.apiKey.trim();
      if (typeof body.model === 'string' && body.model.trim()) cfg.model = body.model.trim();
      writeGeminiConfig(cfg);
      return jsonResponse({ ok: true, hasKey: Boolean(cfg.apiKey), model: cfg.model || DEFAULT_GEMINI_MODEL });
    }
    if ((pathname === '/api/ai/models' || pathname === '/api/gemini/models') && method === 'GET') {
      const cfg = readGeminiConfig();
      const force = searchParams.get('live') === '1';
      const result = await fetchLiveGeminiModels(cfg.apiKey, force);
      return jsonResponse(Object.assign({ ok: true, defaultModel: DEFAULT_GEMINI_MODEL, currentModel: cfg.model || DEFAULT_GEMINI_MODEL }, result));
    }
    if ((pathname === '/api/ai/models' || pathname === '/api/gemini/models') && method === 'POST') {
      const body = await readRequestJson(init);
      const cfg = readGeminiConfig();
      const apiKey = String(body.apiKey || '').trim() || cfg.apiKey;
      const result = await fetchLiveGeminiModels(apiKey, Boolean(body.force));
      return jsonResponse(Object.assign({ ok: true, defaultModel: DEFAULT_GEMINI_MODEL, currentModel: cfg.model || DEFAULT_GEMINI_MODEL }, result));
    }
    if ((pathname === '/api/config/test' || pathname === '/api/gemini/test') && method === 'POST') {
      const body = await readRequestJson(init);
      const cfg = readGeminiConfig();
      const apiKey = String(body.apiKey || '').trim() || cfg.apiKey;
      const model = String(body.model || '').trim() || cfg.model || DEFAULT_GEMINI_MODEL;
      if (!apiKey) return jsonResponse({ ok: false, error: 'No API key provided or saved.' }, 400);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}?key=${encodeURIComponent(apiKey)}`;
        const apiRes = await origFetch(url, { method: 'GET' });
        const data = await apiRes.json().catch(() => ({}));
        if (!apiRes.ok) {
          return jsonResponse({ ok: false, error: (data && data.error && data.error.message) || ('HTTP ' + apiRes.status) }, apiRes.status);
        }
        return jsonResponse({ ok: true, model, displayName: data.displayName || model });
      } catch (err) {
        return jsonResponse({ ok: false, error: 'Network error: ' + err.message }, 500);
      }
    }
    if (pathname === '/api/ai' && method === 'POST') {
      const cfg = readGeminiConfig();
      if (!cfg.apiKey) {
        return jsonResponse({ error: 'No Gemini API key saved yet. Tap the gear icon (⚙) in the AI panel to add your key.' }, 400);
      }
      const body = await readRequestJson(init);
      const model = String(body.model || '').trim() || cfg.model || DEFAULT_GEMINI_MODEL;
      const t0 = Date.now();
      const systemText = [
        'You are an expert LaTeX, Beamer, TikZ, and mathematics assistant embedded inside LoTusX Studio (browser WebAssembly pdfTeX).',
        'Keep explanations concise and practical.',
        'When providing LaTeX snippets or full corrected documents, ALWAYS put them in fenced ```latex ... ``` code blocks so the user can apply them in one tap.',
        'Keep pdfTeX compatibility in mind.'
      ].join(' ');

      let contextBlock = '';
      if (body.includeFile && body.fileContent) {
        contextBlock += `\n\n--- ACTIVE FILE: ${body.currentFile || 'main.tex'} ---\n${body.fileContent}\n--- END FILE ---`;
      }
      if (body.compilerLog) {
        contextBlock += `\n\n--- RECENT COMPILER LOG ---\n${String(body.compilerLog).slice(-3000)}\n--- END LOG ---`;
      }
      const contents = [];
      if (Array.isArray(body.history)) {
        for (const msg of body.history.slice(-8)) {
          contents.push({ role: msg.role === 'model' ? 'model' : 'user', parts: [{ text: String(msg.text || '') }] });
        }
      }
      contents.push({ role: 'user', parts: [{ text: String(body.prompt || '') + contextBlock }] });

      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
        const apiRes = await origFetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: systemText }] }, contents })
        });
        const data = await apiRes.json().catch(() => ({}));
        if (!apiRes.ok) {
          let errMsg = (data && data.error && data.error.message) || 'Gemini API request failed.';
          const meta = GEMINI_MODEL_CATALOG.find((m) => m.id === model);
          if (meta && meta.tier === 'paid' && (apiRes.status === 429 || /quota|billing|free tier|limit:\s*0/i.test(errMsg))) {
            errMsg += ' — Tip: This model requires Gemini API billing. Switch to Gemini Helium or Gemini 3.5 Flash-Lite for the Free tier.';
          }
          return jsonResponse({ error: errMsg }, apiRes.status);
        }
        const reply = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts)
          ? data.candidates[0].content.parts.map((p) => p.text).join('')
          : 'No response returned.';
        return jsonResponse({ reply, model, durationMs: Date.now() - t0 });
      } catch (err) {
        return jsonResponse({ error: 'Network error calling Gemini: ' + err.message }, 500);
      }
    }

    // ----- /api/bib/doi -----
    if (pathname === '/api/bib/doi' && method === 'POST') {
      const body = await readRequestJson(init);
      const raw = String(body.doi || '').trim()
        .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
        .replace(/^doi:\s*/i, '');
      if (!raw || !raw.includes('/')) {
        return jsonResponse({ error: 'Enter a valid DOI (e.g. 10.1007/s00208-012-0816-2).' }, 400);
      }
      try {
        const r = await origFetch('https://doi.org/' + encodeURIComponent(raw), {
          headers: { Accept: 'application/x-bibtex; charset=utf-8' }
        });
        if (!r.ok) return jsonResponse({ error: 'DOI not found (HTTP ' + r.status + ').' }, 404);
        const bibtex = (await r.text()).trim();
        if (!bibtex.startsWith('@')) return jsonResponse({ error: 'DOI did not return a valid BibTeX record.' }, 400);
        return jsonResponse({ ok: true, bibtex });
      } catch (err) {
        return jsonResponse({ error: 'Could not reach doi.org: ' + err.message }, 500);
      }
    }

    // ----- /api/home/enrich -----
    if (pathname === '/api/home/enrich') {
      const projs = await listProjectsRaw();
      const out = {};
      for (const p of projs) {
        const filesMap = await getProjectFilesMap(p.name, false);
        out[p.name] = enrichProject(p.name, filesMap, p.manualRoot);
      }
      return jsonResponse(out);
    }

    // ----- /api/projects-summary -----
    if (pathname === '/api/projects-summary') {
      const projs = await listProjectsRaw();
      const summary = [];
      for (const p of projs) {
        const filesMap = await getProjectFilesMap(p.name, false);
        const files = Object.keys(filesMap).sort();
        let updatedAt = p.updatedAt || p.createdAt || Date.now();
        for (const f of files) {
          if (filesMap[f].mtimeMs > updatedAt) updatedAt = filesMap[f].mtimeMs;
        }
        const enriched = enrichProject(p.name, filesMap, p.manualRoot);
        const rootFile = enriched.rootFile || (files.includes('main.tex') ? 'main.tex' : (files.find((f) => f.endsWith('.tex')) || null));
        let snippet = '';
        if (rootFile && filesMap[rootFile] && !filesMap[rootFile].isBinary) {
          snippet = String(filesMap[rootFile].text || '').slice(0, 6000).split(/\r?\n/).filter((l) => l.trim()).slice(0, 11).join('\n');
        }
        const preferredPdfs = [];
        if (p.manualRoot) {
          const mr = String(p.manualRoot).replace(/\\/g, '/').replace(/^\/+/, '').replace(/^\.\//, '');
          preferredPdfs.push(mr.replace(/\.tex$/i, '.pdf'));
          preferredPdfs.push(posixBasename(mr).replace(/\.tex$/i, '.pdf'));
        }
        if (rootFile) {
          preferredPdfs.push(rootFile.replace(/\.tex$/i, '.pdf'));
          preferredPdfs.push(posixBasename(rootFile).replace(/\.tex$/i, '.pdf'));
        }
        const pdfFiles = files.filter((f) => f.toLowerCase().endsWith('.pdf'));
        const pdfLowerMap = new Map(pdfFiles.map((f) => [f.toLowerCase(), f]));
        let pdfRel = null;
        for (const cand of preferredPdfs) {
          const hit = pdfLowerMap.get(String(cand || '').toLowerCase());
          if (hit) { pdfRel = hit; break; }
        }
        if (!pdfRel) {
          pdfRel = pdfLowerMap.get('main.pdf') || pdfFiles.find((f) => f.toLowerCase().endsWith('/main.pdf')) || null;
        }
        if (!pdfRel && pdfFiles.length) {
          let newestMs = -1;
          for (const f of pdfFiles) {
            const entry = filesMap[f];
            if (entry && entry.size > 0 && (entry.mtimeMs || 0) >= newestMs) {
              newestMs = entry.mtimeMs || 0;
              pdfRel = f;
            }
          }
        }
        const pdfEntry = pdfRel ? filesMap[pdfRel] : null;
        const pdfUrl = pdfRel && pdfEntry
          ? `/files/${encodeURIComponent(p.name)}/${pdfRel.split('/').map(encodeURIComponent).join('/')}?t=${Math.floor(pdfEntry.mtimeMs || updatedAt)}`
          : null;
        const lastOpenedAt = p.lastOpenedAt || null;
        summary.push({
          name: p.name,
          fileCount: files.length,
          updatedAt,
          lastOpenedAt,
          lastOpenedFile: p.lastOpenedFile || null,
          activityAt: Math.max(lastOpenedAt || 0, updatedAt || 0),
          mainTex: rootFile,
          rootFile: rootFile || '',
          docType: enriched.badge,
          title: enriched.docTitle,
          snippet,
          pdfUrl
        });
      }
      summary.sort((a, b) => (b.activityAt || 0) - (a.activityAt || 0));
      return jsonResponse(summary);
    }

    // ----- /api/projects (collection) -----
    if (pathname === '/api/projects' && method === 'GET') {
      const projs = await listProjectsRaw();
      return jsonResponse(projs.map((p) => p.name).sort());
    }
    if (pathname === '/api/projects' && method === 'POST') {
      const body = await readRequestJson(init);
      const rawName = String(body.name ?? '').trim();
      if (!rawName || rawName === '.' || rawName === '..' || /[\\/]/.test(rawName) || rawName.includes('..') || /[\x00-\x1f<>:"|?*]/.test(rawName)) {
        return jsonResponse({ error: 'Project name cannot be empty or contain /, \\, .., or invalid characters.' }, 400);
      }
      const name = safeName(rawName).replace(/\s+/g, '_');
      if (!name) return jsonResponse({ error: 'Invalid project name' }, 400);
      if (await getProjectMeta(name)) return jsonResponse({ error: 'Project already exists' }, 400);
      const { basic, rich } = getTemplatesSource();
      const tpl = basic[body.template] || (rich[body.template] && rich[body.template]['main.tex']) || basic.article || fallbackTemplate(name)['main.tex'];
      await createProjectWithFiles(name, { 'main.tex': tpl });
      return jsonResponse({ name });
    }
    if (pathname === '/api/projects/create-rich' && method === 'POST') {
      const body = await readRequestJson(init);
      const rawName = body.name !== undefined ? String(body.name).trim() : 'Untitled';
      if (!rawName || rawName === '.' || rawName === '..' || /[\\/]/.test(rawName) || rawName.includes('..') || /[\x00-\x1f<>:"|?*]/.test(rawName)) {
        return jsonResponse({ ok: false, error: 'Project name cannot be empty or contain /, \\, .., or invalid characters.' }, 400);
      }
      const { rich } = getTemplatesSource();
      const tplFiles = rich[body.template] || rich.academic_article || rich.blank || fallbackTemplate(rawName);
      const name = await uniqueProjectName(rawName);
      await createProjectWithFiles(name, tplFiles);
      const analysis = analyzeTexRoots(tplFiles, null);
      return jsonResponse({ ok: true, name, mainFile: analysis.recommended || 'main.tex' });
    }
    if (pathname === '/api/projects/create-from-files' && method === 'POST') {
      const fd = init && init.body;
      if (!(fd instanceof FormData)) return jsonResponse({ ok: false, error: 'Expected multipart form data.' }, 400);
      const uploaded = fd.getAll('files').filter((f) => f && typeof f.arrayBuffer === 'function');
      if (!uploaded.length) return jsonResponse({ ok: false, error: 'Please select at least one file.' }, 400);
      const rawName = String(fd.get('name') || '').trim() || uploaded[0].name.replace(/\.[^.]+$/, '');
      const name = await uniqueProjectName(rawName);
      const map = {};
      for (const f of uploaded) {
        const cleanFile = safeName(f.name) || 'file';
        const bytes = new Uint8Array(await f.arrayBuffer());
        if (looksLikeTextBytes(bytes, cleanFile)) {
          map[cleanFile] = { isBinary: false, text: textDecoder.decode(bytes) };
        } else {
          map[cleanFile] = { isBinary: true, binary: bytes };
        }
      }
      await createProjectWithFiles(name, map);
      const analysis = analyzeTexRoots(map, null);
      return jsonResponse({ ok: true, name, count: Object.keys(map).length, mainFile: analysis.recommended || 'main.tex' });
    }
    if (pathname === '/api/projects/create-from-zip' && method === 'POST') {
      const fd = init && init.body;
      const zipFile = fd instanceof FormData ? fd.get('zip') : null;
      if (!zipFile) return jsonResponse({ ok: false, error: 'Please choose a .zip file.' }, 400);
      try {
        const extracted = await global.LotusZip.extractZipBuffer(await zipFile.arrayBuffer());
        const rawName = String(fd.get('name') || '').trim() || extracted.suggestedName || zipFile.name.replace(/\.zip$/i, '');
        const name = await uniqueProjectName(rawName);
        await createProjectWithFiles(name, extracted.files);
        const analysis = analyzeTexRoots(extracted.files, null);
        return jsonResponse({ ok: true, name, count: Object.keys(extracted.files).length, mainFile: analysis.recommended || 'main.tex' });
      } catch (err) {
        return jsonResponse({ ok: false, error: 'Failed to import zip: ' + err.message }, 400);
      }
    }

    // ----- /api/snippets -----
    if (pathname === '/api/snippets' && method === 'GET') {
      return jsonResponse((await kvGet('snippets', DEFAULT_SNIPPETS)) || []);
    }
    if (pathname === '/api/snippets' && method === 'POST') {
      const body = await readRequestJson(init);
      const title = String(body.title || '').trim().slice(0, 60);
      const category = String(body.category || 'Custom').trim().slice(0, 30) || 'Custom';
      const snipBody = String(body.body || '');
      if (!title || !snipBody.trim()) return jsonResponse({ error: 'Title and LaTeX snippet body are required.' }, 400);
      const list = (await kvGet('snippets', [])) || [];
      const item = { id: makeId('snip'), title, category, body: snipBody };
      list.unshift(item);
      await kvSet('snippets', list);
      return jsonResponse(item);
    }
    const snipMatch = pathname.match(/^\/api\/snippets\/([^/]+)$/);
    if (snipMatch) {
      const id = decodeURIComponent(snipMatch[1]);
      const list = (await kvGet('snippets', [])) || [];
      if (method === 'PUT') {
        const body = await readRequestJson(init);
        const item = list.find((s) => s.id === id);
        if (!item) return jsonResponse({ error: 'Snippet not found.' }, 404);
        if (body.title !== undefined) item.title = String(body.title).trim().slice(0, 60) || item.title;
        if (body.category !== undefined) item.category = String(body.category).trim().slice(0, 30) || 'Custom';
        if (body.body !== undefined) item.body = String(body.body);
        await kvSet('snippets', list);
        return jsonResponse(item);
      }
      if (method === 'DELETE') {
        await kvSet('snippets', list.filter((s) => s.id !== id));
        return jsonResponse({ ok: true });
      }
    }

    // ----- /api/templates -----
    if (pathname === '/api/templates' && method === 'GET') {
      const db = await openFsDb();
      const tx = db.transaction(STORES.TEMPLATES, 'readonly');
      const rows = await reqP(tx.objectStore(STORES.TEMPLATES).getAll());
      return jsonResponse((rows || []).map((r) => r.meta).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
    }
    if (pathname === '/api/templates/discover' && method === 'GET') {
      const projs = await listProjectsRaw();
      const db = await openFsDb();
      const tx = db.transaction(STORES.TEMPLATES, 'readonly');
      const saved = (await reqP(tx.objectStore(STORES.TEMPLATES).getAll())) || [];
      const fps = new Set(saved.map((s) => s.meta && s.meta.fingerprint).filter(Boolean));
      const out = [];
      for (const p of projs) {
        const map = await getProjectFilesMap(p.name, false);
        const a = analyzeProjectAsTemplate(p.name, map, p.manualRoot);
        out.push({
          project: p.name, suggestedName: a.suggestedName, category: a.category,
          description: a.description, tags: a.tags, mainFile: a.mainFile,
          fileCount: Object.keys(a.strippedFiles).length + a.passthroughFiles.length,
          isNewTemplate: !fps.has(a.fingerprint), matchedTemplate: null, dupInBatch: false
        });
      }
      return jsonResponse(out);
    }
    const tplAnalyzeM = pathname.match(/^\/api\/templates\/analyze\/([^/]+)$/);
    if (tplAnalyzeM && method === 'POST') {
      const proj = decodeURIComponent(tplAnalyzeM[1]);
      const meta = await getProjectMeta(proj);
      if (!meta) return jsonResponse({ error: 'Project not found' }, 404);
      const map = await getProjectFilesMap(proj, false);
      const a = analyzeProjectAsTemplate(proj, map, meta.manualRoot);
      return jsonResponse(Object.assign({}, a, {
        isNewTemplate: true,
        matchedTemplate: null,
        previewCode: a.strippedFiles[a.mainFile] || '',
        fileSummary: [...Object.keys(a.strippedFiles), ...a.passthroughFiles]
      }));
    }
    const tplFromProjM = pathname.match(/^\/api\/templates\/from-project\/([^/]+)$/);
    if (tplFromProjM && method === 'POST') {
      const proj = decodeURIComponent(tplFromProjM[1]);
      const pMeta = await getProjectMeta(proj);
      if (!pMeta) return jsonResponse({ error: 'Project not found' }, 404);
      const body = await readRequestJson(init);
      const map = await getProjectFilesMap(proj, false);
      const a = analyzeProjectAsTemplate(proj, map, pMeta.manualRoot);
      const id = body.updateId ? safeName(body.updateId) : makeId('tpl');
      const tplFiles = {};
      for (const [rel, txt] of Object.entries(a.strippedFiles)) {
        tplFiles[rel] = { isBinary: false, text: txt };
      }
      for (const rel of a.passthroughFiles) {
        if (map[rel]) tplFiles[rel] = map[rel];
      }
      const meta = {
        id,
        name: String(body.name || a.suggestedName).trim().slice(0, 80) || a.suggestedName,
        category: a.category,
        description: String(body.description || a.description).trim().slice(0, 220),
        tags: a.tags, docClass: a.docClass, mainFile: a.mainFile,
        sourceProject: proj, fingerprint: a.fingerprint, sigTokens: a.sigTokens,
        fileCount: Object.keys(tplFiles).length, createdAt: Date.now()
      };
      const db = await openFsDb();
      const tx = db.transaction(STORES.TEMPLATES, 'readwrite');
      tx.objectStore(STORES.TEMPLATES).put({ id, meta, files: tplFiles });
      await txDone(tx);
      return jsonResponse({ ok: true, template: meta });
    }
    const tplInstM = pathname.match(/^\/api\/templates\/([^/]+)\/instantiate$/);
    if (tplInstM && method === 'POST') {
      const id = decodeURIComponent(tplInstM[1]);
      const db = await openFsDb();
      const tx = db.transaction(STORES.TEMPLATES, 'readonly');
      const row = await reqP(tx.objectStore(STORES.TEMPLATES).get(id));
      if (!row) return jsonResponse({ error: 'Template not found.' }, 404);
      const body = await readRequestJson(init);
      const projName = await uniqueProjectName(body.name || (row.meta && row.meta.name) || 'New_Project');
      await createProjectWithFiles(projName, row.files || {}, { manualRoot: row.meta && row.meta.mainFile });
      return jsonResponse({ ok: true, name: projName, mainFile: (row.meta && row.meta.mainFile) || 'main.tex' });
    }
    const tplDelM = pathname.match(/^\/api\/templates\/([^/]+)$/);
    if (tplDelM && method === 'DELETE') {
      const id = decodeURIComponent(tplDelM[1]);
      const db = await openFsDb();
      const tx = db.transaction(STORES.TEMPLATES, 'readwrite');
      tx.objectStore(STORES.TEMPLATES).delete(id);
      await txDone(tx);
      return jsonResponse({ ok: true });
    }

    // ----- /api/workspace/* -----
    if (pathname === '/api/workspace/stats') {
      const projs = await listProjectsRaw();
      const db = await openFsDb();
      const tCount = await reqP(db.transaction(STORES.TEMPLATES, 'readonly').objectStore(STORES.TEMPLATES).count());
      const snips = (await kvGet('snippets', [])) || [];
      return jsonResponse({ projects: projs.length, templates: tCount || 0, snippets: snips.length });
    }
    if (pathname === '/api/workspace/backup') {
      if (!global.LotusZip) return jsonResponse({ ok: false, error: 'ZIP module unavailable' }, 500);
      const zipMap = {};
      const projs = await listProjectsRaw();
      for (const p of projs) {
        const fmap = await getProjectFilesMap(p.name, false);
        for (const [rel, entry] of Object.entries(fmap)) {
          zipMap[`projects/${p.name}/${rel}`] = entry.isBinary ? entry.binary : entry.text;
        }
        const hrows = await listHistoryRows(p.name);
        for (const h of hrows) {
          zipMap[`history/${p.name}/${h.id}.json`] = JSON.stringify({
            id: h.id, label: h.label, reason: h.reason, createdAt: h.createdAt, files: h.files
          });
        }
      }
      const db = await openFsDb();
      const tpls = (await reqP(db.transaction(STORES.TEMPLATES, 'readonly').objectStore(STORES.TEMPLATES).getAll())) || [];
      for (const t of tpls) {
        zipMap[`templates/${t.id}/template.json`] = JSON.stringify(t.meta, null, 2);
        for (const [rel, entry] of Object.entries(t.files || {})) {
          zipMap[`templates/${t.id}/files/${rel}`] = entry.isBinary ? entry.binary : entry.text;
        }
      }
      const snips = (await kvGet('snippets', [])) || [];
      zipMap['custom-snippets.json'] = JSON.stringify(snips, null, 2);
      zipMap['backup-manifest.json'] = JSON.stringify({
        app: 'LoTusX Studio',
        createdAt: new Date().toISOString(),
        projects: projs.map((p) => p.name),
        templateCount: tpls.length,
        snippetCount: snips.length
      }, null, 2);

      const blob = await global.LotusZip.createZipBlob(zipMap, '');
      const stamp = new Date().toISOString().slice(0, 10);
      return binaryResponse(blob, 'application/zip', 200, `LaTeX_Studio_Backup_${stamp}.zip`);
    }
    if (pathname === '/api/workspace/restore' && method === 'POST') {
      const fd = init && init.body;
      const file = fd instanceof FormData ? fd.get('backup') : null;
      if (!file) return jsonResponse({ ok: false, error: 'Please choose a backup .zip file.' }, 400);
      try {
        const scan = await scanZipBlobOrFile(file, file.name);
        const sess = zipSessions.get(scan.token);
        let importedProjects = 0;
        for (const p of sess.projects) {
          const target = await uniqueProjectName(p.name);
          await createProjectWithFiles(target, p.files);
          importedProjects++;
        }
        if (sess.rawEntries['custom-snippets.json']) {
          try {
            const arr = JSON.parse(sess.rawEntries['custom-snippets.json'].text || '[]');
            if (Array.isArray(arr)) await kvSet('snippets', arr);
          } catch {}
        }
        zipSessions.delete(scan.token);
        return jsonResponse({ ok: true, importedProjects });
      } catch (err) {
        return jsonResponse({ ok: false, error: 'Restore failed: ' + err.message }, 400);
      }
    }
    if (pathname === '/api/workspace/backup-json') {
      const projs = await listProjectsRaw();
      const projects = [];
      for (const p of projs) {
        const fmap = await getProjectFilesMap(p.name, false);
        const files = {};
        for (const [rel, entry] of Object.entries(fmap)) {
          if (entry.isBinary && entry.binary) {
            files[rel] = { encoding: 'base64', data: bytesToBase64(entry.binary), mtimeMs: entry.mtimeMs || Date.now() };
          } else {
            files[rel] = { encoding: 'utf8', text: String(entry.text || ''), mtimeMs: entry.mtimeMs || Date.now() };
          }
        }
        const hrows = await listHistoryRows(p.name);
        const history = hrows.map((h) => ({
          id: h.id,
          label: h.label,
          reason: h.reason,
          createdAt: h.createdAt,
          files: h.files
        }));
        projects.push({ name: p.name, meta: p, files, history });
      }
      const db = await openFsDb();
      const tpls = (await reqP(db.transaction(STORES.TEMPLATES, 'readonly').objectStore(STORES.TEMPLATES).getAll())) || [];
      const templates = tpls.map((t) => {
        const files = {};
        for (const [rel, entry] of Object.entries(t.files || {})) {
          if (entry && entry.isBinary && entry.binary) {
            files[rel] = { encoding: 'base64', data: bytesToBase64(entry.binary), mtimeMs: entry.mtimeMs || Date.now() };
          } else {
            files[rel] = { encoding: 'utf8', text: String((entry && entry.text) || ''), mtimeMs: (entry && entry.mtimeMs) || Date.now() };
          }
        }
        return { id: t.id, meta: t.meta, files };
      });
      const snippets = (await kvGet('snippets', [])) || [];
      return jsonResponse({
        ok: true,
        format: 'lotusx-studio-backup-v1',
        app: 'LoTusX Studio',
        version: '1.1.5',
        exportedAt: new Date().toISOString(),
        projects,
        templates,
        snippets
      });
    }
    if (pathname === '/api/workspace/restore-json' && method === 'POST') {
      const body = await readRequestJson(init);
      const hasProjects = Array.isArray(body.projects);
      const hasTemplates = Array.isArray(body.templates);
      const hasSnippets = Array.isArray(body.snippets);
      if (!hasProjects && !hasTemplates && !hasSnippets) {
        return jsonResponse({ ok: false, error: 'Invalid backup JSON payload.' }, 400);
      }

      // Pre-validate & pre-decode everything before modifying IndexedDB so a corrupt backup never wipes user data
      const preparedProjects = [];
      if (hasProjects) {
        for (const p of body.projects) {
          if (!p || typeof p !== 'object' || Array.isArray(p)) {
            return jsonResponse({ ok: false, error: 'Backup JSON contains an invalid project entry.' }, 400);
          }
          const cleanName = safeName(p.name);
          if (!cleanName) {
            return jsonResponse({ ok: false, error: 'Backup JSON contains a project with an invalid name.' }, 400);
          }
          if (p.files !== undefined && (!p.files || typeof p.files !== 'object' || Array.isArray(p.files))) {
            return jsonResponse({ ok: false, error: `Invalid files map in project "${p.name}".` }, 400);
          }
          const filesMap = {};
          const rawFiles = (p.files && typeof p.files === 'object') ? p.files : {};
          for (const [rel, f] of Object.entries(rawFiles)) {
            const pNorm = normalizePath(rel);
            if (!pNorm) continue;
            if (f && f.encoding === 'base64') {
              let bin;
              try { bin = base64ToBytes(f.data); } catch {
                return jsonResponse({ ok: false, error: `Corrupted base64 data in "${p.name}/${rel}".` }, 400);
              }
              filesMap[pNorm] = { isBinary: true, binary: bin, mtimeMs: f.mtimeMs || Date.now() };
            } else {
              const txt = typeof f === 'string' ? f : String((f && f.text) || '');
              filesMap[pNorm] = { isBinary: false, text: txt, mtimeMs: (f && f.mtimeMs) || Date.now() };
            }
          }
          preparedProjects.push({ cleanName, meta: p.meta || {}, filesMap, history: Array.isArray(p.history) ? p.history : [] });
        }
      }

      const preparedTemplates = [];
      if (hasTemplates) {
        for (const t of body.templates) {
          if (!t || !t.id || !t.meta) continue;
          const filesObj = {};
          for (const [rel, f] of Object.entries(t.files || {})) {
            const pNorm = normalizePath(rel);
            if (!pNorm) continue;
            if (f && f.encoding === 'base64') {
              let bin;
              try { bin = base64ToBytes(f.data); } catch {
                return jsonResponse({ ok: false, error: `Corrupted base64 data in template "${t.id}/${rel}".` }, 400);
              }
              filesObj[pNorm] = { isBinary: true, binary: bin, mtimeMs: f.mtimeMs || Date.now() };
            } else {
              filesObj[pNorm] = { isBinary: false, text: typeof f === 'string' ? f : String((f && f.text) || ''), mtimeMs: (f && f.mtimeMs) || Date.now() };
            }
          }
          preparedTemplates.push({ id: t.id, meta: t.meta, files: filesObj });
        }
      }

      let projectsRestored = 0;
      let templatesRestored = 0;
      let snippetsRestored = 0;
      let historyRestored = 0;
      const db = await openFsDb();

      for (const p of preparedProjects) {
        const delTx = db.transaction([STORES.FILES], 'readwrite');
        const oldKeys = await reqP(delTx.objectStore(STORES.FILES).index('project').getAllKeys(p.cleanName));
        for (const k of oldKeys || []) {
          delTx.objectStore(STORES.FILES).delete(k);
        }
        await txDone(delTx);

        await createProjectWithFiles(p.cleanName, p.filesMap, {
          allowOverwrite: true,
          lastOpenedAt: p.meta.lastOpenedAt || null,
          lastOpenedFile: p.meta.lastOpenedFile || null,
          manualRoot: p.meta.manualRoot || null,
          emptyDirs: Array.isArray(p.meta.emptyDirs) ? p.meta.emptyDirs : []
        });
        if (p.history.length > 0) {
          const hTx = db.transaction([STORES.HISTORY], 'readwrite');
          const hStore = hTx.objectStore(STORES.HISTORY);
          for (const h of p.history) {
            if (!h || !h.id) continue;
            hStore.put({
              key: historyKey(p.cleanName, h.id),
              project: p.cleanName,
              id: h.id,
              label: h.label || '',
              reason: h.reason || 'restore',
              createdAt: h.createdAt || Date.now(),
              files: h.files || {}
            });
            historyRestored++;
          }
          await txDone(hTx);
        }
        projectsRestored++;
      }

      if (preparedTemplates.length) {
        const tTx = db.transaction([STORES.TEMPLATES], 'readwrite');
        const tStore = tTx.objectStore(STORES.TEMPLATES);
        for (const t of preparedTemplates) {
          tStore.put(t);
          templatesRestored++;
        }
        await txDone(tTx);
      }

      if (hasSnippets) {
        await kvSet('snippets', body.snippets);
        snippetsRestored = body.snippets.length;
      }

      return jsonResponse({ ok: true, projectsRestored, templatesRestored, snippetsRestored, historyRestored });
    }

    // ----- /api/import/* -----
    if (pathname === '/api/import/scan-zip' && method === 'POST') {
      const fd = init && init.body;
      const zipFile = fd instanceof FormData ? fd.get('zip') : null;
      if (!zipFile) return jsonResponse({ ok: false, error: 'Please select a .zip file to inspect.' }, 400);
      try {
        return jsonResponse(await scanZipBlobOrFile(zipFile, zipFile.name));
      } catch (err) {
        return jsonResponse({ ok: false, error: err.message }, 400);
      }
    }
    if (pathname === '/api/import/commit-zip' && method === 'POST') {
      const body = await readRequestJson(init);
      const sess = zipSessions.get(body.token);
      if (!sess) return jsonResponse({ ok: false, error: 'Scan session expired. Please pick the .zip file again.' }, 404);
      const selectedIds = Array.isArray(body.selectedIds) ? new Set(body.selectedIds) : null;
      const imported = [];
      for (const p of sess.projects) {
        if (!body.selectAll && selectedIds && !selectedIds.has(p.id)) continue;
        const target = body.collisionMode === 'overwrite'
          ? (safeName(p.name).replace(/\s+/g, '_') || 'Imported_Project')
          : await uniqueProjectName(p.name);
        await createProjectWithFiles(target, p.files, { allowOverwrite: body.collisionMode === 'overwrite' });
        imported.push({ origName: p.origName, name: target, fileCount: p.fileCount });
      }
      if (body.includeSnippets && sess.rawEntries['custom-snippets.json']) {
        try {
          const arr = JSON.parse(sess.rawEntries['custom-snippets.json'].text || '[]');
          if (Array.isArray(arr)) await kvSet('snippets', arr);
        } catch {}
      }
      zipSessions.delete(body.token);
      return jsonResponse({ ok: true, imported, count: imported.length });
    }
    if (pathname === '/api/import/cancel-zip' && method === 'POST') {
      const body = await readRequestJson(init);
      if (body.token) zipSessions.delete(body.token);
      return jsonResponse({ ok: true });
    }

    // ----- /api/bulk-import/* -----
    if (pathname === '/api/bulk-import/local-roots') {
      return jsonResponse({ ok: true, roots: [] });
    }
    if (pathname === '/api/bulk-import/scan-local' || pathname === '/api/bulk-import/copy-local') {
      return jsonResponse({ ok: false, error: 'Direct device folder scanning is unavailable in browser mode. Use ZIP or file upload instead.' }, 400);
    }
    if (pathname === '/api/bulk-import/prepare' && method === 'POST') {
      const body = await readRequestJson(init);
      const items = Array.isArray(body.projects) ? body.projects : [];
      const created = [];
      for (const it of items) {
        const name = await uniqueProjectName(it.name || 'Imported_Project');
        await createProjectWithFiles(name, {});
        created.push({ id: it.id, name });
      }
      return jsonResponse({ ok: true, projects: created });
    }
    if (pathname === '/api/bulk-import/upload-chunk' && method === 'POST') {
      const fd = init && init.body;
      if (!(fd instanceof FormData)) return jsonResponse({ ok: false, error: 'Expected form data' }, 400);
      const project = String(fd.get('project') || '');
      const relPaths = fd.getAll('paths');
      const files = fd.getAll('files');
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const rel = normalizePath(relPaths[i] || f.name);
        if (!rel) continue;
        const bytes = new Uint8Array(await f.arrayBuffer());
        if (looksLikeTextBytes(bytes, rel)) {
          await putProjectFile(project, rel, textDecoder.decode(bytes), false);
        } else {
          await putProjectFile(project, rel, bytes, true);
        }
      }
      return jsonResponse({ ok: true, uploaded: files.length });
    }

    // ----- /api/book-merger/* -----
    if (pathname === '/api/book-merger/pdfs' && method === 'GET') {
      try {
        const PDFLib = await ensurePdfLib();
        const scopeAll = searchParams.get('all') === '1';
        const reqProj = searchParams.get('project') || '';
        const projNames = scopeAll
          ? (await listProjectsRaw()).map((p) => p.name).sort()
          : (reqProj ? [safeName(reqProj)] : []);
        const pdfs = [];
        for (const proj of projNames) {
          const fmap = await getProjectFilesMap(proj, false);
          for (const [rel, entry] of Object.entries(fmap)) {
            if (!rel.toLowerCase().endsWith('.pdf') || !entry.isBinary || !entry.binary) continue;
            let pages = 0;
            try {
              const doc = await PDFLib.PDFDocument.load(entry.binary, { ignoreEncryption: true });
              pages = doc.getPageCount();
            } catch {}
            pdfs.push({ project: proj, file: rel, sizeBytes: entry.size, mtimeMs: entry.mtimeMs, pages });
          }
        }
        pdfs.sort((a, b) => a.project.localeCompare(b.project) || a.file.localeCompare(b.file, undefined, { numeric: true }));
        return jsonResponse({ ok: true, pdfs });
      } catch (err) {
        return jsonResponse({ ok: false, error: err.message }, 500);
      }
    }
    if (pathname === '/api/book-merger/merge' && method === 'POST') {
      try {
        const PDFLib = await ensurePdfLib();
        const body = await readRequestJson(init);
        const items = Array.isArray(body.items) ? body.items : [];
        if (!items.length) return jsonResponse({ error: 'Select at least one PDF to merge.' }, 400);

        let outBase = String(body.outputName || 'Merged_Book').trim().replace(/[\\/:*?"<>|]+/g, '_');
        if (!outBase.toLowerCase().endsWith('.pdf')) outBase += '.pdf';
        const saveToProj = body.saveToProject ? safeName(String(body.saveToProject)) : '';

        const mergedDoc = await PDFLib.PDFDocument.create();
        let totalPages = 0;
        for (const it of items) {
          const proj = safeName(String(it.project || ''));
          const file = normalizePath(it.file || '');
          const entry = await getProjectFileEntry(proj, file);
          if (!entry || !entry.isBinary || !entry.binary) {
            return jsonResponse({ error: `PDF not found: ${proj}/${file}` }, 404);
          }
          const srcDoc = await PDFLib.PDFDocument.load(entry.binary, { ignoreEncryption: true });
          const indices = parsePageSpec(it.pages, srcDoc.getPageCount());
          if (!indices.length) continue;
          const copied = await mergedDoc.copyPages(srcDoc, indices);
          for (const pg of copied) {
            mergedDoc.addPage(pg);
            totalPages++;
          }
        }
        if (totalPages === 0) return jsonResponse({ error: 'No valid pages matched your selection.' }, 400);

        const outBytes = await mergedDoc.save({ useObjectStreams: true });
        let savedRel = null;
        if (saveToProj && (await getProjectMeta(saveToProj))) {
          await putProjectFile(saveToProj, outBase, outBytes, true);
          savedRel = outBase;
        }
        const token = makeId('mrg');
        mergedTokens.set(token, { bytes: outBytes, downloadName: outBase, createdAt: Date.now() });
        setTimeout(() => mergedTokens.delete(token), 15 * 60 * 1000);
        return jsonResponse({
          ok: true, totalPages, sizeBytes: outBytes.byteLength,
          downloadName: outBase, downloadUrl: `/api/book-merger/download/${token}`, savedRel
        });
      } catch (err) {
        return jsonResponse({ error: 'PDF merge failed: ' + err.message }, 500);
      }
    }
    const mergerDlM = pathname.match(/^\/api\/book-merger\/download\/([^/]+)$/);
    if (mergerDlM) {
      const rec = mergedTokens.get(decodeURIComponent(mergerDlM[1]));
      if (!rec) return textResponse('Merged PDF expired.', 404);
      return binaryResponse(rec.bytes, 'application/pdf', 200, rec.downloadName);
    }

    // ----- /api/projects/:project/... -----
    const projRouteM = pathname.match(/^\/api\/projects\/([^/]+)(?:\/(.*))?$/);
    if (projRouteM) {
      const project = safeName(decodeURIComponent(projRouteM[1]));
      const sub = projRouteM[2] || '';
      if (!project) return jsonResponse({ error: 'Invalid project name' }, 400);

      // Delete project
      if (!sub && method === 'DELETE') {
        await deleteProjectAll(project);
        return jsonResponse({ ok: true });
      }

      const meta = await getProjectMeta(project);
      if (!meta) return jsonResponse({ error: 'Project not found' }, 404);

      if (sub === 'touch' && method === 'POST') {
        const body = await readRequestJson(init);
        meta.lastOpenedAt = Date.now();
        if (typeof body.file === 'string' && body.file) meta.lastOpenedFile = normalizePath(body.file);
        await putProjectMeta(meta);
        return jsonResponse({ ok: true, lastOpenedAt: meta.lastOpenedAt, lastOpenedFile: meta.lastOpenedFile || null });
      }

      if (sub === 'duplicate' && method === 'POST') {
        const body = await readRequestJson(init);
        const newName = await uniqueProjectName(body.newName || `${project}_Copy`);
        const fmap = await getProjectFilesMap(project, true);
        await createProjectWithFiles(newName, fmap, { manualRoot: meta.manualRoot, emptyDirs: meta.emptyDirs });
        return jsonResponse({ ok: true, name: newName });
      }

      if (sub === 'files' && method === 'GET') {
        const fmap = await getProjectFilesMap(project, false);
        return jsonResponse(Object.keys(fmap).sort());
      }

      if (sub === 'tree' && method === 'GET') {
        const fmap = await getProjectFilesMap(project, false);
        const files = Object.keys(fmap).sort();
        const dirSet = new Set(Array.isArray(meta.emptyDirs) ? meta.emptyDirs : []);
        for (const f of files) {
          const segs = f.split('/');
          for (let i = 1; i < segs.length; i++) dirSet.add(segs.slice(0, i).join('/'));
        }
        return jsonResponse({ files, dirs: [...dirSet].sort() });
      }

      if (sub === 'file' && method === 'GET') {
        const rel = normalizePath(searchParams.get('name') || '');
        const entry = await getProjectFileEntry(project, rel);
        if (!entry) return jsonResponse({ error: 'File not found' }, 404);
        return jsonResponse({ content: entry.isBinary ? '' : entry.text });
      }

      if (sub === 'file' && method === 'PUT') {
        const body = await readRequestJson(init);
        const rel = normalizePath(body.name || searchParams.get('name') || '');
        if (!rel) return jsonResponse({ error: 'Invalid path' }, 400);
        if (typeof body.content !== 'string') return jsonResponse({ error: 'Missing file content payload' }, 400);
        const existing = await getProjectFileEntry(project, rel);
        const exclusive = searchParams.get('exclusive') === '1' || body.exclusive === true;
        if (exclusive && existing) {
          return jsonResponse({ ok: false, error: `File "${rel}" already exists.` }, 409);
        }
        const prev = existing && !existing.isBinary ? existing.text : '';
        const next = body.content;
        if (existing && !existing.isBinary && HISTORY_TEXT_EXT_RE.test(rel) && isMajorEdit(prev, next)) {
          await createProjectSnapshot(project, `Before major edit (${posixBasename(rel)})`, 'safety', true);
        }
        await putProjectFile(project, rel, next, false);
        if (prev !== next && HISTORY_TEXT_EXT_RE.test(rel)) {
          const now = Date.now();
          const lastTs = lastAutoSnapByProject.get(project) || 0;
          if (now - lastTs >= AUTO_SNAP_INTERVAL_MS) {
            const hhmm = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            await createProjectSnapshot(project, `Auto-saved · ${hhmm} (${posixBasename(rel)})`, 'auto', true);
            lastAutoSnapByProject.set(project, now);
          }
        }
        return jsonResponse({ ok: true });
      }

      if (sub === 'file' && method === 'DELETE') {
        await deleteProjectFile(project, searchParams.get('name') || '');
        return jsonResponse({ ok: true });
      }

      if (sub === 'mkdir' && method === 'POST') {
        const body = await readRequestJson(init);
        const folderPath = normalizePath(body.folderPath || '');
        if (!folderPath) return jsonResponse({ error: 'Folder name is required.' }, 400);
        const dirs = new Set(Array.isArray(meta.emptyDirs) ? meta.emptyDirs : []);
        dirs.add(folderPath);
        meta.emptyDirs = [...dirs];
        meta.updatedAt = Date.now();
        await putProjectMeta(meta);
        return jsonResponse({ ok: true, folderPath });
      }

      if (sub === 'rename' && method === 'POST') {
        const body = await readRequestJson(init);
        // Case A: File or folder rename/move
        if (body.oldPath && body.newPath) {
          const oldPath = normalizePath(body.oldPath);
          const newPath = normalizePath(body.newPath);
          if (!oldPath || !newPath) return jsonResponse({ error: 'Old and new paths are required.' }, 400);
          if (oldPath === newPath) return jsonResponse({ ok: true, oldPath, newPath });
          if (newPath.startsWith(oldPath + '/')) return jsonResponse({ error: 'Cannot move a folder inside itself.' }, 400);

          const fmap = await getProjectFilesMap(project, true);
          const moves = [];
          if (fmap[oldPath]) moves.push([oldPath, newPath, fmap[oldPath]]);
          for (const [k, v] of Object.entries(fmap)) {
            if (k.startsWith(oldPath + '/')) moves.push([k, newPath + k.slice(oldPath.length), v]);
          }
          const dirSet = new Set(Array.isArray(meta.emptyDirs) ? meta.emptyDirs : []);
          const hasDir = dirSet.has(oldPath) || [...dirSet].some((d) => d.startsWith(oldPath + '/'));
          if (!moves.length && !hasDir) return jsonResponse({ error: 'Item not found.' }, 404);

          for (const [src, dst, entry] of moves) {
            await putProjectFile(project, dst, entry.isBinary ? entry.binary : entry.text, entry.isBinary);
            await deleteProjectFile(project, src);
          }
          meta.emptyDirs = [...dirSet].map((d) => d === oldPath ? newPath : (d.startsWith(oldPath + '/') ? newPath + d.slice(oldPath.length) : d));
          if (meta.manualRoot === oldPath) meta.manualRoot = newPath;
          else if (meta.manualRoot && meta.manualRoot.startsWith(oldPath + '/')) meta.manualRoot = newPath + meta.manualRoot.slice(oldPath.length);
          meta.updatedAt = Date.now();
          await putProjectMeta(meta);
          return jsonResponse({ ok: true, oldPath, newPath });
        }

        // Case B: Project rename
        const newName = safeName(body.newName || '').replace(/\s+/g, '_');
        if (!newName) return jsonResponse({ error: 'Invalid project name' }, 400);
        if (newName === project) return jsonResponse({ ok: true, name: project });
        if (await getProjectMeta(newName)) return jsonResponse({ error: 'A project with that name already exists' }, 400);
        const fmap = await getProjectFilesMap(project, true);
        const hrows = await listHistoryRows(project);
        await createProjectWithFiles(newName, fmap, {
          manualRoot: meta.manualRoot, emptyDirs: meta.emptyDirs,
          lastOpenedAt: meta.lastOpenedAt, lastOpenedFile: meta.lastOpenedFile
        });
        if (hrows.length) {
          const db = await openFsDb();
          const tx = db.transaction(STORES.HISTORY, 'readwrite');
          const hs = tx.objectStore(STORES.HISTORY);
          for (const h of hrows) {
            hs.put(Object.assign({}, h, { key: historyKey(newName, h.id), project: newName }));
          }
          await txDone(tx);
        }
        await deleteProjectAll(project);
        return jsonResponse({ ok: true, name: newName });
      }

      if (sub === 'duplicate-file' && method === 'POST') {
        const body = await readRequestJson(init);
        const fp = normalizePath(body.filePath || '');
        const src = await getProjectFileEntry(project, fp);
        if (!src) return jsonResponse({ error: 'File not found.' }, 404);
        const ext = posixExtname(fp);
        const base = ext ? fp.slice(0, -ext.length) : fp;
        let cand = `${base}_copy${ext}`;
        let n = 2;
        while (await getProjectFileEntry(project, cand)) cand = `${base}_copy${n++}${ext}`;
        await putProjectFile(project, cand, src.isBinary ? src.binary : src.text, src.isBinary);
        return jsonResponse({ ok: true, newPath: cand });
      }

      if (sub === 'rmdir' && method === 'DELETE') {
        const folderPath = normalizePath(searchParams.get('path') || '');
        if (!folderPath) return jsonResponse({ error: 'Folder path required.' }, 400);
        const fmap = await getProjectFilesMap(project, true);
        for (const k of Object.keys(fmap)) {
          if (k === folderPath || k.startsWith(folderPath + '/')) await deleteProjectFile(project, k);
        }
        meta.emptyDirs = (meta.emptyDirs || []).filter((d) => d !== folderPath && !d.startsWith(folderPath + '/'));
        if (meta.manualRoot && (meta.manualRoot === folderPath || meta.manualRoot.startsWith(folderPath + '/'))) meta.manualRoot = null;
        await putProjectMeta(meta);
        return jsonResponse({ ok: true });
      }

      if (sub === 'upload' && method === 'POST') {
        const fd = init && init.body;
        if (!(fd instanceof FormData)) return jsonResponse({ ok: false, error: 'Expected multipart form data.' }, 400);
        const folder = normalizePath(searchParams.get('folder') || '');
        const unique = searchParams.get('unique') === '1';
        const files = fd.getAll('files').filter((f) => f && typeof f.arrayBuffer === 'function');
        const uploaded = [];
        for (const f of files) {
          let base = safeName(f.name) || `upload_${Date.now()}`;
          let rel = folder ? `${folder}/${base}` : base;
          if (unique && (await getProjectFileEntry(project, rel))) {
            const ext = posixExtname(base);
            const stem = ext ? base.slice(0, -ext.length) : base;
            let idx = 2;
            while (await getProjectFileEntry(project, folder ? `${folder}/${stem}-${idx}${ext}` : `${stem}-${idx}${ext}`)) idx++;
            rel = folder ? `${folder}/${stem}-${idx}${ext}` : `${stem}-${idx}${ext}`;
          }
          const bytes = new Uint8Array(await f.arrayBuffer());
          if (looksLikeTextBytes(bytes, rel)) {
            await putProjectFile(project, rel, textDecoder.decode(bytes), false);
          } else {
            await putProjectFile(project, rel, bytes, true);
          }
          uploaded.push(rel);
        }
        return jsonResponse({ ok: true, uploaded });
      }

      if (sub === 'download' && method === 'GET') {
        const rel = normalizePath(searchParams.get('name') || '');
        const entry = await getProjectFileEntry(project, rel);
        if (!entry) return textResponse('File not found', 404);
        const payload = entry.isBinary && entry.binary ? entry.binary : textEncoder.encode(entry.text);
        return binaryResponse(payload, getMimeType(rel), 200, posixBasename(rel));
      }

      if (sub === 'import-zip' && method === 'POST') {
        const fd = init && init.body;
        const zipFile = fd instanceof FormData ? fd.get('zip') : null;
        if (!zipFile) return jsonResponse({ ok: false, error: 'No zip uploaded' }, 400);
        try {
          await createProjectSnapshot(project, `Before ZIP import (${zipFile.name || 'archive.zip'})`, 'safety', true);
          const extracted = await global.LotusZip.extractZipBuffer(await zipFile.arrayBuffer());
          let count = 0;
          for (const [rel, obj] of Object.entries(extracted.files)) {
            await putProjectFile(project, rel, obj.isBinary ? obj.binary : obj.text, obj.isBinary);
            count++;
          }
          return jsonResponse({ ok: true, count });
        } catch (err) {
          return jsonResponse({ ok: false, error: 'Failed to extract zip: ' + err.message }, 400);
        }
      }

      if ((sub === 'export-zip' || sub === 'zip') && method === 'GET') {
        if (!global.LotusZip) return textResponse('ZIP module unavailable', 500);
        const fmap = await getProjectFilesMap(project, false);
        const blob = await global.LotusZip.createZipBlob(fmap, '');
        return binaryResponse(blob, 'application/zip', 200, `${project}.zip`);
      }

      // ----- Root Detection -----
      if (sub === 'root-tex' && method === 'GET') {
        const fmap = await getProjectFilesMap(project, false);
        return jsonResponse(formatRootResponse(analyzeTexRoots(fmap, meta.manualRoot)));
      }
      if (sub === 'root-tex' && method === 'POST') {
        const body = await readRequestJson(init);
        const rawRoot = body.rootFile;
        if (rawRoot == null || String(rawRoot).trim() === '') {
          meta.manualRoot = null;
        } else {
          const clean = normalizeRelTex(rawRoot);
          if (!clean.toLowerCase().endsWith('.tex')) return jsonResponse({ error: 'Root file must be a .tex file.' }, 400);
          if (!(await getProjectFileEntry(project, clean))) return jsonResponse({ error: 'Selected .tex file was not found in this project.' }, 404);
          meta.manualRoot = clean;
        }
        await putProjectMeta(meta);
        const fmap = await getProjectFilesMap(project, false);
        return jsonResponse(Object.assign({ ok: true }, formatRootResponse(analyzeTexRoots(fmap, meta.manualRoot))));
      }

      // ----- Smart Lint & Refs & Math Research -----
      if ((sub === 'lint-context' || sub === 'lint') && method === 'GET') {
        const fmap = await getProjectFilesMap(project, false);
        return jsonResponse(collectProjectLintContext(fmap));
      }
      if (sub === 'refs' && method === 'GET') {
        const fmap = await getProjectFilesMap(project, false);
        const ctx = collectProjectLintContext(fmap);
        const bibs = [];
        for (const [rel, entry] of Object.entries(fmap)) {
          if (rel.toLowerCase().endsWith('.bib') && !entry.isBinary) bibs.push(...parseBibEntries(entry.text, rel));
        }
        return jsonResponse({ files: ctx.files, labels: ctx.labels, cites: ctx.cites, bibs });
      }
      if (sub === 'repair-prism-paths' && method === 'POST') {
        const fmap = await getProjectFilesMap(project, false);
        const files = Object.keys(fmap).sort();
        const texFiles = files.filter((f) => f.toLowerCase().endsWith('.tex'));
        const moved = [];
        for (const tf of texFiles) {
          const src = fmap[tf] && !fmap[tf].isBinary ? stripComments(fmap[tf].text) : '';
          const re = /\\(include|input|subfile)\s*\{([^}]+)\}/g;
          let m;
          while ((m = re.exec(src))) {
            const arg = m[2].trim().replace(/\\/g, '/').replace(/^\.\//, '');
            if (!arg.includes('/')) continue;
            const desiredRel = arg.toLowerCase().endsWith('.tex') ? arg : arg + '.tex';
            if (fmap[desiredRel]) continue;
            const hit = resolveTexIncludePath(arg, tf, files);
            if (hit && hit.flattened && fmap[hit.rel]) {
              await putProjectFile(project, desiredRel, fmap[hit.rel].text, false);
              await deleteProjectFile(project, hit.rel);
              moved.push({ from: hit.rel, to: desiredRel });
            }
          }
        }
        return jsonResponse({ ok: true, moved });
      }
      if (sub === 'math-analyze' && method === 'GET') {
        if (global.__lsWebAnalyzers && typeof global.__lsWebAnalyzers.analyzeMathProject === 'function') {
          const fmap = await getProjectFilesMap(project, false);
          const mainFile = searchParams.get('mainFile') || 'main.tex';
          try {
            return jsonResponse(global.__lsWebAnalyzers.analyzeMathProject(fmap, mainFile));
          } catch (err) {
            return jsonResponse({ error: err.message }, 500);
          }
        }
        return jsonResponse({ files: [], labels: [], bibs: {}, graph: { nodes: [], edges: [], cycleNodes: [], cycleEdges: [], unusedLemmas: [] }, notation: { macros: [], conflicts: [], undefinedMacros: [], symbols: [] }, lint: [] });
      }

      // ----- BibTeX & Multi-File Search -----
      if (sub === 'bib' && method === 'GET') {
        const fmap = await getProjectFilesMap(project, false);
        const bibFiles = Object.keys(fmap).filter((f) => f.toLowerCase().endsWith('.bib')).sort();
        const entries = [];
        for (const f of bibFiles) {
          if (!fmap[f].isBinary) entries.push(...parseBibEntries(fmap[f].text, f));
        }
        return jsonResponse({ files: bibFiles, entries });
      }
      if (sub === 'bib/append' && method === 'POST') {
        const body = await readRequestJson(init);
        const targetFile = normalizePath(body.file || 'references.bib') || 'references.bib';
        const entryText = String(body.entry || '').trim();
        if (!entryText) return jsonResponse({ error: 'BibTeX entry is empty.' }, 400);
        const existing = await getProjectFileEntry(project, targetFile);
        const cur = existing && !existing.isBinary ? existing.text : '';
        const sep = cur.trim().length ? '\n\n' : '';
        await putProjectFile(project, targetFile, cur.trimEnd() + sep + entryText + '\n', false);
        return jsonResponse({ ok: true, file: targetFile });
      }
      if (sub === 'search' && method === 'GET') {
        const rawQ = String(searchParams.get('q') || '');
        const cs = searchParams.get('cs') === '1';
        if (!rawQ.trim()) return jsonResponse({ total: 0, files: [] });
        const q = cs ? rawQ : rawQ.toLowerCase();
        const fmap = await getProjectFilesMap(project, false);
        const files = Object.keys(fmap).filter((f) => !fmap[f].isBinary && HISTORY_TEXT_EXT_RE.test(f)).sort();
        const results = [];
        let total = 0;
        for (const f of files) {
          const lines = String(fmap[f].text || '').split(/\r?\n/);
          const matches = [];
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const hay = cs ? line : line.toLowerCase();
            let pos = 0;
            while ((pos = hay.indexOf(q, pos)) !== -1) {
              matches.push({ line: i + 1, ch: pos, len: rawQ.length, text: line });
              total++;
              pos += rawQ.length;
              if (total >= 300) break;
            }
            if (total >= 300) break;
          }
          if (matches.length) results.push({ file: f, matches });
          if (total >= 300) break;
        }
        return jsonResponse({ total, truncated: total >= 300, files: results });
      }

      // ----- Version History -----
      if (sub === 'history' && method === 'GET') {
        const rows = await listHistoryRows(project);
        return jsonResponse(rows.map((r) => {
          const fn = Object.keys(r.files || {}).sort();
          return { id: r.id, label: r.label, reason: r.reason, createdAt: r.createdAt, fileCount: fn.length, fileNames: fn };
        }));
      }
      if (sub === 'history' && method === 'POST') {
        const body = await readRequestJson(init);
        const snap = await createProjectSnapshot(project, body.label || 'Manual Snapshot', body.reason || 'manual', Boolean(body.skipIfIdentical));
        return jsonResponse(snap);
      }
      const histRestoreM = sub.match(/^history\/([^/]+)\/restore$/);
      if (histRestoreM && method === 'POST') {
        const id = decodeURIComponent(histRestoreM[1]);
        const db = await openFsDb();
        const snap = await reqP(db.transaction(STORES.HISTORY, 'readonly').objectStore(STORES.HISTORY).get(historyKey(project, id)));
        if (!snap) return jsonResponse({ error: 'Snapshot not found' }, 404);
        const body = await readRequestJson(init);
        const targetFile = body.file ? normalizePath(body.file) : null;
        await createProjectSnapshot(project, targetFile ? `Before restoring ${targetFile}` : `Before restoring "${snap.label}"`, 'restore', true);
        const restored = [];
        if (body.all) {
          for (const [rel, txt] of Object.entries(snap.files || {})) {
            await putProjectFile(project, rel, txt, false);
            restored.push(rel);
          }
        } else if (targetFile) {
          if (!(targetFile in (snap.files || {}))) return jsonResponse({ error: 'File not present in this snapshot' }, 404);
          await putProjectFile(project, targetFile, snap.files[targetFile], false);
          restored.push(targetFile);
        } else {
          return jsonResponse({ error: 'Specify a file or all: true' }, 400);
        }
        return jsonResponse({ ok: true, restored });
      }
      const histItemM = sub.match(/^history\/([^/]+)$/);
      if (histItemM) {
        const id = decodeURIComponent(histItemM[1]);
        const db = await openFsDb();
        if (method === 'GET') {
          const snap = await reqP(db.transaction(STORES.HISTORY, 'readonly').objectStore(STORES.HISTORY).get(historyKey(project, id)));
          if (!snap) return jsonResponse({ error: 'Snapshot not found' }, 404);
          const currentFiles = await readProjectTextFiles(project);
          return jsonResponse({ snapshot: snap, currentFiles });
        }
        if (method === 'DELETE') {
          const tx = db.transaction(STORES.HISTORY, 'readwrite');
          tx.objectStore(STORES.HISTORY).delete(historyKey(project, id));
          await txDone(tx);
          return jsonResponse({ ok: true });
        }
      }

      // ----- Collab history / SyncTeX / Clean / Cache stats -----
      if (sub === 'collab-history') return jsonResponse({ ok: true, items: [] });
      if (sub === 'synctex/inverse') {
        const body = await readRequestJson(init);
        const page = Math.max(1, Number(body.page) || 1);
        const totalPages = Math.max(1, Number(body.totalPages) || 1);
        const yRatio = (typeof body.yRatio === 'number' && !Number.isNaN(body.yRatio))
          ? Math.max(0, Math.min(1, body.yRatio))
          : 0.5;
        const mainFile = String(body.mainFile || 'main.tex');
        const clickedText = String(body.clickedText || '').trim();

        const stripTexForMatch = (line) => String(line || '')
          .replace(/(^|[^\\])%.*$/, '$1')
          .replace(/\\[a-zA-Z]+\*?\[[^\]]*\]/g, ' ')
          .replace(/\\(?:textbf|textit|emph|underline|section|subsection|subsubsection|chapter|title|caption|label|ref|cite|textrm|text|mathrm|mathbf)\*?\s*\{([^}]*)\}/g, ' $1 ')
          .replace(/\\[a-zA-Z]+\*?/g, ' ')
          .replace(/[$\\{}~^_&]/g, ' ')
          .replace(/[^a-zA-Z0-9\s]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();

        const proj = await global.LotusDB.getProject(projName);
        const filesMap = (proj && proj.files) ? proj.files : {};
        const texKeys = Object.keys(filesMap).filter((k) => /\.tex$/i.test(k) && !filesMap[k].isBinary);
        texKeys.sort((a, b) => (a === mainFile ? -1 : b === mainFile ? 1 : a.localeCompare(b)));

        if (!texKeys.length) {
          return jsonResponse({ ok: false, error: 'No .tex source files in project.' }, 200);
        }

        const normQuery = stripTexForMatch(clickedText);
        const qTokens = [...new Set(normQuery.split(' ').filter((w) => w.length >= 3))];
        const docProgress = (page - 1 + yRatio) / totalPages;

        let bestFile = texKeys[0];
        let bestLine = 1;
        let bestScore = 0;

        if (qTokens.length > 0) {
          for (const key of texKeys) {
            const rawLines = String(filesMap[key].text || '').split(/\r?\n/);
            const denom = Math.max(1, rawLines.length);
            for (let i = 0; i < rawLines.length; i++) {
              const cleaned = stripTexForMatch(rawLines[i]);
              if (!cleaned) continue;
              let score = 0;
              if (normQuery.length >= 6 && cleaned.includes(normQuery)) {
                score += 12;
              } else {
                for (const tok of qTokens) {
                  if (cleaned.includes(tok)) {
                    score += Math.min(4, 1 + tok.length * 0.25);
                  }
                }
              }
              if (score > 0) {
                const lineProgress = (i + 1) / denom;
                const proximityBonus = key === mainFile ? Math.max(0, 1.5 - Math.abs(lineProgress - docProgress) * 3) : 0;
                const total = score + proximityBonus;
                if (total > bestScore) {
                  bestScore = total;
                  bestFile = key;
                  bestLine = i + 1;
                }
              }
            }
          }
        }

        const matched = bestScore >= 2.2;
        if (!matched) {
          const fallbackLines = String(filesMap[bestFile].text || '').split(/\r?\n/);
          bestLine = Math.max(1, Math.min(fallbackLines.length, Math.round(docProgress * fallbackLines.length) || 1));
        }
        return jsonResponse({
          ok: true,
          file: bestFile,
          line: bestLine,
          method: matched ? 'text-layer' : 'proportional'
        }, 200);
      }
      if (sub === 'synctex/forward') {
        const body = await readRequestJson(init);
        const targetFile = String(body.file || body.mainFile || 'main.tex');
        const line = Math.max(1, Number(body.line) || 1);
        const totalPages = Math.max(1, (typeof currentPdfDoc !== 'undefined' && currentPdfDoc ? currentPdfDoc.numPages : 1));
        const proj = await global.LotusDB.getProject(projName);
        const f = proj && proj.files && proj.files[targetFile];
        const totalLines = Math.max(1, f ? String(f.text || '').split(/\r?\n/).length : 1);
        const estPage = Math.max(1, Math.min(totalPages, Math.ceil((line / totalLines) * totalPages)));
        return jsonResponse({ ok: true, page: estPage, x: 72, y: 140, w: 300, h: 18, method: 'proportional' }, 200);
      }
      if (sub === 'clean' || sub === 'clear-draft-bg-cache') {
        compileHashCache.delete(project);
        if (wasmCompiler && typeof wasmCompiler.invalidateAux === 'function') wasmCompiler.invalidateAux();
        return jsonResponse({ ok: true, removed: 0 });
      }
      if (sub === 'turbo-clear-cache') {
        compileHashCache.delete(project);
        if (wasmCompiler && typeof wasmCompiler.invalidateAux === 'function') wasmCompiler.invalidateAux();
        return jsonResponse({ ok: true });
      }
      if (sub === 'compile-progress') {
        const st = compileProgressMap.get(project);
        return jsonResponse({ active: Boolean(st && st.active), progress: st ? st.progress : null });
      }
      if (sub === 'compile/cancel' && method === 'POST') {
        const active = Boolean(wasmCompiler && wasmCompiler.status === 'compiling');
        if (active) wasmCompiler.terminate();
        compileProgressMap.delete(project);
        refreshWasmBadge();
        return jsonResponse({ ok: true, cancelled: active });
      }
      if (sub === 'turbo-stats') {
        const tc = global.LotusDB ? await global.LotusDB.getTexCacheStats() : { fileCount: 0, totalBytes: 0 };
        return jsonResponse({
          caps: { hasPdflatex: false, engine: 'wasm-pdftex' },
          warmBundleCache: tc.fileCount > 0,
          stats: getOrCreateTurboStats(project)
        });
      }
      if (sub === 'storage-stats') {
        const hrows = await listHistoryRows(project);
        const histBytes = hrows.reduce((s, r) => s + textEncoder.encode(JSON.stringify(r.files || {})).byteLength, 0);
        const tk = tikzPdfMap.get(project);
        const tkBytes = tk ? tk.byteLength : 0;
        const tc = global.LotusDB ? await global.LotusDB.getTexCacheStats() : { fileCount: 0, totalBytes: 0 };
        return jsonResponse({
          ok: true,
          aux: { files: tc.fileCount, bytes: tc.totalBytes },
          draftBgCache: { files: 0, bytes: 0 },
          tikzSandbox: { files: tk ? 1 : 0, bytes: tkBytes },
          history: { files: hrows.length, bytes: histBytes },
          collabHistory: { files: 0, bytes: 0 },
          totalCacheBytes: tc.totalBytes + tkBytes,
          totalHistoryBytes: histBytes
        });
      }
      if (sub === 'clear-caches' && method === 'POST') {
        const body = await readRequestJson(init);
        let removedFiles = 0;
        let freedBytes = 0;
        if (body.aux && global.LotusDB) {
          const tc = await global.LotusDB.getTexCacheStats();
          removedFiles += tc.fileCount;
          freedBytes += tc.totalBytes;
          if (wasmCompiler) await wasmCompiler.clearTexCache();
        }
        if (body.tikz && tikzPdfMap.has(project)) {
          freedBytes += tikzPdfMap.get(project).byteLength;
          removedFiles++;
          tikzPdfMap.delete(project);
        }
        if (body.history) {
          const hrows = await listHistoryRows(project);
          const db = await openFsDb();
          const tx = db.transaction(STORES.HISTORY, 'readwrite');
          for (const h of hrows) {
            tx.objectStore(STORES.HISTORY).delete(h.key);
            removedFiles++;
          }
          await txDone(tx);
        }
        compileHashCache.delete(project);
        refreshWasmBadge();
        return jsonResponse({ ok: true, removedFiles, freedBytes });
      }

      // ----- Compile (WebAssembly pdfTeX) -----
      if (sub === 'compile' && method === 'POST') {
        if (!wasmCompiler) {
          return jsonResponse({ ok: false, log: 'WebAssembly pdfTeX compiler is not loaded.', diagnostics: [] }, 500);
        }
        const body = await readRequestJson(init);
        const compileMode = body.compileMode === 'draft' ? 'draft' : (body.compileMode === 'full' ? 'full' : 'smart');
        const forceFull = Boolean(body.forceFull);
        const fmap = await getProjectFilesMap(project, false);
        const requestedMain = normalizePath(body.mainFile || 'main.tex') || 'main.tex';
        const rootCheck = resolveCompileTarget(fmap, requestedMain, meta.manualRoot);
        const mainFile = rootCheck.targetFile;
        const autoSwitchedFrom = rootCheck.autoSwitched ? requestedMain : null;

        if (!fmap[mainFile]) {
          return jsonResponse({ ok: false, log: `File not found: ${mainFile}`, diagnostics: [] }, 400);
        }
        if (!fmap[mainFile].isBinary && !String(fmap[mainFile].text || '').trim()) {
          return jsonResponse({
            ok: false,
            mode: compileMode,
            durationMs: 0,
            log: 'Cannot compile an empty file. Add \\documentclass{...} and \\begin{document}...\\end{document} first.',
            diagnostics: [{ file: mainFile, line: 1, severity: 'error', message: 'File is empty — add \\documentclass and \\begin{document} to compile.' }],
            hasSynctex: false,
            pdfUrl: null,
            pdfName: posixBasename(mainFile).replace(/\.tex$/i, '.pdf'),
            actualMainFile: mainFile,
            autoSwitchedFrom
          });
        }

        const pdfRel = mainFile.replace(/\.tex$/i, '.pdf');
        const hash = computeProjectHash(fmap, mainFile, compileMode);
        const cached = compileHashCache.get(project);

        if (compileMode !== 'full' && !forceFull && cached && cached.hash === hash && fmap[pdfRel]) {
          const dt = 4;
          recordTurboBuild(project, { ms: dt, mode: 'cached', cacheHit: true, passes: 0, dl: 0 });
          const encPdf = pdfRel.split('/').map(encodeURIComponent).join('/');
          return jsonResponse({
            ok: true,
            mode: compileMode,
            durationMs: dt,
            log: 'No changes detected — served instant cached PDF.',
            diagnostics: [],
            hasSynctex: false,
            pdfUrl: `/files/${encodeURIComponent(project)}/${encPdf}?t=${Date.now()}`,
            pdfName: posixBasename(pdfRel),
            actualMainFile: mainFile,
            autoSwitchedFrom,
            turbo: { durationMs: dt, modeLabel: 'Cached', cacheHit: true, passes: 0, downloadedPkgs: 0, engine: 'wasm-pdftex' }
          });
        }

        compileProgressMap.set(project, { active: true, progress: { phase: 'Starting WebAssembly pdfTeX…', percent: 10 } });
        wasmBadgeState.state = 'compiling';
        wasmBadgeState.text = 'Compiling…';
        document.querySelectorAll('.ls-wasm-badge').forEach((el) => {
          el.classList.remove('ready', 'cold');
          el.classList.add('compiling');
          const lbl = el.querySelector('.ls-wasm-lbl');
          if (lbl) lbl.textContent = 'Compiling…';
        });

        try {
          const res = await wasmCompiler.compile({
            filesMap: fmap,
            mainFile,
            autoRerun: compileMode !== 'draft',
            compileMode,
            forceFull,
            projectKey: project,
            onProgress: (info) => {
              const phaseText = info.label || 'Compiling…';
              compileProgressMap.set(project, {
                active: true,
                progress: { phase: phaseText, percent: info.percent || 50 }
              });
              if (info.stage === 'fetch') {
                global.__lsCompilePhase = phaseText;
                const stTxt = document.getElementById('statusText');
                if (stTxt) stTxt.textContent = phaseText;
                if (typeof global.__lsUpdateLiveStatus === 'function') {
                  global.__lsUpdateLiveStatus({
                    compiling: true,
                    rawPhase: phaseText,
                    setup: typeof info.percent === 'number' ? { percent: info.percent } : undefined
                  });
                }
                document.querySelectorAll('.ls-wasm-badge .ls-wasm-lbl').forEach((lbl) => {
                  lbl.textContent = phaseText;
                });
              }
            }
          });

          compileProgressMap.delete(project);
          const modeLabel = compileMode === 'draft' ? 'Draft' : (compileMode === 'full' ? 'Full' : 'WASM');
          const diagnostics = parseDiagnostics(res.log, mainFile, Object.keys(fmap));

          if (res.ok && res.pdf && res.pdf.byteLength) {
            await putProjectFile(project, pdfRel, res.pdf, true);
            compileHashCache.set(project, { hash, pdfRel });
            recordTurboBuild(project, { ms: res.durationMs, mode: modeLabel, cacheHit: false, passes: res.passes, dl: res.fetchedCount || 0 });
            const encPdf = pdfRel.split('/').map(encodeURIComponent).join('/');
            refreshWasmBadge();
            return jsonResponse({
              ok: true,
              mode: compileMode,
              durationMs: res.durationMs,
              log: res.log || 'Compiled successfully.',
              diagnostics,
              hasSynctex: false,
              pdfUrl: `/files/${encodeURIComponent(project)}/${encPdf}?t=${Date.now()}`,
              pdfName: posixBasename(pdfRel),
              actualMainFile: mainFile,
              autoSwitchedFrom,
              turbo: {
                durationMs: res.durationMs,
                modeLabel,
                cacheHit: false,
                passes: res.passes,
                downloadedPkgs: res.fetchedCount || 0,
                engine: 'wasm-pdftex'
              }
            });
          }

          refreshWasmBadge();
          const hasMisses = Array.isArray(res.offlineMisses) && res.offlineMisses.length > 0;
          const hasFetchFailures = Array.isArray(res.fetchFailures) && res.fetchFailures.length > 0;
          const needsOnline = hasMisses || hasFetchFailures;
          const missingResources = hasMisses
            ? res.offlineMisses
            : (hasFetchFailures ? res.fetchFailures.map((f) => f.file) : []);
          const fallbackReason = res.isTrulyOffline
            ? 'Required LaTeX packages are not cached offline yet.'
            : (hasFetchFailures
              ? `Timed out or failed fetching ${res.fetchFailures.slice(0, 3).map((f) => `${f.file} (${f.reason})`).join(', ')} — tap Retry.`
              : 'Required LaTeX packages could not be downloaded yet.');
          return jsonResponse({
            ok: false,
            mode: compileMode,
            durationMs: res.durationMs,
            log: (res.offlineHelp ? res.offlineHelp + '\n\n' : '') + (res.log || 'Compilation failed.'),
            diagnostics,
            hasSynctex: false,
            pdfUrl: null,
            pdfName: posixBasename(pdfRel),
            actualMainFile: mainFile,
            autoSwitchedFrom,
            needsOnline,
            isTrulyOffline: Boolean(res.isTrulyOffline),
            fetchFailures: res.fetchFailures || [],
            missingPackages: missingResources,
            missingResources,
            offlineReason: needsOnline ? (res.offlineHelp || fallbackReason) : '',
            turbo: { durationMs: res.durationMs, modeLabel, cacheHit: false, passes: res.passes || 1, downloadedPkgs: res.fetchedCount || 0, engine: 'wasm-pdftex' }
          });
        } catch (err) {
          compileProgressMap.delete(project);
          refreshWasmBadge();
          return jsonResponse({
            ok: false,
            mode: compileMode,
            durationMs: 0,
            log: err.message || String(err),
            diagnostics: [],
            pdfUrl: null,
            actualMainFile: mainFile
          });
        }
      }

      // ----- TikZ Visual Studio Sandbox -----
      if ((sub === 'tikz-sandbox' || sub === 'tikz-preview') && method === 'POST') {
        if (!wasmCompiler) return jsonResponse({ ok: false, error: 'WASM compiler unavailable.' }, 500);
        const body = await readRequestJson(init);
        const code = String(body.code || '').trim();
        const borderPt = Math.max(2, Math.min(40, parseInt(body.border, 10) || 10));
        if (!code) return jsonResponse({ ok: false, error: 'Diagram code is empty.' }, 400);
        const fmap = await getProjectFilesMap(project, false);
        const { pkgs, libs, defs } = extractSafePreamble(fmap, body.mainFile || 'main.tex', meta.manualRoot);
        const needsCd = /\\begin\{tikzcd\}|tikzcd|\\arrow/.test(code);
        const innerTikz = code.match(/\\begin\{(tikzpicture|tikzcd)\b[\s\S]*?\\end\{\1\}/);
        const wrapped = innerTikz ? innerTikz[0] : `\\begin{tikzpicture}\n${code}\n\\end{tikzpicture}`;
        const texDoc = [
          `\\documentclass[tikz,border=${borderPt}pt]{standalone}`,
          '\\usepackage{amsmath,amssymb,mathtools,mathrsfs,xcolor}',
          '\\usepackage{tikz}',
          needsCd ? '\\usepackage{tikz-cd}' : '',
          ...pkgs,
          `\\usetikzlibrary{${libs.join(', ')}}`,
          ...defs,
          '\\begin{document}',
          wrapped,
          '\\end{document}',
          ''
        ].filter(Boolean).join('\n');

        try {
          const res = await wasmCompiler.compile({ filesMap: { 'sandbox.tex': texDoc }, mainFile: 'sandbox.tex', autoRerun: false });
          refreshWasmBadge();
          if (res.ok && res.pdf && res.pdf.byteLength) {
            tikzPdfMap.set(project, res.pdf);
            return jsonResponse({
              ok: true,
              durationMs: res.durationMs,
              log: res.log || 'Compiled successfully.',
              pdfUrl: `/api/projects/${encodeURIComponent(project)}/tikz-sandbox.pdf?t=${Date.now()}`
            });
          }
          return jsonResponse({ ok: false, durationMs: res.durationMs, log: res.log || 'TikZ compile failed.', pdfUrl: null });
        } catch (err) {
          refreshWasmBadge();
          return jsonResponse({ ok: false, durationMs: 0, log: err.message || String(err), pdfUrl: null });
        }
      }
      if (sub === 'tikz-sandbox.pdf' && method === 'GET') {
        const bytes = tikzPdfMap.get(project);
        if (!bytes) return textResponse('No sandbox preview compiled yet.', 404);
        return binaryResponse(bytes, 'application/pdf', 200);
      }
    }

    return jsonResponse({ error: `Unsupported web-mode route: ${method} ${pathname}` }, 404);
  }

  /* =========================================================================
   * 12. INTERCEPT fetch(), pdfjsLib.getDocument(), <img>.src, AND <a> DOWNLOADS
   * ========================================================================= */
  function matchVirtualPath(input) {
    const raw = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    if (!raw) return null;
    if (/^(?:blob:|data:)/i.test(raw)) return null;
    let urlObj;
    try {
      urlObj = new URL(raw, global.location.href);
    } catch {
      return null;
    }
    if (urlObj.origin !== global.location.origin) return null;
    const p = urlObj.pathname;
    if (p.startsWith('/api/') || p.startsWith('/files/')) return urlObj;
    const apiIdx = p.indexOf('/api/');
    if (apiIdx !== -1 && apiIdx > 0) {
      const normalized = new URL(urlObj.href);
      normalized.pathname = p.slice(apiIdx);
      return normalized;
    }
    const filesIdx = p.indexOf('/files/');
    if (filesIdx !== -1 && filesIdx > 0) {
      const normalized = new URL(urlObj.href);
      normalized.pathname = p.slice(filesIdx);
      return normalized;
    }
    return null;
  }

  global.fetch = function (input, init) {
    const vUrl = matchVirtualPath(input);
    if (!vUrl) return origFetch(input, init);
    const method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    const signal = (init && init.signal) || (input && input.signal) || null;
    if (signal && signal.aborted) {
      const err = new Error('The operation was aborted.');
      err.name = 'AbortError';
      return Promise.reject(err);
    }
    const reqPromise = handleVirtualRequest(vUrl.pathname, vUrl.searchParams, method, init).catch((err) => {
      console.error('[web-api-shim]', method, vUrl.pathname, err);
      return jsonResponse({ ok: false, error: err && err.message ? err.message : String(err) }, 500);
    });
    if (!signal) return reqPromise;
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        const err = new Error('The operation was aborted.');
        err.name = 'AbortError';
        reject(err);
      };
      signal.addEventListener('abort', onAbort, { once: true });
      reqPromise.then(
        (res) => { signal.removeEventListener('abort', onAbort); resolve(res); },
        (err) => { signal.removeEventListener('abort', onAbort); reject(err); }
      );
    });
  };

  // Patch PDF.js getDocument using a non-mutating Proxy (PDF.js 3.x defines getDocument as getter-only, non-configurable)
  global.__lsPatchPdfJs = function (pdfjsLib) {
    try {
      if (!pdfjsLib || pdfjsLib.__lsPatched) return pdfjsLib;
      const origLib = pdfjsLib;
      const origGetDoc = origLib.getDocument.bind(origLib);
      const wrappedGetDocument = function (src) {
        const rawUrl = typeof src === 'string' ? src : (src && typeof src.url === 'string' ? src.url : '');
        const vUrl = rawUrl ? matchVirtualPath(rawUrl) : null;
        if (!vUrl) return origGetDoc(src);

        let innerTask = null;
        const promise = (async () => {
          await ensureInitialized();
          let bytes = null;
          if (vUrl.pathname.startsWith('/files/')) {
            const rest = vUrl.pathname.slice('/files/'.length);
            const slash = rest.indexOf('/');
            if (slash !== -1) {
              const proj = decodeURIComponent(rest.slice(0, slash));
              const rel = rest.slice(slash + 1).split('/').map(decodeURIComponent).join('/');
              const entry = await getProjectFileEntry(proj, rel);
              if (entry && entry.isBinary && entry.binary) bytes = entry.binary.slice();
            }
          } else {
            const tkM = vUrl.pathname.match(/^\/api\/projects\/([^/]+)\/tikz-sandbox\.pdf$/);
            if (tkM) {
              const proj = decodeURIComponent(tkM[1]);
              const tk = tikzPdfMap.get(proj);
              if (tk) bytes = tk.slice();
            }
          }
          if (!bytes) throw new Error('PDF file not found in local browser storage.');
          innerTask = origGetDoc({ data: bytes });
          return await innerTask.promise;
        })();

        return {
          promise,
          destroy() {
            try { if (innerTask && innerTask.destroy) return innerTask.destroy(); } catch {}
            return Promise.resolve();
          }
        };
      };

      const proxied = new Proxy(origLib, {
        get(target, prop) {
          if (prop === '__lsPatched') return true;
          if (prop === 'getDocument') return wrappedGetDocument;
          return target[prop];
        }
      });
      global.pdfjsLib = proxied;
      return proxied;
    } catch (err) {
      console.warn('[web-api-shim] pdfjsLib patch skipped:', err);
      return pdfjsLib;
    }
  };

  // Patch HTMLImageElement.prototype.src so /files/:p/*.png (and subpath-prefixed) previews work from IDB
  try {
    const imgSrcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    if (imgSrcDesc && imgSrcDesc.set) {
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        configurable: true,
        enumerable: imgSrcDesc.enumerable,
        get() { return imgSrcDesc.get.call(this); },
        set(val) {
          const s = String(val || '');
          const vUrl = matchVirtualPath(s);
          if (!vUrl || !vUrl.pathname.startsWith('/files/')) return imgSrcDesc.set.call(this, val);
          const img = this;
          const seq = (img.__lsImgSeq = (img.__lsImgSeq || 0) + 1);
          ensureInitialized().then(async () => {
            const rest = vUrl.pathname.slice('/files/'.length);
            const slash = rest.indexOf('/');
            if (slash === -1) return;
            const proj = decodeURIComponent(rest.slice(0, slash));
            const rel = rest.slice(slash + 1).split('/').map(decodeURIComponent).join('/');
            const entry = await getProjectFileEntry(proj, rel);
            if (!entry || seq !== img.__lsImgSeq) return;
            const data = entry.isBinary && entry.binary ? entry.binary : textEncoder.encode(entry.text);
            const blobUrl = URL.createObjectURL(new Blob([data], { type: getMimeType(rel) }));
            if (img.__lsBlobUrl) {
              try { URL.revokeObjectURL(img.__lsBlobUrl); } catch {}
            }
            img.__lsBlobUrl = blobUrl;
            imgSrcDesc.set.call(img, blobUrl);
          }).catch(() => {});
        }
      });
    }
  } catch (err) {
    console.warn('[web-api-shim] img.src patch skipped:', err);
  }

  // Intercept virtual downloads (ZIP, backup, single file, merged PDF)
  const origAnchorClick = HTMLAnchorElement.prototype.click;

  global.__lsWebDownload = async function (url, fallbackName) {
    try {
      const res = await global.fetch(url);
      if (!res.ok) throw new Error('Download failed (HTTP ' + res.status + ')');
      const disp = res.headers.get('Content-Disposition') || '';
      const fnM = disp.match(/filename="?([^";]+)"?/i);
      const name = (fnM && fnM[1]) || fallbackName || 'download';
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = name;
      document.body.appendChild(a);
      origAnchorClick.call(a);
      a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(objUrl); } catch {} }, 5000);
    } catch (err) {
      console.error('[web-api-shim] download failed:', err);
    }
  };

  try {
    HTMLAnchorElement.prototype.click = function () {
      const rawHref = this.getAttribute('href') || '';
      const vUrl = rawHref ? matchVirtualPath(rawHref) : null;
      if (vUrl) {
        global.__lsWebDownload(rawHref, this.getAttribute('download') || '');
        return;
      }
      return origAnchorClick.apply(this, arguments);
    };
  } catch (err) {
    console.warn('[web-api-shim] anchor.click patch skipped:', err);
  }

  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    const rawHref = a.getAttribute('href') || '';
    const vUrl = rawHref ? matchVirtualPath(rawHref) : null;
    if (vUrl) {
      e.preventDefault();
      e.stopPropagation();
      global.__lsWebDownload(rawHref, a.getAttribute('download') || '');
    }
  }, true);

  /* =========================================================================
   * 13. GRACEFUL WEB MODE UI CLEANUP + WASM READINESS BADGE
   * ========================================================================= */
  function injectWebModeStyles() {
    if (document.getElementById('lsWebModeStyles')) return;
    const style = document.createElement('style');
    style.id = 'lsWebModeStyles';
    style.textContent = `
      /* Hide ONLY the 3 impossible-in-static-browser controls */
      #wifiShareBtn,
      #homeGitSyncBtn,
      #gsetGitSyncBtn,
      #homeUpdaterBtn,
      #gsetUpdaterBtn,
      #p29ApkBtn {
        display: none !important;
      }

      /* Offline TeX Cache block in Settings -> Workflow */
      #lsWebEngineCacheBox {
        border-top: 1px solid var(--border);
        margin-top: 10px;
        padding-top: 10px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .ls-wec-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .ls-wec-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        font-size: 11.4px;
        color: var(--muted, #9aa5be);
      }
      .ls-wec-stats b {
        color: var(--text, #edf2fa);
        font-variant-numeric: tabular-nums;
      }
      [data-theme="light"] .ls-wec-stats b { color: #0f172a; }
      .ls-wec-status {
        font-size: 11.2px;
        color: var(--muted, #9aa5be);
        line-height: 1.4;
      }
      .ls-wec-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
    `;
    document.head.appendChild(style);
  }

  function hideImpossibleWorkflowRows() {
    const gitBtn = document.getElementById('gsetGitSyncBtn');
    if (gitBtn && gitBtn.parentElement && gitBtn.parentElement.parentElement) {
      const row = gitBtn.closest('.gset-pane > div');
      if (row) row.style.display = 'none';
    }
    const updBtn = document.getElementById('gsetUpdaterBtn');
    if (updBtn) {
      updBtn.style.display = 'none';
      const row = updBtn.closest('#gsetSetupRow, .gset-pane > div');
      if (row) {
        row.style.display = 'flex';
        const titleEl = row.querySelector('.gset-label b');
        const descEl = row.querySelector('#gsetSetupHint') || row.querySelector('.gset-label span');
        if (titleEl) titleEl.textContent = 'Offline LaTeX Engine & Packages';
        if (descEl && !descEl.classList.contains('ls-sp-hint-warn') && !descEl.classList.contains('ls-sp-hint-ok')) {
          descEl.textContent = 'Download or pre-cache offline TeX packages for instant compiling';
        }
      }
    }
    mountWebEngineSettingsControls();
  }

  async function updateWasmPopoverStats() {
    const fEl = document.getElementById('lsWpFiles');
    const bEl = document.getElementById('lsWpBytes');
    const qEl = document.getElementById('lsWpQuota');
    if (global.LotusDB) {
      try {
        const s = await global.LotusDB.getTexCacheStats();
        if (fEl) fEl.textContent = String(s.fileCount || 0);
        if (bEl) bEl.textContent = `${((s.totalBytes || 0) / (1024 * 1024)).toFixed(1)} MB`;
      } catch {}
      try {
        const est = await global.LotusDB.getStorageEstimate();
        if (qEl) {
          qEl.textContent = est.quota
            ? `${(est.usage / (1024 * 1024)).toFixed(1)} / ${(est.quota / (1024 * 1024 * 1024)).toFixed(1)} GB`
            : `${(est.usage / (1024 * 1024)).toFixed(1)} MB`;
        }
      } catch {}
    }
  }

  function mountWebEngineSettingsControls() {
    const wfPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="workflow"]');
    if (!wfPane) return;
    if (document.getElementById('lsWebEngineCacheBox')) {
      updateWasmPopoverStats();
      return;
    }

    const box = document.createElement('div');
    box.id = 'lsWebEngineCacheBox';

    const head = document.createElement('div');
    head.className = 'ls-wec-head';
    const label = document.createElement('div');
    label.className = 'gset-label';
    const title = document.createElement('b');
    title.textContent = 'Offline Package Cache';
    const status = document.createElement('span');
    status.id = 'lsWpStatus';
    status.className = 'ls-wec-status';
    status.textContent = 'TeX packages download once and stay cached offline on this device.';
    label.append(title, status);
    head.appendChild(label);
    box.appendChild(head);

    const stats = document.createElement('div');
    stats.className = 'ls-wec-stats';
    stats.innerHTML = '<span>Cached TeX Files: <b id="lsWpFiles">0</b></span><span>Cache Size: <b id="lsWpBytes">0 MB</b></span><span>Browser Storage: <b id="lsWpQuota">—</b></span>';
    box.appendChild(stats);

    const actions = document.createElement('div');
    actions.className = 'ls-wec-actions';

    const cacheBtn = document.createElement('button');
    cacheBtn.id = 'lsCacheStarterBtn';
    cacheBtn.type = 'button';
    cacheBtn.className = 'primary';
    cacheBtn.style.cssText = 'height:30px;font-size:11.6px;';
    cacheBtn.textContent = 'Cache Starter Pack Offline';
    cacheBtn.onclick = async () => {
      if (!wasmCompiler) return;
      cacheBtn.disabled = true;
      try {
        const added = await wasmCompiler.prewarmStarterTemplates((step) => {
          status.textContent = `Caching ${step.name}${step.detail ? ': ' + step.detail : ''}…`;
        });
        status.textContent = `Done! Saved ${added} new TeX file(s) for offline compiling.`;
      } catch (err) {
        status.textContent = 'Error: ' + (err && err.message ? err.message : String(err));
      } finally {
        cacheBtn.disabled = false;
        await updateWasmPopoverStats();
        await refreshWasmBadge();
      }
    };

    const clearBtn = document.createElement('button');
    clearBtn.id = 'lsClearTexCacheBtn';
    clearBtn.type = 'button';
    clearBtn.className = 'ghost-btn';
    clearBtn.style.cssText = 'height:30px;font-size:11.6px;';
    clearBtn.textContent = 'Clear TeX Package Cache';
    clearBtn.onclick = async () => {
      if (!wasmCompiler) return;
      clearBtn.disabled = true;
      try {
        await wasmCompiler.clearTexCache();
        status.textContent = 'TeX package cache cleared. Projects are untouched.';
      } finally {
        clearBtn.disabled = false;
        await updateWasmPopoverStats();
        await refreshWasmBadge();
      }
    };

    actions.append(cacheBtn, clearBtn);
    box.appendChild(actions);

    const setupRow = document.getElementById('gsetSetupRow');
    if (setupRow && setupRow.parentNode === wfPane) {
      wfPane.insertBefore(box, setupRow.nextSibling);
    } else {
      wfPane.appendChild(box);
    }

    updateWasmPopoverStats();
  }

  function mountWasmBadges() {
    injectWebModeStyles();
    hideImpossibleWorkflowRows();

    // Ensure no legacy WASM badge pills remain in headers
    document.querySelectorAll('.ls-wasm-badge').forEach((el) => el.remove());

    refreshWasmBadge();
  }

  let settingsStatsObserverAttached = false;
  function attachSettingsObserver() {
    if (settingsStatsObserverAttached) return;
    settingsStatsObserverAttached = true;
    document.addEventListener('click', (e) => {
      const target = e.target;
      if (target && target.closest && (target.closest('.gset-tab[data-pane="workflow"]') || target.closest('#openSettingsBtn, #settingsBtn, #genSettingsBtn'))) {
        setTimeout(() => {
          hideImpossibleWorkflowRows();
          updateWasmPopoverStats();
        }, 60);
      }
    });
  }

  function installOverlayWatchdog() {
    setTimeout(() => {
      document.querySelectorAll('.ls-splash').forEach((el) => {
        el.classList.add('out');
        el.style.pointerEvents = 'none';
        setTimeout(() => { try { el.remove(); } catch {} }, 450);
      });
    }, 4600);

    let stageActiveSince = 0;
    setInterval(() => {
      const st = document.getElementById('p19StageOverlay');
      if (st && st.classList.contains('active')) {
        if (!stageActiveSince) stageActiveSince = Date.now();
        else if (Date.now() - stageActiveSince > 6000) {
          st.classList.remove('active', 'leaving');
          st.style.pointerEvents = 'none';
          stageActiveSince = 0;
        }
      } else {
        stageActiveSince = 0;
      }
    }, 1000);
  }

  // First-Time Web Engine & Starter Pack Download Panel (Issues #8 & #16)
  const STARTER_READY_KEY = 'ls_web_starter_pack_ready_v1';
  const STARTER_SKIP_KEY = 'ls_web_starter_pack_skipped_v1';
  let starterPromptChecked = false;
  let starterPendingContinue = null;

  function ensureStarterModalStyles() {
    if (document.getElementById('lsWebStarterStyles')) return;
    const s = document.createElement('style');
    s.id = 'lsWebStarterStyles';
    s.textContent = `
      #lsWebStarterModal { z-index: 950; }
      #lsWebStarterModal .ls-ws-card {
        width: 440px;
        max-width: calc(100vw - 16px);
        max-height: calc(100dvh - 16px);
        display: flex;
        flex-direction: column;
        padding: 0;
        overflow: hidden;
        border-radius: 14px;
        background: var(--panel, #141824);
        border: 1px solid var(--border-strong, rgba(255,255,255,0.16));
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.52);
        color: var(--text, #f1f5f9);
      }
      #lsWebStarterModal .ls-ws-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 14px 16px;
        border-bottom: 1px solid var(--border, rgba(255,255,255,0.1));
        flex-shrink: 0;
      }
      #lsWebStarterModal .ls-ws-head h3 {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
        color: var(--text, #fff);
      }
      #lsWebStarterModal .ls-ws-body {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        font-size: 12.6px;
        line-height: 1.5;
        color: var(--muted, #cbd5e1);
      }
      #lsWebStarterModal .ls-ws-progress-wrap {
        width: 100%;
        height: 8px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.22);
        overflow: hidden;
      }
      #lsWebStarterModal .ls-ws-progress-bar {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: linear-gradient(90deg, #6366f1, #8b5cf6, #ec4899);
        transition: width 0.22s ease;
      }
      #lsWebStarterModal .ls-ws-status {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 11.8px;
        color: var(--text, #e2e8f0);
      }
      #lsWebStarterModal .ls-ws-foot {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        padding: 12px 16px;
        border-top: 1px solid var(--border, rgba(255,255,255,0.1));
        flex-shrink: 0;
        flex-wrap: wrap;
      }
      [data-theme="light"] #lsWebStarterModal .ls-ws-card {
        background: #ffffff;
        color: #15122b;
        border-color: rgba(15, 23, 42, 0.14);
        box-shadow: 0 22px 54px rgba(15, 23, 42, 0.2);
      }
      [data-theme="light"] #lsWebStarterModal .ls-ws-head h3,
      [data-theme="light"] #lsWebStarterModal .ls-ws-status { color: #15122b; }
      [data-theme="light"] #lsWebStarterModal .ls-ws-body { color: #475569; }
    `;
    document.head.appendChild(s);
  }

  function ensureStarterModal() {
    ensureStarterModalStyles();
    let bg = document.getElementById('lsWebStarterModal');
    if (bg) return bg;

    bg = document.createElement('div');
    bg.id = 'lsWebStarterModal';
    bg.className = 'modal-bg';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    bg.setAttribute('aria-labelledby', 'lsWsTitle');
    bg.innerHTML = `
      <div class="modal ls-ws-card">
        <div class="ls-ws-head">
          <h3 id="lsWsTitle">Prepare Offline LaTeX Engine</h3>
          <button type="button" id="lsWsCloseBtn" class="icon-btn" title="Close" aria-label="Close">
            <svg class="ic ic-sm" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="ls-ws-body">
          <p style="margin:0;">
            One-time setup: downloading the core LaTeX engine &amp; starter packages so your documents compile in ~1–2 seconds and work offline.
          </p>
          <div class="ls-ws-progress-wrap" aria-hidden="true">
            <div class="ls-ws-progress-bar" id="lsWsBar"></div>
          </div>
          <div class="ls-ws-status">
            <span id="lsWsStatusText">Ready to download starter pack</span>
            <b id="lsWsMeta">0 files · 0.0 MB</b>
          </div>
        </div>
        <div class="ls-ws-foot">
          <button type="button" id="lsWsSkipBtn" class="ghost-btn">Skip for now</button>
          <button type="button" id="lsWsStartBtn" class="primary">Download Starter Pack</button>
        </div>
      </div>
    `;
    document.body.appendChild(bg);

    const closeModal = (skipped = false) => {
      bg.classList.remove('open');
      if (skipped) {
        try { sessionStorage.setItem(STARTER_SKIP_KEY, '1'); } catch {}
      }
      const cont = starterPendingContinue;
      starterPendingContinue = null;
      if (skipped && typeof cont === 'function') {
        try { cont(); } catch {}
      }
    };

    bg.querySelector('#lsWsCloseBtn').onclick = () => closeModal(true);
    bg.querySelector('#lsWsSkipBtn').onclick = () => closeModal(true);

    const startBtn = bg.querySelector('#lsWsStartBtn');
    const skipBtn = bg.querySelector('#lsWsSkipBtn');
    const barEl = bg.querySelector('#lsWsBar');
    const txtEl = bg.querySelector('#lsWsStatusText');
    const metaEl = bg.querySelector('#lsWsMeta');

    startBtn.onclick = async () => {
      if (!wasmCompiler) {
        txtEl.textContent = 'WebAssembly engine is still initializing…';
        return;
      }
      startBtn.disabled = true;
      skipBtn.disabled = true;
      barEl.style.width = '8%';
      txtEl.textContent = 'Starting download…';
      try {
        await wasmCompiler.prewarmStarterTemplates((step) => {
          const pct = Math.min(96, Math.max(8, Math.round((step.index / Math.max(1, step.total)) * 100)));
          barEl.style.width = pct + '%';
          txtEl.textContent = `Caching ${step.name}${step.detail ? ' — ' + step.detail : ''}`;
          if (global.LotusDB) {
            global.LotusDB.getTexCacheStats().then((st) => {
              const mb = (st.totalBytes / (1024 * 1024)).toFixed(1);
              metaEl.textContent = `${st.fileCount} files · ${mb} MB`;
            }).catch(() => {});
          }
        });
        try { localStorage.setItem(STARTER_READY_KEY, '1'); } catch {}
        barEl.style.width = '100%';
        txtEl.textContent = 'Ready to compile!';
        if (global.LotusDB) {
          const st = await global.LotusDB.getTexCacheStats();
          const mb = (st.totalBytes / (1024 * 1024)).toFixed(1);
          metaEl.textContent = `${st.fileCount} files · ${mb} MB`;
        }
        await refreshWasmBadge();
        await updateWasmPopoverStats();
        const cont = starterPendingContinue;
        starterPendingContinue = null;
        setTimeout(() => {
          bg.classList.remove('open');
          if (typeof cont === 'function') {
            try { cont(); } catch {}
          }
        }, 850);
      } catch (err) {
        let savedInfo = '';
        if (global.LotusDB) {
          try {
            const st = await global.LotusDB.getTexCacheStats();
            const mb = (st.totalBytes / (1024 * 1024)).toFixed(1);
            metaEl.textContent = `${st.fileCount} files · ${mb} MB`;
            if (st.fileCount > 0) savedInfo = ` (${st.fileCount} files already saved)`;
          } catch {}
        }
        const msg = err && err.message ? err.message : String(err);
        txtEl.textContent = msg + savedInfo;
        startBtn.disabled = false;
        skipBtn.disabled = false;
        startBtn.textContent = 'Retry Missing Files';
      }
    };

    return bg;
  }

  async function isStarterPackCached() {
    try {
      if (localStorage.getItem(STARTER_READY_KEY) === '1') return true;
    } catch {}
    if (!global.LotusDB) return false;
    try {
      const stats = await global.LotusDB.getTexCacheStats();
      if (stats && stats.fileCount > 0) {
        try { localStorage.setItem(STARTER_READY_KEY, '1'); } catch {}
        return true;
      }
    } catch {}
    return false;
  }

  async function openWebStarterModal(autoContinueFn) {
    if (typeof autoContinueFn === 'function') {
      starterPendingContinue = autoContinueFn;
    }
    const bg = ensureStarterModal();
    if (global.LotusDB) {
      try {
        const st = await global.LotusDB.getTexCacheStats();
        const mb = (st.totalBytes / (1024 * 1024)).toFixed(1);
        const metaEl = bg.querySelector('#lsWsMeta');
        if (metaEl) metaEl.textContent = `${st.fileCount} files · ${mb} MB`;
      } catch {}
    }
    bg.classList.add('open');
  }
  global.__lsOpenWebStarterModal = openWebStarterModal;

  async function maybePromptWebStarterPack() {
    if (starterPromptChecked) return;
    starterPromptChecked = true;
    try {
      if (sessionStorage.getItem(STARTER_SKIP_KEY) === '1') return;
    } catch {}
    const cached = await isStarterPackCached();
    if (cached) return;
    openWebStarterModal();
  }

  function applyWebEngineTitle() {
    const titleEl = document.getElementById('compilerOutputTitle') || document.querySelector('#logDrawer .log-head > span');
    if (titleEl && /Tectonic/i.test(titleEl.textContent || '')) {
      titleEl.textContent = 'Compiler Output (WebAssembly pdfTeX)';
    }
  }

  let wasmPrehydrateScheduled = false;
  function scheduleWasmPrehydrate() {
    if (wasmPrehydrateScheduled || !wasmCompiler) return;
    wasmPrehydrateScheduled = true;
    const kick = () => {
      if (wasmCompiler.status === 'idle') {
        wasmCompiler.ensureReady().then(() => {
          refreshWasmBadge();
        }).catch(() => {});
      }
    };
    if (typeof global.requestIdleCallback === 'function') {
      global.requestIdleCallback(kick, { timeout: 2200 });
    } else {
      setTimeout(kick, 1200);
    }
  }

  function scheduleStarterPrompt() {
    const run = () => {
      scheduleWasmPrehydrate();
      setTimeout(() => { maybePromptWebStarterPack(); }, 450);
    };
    if (global.__lsSplashDone) run();
    else global.addEventListener('ls-splash-done', run, { once: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      injectWebModeStyles();
      applyWebEngineTitle();
      attachSettingsObserver();
      installOverlayWatchdog();
      scheduleStarterPrompt();
      setTimeout(mountWasmBadges, 400);
      setTimeout(hideImpossibleWorkflowRows, 900);
    });
  } else {
    injectWebModeStyles();
    applyWebEngineTitle();
    attachSettingsObserver();
    installOverlayWatchdog();
    scheduleStarterPrompt();
    setTimeout(mountWasmBadges, 400);
    setTimeout(hideImpossibleWorkflowRows, 900);
  }
  global.addEventListener('load', () => {
    applyWebEngineTitle();
    scheduleWasmPrehydrate();
    setTimeout(mountWasmBadges, 1200);
    setTimeout(hideImpossibleWorkflowRows, 1500);
  });
})(window);
