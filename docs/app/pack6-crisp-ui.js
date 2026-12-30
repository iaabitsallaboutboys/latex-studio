(() => {
  const SYNC_TAP_KEY = 'latex_pdf_synctap_v1';
  let syncTapMode = localStorage.getItem(SYNC_TAP_KEY) === '1';

  const style = document.createElement('style');
  style.textContent = `
    /* =====================================================================
       1. ZERO-SCROLL DE-CLUTTERED TOP BAR & EDITOR BAR
       ===================================================================== */
    header {
      overflow: visible !important;
      gap: 5px !important;
      padding: 0 8px !important;
    }
    .brand-wrap .brand-stack, .brand-wrap .brand { display: none; }
    @media (min-width: 1320px) { .brand-wrap .brand-stack { display: inline-flex; } .brand-wrap .brand { display: inline; } }
    .brand-wrap { padding: 2px !important; }

    header .seg-group select { max-width: 118px; padding: 4px 6px; font-size: 12px; }
    .seg-group button.primary { padding: 0 9px !important; }
    #mainFileSelect { max-width: 92px !important; }
    #newProjectBtn span { display: none; }
    #newProjectBtn { width: 28px; padding: 0; }

    #statusPill { max-width: 112px; padding: 0 8px; overflow: hidden; }
    #statusText { overflow: hidden; text-overflow: ellipsis; }

    /* Compact Icon-Only Secondary Top Bar Buttons */
    .toolbar-right { gap: 4px !important; }
    #findToolbarBtn span,
    #logsBtn span,
    #downloadPdfBtn span { display: none; }
    #findToolbarBtn,
    #logsBtn,
    #downloadPdfBtn {
      width: 29px;
      padding: 0 !important;
    }
    body #toggleSnippetsBtn {
      width: 29px;
      padding: 0 !important;
      font-size: 15px;
      font-weight: 600;
    }
    #toggleAiBtn { padding: 0 8px; }

    /* Compact Layout Dropdown Button (replaces 4 cramped icons) */
    .layout-menu-wrap { position: relative; display: inline-flex; }
    .layout-pop {
      position: fixed;
      z-index: 80;
      background: var(--panel);
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.55);
      padding: 5px;
      display: none;
      flex-direction: column;
      gap: 2px;
      min-width: 175px;
    }
    .layout-pop.open { display: flex; }
    .layout-pop button {
      width: 100%;
      height: 30px;
      justify-content: flex-start;
      padding: 0 9px;
      border: none;
      background: transparent;
      color: var(--muted);
      font-size: 12px;
      border-radius: 6px;
    }
    .layout-pop button:hover { background: var(--panel-2); color: var(--text); }
    .layout-pop button.active { background: var(--accent-soft); color: var(--text); font-weight: 600; }

    /* Clearly Labeled View / Layout Switcher (Desktop & Tablet) */
    .ls-view-switcher {
      display: inline-flex;
      align-items: center;
      height: 30px;
      padding: 2px;
      gap: 1px;
      border-radius: 9px;
      background: var(--panel-2);
      border: 1px solid var(--border);
      flex-shrink: 0;
    }
    .ls-view-switcher .ls-vs-btn {
      height: 24px;
      min-height: 24px;
      padding: 0 8px;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: var(--muted);
      font-size: 11.6px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
    }
    .ls-view-switcher .ls-vs-btn:hover {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text);
    }
    .ls-view-switcher .ls-vs-btn.active {
      background: var(--accent);
      color: #ffffff;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
    }
    .ls-view-switcher .ls-vs-more {
      width: 20px;
      height: 24px;
      min-height: 24px;
      padding: 0;
      border: none;
      border-left: 1px solid var(--border);
      border-radius: 0 6px 6px 0;
      margin-left: 1px;
      background: transparent;
      color: var(--muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .ls-view-switcher .ls-vs-more:hover,
    .ls-view-switcher .ls-vs-more.active {
      background: rgba(var(--accent-rgb), 0.16);
      color: var(--text);
    }
    [data-theme="light"] .ls-view-switcher {
      background: #eef2f7;
      border-color: rgba(15, 23, 42, 0.12);
    }
    [data-theme="light"] .ls-view-switcher .ls-vs-btn { color: #475569; }
    [data-theme="light"] .ls-view-switcher .ls-vs-btn:hover { background: rgba(15, 23, 42, 0.06); color: #0f172a; }
    [data-theme="light"] .ls-view-switcher .ls-vs-btn.active { background: var(--accent); color: #ffffff; }
    [data-theme="light"] .ls-view-switcher .ls-vs-more { color: #475569; border-left-color: rgba(15, 23, 42, 0.12); }
    @media (max-width: 1179px) {
      .ls-view-switcher .ls-vs-btn svg { display: none; }
      .ls-view-switcher .ls-vs-btn { padding: 0 7px; font-size: 11.4px; }
    }

    /* Compact Zero-Scroll Editor Action Bar */
    .ed-bar {
      overflow: visible !important;
      gap: 3px !important;
      padding: 0 6px !important;
    }
    .ed-file-pill { max-width: 118px !important; padding: 0 7px !important; font-size: 11.5px !important; }
    #edSaveBtn span { display: none; }
    @media (min-width: 1120px) { #edSaveBtn span { display: inline; } }
    #edPendingBtn span:last-child { display: none; }
    #edPendingBtn { width: 26px; padding: 0 !important; }
    #edRefsBtn span,
    #edHistoryBtn span,
    #edFoldToggleBtn span,
    #edSyncPdfBtn span,
    #edOutlineBtn span { display: none; }
    @media (min-width: 1380px) {
      #edRefsBtn span,
      #edHistoryBtn span,
      #edSyncPdfBtn span,
      #edOutlineBtn span { display: inline; }
    }

    /* Format Dropdown Popover inside Editor Bar */
    .ed-fmt-pop {
      position: absolute;
      top: 39px;
      left: 12px;
      z-index: 42;
      background: var(--panel);
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      box-shadow: 0 16px 38px rgba(0, 0, 0, 0.55);
      padding: 6px;
      display: none;
      grid-template-columns: repeat(4, 1fr);
      gap: 4px;
      width: 248px;
    }
    .ed-fmt-pop.open { display: grid; }
    .ed-fmt-pop .ed-btn {
      height: 30px;
      background: var(--panel-2);
      border: 1px solid var(--border);
      color: var(--text);
      font-size: 12px;
    }
    .ed-fmt-pop .ed-btn:hover { border-color: var(--accent); background: var(--accent-soft); }

    /* =====================================================================
       2. CRISP HIDPI LAZY PDF RENDERING & SYNC-TAP MODE
       ===================================================================== */
    .pdf-page-wrap {
      background: #ffffff;
      border-radius: 4px;
      box-shadow: 0 14px 40px rgba(0, 0, 0, 0.52), 0 0 0 1px rgba(255, 255, 255, 0.08);
      overflow: hidden;
      flex-shrink: 0;
    }
    [data-theme="light"] .pdf-page-wrap {
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.14), 0 0 0 1px rgba(15, 23, 42, 0.08);
    }
    .pdf-page-wrap canvas {
      display: block;
      box-shadow: none !important;
      border-radius: 0 !important;
      image-rendering: auto;
    }
    .pdf-page-placeholder {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #94a3b8;
      font-size: 12px;
      font-family: sans-serif;
      pointer-events: none;
    }
    .pdf-pane.synctap-on .pdf-page-wrap { cursor: crosshair; }

    .synctap-pill-btn.active {
      background: var(--accent) !important;
      color: #fff !important;
    }
    .sync-click-ripple {
      position: absolute;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 2px solid var(--accent);
      background: rgba(var(--accent-rgb), 0.25);
      transform: translate(-50%, -50%) scale(0.5);
      pointer-events: none;
      animation: syncRipple 0.55s ease-out forwards;
      z-index: 6;
    }
    @keyframes syncRipple {
      0% { opacity: 1; transform: translate(-50%, -50%) scale(0.5); }
      100% { opacity: 0; transform: translate(-50%, -50%) scale(2.1); }
    }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. DE-CLUTTER TOP HEADER & EDITOR ACTION BAR
  // =========================================================================
  // Shorten Snippets & AI button labels cleanly
  const snipBtn = document.getElementById('toggleSnippetsBtn');
  if (snipBtn) { snipBtn.textContent = '\u2211'; snipBtn.title = 'Toggle Quick-Insert Snippets'; }
  const aiSpan = document.querySelector('#toggleAiBtn span');
  if (aiSpan) aiSpan.textContent = 'AI';

  // Replace cramped .layout-seg with a clear, discoverable Code | Split | PDF | ▾ switcher
  const layoutSeg = document.querySelector('.layout-seg');
  if (layoutSeg) {
    const wrap = document.createElement('div');
    wrap.id = 'lsViewSwitcher';
    wrap.className = 'ls-view-switcher';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'View layout');

    const pop = document.createElement('div');
    pop.id = 'layoutPopover';
    pop.className = 'layout-pop';
    const labels = {
      split: 'Side-by-Side Split',
      vertical: 'Top / Bottom Split',
      focus: 'Code Only (Focus)',
      pdf: 'PDF Preview Only'
    };

    const quickDefs = [
      {
        mode: 'focus',
        label: 'Code',
        title: 'Code Only (Focus Mode)',
        svg: '<svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>'
      },
      {
        mode: 'split',
        label: 'Split',
        title: 'Side-by-Side Split (click again to swap Code ↔ PDF)',
        svg: '<svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>'
      },
      {
        mode: 'pdf',
        label: 'PDF',
        title: 'PDF Preview Only',
        svg: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>'
      }
    ];

    quickDefs.forEach(def => {
      const qb = document.createElement('button');
      qb.type = 'button';
      qb.className = 'ls-vs-btn';
      qb.dataset.layout = def.mode;
      qb.title = def.title;
      qb.setAttribute('aria-pressed', 'false');
      qb.innerHTML = `${def.svg}<span>${def.label}</span>`;
      qb.addEventListener('click', () => {
        pop.classList.remove('open');
        const stage = document.getElementById('splitStage');
        const alreadySplit = stage && (stage.classList.contains('layout-split') || stage.classList.contains('layout-vertical'));
        if (def.mode === 'split' && alreadySplit && typeof window.__lsToggleSplitSwap === 'function') {
          window.__lsToggleSplitSwap();
        } else if (typeof window.__lsApplyLayoutMode === 'function') {
          window.__lsApplyLayoutMode(def.mode, true);
        }
      });
      wrap.appendChild(qb);
    });

    const trigger = document.createElement('button');
    trigger.id = 'layoutMenuTrigger';
    trigger.type = 'button';
    trigger.className = 'ls-vs-more';
    trigger.title = 'More view layouts (Side-by-Side, Top/Bottom, Code, PDF)';
    trigger.setAttribute('aria-label', 'More view layouts');
    trigger.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24" style="width:12px;height:12px;"><polyline points="6 9 12 15 18 9"/></svg>';

    const origBtns = [...layoutSeg.querySelectorAll('button')];
    origBtns.forEach(btn => {
      const mode = btn.dataset.layout;
      const lbl = document.createElement('span');
      lbl.textContent = labels[mode] || mode;
      btn.appendChild(lbl);
      btn.addEventListener('click', () => {
        pop.classList.remove('open');
      });
      pop.appendChild(btn);
    });

    const initialMode = (pop.querySelector('button.active')?.dataset.layout) || localStorage.getItem('latex_layout_mode_v1') || 'split';
    const mappedMode = initialMode === 'vertical' ? 'split' : initialMode;
    wrap.querySelectorAll('.ls-vs-btn').forEach(b => {
      const act = b.dataset.layout === mappedMode;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    trigger.classList.toggle('active', initialMode === 'vertical');

    trigger.onclick = (e) => {
      e.stopPropagation();
      const r = wrap.getBoundingClientRect();
      pop.style.top = (r.bottom + 6) + 'px';
      pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 190)) + 'px';
      pop.classList.toggle('open');
    };
    document.addEventListener('click', (e) => {
      if (!pop.contains(e.target) && !trigger.contains(e.target)) pop.classList.remove('open');
    });

    wrap.appendChild(trigger);
    layoutSeg.replaceWith(wrap);
    document.body.appendChild(pop);
  }

  // Group Editor formatting buttons into a clean "Format" popover
  const edBar = document.getElementById('edActionBar');
  const editorPane = document.getElementById('editorPane');
  if (edBar && editorPane) {
    const fmtBtns = [
      ...edBar.querySelectorAll('[data-wrap-l]'),
      document.getElementById('edListBtn'),
      document.getElementById('edCommentBtn')
    ].filter(Boolean);

    if (fmtBtns.length) {
      const fmtPop = document.createElement('div');
      fmtPop.id = 'edFmtPop';
      fmtPop.className = 'ed-fmt-pop';

      const fmtTrigger = document.createElement('button');
      fmtTrigger.id = 'edFmtTrigger';
      fmtTrigger.className = 'ed-btn';
      fmtTrigger.title = 'Formatting & Math Shortcuts';
      fmtTrigger.innerHTML = '<b>Aa</b><span style="font-size:10px;opacity:.7;">&#9662;</span>';

      const firstFmt = fmtBtns[0];
      edBar.insertBefore(fmtTrigger, firstFmt);

      fmtBtns.forEach(b => {
        b.addEventListener('click', () => fmtPop.classList.remove('open'));
        fmtPop.appendChild(b);
      });

      // Clean up extra separators left in edBar
      const seps = edBar.querySelectorAll('.ed-sep');
      if (seps.length > 2) seps[seps.length - 1].remove();

      editorPane.appendChild(fmtPop);
      fmtTrigger.onmousedown = (e) => e.preventDefault();
      fmtTrigger.onclick = (e) => {
        e.stopPropagation();
        fmtPop.style.left = Math.max(6, Math.min(fmtTrigger.offsetLeft, editorPane.clientWidth - 258)) + 'px';
        fmtPop.classList.toggle('open');
      };
      document.addEventListener('click', (e) => {
        if (!fmtPop.contains(e.target) && !fmtTrigger.contains(e.target)) fmtPop.classList.remove('open');
      });
    }
  }

  // =========================================================================
  // 2. ULTRA-CRISP HIDPI + LAZY-RENDERING PDF ENGINE + SMART MULTI-FILE SYNC
  // =========================================================================
  const pdfPane = document.getElementById('pdfPane');
  const pdfContainer = document.getElementById('pdfContainer');
  const floatBar = document.querySelector('.pdf-floating-bar');

  // Add "Sync Tap" toggle button into Floating PDF Pill
  const syncTapBtn = document.createElement('button');
  syncTapBtn.id = 'pdfSyncTapBtn';
  syncTapBtn.className = 'synctap-pill-btn';
  syncTapBtn.title = 'Tap-to-Sync Mode: single tap/click any PDF text to jump to its .tex file & line';
  syncTapBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>';
  const presentBtn = document.getElementById('presentModeBtn');
  if (floatBar) {
    floatBar.insertBefore(syncTapBtn, presentBtn || null);
  }
  function syncTapUi() {
    syncTapBtn.classList.toggle('active', syncTapMode);
    pdfPane.classList.toggle('synctap-on', syncTapMode);
  }
  syncTapBtn.onclick = () => {
    syncTapMode = !syncTapMode;
    localStorage.setItem(SYNC_TAP_KEY, syncTapMode ? '1' : '0');
    syncTapUi();
    setStatus(syncTapMode ? 'PDF Tap-to-Sync ON' : 'PDF Tap-to-Sync OFF (double-tap still works)', syncTapMode ? 'ok' : '');
  };
  syncTapUi();

  // Extract clicked text around (xPt, yPt) using PDF.js text layer for rock-solid multi-file matching
  const textContentCache = new Map();
  async function extractClickedSnippet(pageObj, pageNum, xPt, yPt, pageHeightPt) {
    try {
      let items = textContentCache.get(pageNum);
      if (!items) {
        const tc = await pageObj.getTextContent();
        items = tc.items.filter(it => it.str && it.str.trim()).map(it => {
          const tx = it.transform[4];
          const ty = pageHeightPt - it.transform[5]; // top-down PDF points
          const w = Math.max(8, it.width || (it.str.length * 5));
          const h = Math.max(8, Math.abs(it.transform[3]) || it.height || 10);
          return { str: it.str.trim(), x: tx, y: ty, w, h };
        });
        textContentCache.set(pageNum, items);
      }
      if (!items.length) return '';

      // Find nearest text item to click
      let bestIdx = -1, bestDist = Infinity;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const dx = xPt < it.x ? it.x - xPt : xPt > it.x + it.w ? xPt - (it.x + it.w) : 0;
        const dy = Math.abs(yPt - (it.y - it.h * 0.35));
        const d = dx + dy * 3.5;
        if (d < bestDist) { bestDist = d; bestIdx = i; }
      }
      if (bestIdx === -1 || bestDist > 120) return '';

      // Collect surrounding words on the same / adjacent line for high-accuracy matching
      const anchor = items[bestIdx];
      const nearby = items.filter((it, idx) =>
        Math.abs(idx - bestIdx) <= 8 && Math.abs(it.y - anchor.y) <= 22
      );
      return nearby.map(it => it.str).join(' ').slice(0, 140);
    } catch {
      return '';
    }
  }

  async function jumpToExactSource(file, line) {
    const cleanFile = String(file || '').replace(/^\.\//, '');
    if (cleanFile && cleanFile !== currentFile) {
      await openFile(cleanFile);
      const activeEl = document.querySelector(`.file-item[data-name="${CSS.escape(cleanFile)}"]`);
      if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
    }
    const splitStage = document.getElementById('splitStage');
    if (window.innerWidth <= 767 && splitStage && splitStage.classList.contains('layout-pdf') && typeof window.__lsApplyLayoutMode === 'function') {
      window.__lsApplyLayoutMode('focus', false);
      setTimeout(() => { try { cm.refresh(); } catch {} }, 120);
    }
    const ln = Math.min(cm.lineCount() - 1, Math.max(0, (parseInt(line, 10) || 1) - 1));
    cm.setCursor({ line: ln, ch: 0 });
    cm.scrollIntoView({ line: ln, ch: 0 }, 130);
    cm.focus();

    const h = cm.getLineHandle(ln);
    if (h) {
      cm.addLineClass(h, 'background', 'cm-synctex-jump');
      setTimeout(() => cm.removeLineClass(h, 'background', 'cm-synctex-jump'), 1200);
    }
  }

  async function runSmartInverseSync(wrap, pageNum, clientX, clientY) {
    if (!currentProject || !currentPdfDoc) return;
    const rect = wrap.getBoundingClientRect();
    const pageW = wrap._pageW || rect.width / currentScale;
    const pageH = wrap._pageH || rect.height / currentScale;
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    const xPt = relX * (pageW / rect.width);
    const yPt = relY * (pageH / rect.height);
    const yRatio = Math.max(0, Math.min(1, relY / Math.max(1, rect.height)));

    // Visual tap feedback ripple
    const rip = document.createElement('div');
    rip.className = 'sync-click-ripple';
    rip.style.left = relX + 'px';
    rip.style.top = relY + 'px';
    wrap.appendChild(rip);
    setTimeout(() => rip.remove(), 580);

    setStatus('Locating line...', 'busy');
    try {
      const pageObj = await currentPdfDoc.getPage(pageNum);
      const clickedText = await extractClickedSnippet(pageObj, pageNum, xPt, yPt, pageH);
      const mainFile = document.getElementById('mainFileSelect').value || 'main.tex';

      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/synctex/inverse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mainFile,
          page: pageNum,
          totalPages: currentPdfDoc.numPages,
          x: xPt,
          y: yPt,
          yRatio,
          clickedText
        })
      });
      const data = await res.json();
      if (data.ok && data.file) {
        await jumpToExactSource(data.file, data.line);
        const shortFile = data.file.split('/').pop();
        setStatus(`→ ${shortFile}:${data.line}`, 'ok');
      } else {
        setStatus(data.error || 'No match at that spot', '');
      }
    } catch {
      setStatus('Sync failed', 'err');
    }
  }

  // Crisp HiDPI + Lazy Page Renderer (handles 100+ page theses with razor-sharp text)
  let crispSeq = 0;
  let pageObserver = null;
  const scrollMem6 = {};

  pdfContainer.addEventListener('scroll', () => {
    if (currentProject) {
      scrollMem6[currentProject] = {
        top: pdfContainer.scrollTop,
        left: pdfContainer.scrollLeft,
        h: pdfContainer.scrollHeight || 1
      };
    }
  });

  async function renderSingleCrispPage(wrap, seq) {
    if (!currentPdfDoc || seq !== crispSeq) return;
    if (wrap._renderedScale === currentScale && wrap._state === 'done' && wrap._renderedDoc === currentPdfDoc) return;
    if (wrap._state === 'rendering' && wrap._renderingSeq === seq) return;
    if (wrap._renderTask) {
      try { wrap._renderTask.cancel(); } catch {}
      wrap._renderTask = null;
    }
    wrap._state = 'rendering';
    wrap._renderingSeq = seq;
    const pageNum = parseInt(wrap.dataset.page, 10);
    const targetDoc = currentPdfDoc;
    const targetScale = currentScale;
    let nextCanvas = null;

    try {
      const page = await targetDoc.getPage(pageNum);
      if (seq !== crispSeq || currentPdfDoc !== targetDoc) return;

      const vp1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: targetScale });
      const cssW = Math.round(vp.width);
      const cssH = Math.round(vp.height);

      // HiDPI Supersampling: at least 2.25x (up to 3x) for razor-sharp LaTeX glyphs
      const dpr = window.devicePixelRatio || 1;
      const outputScale = window.__lsSafePdfOutputScale ? window.__lsSafePdfOutputScale(dpr) : Math.min(3.0, Math.max(2.25, dpr * 1.5));

      wrap._pageW = vp1.width;
      wrap._pageH = vp1.height;
      wrap.style.width = cssW + 'px';
      wrap.style.height = cssH + 'px';

      // Render offscreen first so the currently visible canvas never flashes blank
      nextCanvas = document.createElement('canvas');
      nextCanvas.width = Math.round(cssW * outputScale);
      nextCanvas.height = Math.round(cssH * outputScale);
      nextCanvas.style.width = cssW + 'px';
      nextCanvas.style.height = cssH + 'px';

      const ctx = nextCanvas.getContext('2d', { alpha: false });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

      const renderTask = page.render({
        canvasContext: ctx,
        viewport: vp,
        transform: [outputScale, 0, 0, outputScale, 0, 0],
        intent: 'display'
      });
      wrap._renderTask = renderTask;
      await renderTask.promise;
      if (wrap._renderTask === renderTask) wrap._renderTask = null;

      if (seq !== crispSeq || currentPdfDoc !== targetDoc) {
        nextCanvas.width = 0;
        nextCanvas.height = 0;
        return;
      }

      const prevCanvas = wrap.querySelector('canvas');
      if (prevCanvas) {
        prevCanvas.replaceWith(nextCanvas);
        prevCanvas.width = 0;
        prevCanvas.height = 0;
      } else {
        wrap.appendChild(nextCanvas);
      }

      const ph = wrap.querySelector('.pdf-page-placeholder');
      if (ph) ph.style.display = 'none';
      wrap._state = 'done';
      wrap._renderedScale = targetScale;
      wrap._renderedDoc = targetDoc;
    } catch (err) {
      if (nextCanvas) {
        nextCanvas.width = 0;
        nextCanvas.height = 0;
      }
      if (wrap._renderingSeq === seq) {
        wrap._renderTask = null;
        wrap._state = wrap.querySelector('canvas') ? 'stale' : 'idle';
      }
    }
  }

  function evictFarPages() {
    if (!currentPdfDoc || currentPdfDoc.numPages <= (window.__lsIsIOS ? 6 : 25)) return;
    const viewTop = pdfContainer.scrollTop;
    const viewBot = viewTop + pdfContainer.clientHeight;
    pdfContainer.querySelectorAll('.pdf-page-wrap').forEach(wrap => {
      if (wrap._state !== 'done' && wrap._state !== 'stale') return;
      const top = wrap.offsetTop;
      const bot = top + wrap.offsetHeight;
      const _evictMargin = window.__lsIsIOS ? 1800 : 3600;
      if (bot < viewTop - _evictMargin || top > viewBot + _evictMargin) {
        if (wrap._renderTask) {
          try { wrap._renderTask.cancel(); } catch {}
          wrap._renderTask = null;
        }
        const cv = wrap.querySelector('canvas');
        if (cv) { cv.width = 0; cv.height = 0; cv.remove(); }
        const ph = wrap.querySelector('.pdf-page-placeholder');
        if (ph) ph.style.display = 'flex';
        wrap._state = 'idle';
        wrap._renderedScale = 0;
      }
    });
  }
  let evictTimer = null;
  pdfContainer.addEventListener('scroll', () => {
    clearTimeout(evictTimer);
    evictTimer = setTimeout(evictFarPages, 400);
  });

  function cancelAllPageRenderTasks() {
    pdfContainer.querySelectorAll('.pdf-page-wrap').forEach(wrap => {
      if (wrap._renderTask) {
        try { wrap._renderTask.cancel(); } catch {}
        wrap._renderTask = null;
      }
      if (wrap._state === 'rendering') {
        wrap._state = wrap.querySelector('canvas') ? 'stale' : 'idle';
      }
    });
  }

  window.__lsResetPdfRenderer = function __lsResetPdfRenderer() {
    crispSeq++;
    cancelAllPageRenderTasks();
    textContentCache.clear();
    clearTimeout(evictTimer);
    if (pageObserver) {
      pageObserver.disconnect();
      pageObserver = null;
    }
  };
  window.LSBus?.on('workspace-reset', window.__lsResetPdfRenderer, 15);

  window.ensurePdfPageRendered = async function(pageNum) {
    const wrap = pdfContainer.querySelector(`.pdf-page-wrap[data-page="${pageNum}"]`);
    if (wrap) await renderSingleCrispPage(wrap, crispSeq);
    return wrap;
  };

  let lastPinchEndTs = 0;
  let lastRenderedPdfDoc = null;
  window.__lsPdfPinching = false;

  function captureFocalAnchor(focalX, focalY, panDx = 0, panDy = 0) {
    const fx = (typeof focalX === 'number' && !Number.isNaN(focalX)) ? focalX : (pdfContainer.clientWidth * 0.5);
    const fy = (typeof focalY === 'number' && !Number.isNaN(focalY)) ? focalY : (pdfContainer.clientHeight * 0.5);
    const wraps = [...pdfContainer.querySelectorAll('.pdf-page-wrap')];
    if (!wraps.length) return null;
    const sx = pdfContainer.scrollLeft + fx;
    const sy = pdfContainer.scrollTop + fy;

    let best = wraps[0];
    let bestDist = Infinity;
    for (const w of wraps) {
      const top = w.offsetTop;
      const bot = top + w.offsetHeight;
      if (sy >= top && sy <= bot) {
        best = w;
        bestDist = 0;
        break;
      }
      const d = Math.min(Math.abs(sy - top), Math.abs(sy - bot));
      if (d < bestDist) {
        bestDist = d;
        best = w;
      }
    }

    return {
      pageNum: parseInt(best.dataset.page, 10) || 1,
      u: (sx - best.offsetLeft) / Math.max(1, best.offsetWidth),
      v: (sy - best.offsetTop) / Math.max(1, best.offsetHeight),
      fx,
      fy,
      panDx: Number(panDx) || 0,
      panDy: Number(panDy) || 0
    };
  }

  function applyFocalAnchor(anchor) {
    if (!anchor) return false;
    const wrap = pdfContainer.querySelector(`.pdf-page-wrap[data-page="${anchor.pageNum}"]`)
      || pdfContainer.querySelector('.pdf-page-wrap');
    if (!wrap) return false;
    const targetLeft = (wrap.offsetLeft + anchor.u * wrap.offsetWidth) - (anchor.fx + (anchor.panDx || 0));
    const targetTop = (wrap.offsetTop + anchor.v * wrap.offsetHeight) - (anchor.fy + (anchor.panDy || 0));
    const maxLeft = Math.max(0, pdfContainer.scrollWidth - pdfContainer.clientWidth);
    const maxTop = Math.max(0, pdfContainer.scrollHeight - pdfContainer.clientHeight);
    pdfContainer.scrollLeft = Math.max(0, Math.min(maxLeft, targetLeft));
    pdfContainer.scrollTop = Math.max(0, Math.min(maxTop, targetTop));
    return true;
  }

  function createPageWrap(pageNum, baseW, baseH, vp1) {
    const wrap = document.createElement('div');
    wrap.className = 'pdf-page-wrap';
    wrap.dataset.page = String(pageNum);
    wrap._state = 'idle';
    wrap._renderedScale = 0;
    wrap._renderedDoc = null;
    wrap._renderTask = null;
    wrap._pageW = vp1.width;
    wrap._pageH = vp1.height;
    wrap.style.width = baseW + 'px';
    wrap.style.height = baseH + 'px';
    wrap.title = 'Double-tap/click (or turn on Sync Tap) to jump to LaTeX source';

    const ph = document.createElement('div');
    ph.className = 'pdf-page-placeholder';
    ph.textContent = `Page ${pageNum}`;
    wrap.appendChild(ph);

    // Single click (when Sync Tap ON or Ctrl/Alt held)
    wrap.addEventListener('click', (e) => {
      if (window.__lsPdfPinching || (Date.now() - lastPinchEndTs < 260)) return;
      if (syncTapMode || e.ctrlKey || e.metaKey || e.altKey) {
        e.preventDefault();
        runSmartInverseSync(wrap, pageNum, e.clientX, e.clientY);
      }
    });

    // Double-click (desktop / mouse / S Pen)
    wrap.addEventListener('dblclick', (e) => {
      if (syncTapMode || window.__lsPdfPinching || (Date.now() - lastPinchEndTs < 260)) return;
      e.preventDefault();
      runSmartInverseSync(wrap, pageNum, e.clientX, e.clientY);
    });

    // Touch double-tap (Android finger/stylus)
    let lastTap = 0, lx = 0, ly = 0;
    wrap.addEventListener('touchend', (e) => {
      if (syncTapMode || window.__lsPdfPinching || (Date.now() - lastPinchEndTs < 260) || e.changedTouches.length !== 1) return;
      const t = e.changedTouches[0];
      const now = Date.now();
      if (now - lastTap < 350 && Math.hypot(t.clientX - lx, t.clientY - ly) < 30) {
        e.preventDefault();
        lastTap = 0;
        runSmartInverseSync(wrap, pageNum, t.clientX, t.clientY);
      } else {
        lastTap = now; lx = t.clientX; ly = t.clientY;
      }
    }, { passive: false });

    return wrap;
  }

  function renderVisibleQueue(stage, seq, isLargePdf) {
    const wraps = [...stage.querySelectorAll('.pdf-page-wrap')];
    if (!wraps.length) return;
    const viewTop = pdfContainer.scrollTop;
    const viewH = pdfContainer.clientHeight || 600;
    const viewBot = viewTop + viewH;
    const viewMid = viewTop + viewH * 0.5;

    let visible = [];
    if (isLargePdf) {
      // Strictly render visible viewport pages + 1-2 neighbor pages immediately for 20+ page PDFs
      const visIndices = [];
      for (let i = 0; i < wraps.length; i++) {
        const top = wraps[i].offsetTop;
        const bot = top + wraps[i].offsetHeight;
        if (bot >= viewTop && top <= viewBot) visIndices.push(i);
      }
      const firstIdx = visIndices.length ? Math.max(0, visIndices[0] - 1) : 0;
      const lastIdx = visIndices.length
        ? Math.min(wraps.length - 1, visIndices[visIndices.length - 1] + 2)
        : Math.min(wraps.length - 1, 2);
      for (let i = firstIdx; i <= lastIdx; i++) visible.push(wraps[i]);
    } else {
      const nearMargin = 600;
      visible = wraps.filter(w => {
        const top = w.offsetTop;
        const bot = top + w.offsetHeight;
        return bot >= viewTop - nearMargin && top <= viewBot + nearMargin;
      });
    }

    visible.sort((a, b) => {
      const ca = Math.abs((a.offsetTop + a.offsetHeight * 0.5) - viewMid);
      const cb = Math.abs((b.offsetTop + b.offsetHeight * 0.5) - viewMid);
      return ca - cb;
    });

    let idx = 0;
    const maxWorkers = 2;
    const runWorker = async () => {
      while (idx < visible.length && seq === crispSeq) {
        const w = visible[idx++];
        if (w._state === 'done' && w._renderedScale === currentScale && w._renderedDoc === currentPdfDoc) continue;
        await renderSingleCrispPage(w, seq);
      }
    };
    const count = Math.min(maxWorkers, visible.length);
    for (let k = 0; k < count; k++) runWorker();
  }

  window.lsZoomPdfTo = function lsZoomPdfTo(nextScale, focalOpts = null) {
    if (!currentPdfDoc) return Promise.resolve();
    const clamped = Math.max(0.35, Math.min(4.0, Number(nextScale) || currentScale || 1));
    if (typeof window.lsSetZoomLocked === 'function') window.lsSetZoomLocked(true);
    const focalAnchor = (focalOpts && typeof focalOpts.pageNum === 'number')
      ? focalOpts
      : captureFocalAnchor(
          focalOpts && typeof focalOpts.fx === 'number' ? focalOpts.fx : undefined,
          focalOpts && typeof focalOpts.fy === 'number' ? focalOpts.fy : undefined
        );
    currentScale = clamped;
    const zl = document.getElementById('zoomLabel');
    if (zl) zl.textContent = `${Math.round(currentScale * 100)}%`;
    return window.drawPdfPages({ focalAnchor });
  };

  window.drawPdfPages = async function(opts = {}) {
    if (!currentPdfDoc) return;
    const seq = ++crispSeq;
    cancelAllPageRenderTasks();
    const docChanged = lastRenderedPdfDoc !== currentPdfDoc;
    lastRenderedPdfDoc = currentPdfDoc;
    if (docChanged) textContentCache.clear();
    if (pageObserver) { pageObserver.disconnect(); pageObserver = null; }

    const prevScroll = {
      top: pdfContainer.scrollTop,
      left: pdfContainer.scrollLeft,
      h: pdfContainer.scrollHeight
    };
    const saved = scrollMem6[currentProject];
    const hasExisting = pdfContainer.querySelectorAll('.pdf-page-wrap').length > 0;
    const restoreTop = hasExisting ? prevScroll.top : (saved ? saved.top : 0);
    const restoreLeft = hasExisting ? prevScroll.left : (saved ? saved.left : 0);
    const prevH = hasExisting ? prevScroll.h : (saved ? saved.h : 0);
    const focalAnchor = (opts && opts.focalAnchor)
      ? opts.focalAnchor
      : ((opts && opts.preserveFocal && hasExisting) ? captureFocalAnchor() : null);

    const numPages = currentPdfDoc.numPages;
    const pgEl = document.getElementById('pageCount');
    if (pgEl) pgEl.textContent = `${numPages} pg${numPages > 1 ? 's' : ''}`;
    const zlEl = document.getElementById('zoomLabel');
    if (zlEl) zlEl.textContent = `${Math.round(currentScale * 100)}%`;

    // Cache unscaled page 1 viewport on the PDF document so zoom updates execute synchronously in 1 frame
    let vp1 = currentPdfDoc._lsBaseVp1;
    if (!vp1) {
      const firstPage = await currentPdfDoc.getPage(1);
      if (seq !== crispSeq) return;
      vp1 = firstPage.getViewport({ scale: 1 });
      currentPdfDoc._lsBaseVp1 = vp1;
    }

    const baseW = Math.round(vp1.width * currentScale);
    const baseH = Math.round(vp1.height * currentScale);

    // Clear empty placeholder if present, then reuse #pdfStage in place (zero container wipe!)
    pdfContainer.querySelectorAll('.empty-state').forEach(el => el.remove());
    let stage = document.getElementById('pdfStage') || pdfContainer.querySelector('.pdf-pages-stage');
    if (!stage) {
      stage = document.createElement('div');
      stage.id = 'pdfStage';
      stage.className = 'pdf-pages-stage';
      pdfContainer.appendChild(stage);
    } else {
      stage.id = 'pdfStage';
      stage.classList.add('pdf-pages-stage');
    }

    stage.style.transition = 'none';
    stage.style.transform = '';
    stage.style.transformOrigin = '0 0';

    const existingWraps = [...stage.querySelectorAll('.pdf-page-wrap')];
    for (let i = existingWraps.length - 1; i >= numPages; i--) {
      const w = existingWraps[i];
      if (w._renderTask) {
        try { w._renderTask.cancel(); } catch {}
        w._renderTask = null;
      }
      const cv = w.querySelector('canvas');
      if (cv) { cv.width = 0; cv.height = 0; }
      w.remove();
    }

    const frag = document.createDocumentFragment();
    for (let i = 1; i <= numPages; i++) {
      let wrap = existingWraps[i - 1];
      if (wrap) {
        const wPt = wrap._pageW || vp1.width;
        const hPt = wrap._pageH || vp1.height;
        const newW = Math.round(wPt * currentScale);
        const newH = Math.round(hPt * currentScale);
        wrap.style.width = newW + 'px';
        wrap.style.height = newH + 'px';
        // Stretch existing canvas cleanly in place while offscreen hi-res canvas renders
        const cv = wrap.querySelector('canvas');
        if (cv) {
          cv.style.width = newW + 'px';
          cv.style.height = newH + 'px';
          if (wrap._renderedScale !== currentScale || wrap._renderedDoc !== currentPdfDoc) {
            wrap._state = 'stale';
          }
        } else {
          wrap._state = 'idle';
        }
      } else {
        wrap = createPageWrap(i, baseW, baseH, vp1);
        frag.appendChild(wrap);
      }
    }
    if (frag.childNodes.length) stage.appendChild(frag);

    // Synchronously restore exact focal-point scroll position in the same frame
    if (focalAnchor && applyFocalAnchor(focalAnchor)) {
      // Locked precisely to focal anchor inside target page
    } else if (restoreTop > 0 || restoreLeft > 0) {
      const newH = pdfContainer.scrollHeight;
      const ratio = prevH > 0 ? newH / prevH : 1;
      const targetTop = Math.abs(ratio - 1) > 0.08 ? restoreTop * ratio : restoreTop;
      pdfContainer.scrollTop = Math.min(targetTop, Math.max(0, newH - pdfContainer.clientHeight));
      pdfContainer.scrollLeft = Math.max(0, Math.min(restoreLeft, Math.max(0, pdfContainer.scrollWidth - pdfContainer.clientWidth)));
    }

    // Prioritized offscreen render for visible pages first (strictly visible + 1-2 neighbors for 20+ page PDFs)
    const isLargePdf = numPages >= 20;
    renderVisibleQueue(stage, seq, isLargePdf);

    // Lazily render adjacent/scrolled pages at Ultra-Crisp HiDPI
    const obsMarginPx = isLargePdf ? Math.max(180, Math.min(450, Math.round(baseH * 1.5))) : 900;
    pageObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          renderSingleCrispPage(entry.target, seq);
        }
      }
    }, { root: pdfContainer, rootMargin: `${obsMarginPx}px 0px` });

    stage.querySelectorAll('.pdf-page-wrap').forEach(w => pageObserver.observe(w));

    if (docChanged && typeof window.__lsRefreshPdfThumbsDrawer === 'function') {
      window.__lsRefreshPdfThumbsDrawer();
    }
  };

  // Continuous GPU-only two-finger pinch-to-zoom (0.35x–4.00x, zero layout reflows)
  (function installPdfPinchAndWheelZoom() {
    if (pdfContainer.dataset.lsPinchInstalled) return;
    pdfContainer.dataset.lsPinchInstalled = '1';

    const MIN_SCALE = 0.35;
    const MAX_SCALE = 4.0;
    let pinching = false;
    let startDist = 0;
    let startScale = 1;
    let targetScale = 1;
    let startMidX = 0;
    let startMidY = 0;
    let lastPanDx = 0;
    let lastPanDy = 0;
    let lastLabelPct = -1;
    let pinchAnchor = null;
    let activeStage = null;

    const zoomLabelEl = () => document.getElementById('zoomLabel');
    const getStage = () => document.getElementById('pdfStage') || pdfContainer.querySelector('.pdf-pages-stage');
    const touchDist = (t0, t1) => Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);

    pdfContainer.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 2 || !currentPdfDoc) return;
      const stage = getStage();
      if (!stage) return;
      e.preventDefault();
      if (typeof window.lsSetZoomLocked === 'function') window.lsSetZoomLocked(true);
      pinching = true;
      window.__lsPdfPinching = true;
      activeStage = stage;
      startDist = Math.max(10, touchDist(e.touches[0], e.touches[1]));
      startScale = currentScale;
      targetScale = currentScale;
      lastPanDx = 0;
      lastPanDy = 0;
      lastLabelPct = Math.round(currentScale * 100);
      const rect = pdfContainer.getBoundingClientRect();
      startMidX = ((e.touches[0].clientX + e.touches[1].clientX) * 0.5) - rect.left;
      startMidY = ((e.touches[0].clientY + e.touches[1].clientY) * 0.5) - rect.top;
      const sl = pdfContainer.scrollLeft;
      const st = pdfContainer.scrollTop;
      pinchAnchor = captureFocalAnchor(startMidX, startMidY, 0, 0);
      activeStage.style.transition = 'none';
      activeStage.style.transformOrigin = `${sl + startMidX}px ${st + startMidY}px`;
    }, { passive: false });

    pdfContainer.addEventListener('touchmove', (e) => {
      if (!pinching || e.touches.length !== 2 || !activeStage) return;
      e.preventDefault();
      const curDist = Math.max(10, touchDist(e.touches[0], e.touches[1]));
      const rect = pdfContainer.getBoundingClientRect();
      const curMidX = ((e.touches[0].clientX + e.touches[1].clientX) * 0.5) - rect.left;
      const curMidY = ((e.touches[0].clientY + e.touches[1].clientY) * 0.5) - rect.top;
      lastPanDx = curMidX - startMidX;
      lastPanDy = curMidY - startMidY;
      targetScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, startScale * (curDist / startDist)));
      const vRatio = targetScale / startScale;
      activeStage.style.transform = `translate3d(${lastPanDx}px, ${lastPanDy}px, 0) scale(${vRatio})`;
      const pct = Math.round(targetScale * 100);
      if (pct !== lastLabelPct) {
        lastLabelPct = pct;
        const zl = zoomLabelEl();
        if (zl) zl.textContent = `${pct}%`;
      }
    }, { passive: false });

    const finishPinch = (e) => {
      if (!pinching) return;
      if (e.touches && e.touches.length >= 2) return;
      pinching = false;
      window.__lsPdfPinching = false;
      lastPinchEndTs = Date.now();
      const stage = activeStage;
      const anchor = pinchAnchor;
      const panDx = lastPanDx;
      const panDy = lastPanDy;
      const prevScale = startScale || currentScale || 1;
      const finalScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, targetScale));
      activeStage = null;
      pinchAnchor = null;

      if (Math.abs(finalScale - prevScale) > 0.002) {
        const focalOpts = anchor ? { ...anchor, panDx, panDy } : { fx: startMidX, fy: startMidY };
        window.lsZoomPdfTo(finalScale, focalOpts);
      } else {
        if (stage) {
          stage.style.transform = '';
          stage.style.transformOrigin = '';
          stage.style.transition = '';
        }
        if (Math.abs(panDx) > 0.5 || Math.abs(panDy) > 0.5) {
          pdfContainer.scrollLeft = Math.max(0, pdfContainer.scrollLeft - panDx);
          pdfContainer.scrollTop = Math.max(0, pdfContainer.scrollTop - panDy);
        }
      }
    };
    pdfContainer.addEventListener('touchend', finishPinch, { passive: true });
    pdfContainer.addEventListener('touchcancel', finishPinch, { passive: true });

    // Trackpad pinch / Ctrl+wheel continuous GPU zoom
    let wheelTimer = null;
    let wheelActive = false;
    let wheelStartScale = 1;
    let wheelTargetScale = 1;
    let wheelAnchor = null;
    let wheelPct = -1;

    pdfContainer.addEventListener('wheel', (e) => {
      if (!(e.ctrlKey || e.metaKey) || !currentPdfDoc) return;
      const stage = getStage();
      if (!stage) return;
      e.preventDefault();
      if (!wheelActive) {
        wheelActive = true;
        if (typeof window.lsSetZoomLocked === 'function') window.lsSetZoomLocked(true);
        wheelStartScale = currentScale;
        wheelTargetScale = currentScale;
        wheelPct = Math.round(currentScale * 100);
        const rect = pdfContainer.getBoundingClientRect();
        const fx = e.clientX - rect.left;
        const fy = e.clientY - rect.top;
        wheelAnchor = captureFocalAnchor(fx, fy, 0, 0);
        stage.style.transition = 'none';
        stage.style.transformOrigin = `${pdfContainer.scrollLeft + fx}px ${pdfContainer.scrollTop + fy}px`;
      }
      const factor = Math.exp(-e.deltaY * 0.004);
      wheelTargetScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, wheelTargetScale * factor));
      stage.style.transform = `scale(${wheelTargetScale / wheelStartScale})`;
      const pct = Math.round(wheelTargetScale * 100);
      if (pct !== wheelPct) {
        wheelPct = pct;
        const zl = zoomLabelEl();
        if (zl) zl.textContent = `${pct}%`;
      }

      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => {
        const finalScale = wheelTargetScale;
        const anchor = wheelAnchor;
        wheelActive = false;
        wheelAnchor = null;
        window.lsZoomPdfTo(finalScale, anchor);
      }, 130);
    }, { passive: false });
  })();

  // Upgrade Forward Sync (Code -> PDF) so it works across ANY chapter and renders lazy pages
  window.forwardSyncPdf = async function() {
    if (!currentProject || !currentFile || isBinary(currentFile)) return;
    const mainFile = document.getElementById('mainFileSelect').value || 'main.tex';
    const line = cm.getCursor().line + 1;
    setStatus('Syncing PDF...', 'busy');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/synctex/forward`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mainFile, file: currentFile, line })
      });
      const data = await res.json();
      if (!data.ok) {
        setStatus(data.error || 'Compile once for SyncTeX', '');
        return;
      }
      const wrap = await window.ensurePdfPageRendered(data.page);
      if (!wrap) return;

      const scaleX = wrap.clientWidth / (wrap._pageW || (wrap.clientWidth / currentScale));
      const scaleY = wrap.clientHeight / (wrap._pageH || (wrap.clientHeight / currentScale));
      const targetY = wrap.offsetTop + data.y * scaleY;

      pdfContainer.scrollTo({
        top: Math.max(0, targetY - pdfContainer.clientHeight * 0.35),
        behavior: 'smooth'
      });

      const pulse = document.createElement('div');
      pulse.className = 'synctex-pulse';
      pulse.style.left = Math.max(0, data.x * scaleX - 4) + 'px';
      pulse.style.top = Math.max(0, data.y * scaleY - 3) + 'px';
      pulse.style.width = Math.min(wrap.clientWidth - 8, Math.max(85, data.w * scaleX + 8)) + 'px';
      pulse.style.height = Math.max(16, data.h * scaleY + 6) + 'px';
      wrap.appendChild(pulse);
      setTimeout(() => pulse.remove(), 1950);
      setStatus(`→ Page ${data.page}`, 'ok');
    } catch {
      setStatus('Sync error', 'err');
    }
  };

  const syncPdfBtn = document.getElementById('edSyncPdfBtn');
  if (syncPdfBtn) syncPdfBtn.onclick = () => window.forwardSyncPdf();
})();
