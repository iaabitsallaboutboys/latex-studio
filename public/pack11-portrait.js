(() => {
  const style = document.createElement('style');
  style.id = 'pack11PortraitStyles';
  style.textContent = `
    /* =====================================================================
       PORTRAIT & NARROW-VIEWPORT RESPONSIVE POLISH
       ===================================================================== */

    /* Prevent Status Bar from ever wrapping onto 2 lines or clipping */
    .ed-status {
      flex-wrap: nowrap !important;
      overflow-x: auto !important;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
      gap: 7px !important;
      padding: 0 8px !important;
    }
    .ed-status::-webkit-scrollbar { display: none; }
    .ed-status > * {
      white-space: nowrap !important;
      flex-shrink: 0 !important;
    }

    /* Prevent Floating PDF Pill from ever clipping on narrow panes */
    .pdf-floating-bar {
      max-width: calc(100% - 16px) !important;
      overflow-x: auto !important;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }
    .pdf-floating-bar::-webkit-scrollbar { display: none; }
    .pdf-floating-bar > * { flex-shrink: 0 !important; }

    /* Thumb-friendly 1-tap Code | PDF Switcher (phones & narrow portrait) */
    #mobileViewSwitchBar {
      display: none;
      align-items: center;
      gap: 6px;
      padding: 5px 8px;
      background: var(--panel);
      border-bottom: 1px solid var(--border);
      flex-shrink: 0;
      z-index: 20;
    }
    #mobileViewSwitchBar .mvs-btn {
      flex: 1 1 50%;
      min-height: 36px;
      height: 36px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--panel-2);
      color: var(--muted);
      font-size: 12.5px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 0 12px;
      cursor: pointer;
      transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }
    #mobileViewSwitchBar .mvs-btn.active {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--text);
      box-shadow: inset 0 0 0 1px rgba(var(--accent-rgb), 0.25);
    }
    [data-theme="light"] #mobileViewSwitchBar {
      background: #f8fafc;
      border-bottom-color: rgba(15, 23, 42, 0.1);
    }
    [data-theme="light"] #mobileViewSwitchBar .mvs-btn {
      background: #ffffff;
      border-color: rgba(15, 23, 42, 0.14);
      color: #475569;
    }
    [data-theme="light"] #mobileViewSwitchBar .mvs-btn.active {
      background: rgba(var(--accent-rgb), 0.1);
      border-color: var(--accent);
      color: var(--accent-dark);
    }

    @media (max-width: 700px), (max-width: 960px) and (orientation: portrait) {
      #mobileViewSwitchBar {
        display: flex !important;
      }
    }

    /* Allow Editor Action Bar to scroll cleanly when narrow (popovers live on #editorPane, so they won't clip) */
    @media (max-width: 1050px) {
      .ed-bar, #edActionBar {
        overflow-x: auto !important;
        overflow-y: hidden !important;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
      }
      .ed-bar::-webkit-scrollbar, #edActionBar::-webkit-scrollbar { display: none; }
      .ed-bar > *, #edActionBar > * { flex-shrink: 0 !important; }
    }

    /* Portrait / Narrow Tablet Top Bar & Workspace Refinements */
    @media (max-width: 960px) {
      header {
        overflow-x: auto !important;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
        padding: 0 8px !important;
        gap: 5px !important;
      }
      header::-webkit-scrollbar { display: none; }
      header > * { flex-shrink: 0 !important; }

      header .seg-group select { max-width: 105px !important; font-size: 11.5px !important; }
      #mainFileSelect { max-width: 82px !important; }
      #compileBtn span { display: inline; }
      #fastCompileBtn span,
      #autoCompileBtn span:last-child { display: none !important; }
      #fastCompileBtn,
      #autoCompileBtn { width: 26px !important; padding: 0 !important; justify-content: center; }

      /* Keep status pill compact in portrait */
      #statusPill { padding: 0 7px !important; max-width: 92px !important; }
      #statusText { font-size: 11px !important; }

      /* Hide redundant line count in narrow status bar to keep everything visible */
      #edLineStat { display: none !important; }

      /* Better vertical split proportions in portrait tablets */
      .split-stage.layout-vertical #pdfPane {
        height: 48%;
      }
    }

    /* Phone-width optimizations (360px - 700px) */
    @media (max-width: 700px) {
      aside.files-side:not(.collapsed) {
        position: absolute !important;
        top: 0;
        bottom: 0;
        left: 0;
        z-index: 45 !important;
        max-width: 82vw !important;
        box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45) !important;
      }
      #edActionBar {
        padding-left: 6px !important;
        padding-right: 6px !important;
        gap: 4px !important;
      }
      #edActionBar button,
      #edActionBar .ed-btn,
      #edActionBar .icon-btn {
        height: 28px !important;
        padding: 0 7px !important;
      }
    }

    @media (max-width: 600px) {
      header {
        padding: 0 6px !important;
        gap: 4px !important;
      }
      header .spacer {
        flex: 0 0 2px !important;
        min-width: 2px !important;
      }
      #newProjectBtn span,
      #logsBtn span,
      #downloadPdfBtn span,
      #toggleAiBtn span {
        display: none !important;
      }
      #newProjectBtn,
      #logsBtn,
      #downloadPdfBtn,
      #toggleAiBtn {
        padding: 0 7px !important;
        min-width: 28px !important;
      }
    }

    @media (max-width: 540px) {
      .modal-bg,
      #p29Modal,
      #p29SetupModal {
        padding: 10px !important;
      }
      .modal,
      .gset-modal,
      .cstudio-modal,
      .p29-card,
      .p30-card {
        width: calc(100vw - 20px) !important;
        max-width: calc(100vw - 20px) !important;
        max-height: 88dvh !important;
      }
      .gset-item {
        flex-direction: column !important;
        align-items: stretch !important;
        gap: 8px !important;
      }
      .gset-ctrl {
        justify-content: flex-start !important;
        flex-wrap: wrap !important;
      }
      .gset-foot,
      .cstudio-foot,
      .p29-foot {
        flex-wrap: wrap !important;
        gap: 8px !important;
      }
      .home-topbar {
        padding: 0 12px !important;
        gap: 8px !important;
        overflow-x: auto !important;
        scrollbar-width: none;
      }
      .home-topbar::-webkit-scrollbar { display: none; }
      .home-subbar {
        padding: 12px 12px 10px !important;
        gap: 8px !important;
      }
      .home-controls {
        justify-content: flex-start !important;
        width: 100% !important;
      }
      .home-search {
        flex: 1 1 160px !important;
        width: auto !important;
      }
      .home-body {
        padding: 14px 12px 32px !important;
      }
      #homePendingBanner,
      .home-pending-banner {
        margin: 10px 12px 0 !important;
        padding: 10px 12px !important;
      }
    }

    @media (max-width: 520px) {
      header .brand-stack {
        display: none !important;
      }
      header .seg-group select,
      header .ls-sel-btn {
        max-width: 92px !important;
      }
      #mainFileSelect {
        max-width: 72px !important;
      }
      #edPendingBtn span:last-child,
      #edSaveBtn span,
      #edOutlineBtn span {
        display: none !important;
      }
    }

    @media (max-width: 430px) {
      .tpl-grid,
      .proj-grid {
        grid-template-columns: 1fr !important;
      }
    }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. THUMB-FRIENDLY 1-TAP CODE | PDF SWITCHER
  // =========================================================================
  const splitStage = document.getElementById('splitStage');
  const workspaceEl = document.querySelector('.workspace');
  let switchBar = document.getElementById('mobileViewSwitchBar');

  function clickLayoutMode(mode) {
    const btn = document.querySelector(`#layoutPopover button[data-layout="${mode}"]`);
    if (btn) {
      btn.click();
      return;
    }
    if (splitStage) {
      splitStage.classList.remove('layout-split', 'layout-vertical', 'layout-focus', 'layout-pdf');
      splitStage.classList.add('layout-' + mode);
    }
  }

  function syncMobileSwitcher() {
    if (!switchBar || !splitStage) return;
    const isPdf = splitStage.classList.contains('layout-pdf');
    switchBar.querySelectorAll('.mvs-btn').forEach(b => {
      const target = b.dataset.mobileView;
      b.classList.toggle('active', (target === 'pdf' && isPdf) || (target === 'focus' && !isPdf));
    });
  }

  function mountMobileSwitcher() {
    if (!workspaceEl || !workspaceEl.parentNode || document.getElementById('mobileViewSwitchBar')) return;
    switchBar = document.createElement('div');
    switchBar.id = 'mobileViewSwitchBar';
    switchBar.setAttribute('role', 'tablist');
    switchBar.setAttribute('aria-label', 'Switch between Code and PDF');
    switchBar.innerHTML = `
      <button type="button" class="mvs-btn active" data-mobile-view="focus" role="tab">
        <svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
        <span>Code</span>
      </button>
      <button type="button" class="mvs-btn" data-mobile-view="pdf" role="tab">
        <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <span>PDF</span>
      </button>
    `;
    workspaceEl.parentNode.insertBefore(switchBar, workspaceEl);

    switchBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.mvs-btn[data-mobile-view]');
      if (!btn) return;
      const mode = btn.dataset.mobileView;
      clickLayoutMode(mode);
      syncMobileSwitcher();
      if (mode === 'pdf') {
        setTimeout(() => {
          const fitBtn = document.getElementById('fitWidthBtn');
          if (fitBtn && typeof currentPdfDoc !== 'undefined' && currentPdfDoc) fitBtn.click();
        }, 120);
      } else if (typeof cm !== 'undefined' && cm) {
        setTimeout(() => { try { cm.refresh(); } catch {} }, 60);
      }
    });

    if (splitStage) {
      new MutationObserver(syncMobileSwitcher).observe(splitStage, { attributes: true, attributeFilter: ['class'] });
    }
    syncMobileSwitcher();
  }

  // =========================================================================
  // 2. AUTO-PORTRAIT LAYOUT (Phones -> Code Focus, Tablets -> Vertical Split)
  // =========================================================================
  let autoSwitchedToVertical = false;
  let autoSwitchedToFocus = false;

  function handleOrientationLayout() {
    if (!splitStage) return;
    const isPhone = window.innerWidth <= 700;
    const isPortraitTablet = window.innerWidth > 700 && window.innerWidth <= 960 && window.innerHeight > window.innerWidth;
    const curIsSplit = splitStage.classList.contains('layout-split');
    const curIsVertical = splitStage.classList.contains('layout-vertical');
    const curIsFocus = splitStage.classList.contains('layout-focus');

    if (isPhone && curIsSplit) {
      autoSwitchedToFocus = true;
      autoSwitchedToVertical = false;
      clickLayoutMode('focus');
    } else if (isPortraitTablet && curIsSplit) {
      autoSwitchedToVertical = true;
      autoSwitchedToFocus = false;
      clickLayoutMode('vertical');
      setTimeout(() => {
        const fitBtn = document.getElementById('fitWidthBtn');
        if (fitBtn && typeof currentPdfDoc !== 'undefined' && currentPdfDoc) fitBtn.click();
      }, 120);
    } else if (!isPhone && !isPortraitTablet && ((curIsVertical && autoSwitchedToVertical) || (curIsFocus && autoSwitchedToFocus))) {
      autoSwitchedToVertical = false;
      autoSwitchedToFocus = false;
      clickLayoutMode('split');
    }
    syncMobileSwitcher();
  }

  // If user manually picks a layout, respect it until next rotation
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#layoutPopover button[data-layout]');
    if (!b) return;
    if (b.dataset.layout !== 'vertical') autoSwitchedToVertical = false;
    if (b.dataset.layout !== 'focus') autoSwitchedToFocus = false;
  });

  window.addEventListener('resize', () => {
    clearTimeout(window.__portraitResizeT);
    window.__portraitResizeT = setTimeout(handleOrientationLayout, 140);
  });

  function initPack11() {
    // Re-append stylesheet last so mobile overrides win over later packs
    document.head.appendChild(style);
    mountMobileSwitcher();
    handleOrientationLayout();
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(initPack11, 120);
  } else {
    setTimeout(initPack11, 220);
  }
})();
