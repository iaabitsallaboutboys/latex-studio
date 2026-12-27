(() => {
  const MOBILE_BP = 767;
  const TABLET_BP = 1023;

  const style = document.createElement('style');
  style.id = 'pack11PortraitStyles';
  style.textContent = `
    /* =====================================================================
       PACK 11: DEEP RESPONSIVE UI/UX (PHONE, TABLET, DESKTOP — BOTH ORIENTATIONS)
       ===================================================================== */

    /* Global: Never horizontally scroll the top header */
    header {
      overflow: visible !important;
      overflow-x: visible !important;
    }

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

    /* =====================================================================
       1. SLEEK SLIM CODE | PDF SEGMENTED SWITCHER (PHONES < 768px)
       ===================================================================== */
    #mobileViewSwitchBar {
      display: none;
      align-items: center;
      justify-content: center;
      padding: 4px max(10px, var(--ls-safe-left, env(safe-area-inset-left, 0px))) 4px max(10px, var(--ls-safe-right, env(safe-area-inset-right, 0px)));
      background: var(--panel);
      border-bottom: 1px solid var(--border);
      flex-shrink: 0;
      z-index: 20;
    }
    #mobileViewSwitchBar .mvs-seg {
      display: grid;
      grid-template-columns: 1fr 1fr;
      align-items: center;
      width: 100%;
      max-width: 300px;
      height: 34px;
      padding: 3px;
      gap: 3px;
      border-radius: 999px;
      background: var(--panel-2);
      border: 1px solid var(--border);
    }
    #mobileViewSwitchBar .mvs-btn {
      height: 26px;
      min-height: 26px;
      width: 100%;
      border-radius: 999px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--muted);
      font-size: 12px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      padding: 0 10px;
      cursor: pointer;
      transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
    }
    #mobileViewSwitchBar .mvs-btn.active {
      background: var(--panel);
      border-color: rgba(var(--accent-rgb), 0.45);
      color: var(--text);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
    }
    [data-theme="light"] #mobileViewSwitchBar {
      background: #f8fafc;
      border-bottom-color: rgba(15, 23, 42, 0.1);
    }
    [data-theme="light"] #mobileViewSwitchBar .mvs-seg {
      background: #e8edf5;
      border-color: rgba(15, 23, 42, 0.1);
    }
    [data-theme="light"] #mobileViewSwitchBar .mvs-btn {
      color: #475569;
    }
    [data-theme="light"] #mobileViewSwitchBar .mvs-btn.active {
      background: #ffffff;
      border-color: rgba(var(--accent-rgb), 0.3);
      color: var(--accent-dark);
      box-shadow: 0 1px 4px rgba(15, 23, 42, 0.12);
    }

    /* =====================================================================
       2. MOBILE OVERFLOW BUTTON & FROSTED POPOVER MENU
       ===================================================================== */
    #mobileOverflowBtn {
      display: none;
      width: 34px;
      height: 34px;
      padding: 0;
      border-radius: 9px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--muted);
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
    }
    #mobileOverflowBtn:hover,
    #mobileOverflowBtn[aria-expanded="true"] {
      background: var(--panel-2);
      border-color: var(--border-strong);
      color: var(--text);
    }

    #mobileOverflowMenu {
      position: fixed;
      z-index: 240;
      width: 268px;
      max-width: calc(100vw - 16px);
      max-height: calc(100dvh - 70px - var(--ls-safe-top, env(safe-area-inset-top, 0px)) - var(--ls-safe-bottom, env(safe-area-inset-bottom, 0px)));
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
      padding: 6px;
      border-radius: 14px;
      background: var(--chic-menu-bg, rgba(18, 22, 34, 0.94));
      border: 1px solid var(--chic-menu-border, rgba(255, 255, 255, 0.14));
      box-shadow: var(--chic-menu-shadow, 0 22px 52px rgba(0, 0, 0, 0.56));
      backdrop-filter: blur(20px) saturate(160%);
      -webkit-backdrop-filter: blur(20px) saturate(160%);
      display: none;
      flex-direction: column;
      gap: 2px;
      color: var(--text);
    }
    #mobileOverflowMenu.open {
      display: flex;
    }
    [data-theme="light"] #mobileOverflowMenu {
      background: var(--chic-menu-bg, rgba(255, 255, 255, 0.96));
      border-color: var(--chic-menu-border, rgba(15, 23, 42, 0.12));
      box-shadow: var(--chic-menu-shadow, 0 18px 44px rgba(15, 23, 42, 0.16));
    }
    .mof-hdr {
      padding: 5px 10px 3px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--faint, var(--muted));
    }
    .mof-div {
      height: 1px;
      background: var(--border);
      margin: 4px 8px;
    }
    .mof-item {
      width: 100%;
      min-height: 36px;
      height: auto;
      padding: 7px 10px;
      border: none;
      border-radius: 9px;
      background: transparent;
      color: var(--text);
      font-size: 12.8px;
      font-weight: 500;
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 10px;
      text-align: left;
      cursor: pointer;
    }
    .mof-item:hover {
      background: var(--chic-hover-bg, var(--accent-soft));
    }
    .mof-item .ic {
      color: var(--muted);
      flex-shrink: 0;
    }
    .mof-item .mof-lbl {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .mof-item .mof-val {
      font-size: 11px;
      font-weight: 600;
      color: var(--muted);
      max-width: 96px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .mof-select-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 5px 10px;
      border-radius: 9px;
    }
    .mof-select-row .ic {
      color: var(--muted);
      flex-shrink: 0;
    }
    .mof-select-row label {
      font-size: 12.2px;
      font-weight: 500;
      color: var(--text);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .mof-select-row select {
      flex: 1 1 auto;
      min-width: 0;
      height: 30px;
      padding: 0 8px;
      font-size: 12px;
      border-radius: 7px;
      background: var(--panel-2);
      border: 1px solid var(--border-strong);
      color: var(--text);
    }

    /* Sidebar Drawer Backdrop for Phone & Tablet */
    .ls-side-backdrop {
      display: none;
      position: absolute;
      inset: 0;
      z-index: 42;
      background: rgba(8, 10, 18, 0.45);
      backdrop-filter: blur(2px);
      -webkit-backdrop-filter: blur(2px);
    }
    .ls-side-backdrop.show {
      display: block;
    }

    /* Allow Editor Action Bar to scroll cleanly when narrow */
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

    /* =====================================================================
       3. PHONE (< 768px): ZERO-SCROLL SINGLE-ROW HEADER & SINGLE-PANE VIEW
       ===================================================================== */
    @media (max-width: 767px) {
      :root {
        --ls-header-h: 52px;
      }
      header {
        gap: 6px !important;
        padding-left: max(8px, var(--ls-safe-left, env(safe-area-inset-left, 0px))) !important;
        padding-right: max(8px, var(--ls-safe-right, env(safe-area-inset-right, 0px))) !important;
      }
      header > .spacer {
        display: none !important;
      }
      header .brand-wrap {
        order: 1;
        width: 36px;
        height: 36px;
        padding: 0 !important;
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      header .brand-stack {
        display: none !important;
      }
      #toggleSideBtn {
        order: 2;
        width: 36px !important;
        height: 36px !important;
        flex-shrink: 0;
      }
      /* Hide project selector seg-group (project dropdown + new project btn) */
      header > .seg-group.p11-proj-group,
      header > .seg-group:has(#projectSelect) {
        display: none !important;
      }
      /* Compile seg-group: keep only Compile (+ Cancel when busy) */
      header > .seg-group.p11-compile-group,
      header > .seg-group:has(#compileBtn) {
        order: 3;
        padding: 2px !important;
        gap: 2px !important;
        flex-shrink: 0;
      }
      header > .seg-group #mainFileSelect,
      header > .seg-group #mainFileSelect + .ls-sel-btn,
      header > .seg-group .seg-sep,
      #turboModeBtn,
      #autoCompileBtn,
      #fastCompileBtn {
        display: none !important;
      }
      #compileBtn {
        height: 34px !important;
        padding: 0 12px !important;
        font-size: 12.5px !important;
      }
      #compileBtn span {
        display: inline !important;
      }
      #cancelCompileBtn {
        height: 34px !important;
        width: 34px !important;
        padding: 0 !important;
      }
      #statusPill {
        order: 4;
        flex: 1 1 auto !important;
        min-width: 58px !important;
        width: auto !important;
        max-width: 132px !important;
        height: 34px !important;
        padding: 0 9px !important;
      }
      #statusText {
        font-size: 11.5px !important;
      }
      #statusPill .ls-sp-caret {
        display: none !important;
      }
      #lsNetPill {
        display: none !important;
      }
      header .toolbar-right {
        order: 6;
        margin-left: auto !important;
        gap: 0 !important;
        flex-shrink: 0;
      }
      header .toolbar-right > :not(#mobileOverflowBtn) {
        display: none !important;
      }
      #mobileOverflowBtn {
        display: inline-flex !important;
        width: 36px !important;
        height: 36px !important;
      }

      /* CRITICAL BUG FIX: Enforce 100% single-pane Code | PDF mode on phones */
      #mobileViewSwitchBar {
        display: flex !important;
      }
      #splitStage {
        flex-direction: row !important;
      }
      #splitStage #resizer {
        display: none !important;
      }
      #splitStage:not(.layout-pdf) #pdfPane {
        display: none !important;
      }
      #splitStage:not(.layout-pdf) #editorPane {
        display: flex !important;
        flex: 1 1 100% !important;
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        margin: 0 !important;
        border-radius: 0 !important;
        border-left: 0 !important;
        border-right: 0 !important;
      }
      #splitStage.layout-pdf #editorPane {
        display: none !important;
      }
      #splitStage.layout-pdf #pdfPane {
        display: flex !important;
        flex: 1 1 100% !important;
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        height: 100% !important;
        margin: 0 !important;
        border-radius: 0 !important;
        border-left: 0 !important;
        border-right: 0 !important;
      }

      /* Compact editor action bar & status bar on phone */
      #edLineStat { display: none !important; }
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
      #edPendingBtn span:last-child,
      #edSaveBtn span,
      #edOutlineBtn span {
        display: none !important;
      }
    }

    /* =====================================================================
       4. TABLET PORTRAIT & MEDIUM VIEWPORTS (768px - 1023px)
       ===================================================================== */
    @media (min-width: 768px) and (max-width: 1023px) {
      header {
        gap: 4px !important;
        padding-left: max(8px, var(--ls-safe-left, env(safe-area-inset-left, 0px))) !important;
        padding-right: max(8px, var(--ls-safe-right, env(safe-area-inset-right, 0px))) !important;
      }
      header .brand-stack {
        display: none !important;
      }
      header .seg-group select,
      header .seg-group .ls-sel-btn {
        max-width: 92px !important;
        font-size: 11.5px !important;
      }
      #mainFileSelect,
      #mainFileSelect + .ls-sel-btn {
        max-width: 72px !important;
      }
      #newProjectBtn,
      #autoCompileBtn,
      #fastCompileBtn,
      #lsNetPill,
      #logsBtn,
      #unifiedExportBtn,
      #wifiShareBtn,
      #themeToggleBtn,
      .toolbar-right .erg-sep {
        display: none !important;
      }
      header > .seg-group.p11-proj-group .seg-sep,
      header > .seg-group:has(#projectSelect) .seg-sep {
        display: none !important;
      }
      #turboModeBtn {
        padding: 0 6px !important;
        font-size: 11px !important;
      }
      #statusPill {
        width: 78px !important;
        min-width: 72px !important;
        max-width: 86px !important;
        flex: 0 0 auto !important;
      }
      #lsViewSwitcher {
        height: 28px !important;
        padding: 2px !important;
      }
      #lsViewSwitcher .ls-vs-btn {
        height: 22px !important;
        min-height: 22px !important;
        padding: 0 6px !important;
        font-size: 11px !important;
      }
      #lsViewSwitcher .ls-vs-more {
        width: 18px !important;
        height: 22px !important;
        min-height: 22px !important;
      }
      #toggleAiBtn {
        padding: 0 7px !important;
        font-size: 11.5px !important;
      }
      #mobileOverflowBtn {
        display: inline-flex !important;
        width: 34px !important;
        height: 34px !important;
      }
      #mobileViewSwitchBar {
        display: none !important;
      }
      #editorPane {
        min-width: 240px;
      }
      #pdfPane {
        min-width: 240px;
      }
    }
    @media (min-width: 768px) and (max-width: 959px) {
      #turboModeBtn {
        display: none !important;
      }
    }

    @media (min-width: 768px) and (max-width: 1023px) and (pointer: coarse) {
      header button,
      header .ls-sel-btn {
        height: 34px !important;
      }
      #compileBtn {
        height: 32px !important;
      }
    }

    /* Overlay Sidebar Drawer for Phone & Tablet (< 1024px) */
    @media (max-width: 1023px) {
      aside.files-side:not(.collapsed) {
        position: absolute !important;
        top: 0;
        bottom: 0;
        left: 0;
        z-index: 45 !important;
        max-width: min(280px, 82vw) !important;
        box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45) !important;
        padding-left: var(--ls-safe-left, 0px);
        padding-bottom: var(--ls-safe-bottom, 0px);
      }
    }

    /* Touch-friendly resizer on tablets & coarse pointers */
    @media (min-width: 768px) and (max-width: 1180px), (pointer: coarse) and (min-width: 768px) {
      #resizer, .resizer {
        width: 14px !important;
        margin: 0 -4px !important;
      }
    }

    /* =====================================================================
       5. DESKTOP (>= 1024px): ALL CONTROLS DIRECTLY VISIBLE, ZERO MOBILE LEAK
       ===================================================================== */
    @media (min-width: 1024px) {
      #mobileOverflowBtn {
        display: none !important;
      }
      #mobileViewSwitchBar {
        display: none !important;
      }
      .ls-side-backdrop {
        display: none !important;
      }
    }
    @media (min-width: 1024px) and (max-width: 1199px) {
      header {
        gap: 4px !important;
      }
      header .seg-group select,
      header .seg-group .ls-sel-btn {
        max-width: 104px !important;
      }
      #mainFileSelect,
      #mainFileSelect + .ls-sel-btn {
        max-width: 80px !important;
      }
      #statusPill {
        width: 112px !important;
        min-width: 96px !important;
        max-width: 118px !important;
      }
      #lsNetPill .ls-net-lbl {
        display: none !important;
      }
      #lsNetPill {
        width: 28px !important;
        padding: 0 !important;
        justify-content: center !important;
      }
    }

    /* =====================================================================
       6. SHORT LANDSCAPE HEIGHT (PHONE LANDSCAPE max-height: 500px)
       ===================================================================== */
    @media (max-height: 500px) {
      :root {
        --ls-header-h: 40px;
      }
      header button,
      header .ls-sel-btn {
        height: 30px !important;
      }
      #compileBtn {
        height: 30px !important;
      }
      #statusPill {
        height: 28px !important;
      }
      #mobileViewSwitchBar {
        padding-top: 2px;
        padding-bottom: 2px;
      }
      #mobileViewSwitchBar .mvs-seg {
        height: 30px;
      }
      #mobileViewSwitchBar .mvs-btn {
        height: 22px;
        min-height: 22px;
        font-size: 11.5px;
      }
      #edActionBar, .ed-bar {
        height: 30px !important;
      }
      #edTabsStrip, .ed-tabs-strip {
        height: 28px !important;
      }
      #edStatusBar, .ed-status {
        display: none !important;
      }
      #editorPane, .editor-pane,
      #pdfPane, .pdf-pane {
        margin: 2px !important;
        border-radius: 6px !important;
      }
      .pdf-floating-bar {
        bottom: 6px !important;
        padding: 3px 6px !important;
      }
    }

    /* Narrow Modals & Home Screen Refinements */
    @media (max-width: 540px) {
      .modal-bg,
      #p29Modal,
      #p29SetupModal {
        padding: max(10px, var(--ls-safe-top, env(safe-area-inset-top, 0px))) max(10px, var(--ls-safe-right, env(safe-area-inset-right, 0px))) max(10px, var(--ls-safe-bottom, env(safe-area-inset-bottom, 0px))) max(10px, var(--ls-safe-left, env(safe-area-inset-left, 0px))) !important;
      }
      .modal,
      .gset-modal,
      .cstudio-modal,
      .p29-card,
      .p30-card {
        width: calc(100vw - 20px) !important;
        max-width: calc(100vw - 20px) !important;
        max-height: calc(100dvh - max(20px, var(--ls-safe-top, 0px)) - max(20px, var(--ls-safe-bottom, 0px))) !important;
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

    @media (max-width: 430px) {
      .tpl-grid,
      .proj-grid {
        grid-template-columns: 1fr !important;
      }
    }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. STATE & HELPERS
  // =========================================================================
  const LAYOUT_KEY = 'latex_layout_mode_v1';
  const splitStage = document.getElementById('splitStage');
  const workspaceEl = document.querySelector('.workspace');
  let switchBar = document.getElementById('mobileViewSwitchBar');
  let overflowBtn = null;
  let overflowMenu = null;
  let sideBackdrop = null;

  let lastMobileView = 'focus'; // 'focus' | 'pdf'
  let savedWideLayout = localStorage.getItem(LAYOUT_KEY) || 'split';
  let wasPhoneViewport = window.innerWidth <= MOBILE_BP;

  function isElVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
  }

  function applyLayoutMode(mode, persist = false) {
    if (typeof window.__lsApplyLayoutMode === 'function') {
      window.__lsApplyLayoutMode(mode, persist);
      return;
    }
    const btn = document.querySelector(`#layoutPopover button[data-layout="${mode}"]`);
    if (btn && persist) {
      btn.click();
      return;
    }
    if (splitStage) {
      splitStage.classList.remove('layout-split', 'layout-vertical', 'layout-focus', 'layout-pdf');
      splitStage.classList.add('layout-' + mode);
    }
  }

  function fitPdfSafely() {
    setTimeout(() => {
      const fitBtn = document.getElementById('fitWidthBtn');
      if (fitBtn && typeof currentPdfDoc !== 'undefined' && currentPdfDoc) fitBtn.click();
    }, 120);
  }

  function refreshEditorSafely() {
    if (typeof cm !== 'undefined' && cm) {
      setTimeout(() => { try { cm.refresh(); } catch {} }, 60);
    }
  }

  // =========================================================================
  // 2. SLEEK SLIM CODE | PDF SEGMENTED SWITCHER
  // =========================================================================
  function syncMobileSwitcher() {
    if (!switchBar || !splitStage) return;
    const isPdf = splitStage.classList.contains('layout-pdf');
    switchBar.querySelectorAll('.mvs-btn').forEach(b => {
      const active = (b.dataset.mobileView === 'pdf' && isPdf) || (b.dataset.mobileView === 'focus' && !isPdf);
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function mountMobileSwitcher() {
    if (!workspaceEl || !workspaceEl.parentNode || document.getElementById('mobileViewSwitchBar')) return;
    switchBar = document.createElement('div');
    switchBar.id = 'mobileViewSwitchBar';
    switchBar.innerHTML = `
      <div class="mvs-seg" role="tablist" aria-label="Switch between Code and PDF">
        <button type="button" class="mvs-btn active" data-mobile-view="focus" role="tab" aria-selected="true">
          <svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
          <span>Code</span>
        </button>
        <button type="button" class="mvs-btn" data-mobile-view="pdf" role="tab" aria-selected="false">
          <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          <span>PDF</span>
        </button>
      </div>
    `;
    workspaceEl.parentNode.insertBefore(switchBar, workspaceEl);

    switchBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.mvs-btn[data-mobile-view]');
      if (!btn) return;
      const mode = btn.dataset.mobileView;
      lastMobileView = mode;
      applyLayoutMode(mode, false);
      syncMobileSwitcher();
      if (mode === 'pdf') fitPdfSafely();
      else refreshEditorSafely();
    });

    if (splitStage) {
      new MutationObserver(syncMobileSwitcher).observe(splitStage, { attributes: true, attributeFilter: ['class'] });
    }
    syncMobileSwitcher();
  }

  // =========================================================================
  // 3. MOBILE / TABLET OVERFLOW (⋯) POPOVER MENU
  // =========================================================================
  function closeOverflowMenu() {
    if (!overflowMenu) return;
    overflowMenu.classList.remove('open');
    if (overflowBtn) overflowBtn.setAttribute('aria-expanded', 'false');
  }

  function positionPopoverNearHeader(popEl) {
    if (!popEl) return;
    const hdr = document.querySelector('header');
    const top = hdr ? Math.round(hdr.getBoundingClientRect().bottom + 6) : 56;
    popEl.style.top = top + 'px';
    const pw = popEl.offsetWidth || 280;
    const left = Math.max(8, window.innerWidth - pw - 10);
    popEl.style.left = left + 'px';
    popEl.style.right = 'auto';
  }

  function openAnchoredOrFallback(btnEl, popId) {
    if (!btnEl) return;
    const wasVisible = isElVisible(btnEl);
    btnEl.click();
    if (!wasVisible && popId) {
      setTimeout(() => {
        const pop = document.getElementById(popId);
        if (pop && pop.classList.contains('open')) positionPopoverNearHeader(pop);
      }, 20);
    }
  }

  function svgIc(inner) {
    return `<svg class="ic ic-sm" viewBox="0 0 24 24">${inner}</svg>`;
  }

  function buildOverflowMenu() {
    if (!overflowMenu) return;
    const isPhone = window.innerWidth <= MOBILE_BP;
    const isGuest = Boolean(document.getElementById('guestScopePill'));
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';

    const mainFileSel = document.getElementById('mainFileSelect');
    const mainFileOptions = mainFileSel ? [...mainFileSel.options] : [];
    const curMainFile = mainFileSel ? mainFileSel.value : '';

    const turboBtn = document.getElementById('turboModeBtn');
    const turboLabel = turboBtn ? (turboBtn.textContent || '').trim().replace(/\s+/g, ' ') : 'Smart';
    const autoBtn = document.getElementById('autoCompileBtn');
    const autoOn = autoBtn ? (autoBtn.classList.contains('active') || autoBtn.getAttribute('aria-pressed') === 'true') : false;
    const netPill = document.getElementById('lsNetPill');
    const netOnline = netPill ? !netPill.classList.contains('offline') : navigator.onLine;
    const shareBtn = document.getElementById('wifiShareBtn');

    overflowMenu.innerHTML = '';

    const addHdr = (text) => {
      const h = document.createElement('div');
      h.className = 'mof-hdr';
      h.textContent = text;
      overflowMenu.appendChild(h);
    };
    const addDiv = () => {
      const d = document.createElement('div');
      d.className = 'mof-div';
      overflowMenu.appendChild(d);
    };
    const addItem = (iconPath, label, valueText, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mof-item';
      b.setAttribute('role', 'menuitem');
      b.innerHTML = `${svgIc(iconPath)}<span class="mof-lbl"></span>${valueText ? '<span class="mof-val"></span>' : ''}`;
      b.querySelector('.mof-lbl').textContent = label;
      if (valueText) b.querySelector('.mof-val').textContent = valueText;
      b.onclick = () => {
        closeOverflowMenu();
        onClick();
      };
      overflowMenu.appendChild(b);
    };

    // Workspace section
    addHdr('Workspace');
    if (isPhone && mainFileSel && mainFileOptions.length > 0) {
      const row = document.createElement('div');
      row.className = 'mof-select-row';
      row.innerHTML = `${svgIc('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>')}<label for="mofMainFileSel">Main</label>`;
      const sel = document.createElement('select');
      sel.id = 'mofMainFileSel';
      for (const opt of mainFileOptions) {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.textContent;
        if (opt.value === curMainFile) o.selected = true;
        sel.appendChild(o);
      }
      sel.onchange = () => {
        mainFileSel.value = sel.value;
        mainFileSel.dispatchEvent(new Event('change', { bubbles: true }));
        closeOverflowMenu();
      };
      row.appendChild(sel);
      overflowMenu.appendChild(row);
    }
    if (document.getElementById('newProjectBtn')) {
      addItem('<path d="M12 5v14M5 12h14"/>', 'New Project', '', () => {
        document.getElementById('newProjectBtn')?.click();
      });
    }
    if (turboBtn) {
      addItem('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>', 'Compile Mode', turboLabel || 'Smart', () => {
        openAnchoredOrFallback(turboBtn, 'turboPop');
      });
    }
    if (autoBtn) {
      addItem('<path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>', 'Auto-Compile', autoOn ? 'On' : 'Off', () => {
        autoBtn.click();
      });
    }
    if (netPill) {
      addItem('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18"/>', 'Network Status', netOnline ? 'Online' : 'Offline', () => {
        openAnchoredOrFallback(netPill, 'lsNetPopover');
      });
    }

    // Tools section
    addDiv();
    addHdr('Tools');
    if (isPhone && document.getElementById('toggleAiBtn')) {
      addItem('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/>', 'AI Helper', '', () => {
        document.getElementById('toggleAiBtn')?.click();
      });
    }
    if (document.getElementById('logsBtn')) {
      addItem('<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>', 'Compiler Logs / Terminal', '', () => {
        document.getElementById('logsBtn')?.click();
      });
    }
    if (document.getElementById('downloadPdfBtn')) {
      addItem('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', 'Download PDF', '', () => {
        document.getElementById('downloadPdfBtn')?.click();
      });
    }
    if (document.getElementById('exportDocxBtn')) {
      addItem('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>', 'Export Word (.docx)', '', () => {
        document.getElementById('exportDocxBtn')?.click();
      });
    }
    if (!isGuest && document.getElementById('exportZipBtn')) {
      addItem('<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>', 'Export Project (.zip)', '', () => {
        document.getElementById('exportZipBtn')?.click();
      });
    }
    if (!isGuest && shareBtn) {
      addItem('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>', 'Wi-Fi Share', '', () => {
        shareBtn.click();
      });
    }

    // Preferences section
    addDiv();
    addHdr('Preferences');
    if (document.getElementById('themeToggleBtn')) {
      const icon = isLight
        ? '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
        : '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
      addItem(icon, isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode', isLight ? 'Light' : 'Dark', () => {
        document.getElementById('themeToggleBtn')?.click();
      });
    }
    if (document.getElementById('genSettingsBtn')) {
      addItem('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>', 'General Settings', '', () => {
        document.getElementById('genSettingsBtn')?.click();
      });
    }
  }

  function mountOverflowControls() {
    const toolbarRight = document.querySelector('header .toolbar-right');
    if (toolbarRight && !document.getElementById('mobileOverflowBtn')) {
      overflowBtn = document.createElement('button');
      overflowBtn.id = 'mobileOverflowBtn';
      overflowBtn.type = 'button';
      overflowBtn.className = 'icon-btn';
      overflowBtn.title = 'More tools & settings';
      overflowBtn.setAttribute('aria-label', 'More studio actions');
      overflowBtn.setAttribute('aria-haspopup', 'menu');
      overflowBtn.setAttribute('aria-expanded', 'false');
      overflowBtn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" style="fill:currentColor;stroke:none;"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
      toolbarRight.appendChild(overflowBtn);
    }

    if (!document.getElementById('mobileOverflowMenu')) {
      overflowMenu = document.createElement('div');
      overflowMenu.id = 'mobileOverflowMenu';
      overflowMenu.setAttribute('role', 'menu');
      document.body.appendChild(overflowMenu);
    }

    if (overflowBtn && overflowMenu && !overflowBtn.dataset.p11Wired) {
      overflowBtn.dataset.p11Wired = '1';
      overflowBtn.onclick = (e) => {
        e.stopPropagation();
        const willOpen = !overflowMenu.classList.contains('open');
        if (!willOpen) {
          closeOverflowMenu();
          return;
        }
        buildOverflowMenu();
        overflowMenu.classList.add('open');
        overflowBtn.setAttribute('aria-expanded', 'true');
        const r = overflowBtn.getBoundingClientRect();
        const mw = overflowMenu.offsetWidth || 268;
        const left = Math.max(8, Math.min(r.right - mw, window.innerWidth - mw - 8));
        overflowMenu.style.top = Math.round(r.bottom + 6) + 'px';
        overflowMenu.style.left = left + 'px';
      };

      document.addEventListener('click', (e) => {
        if (overflowMenu.classList.contains('open') && !overflowMenu.contains(e.target) && !overflowBtn.contains(e.target)) {
          closeOverflowMenu();
        }
      });
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && overflowMenu.classList.contains('open')) {
          e.stopPropagation();
          closeOverflowMenu();
        }
      }, true);
    }
  }

  // =========================================================================
  // 4. SIDEBAR DRAWER BACKDROP & AUTO-COLLAPSE ON PHONE/TABLET
  // =========================================================================
  function syncSidebarBackdrop() {
    const sidebar = document.getElementById('sidebar');
    if (!sideBackdrop || !sidebar) return;
    const isNarrow = window.innerWidth <= TABLET_BP;
    const isOpen = !sidebar.classList.contains('collapsed');
    sideBackdrop.classList.toggle('show', isNarrow && isOpen);
  }

  function mountSidebarDrawerSupport() {
    const sidebar = document.getElementById('sidebar');
    if (!workspaceEl || !sidebar || document.getElementById('lsSideBackdrop')) return;
    sideBackdrop = document.createElement('div');
    sideBackdrop.id = 'lsSideBackdrop';
    sideBackdrop.className = 'ls-side-backdrop';
    workspaceEl.appendChild(sideBackdrop);

    sideBackdrop.addEventListener('click', () => {
      if (!sidebar.classList.contains('collapsed')) {
        const toggleBtn = document.getElementById('toggleSideBtn');
        if (toggleBtn) toggleBtn.click();
        else sidebar.classList.add('collapsed');
      }
      syncSidebarBackdrop();
    });

    new MutationObserver(syncSidebarBackdrop).observe(sidebar, { attributes: true, attributeFilter: ['class'] });

    // On initial load on narrow screens with no saved preference, start collapsed cleanly
    if (window.innerWidth <= TABLET_BP && localStorage.getItem('latex_side_collapsed') === null) {
      sidebar.classList.add('collapsed');
      const hz = document.getElementById('sidebarHotzone');
      if (hz) hz.classList.add('active');
    }

    // Auto-close file drawer after picking a file on phones
    const fileList = document.getElementById('fileList');
    if (fileList && !fileList.dataset.p11AutoClose) {
      fileList.dataset.p11AutoClose = '1';
      fileList.addEventListener('click', (e) => {
        if (window.innerWidth > MOBILE_BP) return;
        const item = e.target.closest('.file-item');
        if (!item || e.target.closest('.file-del')) return;
        setTimeout(() => {
          if (!sidebar.classList.contains('collapsed')) {
            document.getElementById('toggleSideBtn')?.click();
          }
        }, 80);
      });
    }

    syncSidebarBackdrop();
  }

  // =========================================================================
  // 5. RESPONSIVE ORIENTATION & BREAKPOINT LAYOUT SYNC
  // =========================================================================
  function handleOrientationLayout() {
    if (!splitStage) return;
    const isPhone = window.innerWidth <= MOBILE_BP;

    if (isPhone) {
      wasPhoneViewport = true;
      const curIsPdf = splitStage.classList.contains('layout-pdf');
      if (!splitStage.classList.contains('layout-focus') && !curIsPdf) {
        applyLayoutMode(lastMobileView, false);
      } else {
        lastMobileView = curIsPdf ? 'pdf' : 'focus';
      }
    } else if (wasPhoneViewport) {
      wasPhoneViewport = false;
      const target = savedWideLayout || 'split';
      applyLayoutMode(target, false);
      if (target === 'split' || target === 'vertical' || target === 'pdf') {
        fitPdfSafely();
      }
      refreshEditorSafely();
    }

    syncMobileSwitcher();
    syncSidebarBackdrop();
  }

  // Track user's wide-screen layout preference when changed from switcher or layout popover
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#layoutPopover button[data-layout], #lsViewSwitcher button[data-layout]');
    if (!b) return;
    if (window.innerWidth > MOBILE_BP) {
      savedWideLayout = b.dataset.layout;
    } else {
      lastMobileView = b.dataset.layout === 'pdf' ? 'pdf' : 'focus';
    }
  });

  window.addEventListener('resize', () => {
    closeOverflowMenu();
    clearTimeout(window.__portraitResizeT);
    window.__portraitResizeT = setTimeout(handleOrientationLayout, 100);
  });

  window.addEventListener('orientationchange', () => {
    closeOverflowMenu();
    setTimeout(handleOrientationLayout, 140);
  });

  function tagHeaderGroups() {
    const projSel = document.getElementById('projectSelect');
    const compBtn = document.getElementById('compileBtn');
    const projGrp = projSel ? projSel.closest('.seg-group') : null;
    const compGrp = compBtn ? compBtn.closest('.seg-group') : null;
    if (projGrp) projGrp.classList.add('p11-proj-group');
    if (compGrp) compGrp.classList.add('p11-compile-group');
  }

  // Execute immediately for zero first-paint flash of portrait split-screen
  tagHeaderGroups();
  mountMobileSwitcher();
  handleOrientationLayout();

  function initPack11() {
    // Re-append stylesheet last so responsive overrides win over later packs
    document.head.appendChild(style);
    tagHeaderGroups();
    mountMobileSwitcher();
    mountOverflowControls();
    mountSidebarDrawerSupport();
    handleOrientationLayout();
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(initPack11, 120);
  } else {
    setTimeout(initPack11, 220);
  }
})();

