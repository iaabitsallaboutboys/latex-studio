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

  function needsRerun(logText, hasBibFile) {
    const s = String(logText || '');
    if (/Rerun to get/i.test(s)) return true;
    if (/Label\(s\) may have changed/i.test(s)) return true;
    if (/Table widths have changed/i.test(s)) return true;
    if (/No file .*\.(?:toc|nav|out|aux|bbl)\./i.test(s)) return true;
    if (hasBibFile && /Citation .* undefined/i.test(s)) return true;
    return false;
  }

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

    _emitProgress(info) {
      if (typeof this.onProgress === 'function') {
        try { this.onProgress(info); } catch (_) {}
      }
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

        // Hydrate cached TeX Live packages from IndexedDB so offline compiles work immediately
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

      await new Promise((resolve, reject) => {
        const filesPayload = [];
        const transfer = [];
        for (const f of cache.files) {
          const copy = new Uint8Array(f.data);
          filesPayload.push({ path: f.path, data: copy.buffer });
          transfer.push(copy.buffer);
        }
        const handler = (ev) => {
          const d = ev.data || {};
          if (d.cmd === 'hydratecache') {
            this.worker.removeEventListener('message', handler);
            if (d.result === 'ok') resolve();
            else reject(new Error(d.error || 'Failed to hydrate TeX cache'));
          }
        };
        this.worker.addEventListener('message', handler);
        this.worker.postMessage(
          {
            cmd: 'hydratecache',
            files: filesPayload,
            tex200: cache.tex200,
            tex404: cache.tex404,
            pk200: cache.pk200,
            pk404: cache.pk404
          },
          transfer
        );
      });

      this.hydrated = true;
    }

    async _persistCacheDeltaToDB() {
      if (!this.worker || !global.LotusDB) return 0;
      const delta = await new Promise((resolve) => {
        const handler = (ev) => {
          const d = ev.data || {};
          if (d.cmd === 'exportcache') {
            this.worker.removeEventListener('message', handler);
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
            const pct = Math.min(92, 20 + Math.round(Math.log1p(d.count || 1) * 18));
            this._emitProgress({
              stage: 'fetch',
              percent: pct,
              label: `Fetching TeX Live package: ${d.file}`,
              detail: `First-time download (${d.count} files · ${mb} MB) — automatically cached offline`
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
    async compile({ filesMap, mainFile, autoRerun = true, onProgress }) {
      if (this.status === 'compiling') {
        throw new Error('A compilation is already in progress.');
      }
      if (onProgress) this.onProgress = onProgress;

      const t0 = performance.now();
      await this.ensureReady(onProgress);
      this.status = 'compiling';

      try {
        // Clear previous project's /work files while keeping /tex package cache warm
        this.worker.postMessage({ cmd: 'flushcache' });

        const entries = Object.entries(filesMap || {});
        const hasBibFile = entries.some(([p]) => /\.bib$/i.test(p));
        const cleanMain = String(mainFile || 'main.tex').replace(/^\/+/, '');

        this._emitProgress({
          stage: 'stage',
          percent: 30,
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
        }

        this.worker.postMessage({ cmd: 'setmainfile', url: cleanMain });

        let res = await this._runSinglePass(1, true, hasBibFile);
        let passes = 1;

        if (res.ok && autoRerun && needsRerun(res.log, hasBibFile)) {
          const pass2 = await this._runSinglePass(2, false, hasBibFile);
          if (pass2.ok) {
            res = pass2;
            passes = 2;
            if (hasBibFile && needsRerun(res.log, hasBibFile)) {
              const pass3 = await this._runSinglePass(3, false, false);
              if (pass3.ok) {
                res = pass3;
                passes = 3;
              }
            }
          }
        }

        // Persist any newly fetched TeX Live files to IndexedDB for future offline use
        let newlyCached = 0;
        try {
          newlyCached = await this._persistCacheDeltaToDB();
        } catch (_) {}

        const durationMs = Math.round(performance.now() - t0);
        const parsed = parseLatexLog(res.log);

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

        // If the WASM module aborted (status -254), terminate so next compile spawns a clean worker
        if (res.status === -254) {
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
          fetchedCount: res.fetchedCount,
          fetchedBytes: res.fetchedBytes,
          newlyCached,
          offlineMisses,
          fetchFailures,
          isTrulyOffline,
          offlineHelp
        };
      } catch (err) {
        this.terminate();
        throw err;
      }
    }

    /**
     * Controlled parallel prefetch helper with exponential backoff and generous timeout.
     */
    async prefetchTexUrls(urls, opts = {}) {
      const list = Array.isArray(urls) ? urls.filter(Boolean) : [];
      const concurrency = Math.max(1, Math.min(4, opts.concurrency || 4));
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
      if (this.worker && this.status === 'ready') {
        await new Promise((resolve) => {
          const handler = (ev) => {
            if (ev.data && ev.data.cmd === 'cleartexcache') {
              this.worker.removeEventListener('message', handler);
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
     * Pre-warm IndexedDB with all TeX Live files needed by Article, Beamer, and Math Notes
     * so users can compile all starter templates 100% offline in Airplane Mode.
     * Preserves all already-downloaded files on partial failure.
     */
    async prewarmStarterTemplates(onStep) {
      const ids = ['article', 'beamer', 'math_notes'];
      let totalCached = 0;
      const cachedTemplates = [];
      const missingTemplates = [];
      const missingFiles = [];
      let lastReason = '';
      let isOffline = false;

      for (let i = 0; i < ids.length; i++) {
        const tpl = global.LotusTemplates.getTemplateById(ids[i]);
        if (typeof onStep === 'function') {
          onStep({ index: i + 1, total: ids.length, name: tpl.name });
        }
        try {
          const res = await this.compile({
            filesMap: tpl.files,
            mainFile: tpl.rootFile,
            autoRerun: false,
            onProgress: (info) => {
              if (typeof onStep === 'function') {
                onStep({ index: i + 1, total: ids.length, name: tpl.name, detail: info.label });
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
      const pending = [...this._pendingRejects];
      this._pendingRejects.clear();
      if (this.worker) {
        try { this.worker.terminate(); } catch (_) {}
        this.worker = null;
      }
      this.status = 'idle';
      this.hydrated = false;
      for (const rejecter of pending) {
        try { rejecter(new Error('Compilation cancelled')); } catch (_) {}
      }
    }
  }

  global.LotusCompiler = LotusCompiler;
  global.parseLatexLog = parseLatexLog;
})(window);
