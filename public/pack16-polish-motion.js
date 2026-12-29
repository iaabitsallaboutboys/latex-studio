(() => {
  const MOTION_KEY = 'latex_smooth_motion_v1';
  let motionEnabled = localStorage.getItem(MOTION_KEY) !== '0';

  const style = document.createElement('style');
  style.textContent = `
    /* =====================================================================
       1. ZOOM-PROOF ZERO-OVERLAP LAYOUT (Ctrl - / Ctrl + Safe at Any Zoom)
       ===================================================================== */
    header {
      gap: 6px !important;
      flex-wrap: nowrap !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      scrollbar-width: none;
    }
    header::-webkit-scrollbar { display: none; }
    header > * {
      flex-shrink: 0 !important;
      box-sizing: border-box !important;
    }
    header .spacer {
      flex: 1 1 4px !important;
      min-width: 4px !important;
    }
    header .seg-group {
      display: inline-flex !important;
      align-items: center !important;
      flex-wrap: nowrap !important;
      gap: 2px;
      flex-shrink: 0 !important;
    }
    header button,
    header .icon-btn,
    #edActionBar button,
    #edActionBar .ed-btn,
    #edActionBar .icon-btn {
      position: relative;
      flex-shrink: 0 !important;
      white-space: nowrap !important;
      box-sizing: border-box !important;
      min-width: 28px;
      width: auto !important;
    }
    /* Keep pure icon-only buttons crisp & uniform without clipping */
    #edPendingBtn,
    #wifiShareBtn,
    #toggleSideBtn,
    #toggleSidebarBtn,
    #themeToggleBtn,
    #homeRefreshBtn,
    #homeThemeBtn,
    #themeBtn,
    #toggleThemeBtn,
    #genSettingsBtn,
    #openSettingsBtn {
      min-width: 28px !important;
      padding: 0 6px !important;
    }
    #edActionBar {
      display: flex !important;
      align-items: center !important;
      flex-wrap: nowrap !important;
      gap: 5px !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      scrollbar-width: none;
      padding-left: 8px !important;
      padding-right: 8px !important;
    }
    #edActionBar::-webkit-scrollbar { display: none; }
    #edActionBar > * {
      flex-shrink: 0 !important;
    }
    #edActionBar .spacer {
      flex: 1 1 10px !important;
      min-width: 10px !important;
    }

    /* Replace window-width label expansion with container-measured .edbar-spacious */
    #edResearchBtn span,
    #edTikzBtn span {
      display: none !important;
    }
    #edActionBar.edbar-spacious #edResearchBtn span,
    #edActionBar.edbar-spacious #edTikzBtn span {
      display: inline !important;
      margin-left: 4px;
    }
    #edActionBar.edbar-spacious #edResearchBtn,
    #edActionBar.edbar-spacious #edTikzBtn {
      padding: 0 8px !important;
    }

    /* Keep floating PDF pill & status bar strictly non-overlapping */
    .pdf-floating-bar {
      display: inline-flex !important;
      align-items: center !important;
      flex-wrap: nowrap !important;
      gap: 4px !important;
    }
    .pdf-floating-bar > * {
      flex-shrink: 0 !important;
      white-space: nowrap !important;
    }
    .ed-tabs-strip {
      gap: 3px !important;
    }
    .ed-tab {
      flex-shrink: 0 !important;
    }

    /* =====================================================================
       2. CUTE, QUICK, SILKY MICRO-ANIMATIONS & GLIDES
       ===================================================================== */
    :root {
      --ease-glide: cubic-bezier(0.22, 1, 0.36, 1);
      --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    @keyframes lsFadeBackdrop {
      from { opacity: 0; }
      to   { opacity: 1; }
    }
    @keyframes lsModalSpring {
      from { opacity: 0; transform: translateY(10px) scale(0.965); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes lsMenuUnfurl {
      from { opacity: 0; transform: translateY(-6px) scale(0.96); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes lsPaneGlide {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes lsDrawerRight {
      from { opacity: 0; transform: translateX(18px); }
      to   { opacity: 1; transform: translateX(0); }
    }
    @keyframes lsTabPop {
      from { opacity: 0; transform: translateY(4px) scale(0.96); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes lsStatusBounce {
      0%   { transform: scale(1); }
      40%  { transform: scale(1.06); }
      100% { transform: scale(1); }
    }

    body.smooth-motion button,
    body.smooth-motion .ed-btn,
    body.smooth-motion .icon-btn,
    body.smooth-motion .ms-pill,
    body.smooth-motion .tz-tool,
    body.smooth-motion .erg-menu-item,
    body.smooth-motion .ed-tab,
    body.smooth-motion .file-item,
    body.smooth-motion .ft-folder-head {
      transition:
        transform 0.14s var(--ease-spring),
        background-color 0.16s var(--ease-glide),
        border-color 0.16s var(--ease-glide),
        color 0.16s var(--ease-glide),
        box-shadow 0.18s var(--ease-glide),
        opacity 0.16s ease;
    }

    /* Tactile cute squish on press */
    body.smooth-motion button:not(:disabled):active,
    body.smooth-motion .ed-btn:not(:disabled):active,
    body.smooth-motion .icon-btn:not(:disabled):active,
    body.smooth-motion .ms-pill:active,
    body.smooth-motion .tz-tool:active {
      transform: scale(0.93);
    }

    /* Subtle hover lifts & playful icon micro-nudges */
    body.smooth-motion button.primary:not(:disabled):hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(var(--accent-rgb), 0.32);
    }
    body.smooth-motion button.primary:not(:disabled):active {
      transform: translateY(0) scale(0.96);
    }

    body.smooth-motion #genSettingsBtn svg,
    body.smooth-motion #openSettingsBtn svg,
    body.smooth-motion #themeBtn svg,
    body.smooth-motion #toggleThemeBtn svg,
    body.smooth-motion #themeToggleBtn svg,
    body.smooth-motion #homeThemeBtn svg,
    body.smooth-motion #edSaveBtn svg,
    body.smooth-motion #wifiShareBtn svg,
    body.smooth-motion #edTikzBtn svg,
    body.smooth-motion #edResearchBtn svg,
    body.smooth-motion #unifiedExportBtn svg,
    body.smooth-motion #unifiedHistBtn svg {
      transition: transform 0.24s var(--ease-spring);
    }
    body.smooth-motion #genSettingsBtn:hover svg,
    body.smooth-motion #openSettingsBtn:hover svg {
      transform: rotate(36deg) scale(1.06);
    }
    body.smooth-motion #themeBtn:hover svg,
    body.smooth-motion #toggleThemeBtn:hover svg,
    body.smooth-motion #themeToggleBtn:hover svg,
    body.smooth-motion #homeThemeBtn:hover svg {
      transform: rotate(-18deg) scale(1.1);
    }
    body.smooth-motion #edSaveBtn:hover svg,
    body.smooth-motion #unifiedExportBtn:hover svg:first-child {
      transform: translateY(1.5px) scale(1.05);
    }
    body.smooth-motion #edTikzBtn:hover svg,
    body.smooth-motion #edResearchBtn:hover svg,
    body.smooth-motion #wifiShareBtn:hover svg {
      transform: scale(1.1) rotate(-6deg);
    }
    body.smooth-motion #unifiedHistBtn:hover svg:first-child {
      transform: rotate(-28deg);
    }

    /* Modals & Backdrops */
    body.smooth-motion .modal-bg.open {
      animation: lsFadeBackdrop 0.17s var(--ease-glide) both;
    }
    body.smooth-motion .modal-bg.open .modal {
      animation: lsModalSpring 0.22s var(--ease-spring) both;
    }

    /* Popovers, Dropdown Menus & Cursor Peek */
    body.smooth-motion .erg-menu.open,
    body.smooth-motion .qfile-pop.open,
    body.smooth-motion .ed-fmt-pop.open,
    body.smooth-motion .outline-pop.open,
    body.smooth-motion #layoutPopover.open,
    body.smooth-motion .ref-peek-card.open {
      transform-origin: top center;
      animation: lsMenuUnfurl 0.17s var(--ease-spring) both;
    }

    /* Side Drawers & Live Chat */
    body.smooth-motion .chat-drawer.open {
      animation: lsDrawerRight 0.21s var(--ease-glide) both;
    }
    body.smooth-motion #sidebar,
    body.smooth-motion #aiSidebar,
    body.smooth-motion .ai-side,
    body.smooth-motion .ai-drawer,
    body.smooth-motion #aiDrawer,
    body.smooth-motion #logDrawer {
      transition: transform 0.22s var(--ease-glide), width 0.22s var(--ease-glide), opacity 0.2s ease !important;
    }

    /* Gliding Settings & Suite Panes */
    body.smooth-motion .gset-pane.active,
    body.smooth-motion .ms-pane.active,
    body.smooth-motion .tz-pane.active,
    body.smooth-motion .cstudio-pane.active {
      animation: lsPaneGlide 0.19s var(--ease-glide) both;
    }

    /* Cute Tab Entrance & Active Indicator Glide */
    body.smooth-motion .ed-tab {
      animation: lsTabPop 0.16s var(--ease-glide) both;
    }
    body.smooth-motion .ed-tab::after {
      transition: transform 0.2s var(--ease-spring), opacity 0.16s ease;
    }

    /* Folder Tree Chevron & Rows */
    body.smooth-motion .ft-chev {
      transition: transform 0.2s var(--ease-spring) !important;
    }
    body.smooth-motion .ft-folder:not(.collapsed) > .ft-folder-body {
      animation: lsPaneGlide 0.15s var(--ease-glide) both;
    }

    /* Menu item gentle slide right on hover */
    body.smooth-motion .erg-menu-item:hover {
      transform: translateX(2px);
    }
    body.smooth-motion .erg-menu-item:active {
      transform: translateX(1px) scale(0.98);
    }

    /* Status Pill subtle pop on updates */
    body.smooth-motion #statusPill.ls-pop {
      animation: lsStatusBounce 0.26s var(--ease-spring);
    }

    /* =====================================================================
       3. AESTHETIC ANIMATED PILL TOGGLE SWITCHES IN GENERAL SETTINGS
       ===================================================================== */
    #genSettingsModal .gset-item {
      border-radius: 9px;
      padding-left: 8px;
      padding-right: 8px;
      transition: background-color 0.15s var(--ease-glide);
    }
    #genSettingsModal .gset-item:hover {
      background: rgba(var(--accent-rgb), 0.06);
    }
    #genSettingsModal .gset-ctrl input[type="checkbox"] {
      -webkit-appearance: none;
      appearance: none;
      position: relative;
      width: 38px;
      height: 22px;
      border-radius: 99px;
      background: var(--panel-3, rgba(148, 163, 184, 0.28));
      border: 1px solid var(--border-strong);
      cursor: pointer;
      outline: none;
      vertical-align: middle;
      transition: background-color 0.2s var(--ease-glide), border-color 0.2s var(--ease-glide), box-shadow 0.2s ease;
      flex-shrink: 0;
    }
    #genSettingsModal .gset-ctrl input[type="checkbox"]::before {
      content: "";
      position: absolute;
      top: 2px;
      left: 2px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.28);
      transition: transform 0.24s var(--ease-spring), width 0.16s ease;
    }
    #genSettingsModal .gset-ctrl input[type="checkbox"]:checked {
      background: var(--accent);
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.16);
    }
    #genSettingsModal .gset-ctrl input[type="checkbox"]:checked::before {
      transform: translateX(16px);
    }
    #genSettingsModal .gset-ctrl input[type="checkbox"]:active::before {
      width: 19px;
    }
    #genSettingsModal .gset-ctrl input[type="checkbox"]:checked:active::before {
      transform: translateX(13px);
    }

    /* Gliding Active Highlight Pill in General Settings Navigation */
    #genSettingsModal .gset-nav,
    #genSettingsModal .gset-tabs {
      position: relative;
    }
    .gset-glide-pill {
      position: absolute;
      border-radius: 8px;
      background: var(--accent-soft);
      border: 1px solid rgba(var(--accent-rgb), 0.35);
      pointer-events: none;
      z-index: 0;
      transition:
        top 0.22s var(--ease-spring),
        left 0.22s var(--ease-spring),
        width 0.22s var(--ease-spring),
        height 0.22s var(--ease-spring),
        opacity 0.16s ease;
    }
    #genSettingsModal .gset-nav button,
    #genSettingsModal .gset-tabs button {
      position: relative;
      z-index: 1;
    }

    /* Respect OS Reduced Motion preference */
    @media (prefers-reduced-motion: reduce) {
      body.smooth-motion *,
      body.smooth-motion *::before,
      body.smooth-motion *::after {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
      }
    }
  `;
  document.head.appendChild(style);

  function applyMotionClass() {
    document.body.classList.toggle('smooth-motion', motionEnabled);
  }
  applyMotionClass();

  // =========================================================================
  // A. CONTAINER-AWARE EDITOR BAR SIZING (Prevents Ctrl - Overlap Completely)
  // =========================================================================
  const edBar = document.getElementById('edActionBar');
  function updateEditorBarDensity() {
    if (!edBar) return;
    // Only expand optional text labels if the editor bar itself is truly spacious
    const w = edBar.clientWidth || 0;
    if (w >= 760) {
      edBar.classList.add('edbar-spacious');
      // Safety rollback: if expanding labels causes overflow, snap back to compact icons immediately!
      if (edBar.scrollWidth > edBar.clientWidth + 2) {
        edBar.classList.remove('edbar-spacious');
      }
    } else {
      edBar.classList.remove('edbar-spacious');
    }
  }

  if (edBar && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => requestAnimationFrame(updateEditorBarDensity)).observe(edBar);
  }
  window.addEventListener('resize', () => requestAnimationFrame(updateEditorBarDensity));

  // =========================================================================
  // B. GLIDING NAV PILL INSIDE GENERAL SETTINGS MODAL
  // =========================================================================
  function wireSettingsGlidePill() {
    const modal = document.getElementById('genSettingsModal');
    if (!modal) return;
    const nav = modal.querySelector('.gset-nav, .gset-tabs');
    if (!nav || nav.querySelector('.gset-glide-pill')) return;

    const pill = document.createElement('div');
    pill.className = 'gset-glide-pill';
    pill.style.opacity = '0';
    nav.insertBefore(pill, nav.firstChild);

    const syncPill = () => {
      const active = nav.querySelector('button.active');
      if (!active || !modal.classList.contains('open')) { pill.style.opacity = '0'; return; }
      pill.style.opacity = '1';
      pill.style.top = active.offsetTop + 'px';
      pill.style.left = active.offsetLeft + 'px';
      pill.style.width = active.offsetWidth + 'px';
      pill.style.height = active.offsetHeight + 'px';
    };

    nav.addEventListener('click', () => requestAnimationFrame(syncPill));
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => {
        if (modal.classList.contains('open')) requestAnimationFrame(syncPill);
      }).observe(nav);
    }
    new MutationObserver(() => {
      if (modal.classList.contains('open')) {
        requestAnimationFrame(syncPill);
        setTimeout(syncPill, 35);
      }
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', () => { if (modal.classList.contains('open')) requestAnimationFrame(syncPill); });
    window.addEventListener('orientationchange', () => { if (modal.classList.contains('open')) setTimeout(syncPill, 120); });
  }

  // =========================================================================
  // C. STATUS PILL MICRO-BOUNCE ON UPDATES
  // =========================================================================
  const statusText = document.getElementById('statusText');
  const statusPill = document.getElementById('statusPill');
  if (statusText && statusPill) {
    new MutationObserver(() => {
      if (!motionEnabled) return;
      statusPill.classList.remove('ls-pop');
      void statusPill.offsetWidth;
      statusPill.classList.add('ls-pop');
    }).observe(statusText, { childList: true, characterData: true, subtree: true });
  }

  // =========================================================================
  // D. ADD "SMOOTH MICRO-ANIMATIONS" TOGGLE IN GENERAL SETTINGS -> APPEARANCE
  // =========================================================================
  function addMotionSettingToggle() {
    const appPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="appearance"]');
    if (!appPane || document.getElementById('setSmoothMotion')) return;
    const row = document.createElement('div');
    row.className = 'gset-item';
    row.innerHTML = `
      <div class="gset-label"><b>Smooth Micro-Animations</b><span>Quick springy glides for settings switches, menus, modals &amp; buttons</span></div>
      <div class="gset-ctrl"><input id="setSmoothMotion" type="checkbox" /></div>
    `;
    appPane.appendChild(row);
    const chk = document.getElementById('setSmoothMotion');
    chk.checked = motionEnabled;
    chk.addEventListener('change', (e) => {
      motionEnabled = e.target.checked;
      localStorage.setItem(MOTION_KEY, motionEnabled ? '1' : '0');
      applyMotionClass();
    });
  }

  const runPack16Init = () => {
    addMotionSettingToggle();
    wireSettingsGlidePill();
    updateEditorBarDensity();
    requestAnimationFrame(updateEditorBarDensity);
  };
  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(runPack16Init, 45);
  } else {
    setTimeout(runPack16Init, 200);
  }
})();