// =========================================================================
// LANDSCAPE HEIGHT & MODAL CLIPPING FIX (v1.1.0-landscape)
// =========================================================================
(() => {
  const fixStyle = document.createElement('style');
  fixStyle.id = 'pack11LandscapeHeightFix';
  fixStyle.textContent = `
    /* 1. Never vertically slice/squash modal headers, tabs, or footers */
    .cstudio-modal,
    .gset-modal,
    .p29-card,
    .p30-card {
      max-height: calc(100dvh - 16px) !important;
      overflow: hidden !important;
    }
    .modal:not(.cstudio-modal):not(.gset-modal):not(.p29-card):not(.p30-card) {
      max-height: calc(100dvh - 16px) !important;
      overflow-y: auto !important;
    }
    .cstudio-head,
    .cstudio-tabs,
    .cstudio-foot,
    .gset-head,
    .gset-tabs,
    .gset-nav,
    .gset-foot,
    .p29-head,
    .p29-foot,
    .p30-head,
    .p30-foot,
    .modal > h3,
    .modal-actions {
      flex-shrink: 0 !important;
    }
    .cstudio-tabs {
      align-items: center !important;
      flex-wrap: nowrap !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      scrollbar-width: none;
      min-height: 44px !important;
    }
    .cstudio-tabs::-webkit-scrollbar { display: none; }
    .cstudio-tab {
      flex-shrink: 0 !important;
      white-space: nowrap !important;
      min-height: 30px !important;
    }
    .cstudio-body,
    .gset-body,
    .p29-body,
    .p30-body {
      flex: 1 1 auto !important;
      min-height: 0 !important;
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch;
    }

    /* 2. Move Code | PDF switcher INLINE into header on landscape phones */
    header > #mobileViewSwitchBar.p11-inline-switcher {
      display: inline-flex !important;
      order: 5 !important;
      padding: 0 !important;
      margin: 0 4px 0 auto !important;
      background: transparent !important;
      border: none !important;
      flex: 0 0 auto !important;
      width: auto !important;
    }
    header > #mobileViewSwitchBar.p11-inline-switcher .mvs-seg {
      width: auto !important;
      min-width: 148px !important;
      max-width: 196px !important;
      height: 30px !important;
      padding: 2px !important;
    }
    header > #mobileViewSwitchBar.p11-inline-switcher .mvs-btn {
      height: 24px !important;
      min-height: 24px !important;
      padding: 0 10px !important;
      font-size: 11.5px !important;
    }
    header.p11-has-inline-sw .toolbar-right {
      margin-left: 0 !important;
    }
    header.p11-has-inline-sw #statusPill {
      flex: 0 1 112px !important;
      max-width: 118px !important;
    }

    /* 3. Short-height / Landscape vertical diet (up to 560px tall) */
    @media (max-height: 560px) {
      :root {
        --ls-header-h: 40px;
      }
      header {
        height: 40px !important;
        min-height: 40px !important;
      }
      header button,
      header .ls-sel-btn,
      #compileBtn,
      #toggleSideBtn,
      #mobileOverflowBtn {
        height: 30px !important;
      }
      header .brand-wrap {
        width: 30px !important;
        height: 30px !important;
      }
      #statusPill {
        height: 28px !important;
      }
      #edActionBar, .ed-bar {
        height: 30px !important;
        min-height: 30px !important;
      }
      #edTabsStrip, .ed-tabs-strip {
        height: 26px !important;
        min-height: 26px !important;
      }
      #edStatusBar, .ed-status {
        display: none !important;
      }
      #editorPane, .editor-pane,
      #pdfPane, .pdf-pane {
        margin: 2px !important;
        border-radius: 6px !important;
      }
      .CodeMirror {
        padding-top: 2px !important;
      }
      .pdf-floating-bar {
        bottom: 6px !important;
        padding: 3px 6px !important;
      }

      /* Compact modals on short landscape screens */
      .modal-bg {
        padding: 8px !important;
      }
      .cstudio-head,
      .gset-head {
        padding: 8px 14px !important;
      }
      .cstudio-tabs {
        padding: 5px 12px !important;
        min-height: 38px !important;
      }
      .cstudio-tab {
        height: 28px !important;
        min-height: 28px !important;
        padding: 0 10px !important;
        font-size: 12px !important;
      }
      .cstudio-body,
      .gset-body {
        padding: 10px 14px !important;
        gap: 9px !important;
      }
      .cstudio-foot,
      .gset-foot {
        padding: 7px 14px !important;
      }
      .tpl-card {
        padding: 8px 10px !important;
      }
      .dropzone {
        padding: 12px 14px !important;
      }

      /* Home Dashboard: compact chrome & smooth single-page scroll */
      .p11-home-scroll-host {
        overflow-y: auto !important;
        -webkit-overflow-scrolling: touch;
      }
      #homeOverlay .home-topbar {
        height: 42px !important;
        min-height: 42px !important;
        padding: 0 14px !important;
        flex-shrink: 0 !important;
        position: static !important;
      }
      #homeOverlay .home-subbar {
        padding: 8px 14px 6px !important;
        gap: 6px !important;
        flex-shrink: 0 !important;
        position: static !important;
      }
      #homeOverlay #p18FilterBar,
      #homeOverlay .p18-filter-bar {
        padding: 5px 14px !important;
        gap: 6px !important;
        flex-shrink: 0 !important;
        position: static !important;
      }
      #homeOverlay #homePendingBanner {
        margin: 6px 14px 0 !important;
        padding: 7px 10px !important;
        flex-shrink: 0 !important;
      }
      #homeOverlay #homeBody,
      #homeOverlay .home-body {
        flex: 0 0 auto !important;
        overflow: visible !important;
        padding: 10px 14px 28px !important;
      }
      #homeOverlay .proj-thumb,
      #homeOverlay .proj-preview {
        height: 118px !important;
        min-height: 110px !important;
      }
    }
  `;
  document.head.appendChild(fixStyle);

  function syncLandscapeInlineSwitcher() {
    const hdr = document.querySelector('header');
    const ws = document.querySelector('.workspace');
    const bar = document.getElementById('mobileViewSwitchBar');
    const hb = document.getElementById('homeBody');
    if (hb && hb.parentElement) hb.parentElement.classList.add('p11-home-scroll-host');
    if (!hdr || !ws || !bar) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const useInline = w <= 767 && w >= 500 && h <= 560;

    if (useInline) {
      if (bar.parentNode !== hdr) hdr.appendChild(bar);
      bar.classList.add('p11-inline-switcher');
      hdr.classList.add('p11-has-inline-sw');
    } else {
      bar.classList.remove('p11-inline-switcher');
      hdr.classList.remove('p11-has-inline-sw');
      if (ws.parentNode && bar.parentNode !== ws.parentNode) {
        ws.parentNode.insertBefore(bar, ws);
      }
    }
  }

  const initLandscapeFix = () => {
    document.head.appendChild(fixStyle);
    syncLandscapeInlineSwitcher();
  };

  window.addEventListener('resize', () => {
    clearTimeout(window.__p11LsFixT);
    window.__p11LsFixT = setTimeout(syncLandscapeInlineSwitcher, 60);
  });
  window.addEventListener('orientationchange', () => {
    setTimeout(syncLandscapeInlineSwitcher, 150);
  });

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(initLandscapeFix, 130);
  } else {
    setTimeout(initLandscapeFix, 260);
  }
  syncLandscapeInlineSwitcher();
})();
