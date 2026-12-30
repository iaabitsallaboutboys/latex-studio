/**
 * LoTusX Studio PWA — Client-Side WebAssembly LaTeX Compiler Controller
 * Wraps the SwiftLaTeX pdfTeX WASM Web Worker with:
 *   - Transparent IndexedDB TeX Live cache hydration & persistence
 *   - Real-time first-load download progress reporting
 *   - Smart multi-pass compilation (TOC, cross-references, Beamer outlines, BibTeX)
 *   - Structured TeX log parser (errors & warnings with line numbers)
 *   - Clean worker reset / OOM recovery for iOS Safari memory safety
 */
(function (global) {
  'use strict';

  const WORKER_URL = './engine/pdftex-worker.js';

  function parseLatexLog(rawLog) {
    const text = String(rawLog || '');
    const lines = text.split('\n');
    const errors = [];
    const warnings = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith('! ')) {
        const msg = line.slice(2).trim();
        let lineNum = null;
        for (let j = i + 1; j < Math.min(lines.length, i + 8); j++) {
          const m = lines[j].match(/^l\.(\d+)\b/);
          if (m) {
            lineNum = Number(m[1]);
            break;
          }
        }
        errors.push({ message: msg, line: lineNum });
      } else if (/LaTeX Warning:|Package\s+\S+\s+Warning:/i.test(line)) {
        const m = line.match(/input line (\d+)/i);
        warnings.push({
          message: line.trim(),
          line: m ? Number(m[1]) : null
        });
      }
    }

    return { errors, warnings };
  }

  const TEXCACHEROOT = '/tex';

  function sanitizeCacheFileId(rawHeader, fallbackKey) {
    let val = rawHeader ? String(rawHeader).trim() : '';
    if (!val) {
      val = 'f_' + String(fallbackKey).replace(/[^a-zA-Z0-9._-]/g, '_');
    }
    return val.replace(/^\/+/, '').replace(/\.\.\//g, '');
  }

  // Core kpathsea format-26 (.tex/.sty/.cls/.def/.cfg/.code.tex) files for common academic & Beamer packages
  const PACKAGE_CORE_FILES = {
    beamer: [
      'beamer.cls', 'beamerbasemodes.sty', 'beamerbasedecode.sty', 'beamerbaseoptions.sty',
      'beamerbasecompatibility.sty', 'beamerbasefont.sty', 'beamerbasemisc.sty', 'beamerbasetwoscreens.sty',
      'beamerbaseoverlay.sty', 'beamerbasetitle.sty', 'beamerbasesection.sty', 'beamerbaseframe.sty',
      'beamerbaseverbatim.sty', 'beamerbaseframesize.sty', 'beamerbaseframecomponents.sty', 'beamerbasecolor.sty',
      'beamerbasenotes.sty', 'beamerbasetoc.sty', 'beamerbasetemplates.sty', 'beamerbasenavigation.sty',
      'beamerbasetheorems.sty', 'beamerbasethemes.sty', 'beamerbaseauxtemplates.sty', 'beamerbaseboxes.sty',
      'beamerthemedefault.sty', 'beamercolorthemedefault.sty', 'beamerfontthemedefault.sty',
      'beamerinnerthemedefault.sty', 'beamerouterthemedefault.sty', 'translator.sty',
      'translator-language-mappings.tex', 'xxcolor.sty', 'etoolbox.sty', 'xcolor.sty', 'hyperref.sty',
      'pgfcore.sty', 'pgfrcs.sty', 'pgfsys.sty', 'pgfsys-pdftex.def', 'pgfsys-common-pdf.def'
    ],
    tcolorbox: [
      'tcolorbox.sty', 'pgf.sty', 'pgfrcs.sty', 'pgfsys.sty', 'pgfcore.sty',
      'environ.sty', 'etoolbox.sty', 'trimspaces.sty', 'xcolor.sty', 'verbatim.sty'
    ],
    tikz: [
      'tikz.sty', 'pgf.sty', 'pgfrcs.sty', 'pgfsys.sty', 'pgfcore.sty',
      'pgfcomp-version-0-65.sty', 'pgfcomp-version-1-18.sty', 'pgffor.sty',
      'pgfsys-pdftex.def', 'pgfsys-common-pdf.def', 'pgfkeys.code.tex',
      'pgfrcs.code.tex', 'pgfcore.code.tex', 'tikz.code.tex', 'pgffor.code.tex',
      'pgfmath.code.tex', 'pgfutil-common.tex', 'pgfutil-latex.def', 'xcolor.sty'
    ],
    pgf: [
      'pgf.sty', 'pgfrcs.sty', 'pgfsys.sty', 'pgfcore.sty',
      'pgfsys-pdftex.def', 'pgfsys-common-pdf.def', 'pgfkeys.code.tex',
      'pgfrcs.code.tex', 'pgfcore.code.tex', 'pgfmath.code.tex', 'xcolor.sty'
    ],
    xcolor: ['xcolor.sty', 'color.cfg', 'pdftex.def'],
    etoolbox: ['etoolbox.sty'],
    environ: ['environ.sty', 'trimspaces.sty'],
    hyperref: [
      'hyperref.sty', 'hpdftex.def', 'nameref.sty', 'url.sty', 'kvoptions.sty',
      'kvsetkeys.sty', 'infwarerr.sty', 'ltxcmds.sty', 'pdftexcmds.sty', 'bigintcalc.sty',
      'bitset.sty', 'intcalc.sty', 'letltxmacro.sty', 'pdfescape.sty', 'refcount.sty',
      'rerunfilecheck.sty', 'stringenc.sty', 'uniquecounter.sty', 'atbegshi.sty',
      'atveryend.sty', 'auxhook.sty', 'hycolor.sty', 'pd1enc.def', 'puenc.def'
    ],
    booktabs: ['booktabs.sty'],
    amsmath: ['amsmath.sty', 'amstext.sty', 'amsgen.sty', 'amsbsy.sty', 'amsopn.sty'],
    amssymb: ['amssymb.sty', 'amsfonts.sty'],
    amsthm: ['amsthm.sty'],
    mathtools: ['mathtools.sty', 'calc.sty', 'mhsetup.sty', 'amsmath.sty'],
    graphicx: ['graphicx.sty', 'graphics.sty', 'trig.sty', 'graphics.cfg', 'pdftex.def'],
    geometry: ['geometry.sty', 'keyval.sty', 'ifvtex.sty'],
    enumitem: ['enumitem.sty'],
    listings: ['listings.sty', 'lstmisc.sty', 'listings.cfg'],
    colortbl: ['colortbl.sty', 'array.sty', 'xcolor.sty'],
    array: ['array.sty'],
    multirow: ['multirow.sty'],
    tabularx: ['tabularx.sty', 'array.sty'],
    longtable: ['longtable.sty'],
    caption: ['caption.sty', 'caption3.sty'],
    subcaption: ['subcaption.sty', 'caption.sty'],
    float: ['float.sty'],
    fancyhdr: ['fancyhdr.sty'],
    setspace: ['setspace.sty'],
    microtype: ['microtype.sty', 'microtype-pdftex.def', 'microtype.cfg'],
    pgfplots: ['pgfplots.sty', 'tikz.sty'],
    'tikz-cd': ['tikz-cd.sty', 'tikzlibrarycd.code.tex', 'tikz.sty'],
    fontenc: ['fontenc.sty', 't1enc.def'],
    inputenc: ['inputenc.sty', 'utf8.def'],
    babel: ['babel.sty'],
    natbib: ['natbib.sty'],
    siunitx: ['siunitx.sty']
  };

  function collectPreambleCandidates(filesMap) {
    const files = new Set();
    const entries = Object.entries(filesMap || {});
    for (const [relPath, entry] of entries) {
      if (!/\.(?:tex|sty|cls|ltx)$/i.test(relPath)) continue;
      if (entry && entry.isBinary) continue;
      const raw = typeof entry === 'string' ? entry : String((entry && entry.text) || '');
      if (!raw) continue;
      const clean = raw.replace(/(^|[^\\])%[^\n]*/g, '$1');

      const addPkg = (name) => {
        const pkg = String(name || '').trim();
        if (!pkg || /[^a-zA-Z0-9._-]/.test(pkg)) return;
        const mapped = PACKAGE_CORE_FILES[pkg];
        if (mapped) {
          for (const f of mapped) files.add(f);
        } else {
          files.add(pkg.endsWith('.sty') ? pkg : pkg + '.sty');
        }
      };

      // \documentclass[...]{name}
      const dcRe = /\\documentclass\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}/g;
      let m;
      while ((m = dcRe.exec(clean)) !== null) {
        const cls = m[1].trim();
        if (PACKAGE_CORE_FILES[cls]) {
          for (const f of PACKAGE_CORE_FILES[cls]) files.add(f);
        } else if (cls && !/[^a-zA-Z0-9._-]/.test(cls)) {
          files.add(cls.endsWith('.cls') ? cls : cls + '.cls');
        }
      }

      // \usepackage[...]{a, b, c} or \RequirePackage[...]{a, b}
      const pkgRe = /\\(?:usepackage|RequirePackage)\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}/g;
      while ((m = pkgRe.exec(clean)) !== null) {
        m[1].split(',').forEach((p) => addPkg(p));
      }

      // Beamer themes
      const themeMap = [
        [/\\usetheme\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}/g, 'beamertheme'],
        [/\\usecolortheme\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}/g, 'beamercolortheme'],
        [/\\useinnertheme\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}/g, 'beamerinnertheme'],
        [/\\useoutertheme\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}/g, 'beameroutertheme'],
        [/\\usefonttheme\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}/g, 'beamerfonttheme']
      ];
      for (const [re, prefix] of themeMap) {
        while ((m = re.exec(clean)) !== null) {
          m[1].split(',').forEach((t) => {
            const name = t.trim();
            if (name && !/[^a-zA-Z0-9._-]/.test(name)) {
              files.add(`${prefix}${name}.sty`);
            }
          });
        }
      }

      // \usetikzlibrary{a, b}
      const tikzLibRe = /\\usetikzlibrary\s*\{([^}]+)\}/g;
      while ((m = tikzLibRe.exec(clean)) !== null) {
        addPkg('tikz');
        m[1].split(',').forEach((lib) => {
          const name = lib.trim();
          if (name && !/[^a-zA-Z0-9._-]/.test(name)) {
            files.add(`tikzlibrary${name}.code.tex`);
          }
        });
      }

      // \tcbuselibrary{a, b}
      const tcbLibRe = /\\tcbuselibrary\s*\{([^}]+)\}/g;
      while ((m = tcbLibRe.exec(clean)) !== null) {
        addPkg('tcolorbox');
        m[1].split(',').forEach((lib) => {
          const name = lib.trim();
          if (name && !/[^a-zA-Z0-9._-]/.test(name)) {
            files.add(`tcb${name}.code.tex`);
          }
        });
      }
    }
    return [...files].map((fname) => ({ format: 26, name: fname, cacheKey: `26/${fname}` }));
  }

  function needsRerun(logText, hasBibFile) {
    const s = String(logText || '');
    if (/Rerun to get/i.test(s)) return true;
    if (/Label\(s\) may have changed/i.test(s)) return true;
    if (/Table widths have changed/i.test(s)) return true;
    if (/No file .*\.(?:toc|nav|out|aux|bbl)\./i.test(s)) return true;
    if (hasBibFile && /Citation .* undefined/i.test(s)) return true;
    return false;
  }

  // Synthetic Beamer + tcolorbox + TikZ + academic packages kit for Offline Starter Pack
  const BEAMER_TIKZ_KIT_TEX = [
    '\\documentclass[aspectratio=169]{beamer}',
    '\\usetheme{Madrid}',
    '\\usecolortheme{default}',
    '\\usepackage{amsmath,amssymb,booktabs,graphicx,xcolor,etoolbox,environ,hyperref}',
    '\\usepackage{tikz}',
    '\\usetikzlibrary{arrows.meta,calc,positioning}',
    '\\usepackage{tcolorbox}',
    '\\title{Starter Kit}',
    '\\author{LoTusX}',
    '\\begin{document}',
    '\\begin{frame}{Starter}',
    '\\begin{tcolorbox}[title=Box] Hello $x^2+y^2=1$. \\end{tcolorbox}',
    '\\begin{tikzpicture}\\draw[-{Stealth}] (0,0) -- (1,0);\\end{tikzpicture}',
    '\\end{frame}',
    '\\end{document}'
  ].join('\n');

  class LotusCompiler {
    constructor() {
      this.worker = null;
      this.status = 'idle'; // 'idle' | 'loading' | 'ready' | 'compiling' | 'error'
      this.hydrated = false;
      this.endpoint = 'https://texlive.texlyre.org/';
      this.offlineOnly = false;
      this.onProgress = null;
      this._initPromise = null;
      this._pendingRejects = new Set();
      this._cacheIndex = { tex200: {}, tex404: {}, pk200: {}, pk404: {} };
      this._streamQueue = { files: [], tex200: {}, tex404: {}, pk200: {}, pk404: {} };
      this._streamFlushTimer = null;
      this._streamFlushChain = Promise.resolve();
      this._lastWorkKey = '';
      this._hasWarmAux = false;
      this._stagedFiles = new Set();
    }

    setEndpoint(url) {
      if (url && typeof url === 'string') {
        const clean = url.trim();
        if (clean) {
          this.endpoint = clean.endsWith('/') ? clean : clean + '/';
          if (this.worker && this.status === 'ready') {
            this.worker.postMessage({ cmd: 'settexliveurl', url: this.endpoint });
          }
        }
      }
    }

    setOfflineOnly(flag) {
      this.offlineOnly = !!flag;
      if (this.worker && this.status === 'ready') {
        this.worker.postMessage({ cmd: 'setoffline', offline: this.offlineOnly });
      }
    }

    invalidateAux() {
      this._lastWorkKey = '';
      this._hasWarmAux = false;
      this._stagedFiles.clear();
      if (this.worker && this.status === 'ready') {
        try { this.worker.postMessage({ cmd: 'flushcache' }); } catch (_) {}
      }
    }

    _emitProgress(info) {
      if (typeof this.onProgress === 'function') {
        try { this.onProgress(info); } catch (_) {}
      }
    }

    _attachStreamCacheListener(worker) {
      worker.addEventListener('message', (ev) => {
        const d = ev.data || {};
        if (d.cmd === 'cache-file' && d.path && d.data) {
          const bytes = new Uint8Array(d.data);
          this._streamQueue.files.push({ path: d.path, data: bytes });
          if (d.cacheType === 'pk200' && d.cacheKey) {
            this._streamQueue.pk200[d.cacheKey] = d.path;
            this._cacheIndex.pk200[d.cacheKey] = d.path;
          } else if (d.cacheKey) {
            this._streamQueue.tex200[d.cacheKey] = d.path;
            this._cacheIndex.tex200[d.cacheKey] = d.path;
          }
          if (this._streamQueue.files.length >= 8) {
            this._flushStreamedCache();
          } else if (!this._streamFlushTimer) {
            this._streamFlushTimer = setTimeout(() => {
              this._streamFlushTimer = null;
              this._flushStreamedCache();
            }, 600);
          }
        } else if (d.cmd === 'cache-404' && d.cacheKey) {
          if (d.cacheType === 'pk404') {
            this._streamQueue.pk404[d.cacheKey] = 1;
            this._cacheIndex.pk404[d.cacheKey] = 1;
          } else {
            this._streamQueue.tex404[d.cacheKey] = 1;
            this._cacheIndex.tex404[d.cacheKey] = 1;
          }
          if (!this._streamFlushTimer) {
            this._streamFlushTimer = setTimeout(() => {
              this._streamFlushTimer = null;
              this._flushStreamedCache();
            }, 800);
          }
        }
      });
    }

    _flushStreamedCache() {
      if (this._streamFlushTimer) {
        clearTimeout(this._streamFlushTimer);
        this._streamFlushTimer = null;
      }
      const q = this._streamQueue;
      const hasWork = q.files.length > 0 ||
        Object.keys(q.tex200).length > 0 ||
        Object.keys(q.tex404).length > 0 ||
        Object.keys(q.pk200).length > 0 ||
        Object.keys(q.pk404).length > 0;
      if (!hasWork || !global.LotusDB || typeof global.LotusDB.mergeTexCache !== 'function') {
        return this._streamFlushChain;
      }
      const batch = {
        files: q.files,
        tex200: q.tex200,
        tex404: q.tex404,
        pk200: q.pk200,
        pk404: q.pk404
      };
      this._streamQueue = { files: [], tex200: {}, tex404: {}, pk200: {}, pk404: {} };
      this._streamFlushChain = this._streamFlushChain
        .then(() => global.LotusDB.mergeTexCache(batch))
        .catch(() => {});
      return this._streamFlushChain;
    }

    async ensureReady(onProgress) {
      if (onProgress) this.onProgress = onProgress;
      if (this.worker && this.status === 'ready') {
        this.worker.postMessage({ cmd: 'settexliveurl', url: this.endpoint });
        this.worker.postMessage({ cmd: 'setoffline', offline: this.offlineOnly });
        return;
      }
      if (this._initPromise) return this._initPromise;

      this._initPromise = (async () => {
        this.status = 'loading';
        this._emitProgress({
          stage: 'boot',
          percent: 15,
          label: 'Booting WebAssembly pdfTeX engine…',
          detail: 'Loading local 1.8 MB WASM runtime'
        });

        await new Promise((resolve, reject) => {
          let settled = false;
          const worker = new Worker(WORKER_URL);
          this.worker = worker;
          this._attachStreamCacheListener(worker);

          const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            this.terminate();
            reject(new Error('Timed out while initializing WebAssembly TeX engine.'));
          }, 45000);

          worker.onmessage = (ev) => {
            const data = ev.data || {};
            if (settled) return;
            if (data.result === 'ok') {
              settled = true;
              clearTimeout(timer);
              resolve();
            } else if (data.result === 'failed') {
              settled = true;
              clearTimeout(timer);
              this.terminate();
              reject(new Error(data.log || 'WebAssembly TeX worker failed to boot.'));
            }
          };

          worker.onerror = (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            this.terminate();
            reject(new Error((err && err.message) || 'Failed to launch pdfTeX Web Worker.'));
          };
        });

        this.worker.postMessage({ cmd: 'settexliveurl', url: this.endpoint });
        this.worker.postMessage({ cmd: 'setoffline', offline: this.offlineOnly });

        // Hydrate cached TeX Live packages from IndexedDB so offline & reloaded compiles work immediately
        await this._hydrateCacheFromDB();
        this.status = 'ready';
        this._emitProgress({
          stage: 'ready',
          percent: 100,
          label: 'TeX engine ready',
          detail: ''
        });
      })();

      try {
        await this._initPromise;
      } catch (err) {
        this.status = 'error';
        throw err;
      } finally {
        this._initPromise = null;
      }
    }

    async _hydrateCacheFromDB() {
      if (!this.worker || this.hydrated) return;
      if (!global.LotusDB || typeof global.LotusDB.loadTexCache !== 'function') return;

      const cache = await global.LotusDB.loadTexCache();
      this._cacheIndex = {
        tex200: Object.assign({}, cache.tex200 || {}),
        tex404: Object.assign({}, cache.tex404 || {}),
        pk200: Object.assign({}, cache.pk200 || {}),
        pk404: Object.assign({}, cache.pk404 || {})
      };

      if (cache.fileCount === 0 && Object.keys(cache.tex200).length === 0 && Object.keys(cache.tex404).length === 0) {
        this.hydrated = true;
        return;
      }

      this._emitProgress({
        stage: 'hydrate',
        percent: 55,
        label: `Restoring ${cache.fileCount} cached TeX Live files…`,
        detail: `${(cache.totalBytes / (1024 * 1024)).toFixed(1)} MB loaded from on-device IndexedDB`
      });

      await this._hydrateWorkerBatch({
        files: cache.files,
        tex200: cache.tex200,
        tex404: cache.tex404,
        pk200: cache.pk200,
        pk404: cache.pk404
      });

      this.hydrated = true;
    }

    _hydrateWorkerBatch(batch) {
      if (!this.worker) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const filesPayload = [];
        const transfer = [];
        for (const f of batch.files || []) {
          const copy = new Uint8Array(f.data);
          filesPayload.push({ path: f.path, data: copy.buffer });
          transfer.push(copy.buffer);
        }
        const handler = (ev) => {
          const d = ev.data || {};
          if (d.cmd === 'hydratecache') {
            this.worker?.removeEventListener('message', handler);
            if (d.result === 'ok') resolve();
            else reject(new Error(d.error || 'Failed to hydrate TeX cache'));
          }
        };
        this.worker.addEventListener('message', handler);
        this.worker.postMessage(
          {
            cmd: 'hydratecache',
            files: filesPayload,
            tex200: batch.tex200 || {},
            tex404: batch.tex404 || {},
            pk200: batch.pk200 || {},
            pk404: batch.pk404 || {}
          },
          transfer
        );
      });
    }

    /**
     * Parallel preamble package prefetch (concurrency 6-8) BEFORE WASM compileLaTeX starts.
     * Downloads uncached core .sty/.cls/.def/.code.tex files in parallel, hydrates the worker FS,
     * and persists them straight to IndexedDB so reloads never re-download them.
     */
    async prefetchPackagesForFiles(filesMap, opts = {}) {
      if (!this.worker || this.offlineOnly || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        return { fetched: 0, bytes: 0 };
      }
      const candidates = collectPreambleCandidates(filesMap);
      const missing = candidates.filter((c) => !(c.cacheKey in this._cacheIndex.tex200) && !(c.cacheKey in this._cacheIndex.tex404));
      if (!missing.length) return { fetched: 0, bytes: 0 };

      const concurrency = Math.max(4, Math.min(8, opts.concurrency || 7));
      const timeoutMs = opts.timeoutMs || 14000;
      const retries = opts.retries || 2;
      const fetchedFiles = [];
      const tex200 = {};
      const tex404 = {};
      let nextIdx = 0;
      let done = 0;
      let fetchedCount = 0;
      let fetchedBytes = 0;

      const emitFetch = () => {
        const pct = Math.min(48, 18 + Math.round((done / missing.length) * 30));
        this._emitProgress({
          stage: 'fetch',
          percent: pct,
          label: `Fetching extra packages (${done}/${missing.length})… one-time download`,
          detail: `${(fetchedBytes / (1024 * 1024)).toFixed(2)} MB cached offline for ~3–6s future compiles`
        });
      };

      emitFetch();

      const fetchOne = async (item) => {
        const url = `${this.endpoint}pdftex/${item.cacheKey}`;
        for (let attempt = 1; attempt <= retries; attempt++) {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
          const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
          const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
          try {
            const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
            if (res.status === 200) {
              const buf = await res.arrayBuffer();
              const bytes = new Uint8Array(buf);
              const fileid = sanitizeCacheFileId(res.headers.get('fileid'), item.cacheKey);
              const savepath = `${TEXCACHEROOT}/${fileid}`;
              fetchedFiles.push({ path: savepath, data: bytes });
              tex200[item.cacheKey] = savepath;
              this._cacheIndex.tex200[item.cacheKey] = savepath;
              fetchedCount++;
              fetchedBytes += bytes.byteLength;
              return;
            }
            if (res.status === 404 || res.status === 301) {
              tex404[item.cacheKey] = 1;
              this._cacheIndex.tex404[item.cacheKey] = 1;
              return;
            }
          } catch (_) {
            // Transient error — retry once then let WASM kpse fallback handle if needed
          } finally {
            if (timer) clearTimeout(timer);
          }
          if (attempt < retries) {
            await new Promise((r) => setTimeout(r, 350));
          }
        }
      };

      const workers = Array.from({ length: Math.min(concurrency, missing.length) }, async () => {
        while (nextIdx < missing.length) {
          const item = missing[nextIdx++];
          await fetchOne(item);
          done++;
          if (done === missing.length || done % 2 === 0) emitFetch();
        }
      });
      await Promise.all(workers);

      if (fetchedFiles.length > 0 || Object.keys(tex404).length > 0) {
        await this._hydrateWorkerBatch({ files: fetchedFiles, tex200, tex404 });
        if (global.LotusDB && typeof global.LotusDB.mergeTexCache === 'function') {
          try {
            await global.LotusDB.mergeTexCache({ files: fetchedFiles, tex200, tex404 });
          } catch (_) {}
        }
      }

      return { fetched: fetchedCount, bytes: fetchedBytes };
    }

    async _persistCacheDeltaToDB() {
      await this._flushStreamedCache();
      if (!this.worker || !global.LotusDB) return 0;
      const delta = await new Promise((resolve) => {
        const handler = (ev) => {
          const d = ev.data || {};
          if (d.cmd === 'exportcache') {
            this.worker?.removeEventListener('message', handler);
            resolve(d.result === 'ok' ? d : null);
          }
        };
        this.worker.addEventListener('message', handler);
        this.worker.postMessage({ cmd: 'exportcache' });
      });
      if (!delta) return 0;
      const files = (delta.files || []).map((f) => ({
        path: f.path,
        data: new Uint8Array(f.data)
      }));
      if (delta.tex200) Object.assign(this._cacheIndex.tex200, delta.tex200);
      if (delta.tex404) Object.assign(this._cacheIndex.tex404, delta.tex404);
      if (delta.pk200) Object.assign(this._cacheIndex.pk200, delta.pk200);
      if (delta.pk404) Object.assign(this._cacheIndex.pk404, delta.pk404);
      await global.LotusDB.mergeTexCache({
        files,
        tex200: delta.tex200,
        tex404: delta.tex404,
        pk200: delta.pk200,
        pk404: delta.pk404
      });
      return files.length;
    }

    _sendWriteFile(relPath, content) {
      return new Promise((resolve, reject) => {
        const rejecter = (err) => {
          this.worker?.removeEventListener('message', handler);
          reject(err);
        };
        const handler = (ev) => {
          const d = ev.data || {};
          if (d.cmd === 'writefile') {
            this.worker?.removeEventListener('message', handler);
            this._pendingRejects.delete(rejecter);
            if (d.result === 'ok') resolve();
            else reject(new Error(d.error || `Failed to write ${relPath}`));
          }
        };
        this._pendingRejects.add(rejecter);
        this.worker.addEventListener('message', handler);
        if (content instanceof Uint8Array) {
          const copy = new Uint8Array(content);
          this.worker.postMessage({ cmd: 'writefile', url: relPath, src: copy.buffer }, [copy.buffer]);
        } else {
          this.worker.postMessage({ cmd: 'writefile', url: relPath, src: String(content || '') });
        }
      });
    }

    _sendDeleteFile(relPath) {
      return new Promise((resolve) => {
        if (!this.worker) return resolve();
        const handler = (ev) => {
          const d = ev.data || {};
          if (d.cmd === 'deletefile') {
            this.worker?.removeEventListener('message', handler);
            resolve();
          }
        };
        this.worker.addEventListener('message', handler);
        this.worker.postMessage({ cmd: 'deletefile', url: relPath });
      });
    }

    _runSinglePass(passIndex, resetCounters, runBibtex) {
      return new Promise((resolve, reject) => {
        let settled = false;
        let lastOfflineMisses = [];
        let lastFetchFailures = [];

        const cleanup = () => {
          this.worker?.removeEventListener('message', onMsg);
          this.worker?.removeEventListener('error', onErr);
          this._pendingRejects.delete(cancelRejecter);
        };
        const cancelRejecter = (err) => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(err);
        };

        const onMsg = (ev) => {
          const d = ev.data || {};
          if (d.cmd === 'progress') {
            const mb = (d.bytes / (1024 * 1024)).toFixed(2);
            const pct = Math.min(92, 24 + Math.round(Math.log1p(d.count || 1) * 16));
            this._emitProgress({
              stage: 'fetch',
              percent: pct,
              label: `Fetching extra packages (${d.count})… one-time download`,
              detail: `${d.file} (${mb} MB) — cached offline for fast future compiles`
            });
            return;
          }
          if (d.cmd === 'offline-miss') {
            if (d.file && lastOfflineMisses.indexOf(d.file) === -1) {
              lastOfflineMisses.push(d.file);
            }
            return;
          }
          if (d.cmd === 'fetch-failure') {
            if (d.file && !lastFetchFailures.some((f) => f.file === d.file)) {
              lastFetchFailures.push({ file: d.file, reason: d.reason || 'network', status: d.status || 0 });
            }
            return;
          }
          if (d.cmd === 'compile') {
            if (settled) return;
            settled = true;
            cleanup();
            resolve({
              ok: d.result === 'ok' && d.status === 0 && !!d.pdf,
              status: typeof d.status === 'number' ? d.status : -1,
              pdf: d.pdf ? new Uint8Array(d.pdf) : null,
              log: String(d.log || ''),
              hasAux: Boolean(d.hasAux),
              fetchedCount: d.fetchedCount || 0,
              fetchedBytes: d.fetchedBytes || 0,
              offlineMisses: Array.isArray(d.offlineMisses) && d.offlineMisses.length
                ? d.offlineMisses
                : lastOfflineMisses,
              fetchFailures: Array.isArray(d.fetchFailures) && d.fetchFailures.length
                ? d.fetchFailures
                : lastFetchFailures
            });
          }
        };

        const onErr = (err) => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(new Error((err && err.message) || 'pdfTeX worker encountered a runtime error.'));
        };

        this._pendingRejects.add(cancelRejecter);
        this.worker.addEventListener('message', onMsg);
        this.worker.addEventListener('error', onErr);

        this._emitProgress({
          stage: 'compile',
          percent: passIndex === 1 ? 65 : 88,
          label: passIndex === 1 ? 'Typesetting with WebAssembly pdfTeX…' : `Resolving references & outline (pass ${passIndex})…`,
          detail: 'Running 100% locally in your browser'
        });

        this.worker.postMessage({
          cmd: 'compilelatex',
          resetCounters: !!resetCounters,
          runBibtex: runBibtex !== false
        });
      });
    }

    /**
     * Compile a multi-file project stored in IndexedDB into a PDF Uint8Array.
     */
    async compile({
      filesMap,
      mainFile,
      autoRerun = true,
      compileMode = 'smart',
      forceFull = false,
      projectKey = '',
      onProgress
    }) {
      if (this.status === 'compiling') {
        throw new Error('A compilation is already in progress.');
      }
      if (onProgress) this.onProgress = onProgress;

      const t0 = performance.now();
      await this.ensureReady(onProgress);
      this.status = 'compiling';

      try {
        const entries = Object.entries(filesMap || {});
        const hasBibFile = entries.some(([p]) => /\.bib$/i.test(p));
        const cleanMain = String(mainFile || 'main.tex').replace(/^\/+/, '');
        const workKey = `${projectKey || '__default__'}::${cleanMain}`;
        const preserveAux = Boolean(
          compileMode !== 'full' &&
          !forceFull &&
          projectKey &&
          this._lastWorkKey === workKey &&
          this._hasWarmAux
        );

        // Parallel preamble prefetch of any uncached core packages BEFORE WASM runs
        const prefetched = await this.prefetchPackagesForFiles(filesMap, { concurrency: 7 });

        if (!preserveAux) {
          // Clear previous project's /work files while keeping /tex package cache warm
          this.worker.postMessage({ cmd: 'flushcache' });
          this._stagedFiles.clear();
          this._hasWarmAux = false;
        } else {
          // Remove any deleted project source files while retaining .aux/.nav/.toc/.out/.snm
          const currentPaths = new Set(entries.map(([p]) => String(p).replace(/^\/+/, '')).filter(Boolean));
          for (const prevPath of [...this._stagedFiles]) {
            if (!currentPaths.has(prevPath)) {
              await this._sendDeleteFile(prevPath);
              this._stagedFiles.delete(prevPath);
            }
          }
        }

        this._emitProgress({
          stage: 'stage',
          percent: 52,
          label: `Staging ${entries.length} project file${entries.length === 1 ? '' : 's'}…`,
          detail: cleanMain
        });

        for (const [relPath, entry] of entries) {
          const cleanPath = String(relPath).replace(/^\/+/, '');
          if (!cleanPath) continue;
          if (entry && entry.isBinary && entry.binary) {
            await this._sendWriteFile(cleanPath, entry.binary);
          } else {
            const text = typeof entry === 'string' ? entry : String((entry && entry.text) || '');
            await this._sendWriteFile(cleanPath, text);
          }
          this._stagedFiles.add(cleanPath);
        }

        this.worker.postMessage({ cmd: 'setmainfile', url: cleanMain });

        let res = await this._runSinglePass(1, true, hasBibFile);
        let passes = 1;
        this._lastWorkKey = workKey;
        this._hasWarmAux = Boolean(res.hasAux);

        // Smart Mode: skip Pass 2 whenever valid .aux/.nav already existed and log has no rerun warnings
        const shouldRerun = Boolean(
          res.ok &&
          autoRerun &&
          compileMode !== 'draft' &&
          (needsRerun(res.log, hasBibFile) || (compileMode === 'full' && !preserveAux && hasBibFile))
        );

        if (shouldRerun) {
          const pass2 = await this._runSinglePass(2, false, hasBibFile);
          if (pass2.ok) {
            res = pass2;
            passes = 2;
            this._hasWarmAux = Boolean(pass2.hasAux);
            if (hasBibFile && needsRerun(res.log, hasBibFile)) {
              const pass3 = await this._runSinglePass(3, false, false);
              if (pass3.ok) {
                res = pass3;
                passes = 3;
                this._hasWarmAux = Boolean(pass3.hasAux);
              }
            }
          }
        }

        // Persist any newly fetched TeX Live files to IndexedDB for future offline use
        let newlyCached = prefetched.fetched || 0;
        try {
          newlyCached += await this._persistCacheDeltaToDB();
        } catch (_) {}

        const durationMs = Math.round(performance.now() - t0);
        const parsed = parseLatexLog(res.log);
        const totalFetchedCount = (prefetched.fetched || 0) + (res.fetchedCount || 0);
        const totalFetchedBytes = (prefetched.bytes || 0) + (res.fetchedBytes || 0);

        // Build clear diagnostic distinguishing true offline vs transient CDN failure
        const offlineMisses = Array.isArray(res.offlineMisses) ? res.offlineMisses : [];
        const fetchFailures = Array.isArray(res.fetchFailures) ? res.fetchFailures : [];
        const isTrulyOffline = this.offlineOnly || (typeof navigator !== 'undefined' && navigator.onLine === false);
        let offlineHelp = '';
        if (!res.ok && offlineMisses.length > 0 && isTrulyOffline) {
          const sample = offlineMisses.slice(0, 4).join(', ');
          offlineHelp =
            `Offline: missing uncached TeX Live file(s) (${sample}). ` +
            'Connect to the internet once and retry (or run "Cache Starter Pack" in Settings) to save them for offline use.';
        } else if (!res.ok && fetchFailures.length > 0) {
          const sample = fetchFailures.slice(0, 3).map((f) => `${f.file} (${f.reason})`).join(', ');
          offlineHelp =
            `Timed out or failed fetching ${sample} from TeX Live CDN — tap Retry to resume ` +
            (newlyCached > 0 ? `(${newlyCached} already-downloaded files were saved).` : '(already-cached files remain saved).');
        } else if (!res.ok && offlineMisses.length > 0) {
          const sample = offlineMisses.slice(0, 4).join(', ');
          offlineHelp =
            `Could not download TeX Live file(s) (${sample}). Tap Retry to try again — already-cached files remain saved.`;
        }

        // If the WASM module aborted (status -254), flush streamed cache and terminate so next compile spawns a clean worker
        if (res.status === -254) {
          await this._flushStreamedCache();
          this.terminate();
        } else {
          this.status = 'ready';
        }

        this._emitProgress({
          stage: res.ok ? 'done' : 'error',
          percent: 100,
          label: res.ok ? `Compiled in ${(durationMs / 1000).toFixed(1)}s` : 'Compilation failed',
          detail: newlyCached > 0 ? `Saved ${newlyCached} new TeX files for offline use` : ''
        });

        return {
          ok: res.ok,
          status: res.status,
          pdf: res.pdf,
          log: res.log,
          errors: parsed.errors,
          warnings: parsed.warnings,
          passes,
          durationMs,
          fetchedCount: totalFetchedCount,
          fetchedBytes: totalFetchedBytes,
          newlyCached,
          offlineMisses,
          fetchFailures,
          isTrulyOffline,
          offlineHelp
        };
      } catch (err) {
        try { await this._flushStreamedCache(); } catch (_) {}
        this.terminate();
        throw err;
      }
    }

    /**
     * Controlled parallel prefetch helper with exponential backoff and generous timeout.
     */
    async prefetchTexUrls(urls, opts = {}) {
      const list = Array.isArray(urls) ? urls.filter(Boolean) : [];
      const concurrency = Math.max(1, Math.min(8, opts.concurrency || 6));
      const retries = Math.max(1, opts.retries || 3);
      const timeoutMs = opts.timeoutMs || 28000;
      const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : null;
      const backoffs = [400, 1200, 2800];

      let nextIdx = 0;
      let done = 0;
      const succeeded = [];
      const failed = [];

      const fetchOne = async (url) => {
        let lastErr = 'network';
        for (let attempt = 1; attempt <= retries; attempt++) {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            lastErr = 'offline';
            break;
          }
          const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
          const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
          try {
            const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
            if (res.ok) {
              succeeded.push(url);
              return true;
            }
            if (res.status === 404) {
              lastErr = 'not-found (HTTP 404)';
              break;
            }
            lastErr = `HTTP ${res.status}`;
          } catch (err) {
            lastErr = err && err.name === 'AbortError' ? 'timeout' : ((err && err.message) || 'network');
          } finally {
            if (timer) clearTimeout(timer);
          }
          if (attempt < retries) {
            await new Promise((r) => setTimeout(r, backoffs[attempt - 1] || 2800));
          }
        }
        failed.push({ url, reason: lastErr });
        return false;
      };

      const workers = Array.from({ length: Math.min(concurrency, list.length) }, async () => {
        while (nextIdx < list.length) {
          const i = nextIdx++;
          const url = list[i];
          await fetchOne(url);
          done++;
          if (onProgress) {
            try { onProgress({ done, total: list.length, url, succeeded: succeeded.length, failed: failed.length }); } catch (_) {}
          }
        }
      });
      await Promise.all(workers);
      return { succeeded, failed };
    }

    async clearTexCache() {
      this._cacheIndex = { tex200: {}, tex404: {}, pk200: {}, pk404: {} };
      this._streamQueue = { files: [], tex200: {}, tex404: {}, pk200: {}, pk404: {} };
      this.invalidateAux();
      if (this.worker && this.status === 'ready') {
        await new Promise((resolve) => {
          const handler = (ev) => {
            if (ev.data && ev.data.cmd === 'cleartexcache') {
              this.worker?.removeEventListener('message', handler);
              resolve();
            }
          };
          this.worker.addEventListener('message', handler);
          this.worker.postMessage({ cmd: 'cleartexcache' });
        });
      }
      if (global.LotusDB) {
        await global.LotusDB.clearTexCache();
      }
    }

    /**
     * Pre-warm IndexedDB with all TeX Live files needed by Article, Beamer, Math Notes,
     * and the Beamer + TikZ & tcolorbox Kit so users can compile rich decks 100% offline.
     * Preserves all already-downloaded files on partial failure.
     */
    async prewarmStarterTemplates(onStep) {
      const steps = [
        ...['article', 'beamer', 'math_notes'].map((id) => {
          const tpl = global.LotusTemplates.getTemplateById(id);
          return { name: tpl.name, files: tpl.files, rootFile: tpl.rootFile };
        }),
        {
          name: 'Beamer + TikZ & tcolorbox Kit',
          files: { 'main.tex': BEAMER_TIKZ_KIT_TEX },
          rootFile: 'main.tex'
        }
      ];

      let totalCached = 0;
      const cachedTemplates = [];
      const missingTemplates = [];
      const missingFiles = [];
      let lastReason = '';
      let isOffline = false;

      for (let i = 0; i < steps.length; i++) {
        const tpl = steps[i];
        if (typeof onStep === 'function') {
          onStep({ index: i + 1, total: steps.length, name: tpl.name });
        }
        try {
          const res = await this.compile({
            filesMap: tpl.files,
            mainFile: tpl.rootFile,
            autoRerun: false,
            compileMode: 'draft',
            onProgress: (info) => {
              if (typeof onStep === 'function') {
                onStep({ index: i + 1, total: steps.length, name: tpl.name, detail: info.label });
              }
            }
          });
          totalCached += res.newlyCached || 0;
          if (res.ok) {
            cachedTemplates.push(tpl.name);
          } else {
            missingTemplates.push(tpl.name);
            if (res.isTrulyOffline) isOffline = true;
            if (Array.isArray(res.fetchFailures) && res.fetchFailures.length) {
              res.fetchFailures.forEach((f) => {
                if (!missingFiles.includes(f.file)) missingFiles.push(f.file);
              });
              lastReason = res.offlineHelp || `Timed out fetching ${res.fetchFailures[0].file}`;
            } else if (Array.isArray(res.offlineMisses) && res.offlineMisses.length) {
              res.offlineMisses.forEach((f) => {
                if (!missingFiles.includes(f)) missingFiles.push(f);
              });
              lastReason = res.offlineHelp || `Could not fetch ${res.offlineMisses[0]}`;
            } else {
              lastReason = res.offlineHelp || `Failed while caching ${tpl.name} packages.`;
            }
          }
        } catch (err) {
          missingTemplates.push(tpl.name);
          lastReason = (err && err.message) || `Failed while caching ${tpl.name} packages.`;
        }
        // Always persist newly downloaded files even if one template had a partial miss
        try { await this._persistCacheDeltaToDB(); } catch (_) {}
      }

      if (missingTemplates.length > 0) {
        const err = new Error(
          lastReason ||
          `Could not finish caching ${missingTemplates.join(', ')}. Already-downloaded files are saved — tap Retry Missing Files.`
        );
        err.missingFiles = missingFiles;
        err.missingTemplates = missingTemplates;
        err.cachedTemplates = cachedTemplates;
        err.totalCached = totalCached;
        err.isTrulyOffline = isOffline;
        throw err;
      }

      return totalCached;
    }

    terminate() {
      this._flushStreamedCache();
      const pending = [...this._pendingRejects];
      this._pendingRejects.clear();
      if (this.worker) {
        try { this.worker.terminate(); } catch (_) {}
        this.worker = null;
      }
      this.status = 'idle';
      this.hydrated = false;
      this._lastWorkKey = '';
      this._hasWarmAux = false;
      this._stagedFiles.clear();
      for (const rejecter of pending) {
        try { rejecter(new Error('Compilation cancelled')); } catch (_) {}
      }
    }
  }

  global.LotusCompiler = LotusCompiler;
  global.parseLatexLog = parseLatexLog;
})(window);
