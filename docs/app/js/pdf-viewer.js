/**
 * LoTusX Studio PWA — iOS-Memory-Safe PDF.js Preview Renderer
 *
 * Designed to keep iOS Safari fast and prevent WebKit Jetsam / canvas memory crashes:
 *   - Single-Page Focus Mode (default on iPhone/narrow widths): renders 1 canvas at a time
 *   - Lazy Virtualized Scroll Mode (default on iPad/desktop): IntersectionObserver renders
 *     only visible pages and actively evicts distant canvases (`width = 0; height = 0`)
 *   - Controlled DPR (capped at 1.75x on iOS / 2.0x on desktop) + hard per-canvas pixel cap
 *   - Cancels stale PDF.js render tasks and destroys prior PDFDocumentProxy cleanly
 */
(function (global) {
  'use strict';

  function detectIOS() {
    const ua = navigator.userAgent || '';
    const isAppleTouch = /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
    return isAppleTouch;
  }

  function releaseCanvas(canvas) {
    if (!canvas) return;
    try {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    } catch (_) {}
    canvas.width = 0;
    canvas.height = 0;
  }

  class LotusPdfViewer {
    constructor(options) {
      this.container = options.container;
      this.emptyStateEl = options.emptyStateEl || null;
      this.onStateChange = options.onStateChange || (() => {});

      this.isIOS = detectIOS();
      this.maxDpr = this.isIOS ? 1.75 : 2.0;
      this.maxCanvasPixels = this.isIOS ? 4200000 : 12000000;
      this.maxLiveScrollCanvases = this.isIOS ? 3 : 6;

      this.pdfDoc = null;
      this.pdfBytes = null;
      this.numPages = 0;
      this.currentPage = 1;
      this.zoom = 1.0;
      this.fitMode = 'width'; // 'width' | 'manual'
      this.preferredMode = 'auto'; // 'auto' | 'single' | 'scroll'

      this._activeRenderTasks = new Map();
      this._liveCanvases = new Map(); // pageNum -> { canvas, lastUsed }
      this._pageSlots = new Map(); // pageNum -> HTMLElement
      this._observer = null;
      this._loadToken = 0;
      this._resizeTimer = null;
      this._touchStartX = 0;
      this._touchStartY = 0;

      if (global.pdfjsLib && global.pdfjsLib.GlobalWorkerOptions) {
        global.pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.js';
      }

      this._bindGesturesAndResize();
    }

    getEffectiveMode() {
      if (this.preferredMode === 'single' || this.preferredMode === 'scroll') {
        return this.preferredMode;
      }
      // Auto: Single-page focus on phones/narrow portrait to stay ultra-light in iOS Safari
      return (window.innerWidth <= 820) ? 'single' : 'scroll';
    }

    setPreferredMode(mode) {
      this.preferredMode = mode || 'auto';
      if (this.pdfDoc) {
        this._rebuildView();
      }
      this._notify();
    }

    toggleMode() {
      const cur = this.getEffectiveMode();
      this.setPreferredMode(cur === 'single' ? 'scroll' : 'single');
    }

    _bindGesturesAndResize() {
      if (!this.container) return;

      // Swipe left/right to change pages in Single-Page mode when not scrolled horizontally
      this.container.addEventListener('touchstart', (ev) => {
        if (!ev.touches || ev.touches.length !== 1) return;
        this._touchStartX = ev.touches[0].clientX;
        this._touchStartY = ev.touches[0].clientY;
      }, { passive: true });

      this.container.addEventListener('touchend', (ev) => {
        if (this.getEffectiveMode() !== 'single' || this.numPages <= 1) return;
        if (!ev.changedTouches || ev.changedTouches.length !== 1) return;
        if (this.container.scrollWidth > this.container.clientWidth + 12) return;
        const dx = ev.changedTouches[0].clientX - this._touchStartX;
        const dy = ev.changedTouches[0].clientY - this._touchStartY;
        if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx < 0) this.nextPage();
          else this.prevPage();
        }
      }, { passive: true });

      if (typeof ResizeObserver === 'function') {
        this._resizeObserver = new ResizeObserver(() => {
          if (!this.pdfDoc || this.container.clientWidth < 80) return;
          clearTimeout(this._resizeTimer);
          this._resizeTimer = setTimeout(() => {
            if (this.fitMode === 'width') {
              this._rebuildView();
            }
          }, 180);
        });
        this._resizeObserver.observe(this.container);
      }
    }

    _notify() {
      this.onStateChange({
        hasPdf: !!this.pdfDoc,
        currentPage: this.currentPage,
        numPages: this.numPages,
        zoom: this.zoom,
        fitMode: this.fitMode,
        mode: this.getEffectiveMode(),
        preferredMode: this.preferredMode,
        liveCanvases: this._liveCanvases.size
      });
    }

    _cancelAllRenderTasks() {
      for (const task of this._activeRenderTasks.values()) {
        try { task.cancel(); } catch (_) {}
      }
      this._activeRenderTasks.clear();
    }

    _releaseAllCanvases() {
      this._cancelAllRenderTasks();
      if (this._observer) {
        try { this._observer.disconnect(); } catch (_) {}
        this._observer = null;
      }
      for (const entry of this._liveCanvases.values()) {
        releaseCanvas(entry.canvas);
        if (entry.canvas && entry.canvas.parentNode) {
          entry.canvas.parentNode.removeChild(entry.canvas);
        }
      }
      this._liveCanvases.clear();
      this._pageSlots.clear();
      if (this.container) {
        const pages = this.container.querySelectorAll('.pdf-page-slot, .pdf-single-wrap');
        pages.forEach((el) => el.remove());
      }
    }

    async clear() {
      this._loadToken++;
      this._releaseAllCanvases();
      if (this.pdfDoc) {
        try { await this.pdfDoc.destroy(); } catch (_) {}
        this.pdfDoc = null;
      }
      this.pdfBytes = null;
      this.numPages = 0;
      this.currentPage = 1;
      if (this.emptyStateEl) this.emptyStateEl.style.display = 'flex';
      this._notify();
    }

    async loadPdf(uint8Array, preservePage) {
      if (!global.pdfjsLib) {
        throw new Error('PDF.js library is not loaded.');
      }
      const token = ++this._loadToken;
      const keepPage = preservePage ? this.currentPage : 1;

      this._releaseAllCanvases();
      if (this.pdfDoc) {
        try { await this.pdfDoc.destroy(); } catch (_) {}
        this.pdfDoc = null;
      }

      this.pdfBytes = new Uint8Array(uint8Array);
      // Pass a detached copy to PDF.js worker so this.pdfBytes remains intact for export/share
      const workerCopy = new Uint8Array(this.pdfBytes);
      const loadingTask = global.pdfjsLib.getDocument({
        data: workerCopy,
        cMapPacked: true,
        disableAutoFetch: true,
        disableStream: true
      });

      const doc = await loadingTask.promise;
      if (token !== this._loadToken) {
        try { await doc.destroy(); } catch (_) {}
        return;
      }

      this.pdfDoc = doc;
      this.numPages = doc.numPages || 1;
      this.currentPage = Math.max(1, Math.min(keepPage, this.numPages));
      if (this.emptyStateEl) this.emptyStateEl.style.display = 'none';

      await this._rebuildView();
      this._notify();
    }

    async _computeScaleForPage(page) {
      const baseVp = page.getViewport({ scale: 1 });
      if (this.fitMode === 'width' && this.container) {
        const availW = Math.max(240, this.container.clientWidth - (window.innerWidth <= 640 ? 20 : 40));
        const fitScale = availW / baseVp.width;
        this.zoom = Math.max(0.45, Math.min(2.2, fitScale));
        return this.zoom;
      }
      return this.zoom;
    }

    _computeSafeOutputScale(cssWidth, cssHeight) {
      const rawDpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
      const targetPixels = cssWidth * cssHeight * rawDpr * rawDpr;
      if (targetPixels <= this.maxCanvasPixels) {
        return rawDpr;
      }
      return Math.max(0.75, Math.sqrt(this.maxCanvasPixels / Math.max(1, cssWidth * cssHeight)));
    }

    async _renderPageIntoCanvas(pageNum, hostEl, token) {
      if (!this.pdfDoc || token !== this._loadToken) return;

      // Cancel any existing render for the same page
      const prevTask = this._activeRenderTasks.get(pageNum);
      if (prevTask) {
        try { prevTask.cancel(); } catch (_) {}
        this._activeRenderTasks.delete(pageNum);
      }

      const page = await this.pdfDoc.getPage(pageNum);
      if (token !== this._loadToken) return;

      const scale = await this._computeScaleForPage(page);
      const viewport = page.getViewport({ scale });
      const cssWidth = Math.max(1, Math.floor(viewport.width));
      const cssHeight = Math.max(1, Math.floor(viewport.height));
      const outScale = this._computeSafeOutputScale(cssWidth, cssHeight);

      let existing = this._liveCanvases.get(pageNum);
      let canvas = existing ? existing.canvas : document.createElement('canvas');
      canvas.className = 'pdf-page-canvas';
      canvas.width = Math.max(1, Math.floor(cssWidth * outScale));
      canvas.height = Math.max(1, Math.floor(cssHeight * outScale));
      canvas.style.width = cssWidth + 'px';
      canvas.style.height = cssHeight + 'px';

      if (hostEl) {
        hostEl.style.width = cssWidth + 'px';
        hostEl.style.minHeight = cssHeight + 'px';
        if (canvas.parentNode !== hostEl) {
          hostEl.innerHTML = '';
          hostEl.appendChild(canvas);
        }
      }

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      // White paper backdrop before PDF.js draws
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();

      const renderContext = {
        canvasContext: ctx,
        viewport,
        transform: outScale !== 1 ? [outScale, 0, 0, outScale, 0, 0] : null
      };

      const renderTask = page.render(renderContext);
      this._activeRenderTasks.set(pageNum, renderTask);
      this._liveCanvases.set(pageNum, { canvas, lastUsed: performance.now() });

      try {
        await renderTask.promise;
      } catch (err) {
        if (!err || err.name !== 'RenderingCancelledException') {
          console.warn('PDF render error on page', pageNum, err);
        }
      } finally {
        if (this._activeRenderTasks.get(pageNum) === renderTask) {
          this._activeRenderTasks.delete(pageNum);
        }
      }

      this._evictExcessCanvases(pageNum);
      this._notify();
    }

    _evictExcessCanvases(protectedPageNum) {
      const mode = this.getEffectiveMode();
      const cap = mode === 'single' ? 1 : this.maxLiveScrollCanvases;
      if (this._liveCanvases.size <= cap) return;

      const candidates = Array.from(this._liveCanvases.entries())
        .filter(([p]) => p !== protectedPageNum && p !== this.currentPage)
        .sort((a, b) => a[1].lastUsed - b[1].lastUsed);

      while (this._liveCanvases.size > cap && candidates.length > 0) {
        const [evictPage, entry] = candidates.shift();
        const t = this._activeRenderTasks.get(evictPage);
        if (t) {
          try { t.cancel(); } catch (_) {}
          this._activeRenderTasks.delete(evictPage);
        }
        releaseCanvas(entry.canvas);
        if (entry.canvas && entry.canvas.parentNode) {
          const slot = entry.canvas.parentNode;
          slot.removeChild(entry.canvas);
          if (slot.classList && slot.classList.contains('pdf-page-slot')) {
            const lbl = document.createElement('span');
            lbl.className = 'pdf-slot-placeholder';
            lbl.textContent = `Page ${evictPage}`;
            slot.appendChild(lbl);
          }
        }
        this._liveCanvases.delete(evictPage);
      }
    }

    async _rebuildView() {
      if (!this.pdfDoc || !this.container) return;
      const token = this._loadToken;
      this._releaseAllCanvases();

      const mode = this.getEffectiveMode();
      if (mode === 'single') {
        const wrap = document.createElement('div');
        wrap.className = 'pdf-single-wrap';
        const slot = document.createElement('div');
        slot.className = 'pdf-page-slot';
        slot.dataset.page = String(this.currentPage);
        wrap.appendChild(slot);
        this.container.appendChild(wrap);
        this._pageSlots.set(this.currentPage, slot);
        await this._renderPageIntoCanvas(this.currentPage, slot, token);
        this.container.scrollTop = 0;
        return;
      }

      // Lazy Virtualized Scroll Mode
      const firstPage = await this.pdfDoc.getPage(1);
      if (token !== this._loadToken) return;
      const scale = await this._computeScaleForPage(firstPage);
      const firstVp = firstPage.getViewport({ scale });
      const defaultW = Math.max(200, Math.floor(firstVp.width));
      const defaultH = Math.max(260, Math.floor(firstVp.height));

      const frag = document.createDocumentFragment();
      for (let p = 1; p <= this.numPages; p++) {
        const slot = document.createElement('div');
        slot.className = 'pdf-page-slot';
        slot.dataset.page = String(p);
        slot.style.width = defaultW + 'px';
        slot.style.minHeight = defaultH + 'px';
        const lbl = document.createElement('span');
        lbl.className = 'pdf-slot-placeholder';
        lbl.textContent = `Page ${p}`;
        slot.appendChild(lbl);
        frag.appendChild(slot);
        this._pageSlots.set(p, slot);
      }
      this.container.appendChild(frag);

      if (typeof IntersectionObserver === 'function') {
        this._observer = new IntersectionObserver((entries) => {
          let topVisiblePage = null;
          for (const entry of entries) {
            const p = Number(entry.target.dataset.page);
            if (!p) continue;
            if (entry.isIntersecting) {
              if (topVisiblePage === null || p < topVisiblePage) topVisiblePage = p;
              if (!this._liveCanvases.has(p)) {
                this._renderPageIntoCanvas(p, entry.target, token);
              } else {
                const live = this._liveCanvases.get(p);
                if (live) live.lastUsed = performance.now();
              }
            }
          }
          if (topVisiblePage !== null && topVisiblePage !== this.currentPage) {
            this.currentPage = topVisiblePage;
            this._notify();
          }
        }, {
          root: this.container,
          rootMargin: '420px 0px',
          threshold: 0.05
        });

        for (const slot of this._pageSlots.values()) {
          this._observer.observe(slot);
        }
      }

      // Immediately render current page (+ next page if available)
      const targetSlot = this._pageSlots.get(this.currentPage);
      if (targetSlot) {
        await this._renderPageIntoCanvas(this.currentPage, targetSlot, token);
        if (this.currentPage > 1) {
          targetSlot.scrollIntoView({ block: 'start' });
        }
      }
    }

    async goToPage(pageNum) {
      if (!this.pdfDoc) return;
      const target = Math.max(1, Math.min(Number(pageNum) || 1, this.numPages));
      if (target === this.currentPage && this.getEffectiveMode() === 'single') return;
      this.currentPage = target;

      if (this.getEffectiveMode() === 'single') {
        await this._rebuildView();
      } else {
        const slot = this._pageSlots.get(target);
        if (slot) {
          slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if (!this._liveCanvases.has(target)) {
            await this._renderPageIntoCanvas(target, slot, this._loadToken);
          }
        }
      }
      this._notify();
    }

    async prevPage() {
      if (this.currentPage > 1) await this.goToPage(this.currentPage - 1);
    }

    async nextPage() {
      if (this.currentPage < this.numPages) await this.goToPage(this.currentPage + 1);
    }

    async zoomIn() {
      this.fitMode = 'manual';
      this.zoom = Math.min(2.6, Math.round((this.zoom + 0.2) * 100) / 100);
      if (this.pdfDoc) await this._rebuildView();
      this._notify();
    }

    async zoomOut() {
      this.fitMode = 'manual';
      this.zoom = Math.max(0.5, Math.round((this.zoom - 0.2) * 100) / 100);
      if (this.pdfDoc) await this._rebuildView();
      this._notify();
    }

    async fitWidth() {
      this.fitMode = 'width';
      if (this.pdfDoc) await this._rebuildView();
      this._notify();
    }

    async refreshLayout() {
      if (this.pdfDoc && this.container && this.container.clientWidth >= 80) {
        await this._rebuildView();
      }
    }

    async downloadOrShare(filename) {
      if (!this.pdfBytes || !this.pdfBytes.byteLength) return false;
      const safeName = String(filename || 'document.pdf').replace(/[^\w.\- ()]/g, '_');
      const finalName = safeName.toLowerCase().endsWith('.pdf') ? safeName : safeName + '.pdf';
      const blob = new Blob([this.pdfBytes], { type: 'application/pdf' });

      // Prefer native Share Sheet on iOS/iPadOS so users can save directly to Files / AirDrop / Books
      if (this.isIOS && typeof navigator.share === 'function' && typeof File === 'function') {
        try {
          const file = new File([blob], finalName, { type: 'application/pdf' });
          if (!navigator.canShare || navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: finalName });
            return true;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return false;
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = finalName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      return true;
    }
  }

  global.LotusPdfViewer = LotusPdfViewer;
})(window);
