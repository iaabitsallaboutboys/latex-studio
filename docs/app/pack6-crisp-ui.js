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
    if (!currentPdfDoc || seq !== crispSeq || wrap._state === 'rendering' || wrap._state === 'done') return;
    wrap._state = 'rendering';
    const pageNum = parseInt(wrap.dataset.page, 10);

    try {
      const page = await currentPdfDoc.getPage(pageNum);
      if (seq !== crispSeq) return;

      const vp1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: currentScale });
      const cssW = Math.round(vp.width);
      const cssH = Math.round(vp.height);

      // HiDPI Supersampling: at least 2.25x (up to 3x) for razor-sharp LaTeX glyphs
      const dpr = window.devicePixelRatio || 1;
      const outputScale = window.__lsSafePdfOutputScale ? window.__lsSafePdfOutputScale(dpr) : Math.min(3.0, Math.max(2.25, dpr * 1.5));

      wrap._pageW = vp1.width;
      wrap._pageH = vp1.height;
      wrap.style.width = cssW + 'px';
      wrap.style.height = cssH + 'px';

      let canvas = wrap.querySelector('canvas');
      if (!canvas) {
        canvas = document.createElement('canvas');
        wrap.appendChild(canvas);
      }
      canvas.width = Math.round(cssW * outputScale);
      canvas.height = Math.round(cssH * outputScale);
      canvas.style.width = cssW + 'px';
      canvas.style.height = cssH + 'px';

      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const renderTask = page.render({
        canvasContext: ctx,
        viewport: vp,
        transform: [outputScale, 0, 0, outputScale, 0, 0],
        intent: 'display'
      });
      await renderTask.promise;
      if (seq !== crispSeq) return;

      const ph = wrap.querySelector('.pdf-page-placeholder');
      if (ph) ph.style.display = 'none';
      wrap._state = 'done';
    } catch {
      wrap._state = 'idle';
    }
  }

  function evictFarPages() {
    if (!currentPdfDoc || currentPdfDoc.numPages <= (window.__lsIsIOS ? 6 : 25)) return;
    const viewTop = pdfContainer.scrollTop;
    const viewBot = viewTop + pdfContainer.clientHeight;
    pdfContainer.querySelectorAll('.pdf-page-wrap').forEach(wrap => {
      if (wrap._state !== 'done') return;
      const top = wrap.offsetTop;
      const bot = top + wrap.offsetHeight;
      const _evictMargin = window.__lsIsIOS ? 1800 : 3600;
      if (bot < viewTop - _evictMargin || top > viewBot + _evictMargin) {
        const cv = wrap.querySelector('canvas');
        if (cv) { cv.width = 0; cv.height = 0; cv.remove(); }
        const ph = wrap.querySelector('.pdf-page-placeholder');
        if (ph) ph.style.display = 'flex';
        wrap._state = 'idle';
      }
    });
  }
  let evictTimer = null;
  pdfContainer.addEventListener('scroll', () => {
    clearTimeout(evictTimer);
    evictTimer = setTimeout(evictFarPages, 400);
  });

  window.__lsResetPdfRenderer = function __lsResetPdfRenderer() {
    crispSeq++;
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

  let pendingPinchScroll = null;
  let lastPinchEndTs = 0;
  window.__lsPdfPinching = false;

  window.drawPdfPages = async function() {
    if (!currentPdfDoc) return;
    const seq = ++crispSeq;
    textContentCache.clear();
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
    const focalOverride = pendingPinchScroll;
    pendingPinchScroll = null;

    const numPages = currentPdfDoc.numPages;
    document.getElementById('pageCount').textContent = `${numPages} pg${numPages > 1 ? 's' : ''}`;
    document.getElementById('zoomLabel').textContent = `${Math.round(currentScale * 100)}%`;

    // Measure page 1 immediately for instant layout scaffolding
    const firstPage = await currentPdfDoc.getPage(1);
    if (seq !== crispSeq) return;
    const vp1 = firstPage.getViewport({ scale: 1 });
    const vpScaled = firstPage.getViewport({ scale: currentScale });
    const baseW = Math.round(vpScaled.width);
    const baseH = Math.round(vpScaled.height);

    const stage = document.createElement('div');
    stage.className = 'pdf-pages-stage';
    stage.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:14px;min-width:100%;transform-origin:0 0;will-change:transform;';

    const frag = document.createDocumentFragment();
    for (let i = 1; i <= numPages; i++) {
      const wrap = document.createElement('div');
      wrap.className = 'pdf-page-wrap';
      wrap.dataset.page = String(i);
      wrap._state = 'idle';
      wrap._pageW = vp1.width;
      wrap._pageH = vp1.height;
      wrap.style.width = baseW + 'px';
      wrap.style.height = baseH + 'px';
      wrap.title = 'Double-tap/click (or turn on Sync Tap) to jump to LaTeX source';

      const ph = document.createElement('div');
      ph.className = 'pdf-page-placeholder';
      ph.textContent = `Page ${i}`;
      wrap.appendChild(ph);

      // Single click (when Sync Tap ON or Ctrl/Alt held)
      wrap.addEventListener('click', (e) => {
        if (window.__lsPdfPinching || (Date.now() - lastPinchEndTs < 260)) return;
        if (syncTapMode || e.ctrlKey || e.metaKey || e.altKey) {
          e.preventDefault();
          runSmartInverseSync(wrap, i, e.clientX, e.clientY);
        }
      });

      // Double-click (desktop / mouse / S Pen)
      wrap.addEventListener('dblclick', (e) => {
        if (syncTapMode || window.__lsPdfPinching || (Date.now() - lastPinchEndTs < 260)) return;
        e.preventDefault();
        runSmartInverseSync(wrap, i, e.clientX, e.clientY);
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
          runSmartInverseSync(wrap, i, t.clientX, t.clientY);
        } else {
          lastTap = now; lx = t.clientX; ly = t.clientY;
        }
      }, { passive: false });

      frag.appendChild(wrap);
    }

    if (seq !== crispSeq) return;
    stage.appendChild(frag);
    pdfContainer.innerHTML = '';
    pdfContainer.appendChild(stage);

    // Restore focal scroll (from pinch/wheel) or previous scroll position
    if (focalOverride) {
      pdfContainer.scrollLeft = Math.max(0, Math.min(focalOverride.left, Math.max(0, pdfContainer.scrollWidth - pdfContainer.clientWidth)));
      pdfContainer.scrollTop = Math.max(0, Math.min(focalOverride.top, Math.max(0, pdfContainer.scrollHeight - pdfContainer.clientHeight)));
    } else if (restoreTop > 0) {
      const newH = pdfContainer.scrollHeight;
      const ratio = prevH > 0 ? newH / prevH : 1;
      const targetTop = Math.abs(ratio - 1) > 0.08 ? restoreTop * ratio : restoreTop;
      pdfContainer.scrollTop = Math.min(targetTop, Math.max(0, newH - pdfContainer.clientHeight));
      pdfContainer.scrollLeft = restoreLeft;
    }

    // Lazily render visible + adjacent pages at Ultra-Crisp HiDPI
    pageObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          renderSingleCrispPage(entry.target, seq);
        }
      }
    }, { root: pdfContainer, rootMargin: '900px 0px' });

    pdfContainer.querySelectorAll('.pdf-page-wrap').forEach(w => pageObserver.observe(w));
  };

  // Continuous two-finger pinch-to-zoom (0.35x–4.00x, zero snapping)
  (function installPdfPinchAndWheelZoom() {
    if (pdfContainer.dataset.lsPinchInstalled) return;
    pdfContainer.dataset.lsPinchInstalled = '1';

    const MIN_SCALE = 0.35;
    const MAX_SCALE = 4.0;
    let pinching = false;
    let startDist = 0;
    let startScale = 1;
    let targetScale = 1;
    let midX = 0;
    let midY = 0;
    let startScrollLeft = 0;
    let startScrollTop = 0;
    let activeStage = null;

    const zoomLabelEl = () => document.getElementById('zoomLabel');
    const getStage = () => pdfContainer.querySelector('.pdf-pages-stage');
    const touchDist = (t0, t1) => Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);

    pdfContainer.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 2 || !currentPdfDoc) return;
      const stage = getStage();
      if (!stage) return;
      pinching = true;
      window.__lsPdfPinching = true;
      activeStage = stage;
      startDist = Math.max(10, touchDist(e.touches[0], e.touches[1]));
      startScale = currentScale;
      targetScale = currentScale;
      const rect = pdfContainer.getBoundingClientRect();
      midX = ((e.touches[0].clientX + e.touches[1].clientX) * 0.5) - rect.left;
      midY = ((e.touches[0].clientY + e.touches[1].clientY) * 0.5) - rect.top;
      startScrollLeft = pdfContainer.scrollLeft;
      startScrollTop = pdfContainer.scrollTop;
      activeStage.style.transition = 'none';
      activeStage.style.transformOrigin = `${startScrollLeft + midX}px ${startScrollTop + midY}px`;
    }, { passive: false });

    pdfContainer.addEventListener('touchmove', (e) => {
      if (!pinching || e.touches.length !== 2 || !activeStage) return;
      e.preventDefault();
      const curDist = Math.max(10, touchDist(e.touches[0], e.touches[1]));
      targetScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, startScale * (curDist / startDist)));
      const vRatio = targetScale / startScale;
      activeStage.style.transform = `scale(${vRatio})`;
      const zl = zoomLabelEl();
      if (zl) zl.textContent = `${Math.round(targetScale * 100)}%`;
    }, { passive: false });

    const finishPinch = (e) => {
      if (!pinching) return;
      if (e.touches && e.touches.length >= 2) return;
      pinching = false;
      window.__lsPdfPinching = false;
      lastPinchEndTs = Date.now();
      const stage = activeStage;
      activeStage = null;
      if (stage) {
        stage.style.transform = '';
        stage.style.transformOrigin = '';
        stage.style.transition = '';
      }
      const prevScale = startScale || currentScale || 1;
      const finalScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, targetScale));
      if (Math.abs(finalScale - prevScale) > 0.004) {
        const ratio = finalScale / prevScale;
        currentScale = finalScale;
        pendingPinchScroll = {
          left: Math.max(0, (startScrollLeft + midX) * ratio - midX),
          top: Math.max(0, (startScrollTop + midY) * ratio - midY)
        };
        window.drawPdfPages();
      }
    };
    pdfContainer.addEventListener('touchend', finishPinch, { passive: true });
    pdfContainer.addEventListener('touchcancel', finishPinch, { passive: true });

    // Trackpad pinch / Ctrl+wheel continuous zoom
    let wheelTimer = null;
    let wheelActive = false;
    let wheelStartScale = 1;
    let wheelTargetScale = 1;
    let wheelFx = 0;
    let wheelFy = 0;
    let wheelSL = 0;
    let wheelST = 0;

    pdfContainer.addEventListener('wheel', (e) => {
      if (!(e.ctrlKey || e.metaKey) || !currentPdfDoc) return;
      const stage = getStage();
      if (!stage) return;
      e.preventDefault();
      if (!wheelActive) {
        wheelActive = true;
        wheelStartScale = currentScale;
        wheelTargetScale = currentScale;
        const rect = pdfContainer.getBoundingClientRect();
        wheelFx = e.clientX - rect.left;
        wheelFy = e.clientY - rect.top;
        wheelSL = pdfContainer.scrollLeft;
        wheelST = pdfContainer.scrollTop;
        stage.style.transition = 'none';
        stage.style.transformOrigin = `${wheelSL + wheelFx}px ${wheelST + wheelFy}px`;
      }
      const factor = Math.exp(-e.deltaY * 0.004);
      wheelTargetScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, wheelTargetScale * factor));
      stage.style.transform = `scale(${wheelTargetScale / wheelStartScale})`;
      const zl = zoomLabelEl();
      if (zl) zl.textContent = `${Math.round(wheelTargetScale * 100)}%`;

      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => {
        const curStage = getStage();
        if (curStage) {
          curStage.style.transform = '';
          curStage.style.transformOrigin = '';
          curStage.style.transition = '';
        }
        const ratio = wheelTargetScale / wheelStartScale;
        currentScale = wheelTargetScale;
        pendingPinchScroll = {
          left: Math.max(0, (wheelSL + wheelFx) * ratio - wheelFx),
          top: Math.max(0, (wheelST + wheelFy) * ratio - wheelFy)
        };
        wheelActive = false;
        window.drawPdfPages();
      }, 140);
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
