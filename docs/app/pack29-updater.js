(() => {
  if (window.__pack29Installed) return;
  window.__pack29Installed = true;

  const SETUP_SKIP_KEY = 'ls_engine_setup_skipped_v1';
  const UI_ZOOM_KEY = 'ls_ui_zoom_pct_v1';
  const FULLSCREEN_KEY = 'ls_fullscreen_mode_v1';
  const esc = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const style = document.createElement('style');
  style.id = 'pack29Styles';
  style.textContent = `
    /* ---------- FIXED-WIDTH NON-PUSHING LIVE STATUS PILL ---------- */
    #statusPill {
      width: 146px !important;
      min-width: 146px !important;
      max-width: 146px !important;
      flex: 0 0 146px !important;
      overflow: hidden !important;
      justify-content: flex-start !important;
      box-sizing: border-box !important;
    }
    #statusText {
      display: block !important;
      flex: 1 1 auto !important;
      min-width: 0 !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
    }
    @media (max-width: 720px) {
      #statusPill {
        width: 108px !important;
        min-width: 108px !important;
        max-width: 108px !important;
        flex: 0 0 108px !important;
      }
    }
    @media (max-width: 520px) {
      #statusPill {
        width: 78px !important;
        min-width: 78px !important;
        max-width: 78px !important;
        flex: 0 0 78px !important;
        padding: 0 6px !important;
      }
    }

    /* ---------- CODEMIRROR-SAFE UI ZOOM (Never CSS-zooms .CodeMirror so taps stay 100% stagnant & accurate!) ---------- */
    :root { --ls-ui-zoom: 1; }
    html.ls-zoomed header,
    html.ls-zoomed #homeOverlay,
    html.ls-zoomed aside.files-side,
    html.ls-zoomed #edActionBar,
    html.ls-zoomed #edTabsStrip,
    html.ls-zoomed #edStatusBar,
    html.ls-zoomed .pdf-floating-bar,
    html.ls-zoomed .modal,
    html.ls-zoomed .p29-card,
    html.ls-zoomed .p30-card {
      zoom: var(--ls-ui-zoom);
    }

    /* ---------- REFINED CODING PANEL: SLIM GUTTER, SUBTLE TINT & CRISP CURSOR ---------- */
    .CodeMirror {
      background: #121622 !important;
    }
    .CodeMirror-gutters {
      background: #0d1019 !important;
      border-right: 1px solid rgba(255, 255, 255, 0.065) !important;
      padding-right: 0 !important;
    }
    .CodeMirror-linenumber {
      min-width: 22px !important;
      padding: 0 5px 0 6px !important;
      font-size: 11px !important;
      color: #5b6785 !important;
    }
    .CodeMirror-foldgutter {
      width: 11px !important;
    }
    .CodeMirror-foldgutter-open,
    .CodeMirror-foldgutter-folded {
      padding-left: 1px !important;
      font-size: 10.5px !important;
    }
    .CodeMirror-lines {
      padding-left: 4px !important;
    }
    .CodeMirror-cursor {
      border-left: 2.3px solid #60a5fa !important;
      box-shadow: 0 0 8px rgba(96, 165, 250, 0.55);
    }
    .cm-active-line-bg {
      background: rgba(129, 140, 248, 0.075) !important;
    }
    [data-theme="light"] .CodeMirror {
      background: #fafcff !important;
    }
    [data-theme="light"] .CodeMirror-gutters {
      background: #f1f5fb !important;
      border-right: 1px solid rgba(15, 23, 42, 0.08) !important;
    }
    [data-theme="light"] .CodeMirror-linenumber {
      color: #8896ab !important;
    }
    [data-theme="light"] .CodeMirror-cursor {
      border-left: 2.3px solid #4f46e5 !important;
      box-shadow: 0 0 6px rgba(79, 70, 229, 0.35);
    }
    [data-theme="light"] .cm-active-line-bg {
      background: rgba(79, 70, 229, 0.055) !important;
    }
    #p29ZoomToast {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%) translateY(8px);
      z-index: 9998;
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(15, 19, 30, 0.92);
      border: 1px solid rgba(129, 140, 248, 0.4);
      color: #f8fafc;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.01em;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.16s ease, transform 0.16s ease;
    }
    [data-theme="light"] #p29ZoomToast {
      background: rgba(255, 255, 255, 0.96);
      color: #0f172a;
      border-color: rgba(79, 70, 229, 0.28);
      box-shadow: 0 10px 24px rgba(15, 23, 42, 0.16);
    }
    #p29ZoomToast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    /* ---------- DISTINGUISHABLE "UPDATES" BUTTON ON HOME ---------- */
    #homeUpdaterBtn {
      position: relative;
      display: inline-flex !important;
      align-items: center;
      gap: 6px;
      height: 30px !important;
      padding: 0 11px !important;
      border-radius: 999px !important;
      border: 1px solid rgba(129, 140, 248, 0.34) !important;
      background: rgba(99, 102, 241, 0.12) !important;
      color: var(--accent-hover, #a5b4fc) !important;
      font-size: 12px !important;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
    }
    #homeUpdaterBtn:hover {
      background: rgba(99, 102, 241, 0.22) !important;
      border-color: rgba(129, 140, 248, 0.55) !important;
    }
    [data-theme="light"] #homeUpdaterBtn {
      background: rgba(79, 70, 229, 0.09) !important;
      border-color: rgba(79, 70, 229, 0.28) !important;
      color: #4338ca !important;
    }
    [data-theme="light"] #homeUpdaterBtn:hover {
      background: rgba(79, 70, 229, 0.16) !important;
    }
    .p29-upd-dot {
      display: none;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 8px #10b981;
      margin-left: 1px;
    }
    #homeUpdaterBtn.has-update .p29-upd-dot { display: inline-block; }

    /* ---------- MODALS (SETUP & APP UPDATES) ---------- */
    #p29Modal, #p29SetupModal {
      position: fixed;
      inset: 0;
      z-index: 255;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(8, 11, 18, 0.72);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
    }
    [data-theme="light"] #p29Modal,
    [data-theme="light"] #p29SetupModal { background: rgba(15, 23, 42, 0.42); }
    #p29Modal.open, #p29SetupModal.open { display: flex; }

    .p29-card {
      width: 470px;
      max-width: 100%;
      max-height: 92vh;
      border-radius: 18px;
      background: rgba(16, 20, 32, 0.98);
      border: 1px solid rgba(255, 255, 255, 0.13);
      box-shadow: 0 28px 70px rgba(0, 0, 0, 0.65);
      color: var(--text);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      animation: lsMenuUnfurl 0.18s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    [data-theme="light"] .p29-card {
      background: rgba(255, 255, 255, 0.99);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 22px 54px rgba(15, 23, 42, 0.2);
    }
    .p29-head {
      padding: 15px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .p29-head h3 { margin: 0; font-size: 15.2px; display: flex; align-items: center; gap: 9px; }
    .p29-head-icon {
      width: 28px;
      height: 28px;
      border-radius: 9px;
      background: linear-gradient(135deg, rgba(99, 102, 241, 0.24), rgba(139, 92, 246, 0.22));
      border: 1px solid rgba(129, 140, 248, 0.35);
      color: #a5b4fc;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    [data-theme="light"] .p29-head-icon {
      background: rgba(79, 70, 229, 0.1);
      color: #4338ca;
    }
    .p29-body {
      padding: 15px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 12.5px;
      overflow-y: auto;
    }
    .p29-ver-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .p29-pill {
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--accent-soft, rgba(99, 102, 241, 0.16));
      color: var(--accent-hover, #818cf8);
      font-family: ui-monospace, monospace;
      font-size: 11.2px;
      font-weight: 600;
    }
    .p29-pill.ok { background: rgba(16, 185, 129, 0.16); color: #34d399; }
    [data-theme="light"] .p29-pill.ok { color: #047857; }
    .p29-pill.warn { background: rgba(245, 158, 11, 0.16); color: #fbbf24; }
    [data-theme="light"] .p29-pill.warn { color: #b45309; }

    .p29-box {
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--bg);
      padding: 12px 14px;
      line-height: 1.5;
      color: var(--muted);
    }
    .p29-kit-list { display: flex; flex-direction: column; gap: 7px; }
    .p29-kit-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 11px;
      border-radius: 11px;
      border: 1px solid var(--border);
      background: var(--bg);
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }
    .p29-kit-row.active {
      border-color: var(--accent, #6366f1);
      background: var(--accent-soft, rgba(99, 102, 241, 0.1));
    }
    .p29-kit-row.ready { border-color: rgba(16, 185, 129, 0.36); }
    .p29-kit-info { flex: 1; min-width: 0; }
    .p29-kit-info b { display: block; font-size: 12.6px; color: var(--text); }
    .p29-kit-info span { display: block; font-size: 11px; color: var(--muted); margin-top: 2px; }
    .p29-prog-track {
      width: 100%;
      height: 7px;
      border-radius: 999px;
      background: var(--panel-2);
      overflow: hidden;
    }
    .p29-prog-fill {
      height: 100%;
      width: 0%;
      border-radius: 999px;
      background: linear-gradient(90deg, #6366f1, #8b5cf6, #10b981);
      transition: width 0.3s ease;
    }
    .p29-adv-toggle {
      background: none !important;
      border: none !important;
      padding: 0 !important;
      color: var(--muted);
      font-size: 11.2px;
      cursor: pointer;
      text-align: left;
      width: fit-content;
    }
    .p29-adv-toggle:hover { color: var(--text); }
    .p29-foot {
      padding: 12px 18px;
      border-top: 1px solid var(--border);
      background: var(--panel);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .p29-btn-done {
      background: linear-gradient(135deg, #059669, #10b981) !important;
      border-color: transparent !important;
      color: #ffffff !important;
    }

    /* ---------- SAFE-AREA INSETS (NOTCH / CUTOUT / ROUNDED CORNERS) ---------- */
    :root {
      --ls-safe-top: max(env(safe-area-inset-top, 0px), var(--ls-native-safe-top, 0px));
      --ls-safe-right: max(env(safe-area-inset-right, 0px), var(--ls-native-safe-right, 0px));
      --ls-safe-bottom: max(env(safe-area-inset-bottom, 0px), var(--ls-native-safe-bottom, 0px));
      --ls-safe-left: max(env(safe-area-inset-left, 0px), var(--ls-native-safe-left, 0px));
    }
    header {
      height: calc(50px + var(--ls-safe-top));
      padding-top: var(--ls-safe-top) !important;
      padding-left: max(12px, var(--ls-safe-left)) !important;
      padding-right: max(12px, var(--ls-safe-right)) !important;
    }
    body.compact-ui header {
      height: calc(42px + var(--ls-safe-top));
      padding-left: max(8px, var(--ls-safe-left)) !important;
      padding-right: max(8px, var(--ls-safe-right)) !important;
    }
    #mobileViewSwitchBar {
      padding-left: max(8px, var(--ls-safe-left));
      padding-right: max(8px, var(--ls-safe-right));
    }
    .workspace {
      padding-left: var(--ls-safe-left);
      padding-right: var(--ls-safe-right);
      padding-bottom: var(--ls-safe-bottom);
    }
    .log-drawer {
      padding-left: var(--ls-safe-left);
      padding-right: var(--ls-safe-right);
      padding-bottom: var(--ls-safe-bottom);
    }
    .home-topbar {
      height: calc(54px + var(--ls-safe-top)) !important;
      padding-top: var(--ls-safe-top) !important;
      padding-left: max(22px, var(--ls-safe-left)) !important;
      padding-right: max(22px, var(--ls-safe-right)) !important;
    }
    .home-subbar {
      padding-left: max(22px, var(--ls-safe-left)) !important;
      padding-right: max(22px, var(--ls-safe-right)) !important;
    }
    .home-body {
      padding-left: max(22px, var(--ls-safe-left)) !important;
      padding-right: max(22px, var(--ls-safe-right)) !important;
      padding-bottom: calc(44px + var(--ls-safe-bottom)) !important;
    }
    .modal-bg,
    #p29Modal,
    #p29SetupModal {
      padding: max(16px, var(--ls-safe-top)) max(16px, var(--ls-safe-right)) max(16px, var(--ls-safe-bottom)) max(16px, var(--ls-safe-left)) !important;
    }
    #p29ZoomToast {
      bottom: calc(24px + var(--ls-safe-bottom));
    }
    @media (max-width: 960px) {
      header {
        padding-top: var(--ls-safe-top) !important;
        padding-left: max(8px, var(--ls-safe-left)) !important;
        padding-right: max(8px, var(--ls-safe-right)) !important;
      }
    }
    @media (max-width: 700px) {
      aside.files-side:not(.collapsed) {
        padding-left: var(--ls-safe-left);
        padding-bottom: var(--ls-safe-bottom);
      }
    }
    @media (max-width: 600px) {
      header {
        padding-top: var(--ls-safe-top) !important;
        padding-left: max(6px, var(--ls-safe-left)) !important;
        padding-right: max(6px, var(--ls-safe-right)) !important;
      }
    }
    @media (max-width: 540px) {
      .modal-bg,
      #p29Modal,
      #p29SetupModal {
        padding: max(10px, var(--ls-safe-top)) max(10px, var(--ls-safe-right)) max(10px, var(--ls-safe-bottom)) max(10px, var(--ls-safe-left)) !important;
      }
      .home-topbar {
        padding-top: var(--ls-safe-top) !important;
        padding-left: max(12px, var(--ls-safe-left)) !important;
        padding-right: max(12px, var(--ls-safe-right)) !important;
      }
      .home-subbar {
        padding-left: max(12px, var(--ls-safe-left)) !important;
        padding-right: max(12px, var(--ls-safe-right)) !important;
      }
      .home-body {
        padding-left: max(12px, var(--ls-safe-left)) !important;
        padding-right: max(12px, var(--ls-safe-right)) !important;
        padding-bottom: calc(32px + var(--ls-safe-bottom)) !important;
      }
    }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // FULL-SCREEN INTERFACE SCALE (UI ZOOM) + Ctrl +/-/0 + APPEARANCE SETTINGS
  // =========================================================================
  const zoomToast = document.createElement('div');
  zoomToast.id = 'p29ZoomToast';
  document.body.appendChild(zoomToast);
  let zoomToastTimer = null;

  function showP29Toast(msg, ms = 1400) {
    zoomToast.textContent = String(msg || '');
    zoomToast.classList.add('show');
    clearTimeout(zoomToastTimer);
    zoomToastTimer = setTimeout(() => zoomToast.classList.remove('show'), ms);
  }

  function getDefaultUiZoom() {
    if (window.innerWidth < 700) return 100;
    const isCoarseTablet = window.innerWidth <= 1280 && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (window.AndroidBridge || isCoarseTablet) return 90;
    return 100;
  }

  function getSavedUiZoom() {
    const raw = parseInt(localStorage.getItem(UI_ZOOM_KEY) || '', 10);
    if (!Number.isNaN(raw) && raw >= 70 && raw <= 125) return raw;
    return getDefaultUiZoom();
  }

  let uiZoomPct = getSavedUiZoom();

  function syncUiZoomControls() {
    const valEl = document.getElementById('p29UiZoomVal');
    const rngEl = document.getElementById('p29UiZoomRange');
    if (valEl) valEl.textContent = uiZoomPct + '%';
    if (rngEl) rngEl.value = String(uiZoomPct);
  }

  function applyUiZoom(pct, showToast = false, persist = true) {
    uiZoomPct = Math.max(70, Math.min(125, Math.round(pct / 5) * 5));
    if (persist) localStorage.setItem(UI_ZOOM_KEY, String(uiZoomPct));
    const factor = uiZoomPct / 100;
    // Always clear any legacy root zoom that broke CodeMirror 5 coordinates
    document.documentElement.style.zoom = '';
    document.documentElement.style.setProperty('--ls-ui-zoom', String(factor));
    document.documentElement.classList.toggle('ls-zoomed', uiZoomPct !== 100);
    syncUiZoomControls();
    if (typeof cm !== 'undefined' && cm) {
      setTimeout(() => { try { cm.refresh(); } catch {} }, 40);
    }
    if (showToast) {
      showP29Toast(`Interface Zoom: ${uiZoomPct}%`, 1200);
    }
  }

  // =========================================================================
  // FULL-SCREEN MODE (Android Immersive Edge-to-Edge + Browser Fullscreen API)
  // =========================================================================
  function isAndroidApk() {
    return Boolean(window.AndroidBridge);
  }

  function hasAndroidFullscreenBridge() {
    return Boolean(window.AndroidBridge && typeof window.AndroidBridge.setFullscreen === 'function');
  }

  function getBrowserFullscreenEl() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function canUseBrowserFullscreen() {
    const el = document.documentElement;
    if (!el) return false;
    if (typeof el.requestFullscreen === 'function' && document.fullscreenEnabled !== false) return true;
    if (typeof el.webkitRequestFullscreen === 'function' && document.webkitFullscreenEnabled !== false) return true;
    return false;
  }

  function isStandalonePwa() {
    return Boolean(
      window.navigator.standalone === true ||
      (window.matchMedia && (
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches
      ))
    );
  }

  function getSavedFullscreenPref() {
    try {
      const raw = localStorage.getItem(FULLSCREEN_KEY);
      if (raw === '1') return true;
      if (raw === '0') return false;
    } catch {}
    return isAndroidApk();
  }

  let fullscreenEnabled = hasAndroidFullscreenBridge()
    ? getSavedFullscreenPref()
    : (canUseBrowserFullscreen() ? Boolean(getBrowserFullscreenEl()) : isStandalonePwa());

  function getFullscreenDescription() {
    if (hasAndroidFullscreenBridge()) {
      return 'Hide Android status & navigation bars (swipe edge to peek)';
    }
    if (canUseBrowserFullscreen()) {
      return 'Expand studio to fill the entire screen (Esc to exit)';
    }
    if (isStandalonePwa()) {
      return 'Edge-to-edge full-screen active via Home Screen app';
    }
    return 'Tap Share \u2192 Add to Home Screen for full-screen mode on iOS';
  }

  function syncFullscreenControls() {
    const chk = document.getElementById('p29FullscreenToggle');
    const desc = document.getElementById('p29FullscreenDesc');
    if (chk) chk.checked = Boolean(fullscreenEnabled);
    if (desc) desc.textContent = getFullscreenDescription();
  }

  function refreshEditorSoon() {
    if (typeof cm !== 'undefined' && cm) {
      setTimeout(() => { try { cm.refresh(); } catch {} }, 80);
    }
  }

  async function applyFullscreenMode(enabled, showToast = false, persist = true) {
    const target = Boolean(enabled);

    if (hasAndroidFullscreenBridge()) {
      fullscreenEnabled = target;
      if (persist) {
        try { localStorage.setItem(FULLSCREEN_KEY, fullscreenEnabled ? '1' : '0'); } catch {}
      }
      try { window.AndroidBridge.setFullscreen(fullscreenEnabled); } catch {}
      syncFullscreenControls();
      refreshEditorSoon();
      if (showToast) {
        showP29Toast(fullscreenEnabled ? 'Full-Screen Mode ON' : 'Full-Screen Mode OFF');
      }
      return;
    }

    if (canUseBrowserFullscreen()) {
      const el = document.documentElement;
      try {
        if (target) {
          if (!getBrowserFullscreenEl()) {
            if (typeof el.requestFullscreen === 'function') {
              try {
                await el.requestFullscreen({ navigationUI: 'hide' });
              } catch {
                await el.requestFullscreen();
              }
            } else if (typeof el.webkitRequestFullscreen === 'function') {
              el.webkitRequestFullscreen();
            }
          }
        } else if (getBrowserFullscreenEl()) {
          if (typeof document.exitFullscreen === 'function') {
            await document.exitFullscreen();
          } else if (typeof document.webkitExitFullscreen === 'function') {
            document.webkitExitFullscreen();
          }
        }
        fullscreenEnabled = target;
        if (persist) {
          try { localStorage.setItem(FULLSCREEN_KEY, fullscreenEnabled ? '1' : '0'); } catch {}
        }
        syncFullscreenControls();
        refreshEditorSoon();
        if (showToast) {
          showP29Toast(fullscreenEnabled ? 'Full-Screen Mode ON' : 'Full-Screen Mode OFF');
        }
      } catch {
        fullscreenEnabled = Boolean(getBrowserFullscreenEl());
        syncFullscreenControls();
        if (showToast) showP29Toast('Full-screen request blocked by browser', 2000);
      }
      return;
    }

    if (isStandalonePwa()) {
      fullscreenEnabled = true;
      syncFullscreenControls();
      if (showToast) showP29Toast('Edge-to-edge full-screen is active in Home Screen mode', 2000);
    } else {
      fullscreenEnabled = false;
      syncFullscreenControls();
      if (showToast) showP29Toast('On iOS, tap Share \u2192 Add to Home Screen for full-screen mode', 2400);
    }
  }

  if (hasAndroidFullscreenBridge()) {
    try { window.AndroidBridge.setFullscreen(Boolean(fullscreenEnabled)); } catch {}
  }

  const onBrowserFullscreenChange = () => {
    if (hasAndroidFullscreenBridge()) return;
    fullscreenEnabled = Boolean(getBrowserFullscreenEl());
    syncFullscreenControls();
    refreshEditorSoon();
  };
  document.addEventListener('fullscreenchange', onBrowserFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onBrowserFullscreenChange);
  window.setStudioFullscreen = (enabled) => applyFullscreenMode(Boolean(enabled), true, true);

  // Keep coding panel completely stagnant on tap (prevents Android WebView soft-keyboard focus-scroll jumps)
  function installStagnantTapGuard() {
    if (typeof cm === 'undefined' || !cm || cm.__lsTapGuard) return;
    cm.__lsTapGuard = true;
    const scroller = cm.getScrollerElement();
    if (!scroller) return;

    let tapScroll = null;
    let moved = false;
    let startX = 0, startY = 0;
    let guardUntil = 0;
    let vvRefreshTimer = null;

    const cancelTapGuard = () => {
      moved = true;
      tapScroll = null;
      guardUntil = 0;
    };

    const enforceScroll = () => {
      if (moved || !tapScroll || Date.now() > guardUntil) return;
      if (window.scrollY > 0 || window.scrollX > 0) {
        try { window.scrollTo(0, 0); } catch {}
      }
      if (Math.abs(scroller.scrollTop - tapScroll.top) > 12) {
        scroller.scrollTop = tapScroll.top;
      }
      if (Math.abs(scroller.scrollLeft - tapScroll.left) > 12) {
        scroller.scrollLeft = tapScroll.left;
      }
    };

    const ensureFocusedCursorVisible = () => {
      if (!cm.hasFocus()) return false;
      try {
        const coords = cm.cursorCoords(true, 'local');
        const visTop = scroller.scrollTop;
        const visBottom = visTop + scroller.clientHeight - 20;
        if (coords.bottom > visBottom || coords.top < visTop) {
          cancelTapGuard();
          cm.scrollIntoView(cm.getCursor(), 44);
          return true;
        }
      } catch {}
      return false;
    };

    scroller.addEventListener('pointerdown', (e) => {
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      tapScroll = { top: scroller.scrollTop, left: scroller.scrollLeft };
      guardUntil = Date.now() + 480;
    }, { passive: true });

    scroller.addEventListener('pointermove', (e) => {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) {
        cancelTapGuard();
      }
    }, { passive: true });

    scroller.addEventListener('pointercancel', cancelTapGuard, { passive: true });
    scroller.addEventListener('wheel', cancelTapGuard, { passive: true });
    cm.on('keydown', cancelTapGuard);
    cm.on('change', cancelTapGuard);

    const scheduleRestore = () => {
      if (moved || !tapScroll) return;
      guardUntil = Date.now() + 480;
      requestAnimationFrame(enforceScroll);
      setTimeout(enforceScroll, 120);
      setTimeout(enforceScroll, 280);
    };

    scroller.addEventListener('pointerup', scheduleRestore, { passive: true });
    cm.on('focus', scheduleRestore);

    const onViewportResize = () => {
      if (!moved && tapScroll && Date.now() <= guardUntil) {
        enforceScroll();
      }
      clearTimeout(vvRefreshTimer);
      vvRefreshTimer = setTimeout(() => {
        const prevTop = scroller.scrollTop;
        const prevLeft = scroller.scrollLeft;
        try { cm.refresh(); } catch {}
        if (ensureFocusedCursorVisible()) return;
        if (!moved && tapScroll && Date.now() <= guardUntil) {
          enforceScroll();
        } else if (Math.abs(scroller.scrollTop - prevTop) > 12) {
          scroller.scrollTop = prevTop;
          scroller.scrollLeft = prevLeft;
        }
      }, 90);
    };

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onViewportResize, { passive: true });
    }
    window.addEventListener('resize', onViewportResize, { passive: true });
  }
  window.setStudioUiZoom = (pct) => applyUiZoom(pct, true, true);

  applyUiZoom(uiZoomPct, false, false);

  window.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
      e.preventDefault();
      e.stopPropagation();
      applyUiZoom(uiZoomPct + 5, true);
    } else if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') {
      e.preventDefault();
      e.stopPropagation();
      applyUiZoom(uiZoomPct - 5, true);
    } else if (e.key === '0' || e.code === 'Numpad0') {
      e.preventDefault();
      e.stopPropagation();
      applyUiZoom(100, true);
    }
  }, true);

  function mountAppearanceZoomControl() {
    const appPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="appearance"]');
    if (!appPane) return;

    if (!document.getElementById('p29UiZoomRow')) {
      const row = document.createElement('div');
      row.id = 'p29UiZoomRow';
      row.className = 'gset-item';
      row.innerHTML = `
        <div class="gset-label">
          <b>Interface Scale (UI Zoom)</b>
          <span>Zoom the entire app screen in or out (Ctrl + / Ctrl &minus; / Ctrl 0)</span>
        </div>
        <div class="gset-ctrl" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button id="p29UiZoomDec" type="button" class="ghost-btn" style="height:26px;width:26px;padding:0;justify-content:center;" title="Zoom out (Ctrl -)">&minus;</button>
          <input id="p29UiZoomRange" type="range" min="70" max="125" step="5" value="${uiZoomPct}" style="width:92px;" />
          <button id="p29UiZoomInc" type="button" class="ghost-btn" style="height:26px;width:26px;padding:0;justify-content:center;" title="Zoom in (Ctrl +)">+</button>
          <span id="p29UiZoomVal" style="font-family:ui-monospace,monospace;font-size:11.5px;min-width:36px;text-align:right;font-weight:600;">${uiZoomPct}%</span>
          <button id="p29UiZoomReset" type="button" class="ghost-btn" style="height:26px;padding:0 7px;font-size:11px;" title="Reset to 100% (Ctrl 0)">100%</button>
        </div>
      `;
      const firstItem = appPane.querySelector('.gset-item');
      if (firstItem && firstItem.nextSibling) appPane.insertBefore(row, firstItem.nextSibling);
      else appPane.appendChild(row);

      document.getElementById('p29UiZoomDec').onclick = () => applyUiZoom(uiZoomPct - 5, true);
      document.getElementById('p29UiZoomInc').onclick = () => applyUiZoom(uiZoomPct + 5, true);
      document.getElementById('p29UiZoomReset').onclick = () => applyUiZoom(100, true);
      document.getElementById('p29UiZoomRange').addEventListener('input', (e) => {
        applyUiZoom(Number(e.target.value), false);
      });
    }

    if (!document.getElementById('p29FullscreenRow')) {
      const fsRow = document.createElement('div');
      fsRow.id = 'p29FullscreenRow';
      fsRow.className = 'gset-item';
      fsRow.innerHTML = `
        <div class="gset-label">
          <b>Full-Screen Mode</b>
          <span id="p29FullscreenDesc">${esc(getFullscreenDescription())}</span>
        </div>
        <div class="gset-ctrl">
          <input id="p29FullscreenToggle" type="checkbox" />
        </div>
      `;
      const zoomRow = document.getElementById('p29UiZoomRow');
      if (zoomRow && zoomRow.nextSibling) appPane.insertBefore(fsRow, zoomRow.nextSibling);
      else appPane.appendChild(fsRow);

      const fsToggle = document.getElementById('p29FullscreenToggle');
      fsToggle.checked = Boolean(fullscreenEnabled);
      fsToggle.addEventListener('change', (e) => {
        applyFullscreenMode(Boolean(e.target.checked), true, true);
      });
      syncFullscreenControls();
    }
  }

  // =========================================================================
  // SMART NON-REPEATING ENGINE READINESS & SETUP PANEL
  // =========================================================================
  const setupModal = document.createElement('div');
  setupModal.id = 'p29SetupModal';
  setupModal.innerHTML = `
    <div class="p29-card">
      <div class="p29-head">
        <h3>
          <span class="p29-head-icon">
            <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
          </span>
          Prepare LaTeX Engine
        </h3>
        <button id="p29SetupCloseBtn" type="button" class="ghost-btn" style="height:28px;padding:0 9px;">&#10005;</button>
      </div>
      <div class="p29-body">
        <div class="p29-ver-line">
          <span id="p29StorageSummary" style="font-size:11.8px;color:var(--muted);">Scanning local TeX storage...</span>
          <span id="p29StorageBadge" class="p29-pill warn">Checking</span>
        </div>

        <div style="font-size:12px;color:var(--muted);line-height:1.45;">
          One-time setup prepares your offline LaTeX packages so compiling articles, Beamer slides, math proofs, and books finishes in seconds.
        </div>

        <div id="p29KitList" class="p29-kit-list"></div>

        <div id="p29SetupProgWrap" style="display:none;flex-direction:column;gap:6px;">
          <div class="p29-ver-line" style="font-size:11.5px;">
            <span id="p29SetupPhase" style="color:var(--text);font-weight:500;">Preparing...</span>
            <b id="p29SetupPct" style="font-family:ui-monospace,monospace;">0%</b>
          </div>
          <div class="p29-prog-track"><div id="p29SetupFill" class="p29-prog-fill"></div></div>
        </div>

        <div id="p29SetupErr" style="display:none;color:var(--danger);font-size:11.6px;"></div>
      </div>
      <div class="p29-foot">
        <button id="p29SetupSkipBtn" type="button" class="ghost-btn" style="height:32px;">Later</button>
        <div style="display:flex;gap:8px;align-items:center;">
          <button id="p29SetupReverifyBtn" type="button" class="ghost-btn" style="height:32px;font-size:11.6px;display:none;">Re-verify</button>
          <button id="p29SetupCancelBtn" type="button" class="ghost-btn" style="height:32px;display:none;">Cancel</button>
          <button id="p29SetupStartBtn" type="button" class="primary" style="height:32px;padding:0 16px;">Download &amp; Prepare Selected</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(setupModal);

  const storageSummaryEl = document.getElementById('p29StorageSummary');
  const storageBadgeEl = document.getElementById('p29StorageBadge');
  const kitListEl = document.getElementById('p29KitList');
  const progWrapEl = document.getElementById('p29SetupProgWrap');
  const setupPhaseEl = document.getElementById('p29SetupPhase');
  const setupPctEl = document.getElementById('p29SetupPct');
  const setupFillEl = document.getElementById('p29SetupFill');
  const setupErrEl = document.getElementById('p29SetupErr');
  const setupStartBtn = document.getElementById('p29SetupStartBtn');
  const setupReverifyBtn = document.getElementById('p29SetupReverifyBtn');
  const setupCancelBtn = document.getElementById('p29SetupCancelBtn');
  const setupSkipBtn = document.getElementById('p29SetupSkipBtn');

  let setupPollTimer = null;
  let lastSetupData = null;
  let allKitsReadyNow = false;

  const closeSetupModal = () => {
    sessionStorage.setItem(SETUP_SKIP_KEY, '1');
    setupModal.classList.remove('open');
  };

  function renderSetupStatus(d) {
    lastSetupData = d;
    const kits = d.kits || [];
    const allReady = kits.length > 0 && kits.every(k => k.ready);
    const pendingCount = kits.filter(k => !k.ready).length;
    allKitsReadyNow = allReady;

    const fmtLabel = d.hasFormat ? 'Format Ready' : 'Format Pending';
    storageSummaryEl.textContent = `Local Cache: ${d.cachedFiles} files (${d.cacheSizeMb} MB) · ${fmtLabel}`;
    storageBadgeEl.textContent = allReady ? 'All Ready' : (d.needsSetup ? 'Setup Needed' : `${kits.length - pendingCount}/${kits.length} Ready`);
    storageBadgeEl.className = 'p29-pill ' + (allReady || !d.needsSetup ? 'ok' : 'warn');

    const running = Boolean(d.setup?.running);
    const curId = d.setup?.currentKitId;

    const prevChecked = new Map();
    kitListEl.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      if (!cb.dataset.wasReady) prevChecked.set(cb.value, cb.checked);
    });

    kitListEl.innerHTML = '';
    for (const k of kits) {
      const isCur = running && curId === k.id;
      const checked = k.ready ? false : (prevChecked.has(k.id) ? prevChecked.get(k.id) : true);
      const badgeHtml = isCur
        ? '<span class="p29-pill">Preparing...</span>'
        : (k.ready
            ? '<span class="p29-pill ok">&#10003; Ready</span>'
            : '<span class="p29-pill warn">Pending</span>');

      const row = document.createElement('label');
      row.className = 'p29-kit-row' + (isCur ? ' active' : '') + (k.ready ? ' ready' : '');
      row.innerHTML = `
        <input type="checkbox" value="${esc(k.id)}" ${k.ready ? 'data-was-ready="1"' : ''} ${checked ? 'checked' : ''} ${(running || k.ready || (k.required && !k.ready)) ? 'disabled' : ''} />
        <div class="p29-kit-info">
          <b>${esc(k.name)}</b>
          <span>${esc(k.desc)}</span>
        </div>
        ${badgeHtml}
      `;
      kitListEl.appendChild(row);
    }

    if (running || (d.setup?.percent > 0 && d.setup?.phase)) {
      progWrapEl.style.display = 'flex';
      setupPhaseEl.textContent = d.setup.phase || 'Preparing...';
      const pct = Math.max(0, Math.min(100, Number(d.setup.percent || 0)));
      setupPctEl.textContent = pct + '%';
      setupFillEl.style.width = pct + '%';
    } else {
      progWrapEl.style.display = 'none';
    }

    if (d.setup?.error) {
      setupErrEl.style.display = 'block';
      setupErrEl.textContent = d.setup.error;
    } else {
      setupErrEl.style.display = 'none';
    }

    setupCancelBtn.style.display = running ? 'inline-flex' : 'none';
    setupReverifyBtn.style.display = (!running && allReady) ? 'inline-flex' : 'none';
    setupSkipBtn.style.display = (!running && allReady) ? 'none' : 'inline-flex';
    setupStartBtn.disabled = running;
    setupStartBtn.classList.toggle('p29-btn-done', !running && allReady);

    if (running) {
      setupStartBtn.textContent = 'Preparing...';
    } else if (allReady) {
      setupStartBtn.textContent = '✓ Done — Start Writing';
    } else {
      setupStartBtn.textContent = `Prepare ${pendingCount} Pending Kit${pendingCount === 1 ? '' : 's'}`;
    }
  }

  let setupPollInFlight = false;
  async function pollSetupStatus(openIfNeeded = false) {
    if (setupPollInFlight) return null;
    setupPollInFlight = true;
    try {
      const r = await fetch('/api/studio/setup-status');
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) return null;
      renderSetupStatus(d);

      if (openIfNeeded && d.needsSetup && !sessionStorage.getItem(SETUP_SKIP_KEY)) {
        setupModal.classList.add('open');
      }

      if (d.setup?.running) {
        if (!setupPollTimer) {
          setupPollTimer = setInterval(() => pollSetupStatus(false), 600);
        }
      } else if (setupPollTimer) {
        clearInterval(setupPollTimer);
        setupPollTimer = null;
      }
      return d;
    } catch {
      return null;
    } finally {
      setupPollInFlight = false;
    }
  }

  function openEngineSetup() {
    setupModal.classList.add('open');
    pollSetupStatus(false);
  }
  window.openEngineSetup = openEngineSetup;

  async function triggerSetupRun(kits, force = false) {
    setupStartBtn.disabled = true;
    setupReverifyBtn.style.display = 'none';
    setupErrEl.style.display = 'none';
    progWrapEl.style.display = 'flex';
    setupPhaseEl.textContent = 'Starting engine preparation...';
    setupPctEl.textContent = '3%';
    setupFillEl.style.width = '3%';

    try {
      const r = await fetch('/api/studio/setup-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kits, force })
      });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Could not start setup');
      pollSetupStatus(false);
    } catch (err) {
      setupStartBtn.disabled = false;
      setupErrEl.style.display = 'block';
      setupErrEl.textContent = err.message;
    }
  }

  setupStartBtn.onclick = () => {
    if (allKitsReadyNow) {
      closeSetupModal();
      return;
    }
    const kits = [...kitListEl.querySelectorAll('input[type="checkbox"]:checked')].map(cb => cb.value);
    if (!kits.length) {
      closeSetupModal();
      return;
    }
    triggerSetupRun(kits, false);
  };

  setupReverifyBtn.onclick = () => {
    const allIds = (lastSetupData?.kits || []).map(k => k.id);
    if (allIds.length) triggerSetupRun(allIds, true);
  };

  setupCancelBtn.onclick = async () => {
    try { await fetch('/api/studio/setup-cancel', { method: 'POST' }); } catch {}
    pollSetupStatus(false);
  };

  document.getElementById('p29SetupCloseBtn').onclick = closeSetupModal;
  setupSkipBtn.onclick = closeSetupModal;

  // =========================================================================
  // POLISHED APP UPDATES MODAL & CLEAR "UPDATES" BUTTON (ZERO USERNAME SHOWN)
  // =========================================================================
  const UPDATE_ICON_SVG = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>';

  const modal = document.createElement('div');
  modal.id = 'p29Modal';
  modal.innerHTML = `
    <div class="p29-card">
      <div class="p29-head">
        <h3>
          <span class="p29-head-icon">${UPDATE_ICON_SVG}</span>
          App Updates
        </h3>
        <button id="p29CloseBtn" type="button" class="ghost-btn" style="height:28px;padding:0 9px;">&#10005;</button>
      </div>
      <div class="p29-body">
        <div class="p29-ver-line">
          <div>
            <div style="font-weight:650;font-size:13.2px;color:var(--text);">LoTusX Studio</div>
            <div style="font-size:11px;color:var(--muted);">by Lanzilotus · Projects &amp; settings stay safe</div>
          </div>
          <span id="p29CurVer" class="p29-pill">v1.0</span>
        </div>

        <div id="p29ResultBox" class="p29-box">
          Tap <b>Check for Updates</b> to see if a newer version of LoTusX Studio is available.
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <button id="p29OpenSetupBtn" type="button" class="ghost-btn" style="height:29px;font-size:11.6px;">Offline LaTeX Kits</button>
          <button id="p29AdvToggle" type="button" class="p29-adv-toggle">&#9656; Advanced options</button>
        </div>

        <div id="p29AdvPanel" style="display:none;flex-direction:column;gap:8px;padding-top:2px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="p29LocalZipBtn" type="button" class="ghost-btn" style="height:29px;font-size:11.5px;">Install Local Update (.zip)</button>
            <button id="p29DiagBtn" type="button" class="ghost-btn" style="height:29px;font-size:11.5px;">Engine Health Check</button>
          </div>
        </div>

        <input id="p29ZipFile" type="file" accept=".zip" hidden />
      </div>
      <div class="p29-foot">
        <button id="p29ApkBtn" type="button" class="ghost-btn" style="height:32px;display:none;">Download Full APK</button>
        <div style="flex:1;"></div>
        <button id="p29InstallBtn" type="button" class="primary" style="height:32px;padding:0 15px;display:none;">Install Update</button>
        <button id="p29CheckBtn" type="button" class="primary" style="height:32px;padding:0 15px;">Check for Updates</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const curVerEl = document.getElementById('p29CurVer');
  const resultBox = document.getElementById('p29ResultBox');
  const advToggle = document.getElementById('p29AdvToggle');
  const advPanel = document.getElementById('p29AdvPanel');
  const zipFileIn = document.getElementById('p29ZipFile');
  const checkBtn = document.getElementById('p29CheckBtn');
  const installBtn = document.getElementById('p29InstallBtn');
  const apkBtn = document.getElementById('p29ApkBtn');
  const localZipBtn = document.getElementById('p29LocalZipBtn');
  const diagBtn = document.getElementById('p29DiagBtn');

  let latestRemote = null;

  advToggle.onclick = () => {
    const open = advPanel.style.display === 'none';
    advPanel.style.display = open ? 'flex' : 'none';
    advToggle.innerHTML = open ? '&#9662; Hide advanced' : '&#9656; Advanced options';
  };
  document.getElementById('p29OpenSetupBtn').onclick = () => {
    modal.classList.remove('open');
    openEngineSetup();
  };

  async function loadCurrentVersion() {
    try {
      const r = await fetch('/api/studio/version');
      const d = await r.json();
      if (!d.ok) return;
      curVerEl.textContent = 'v' + (d.versionName || '1.0');

      if ((d.appMode || 'termux') === 'android') {
        const hb = document.getElementById('homeGitSyncBtn');
        if (hb) hb.style.display = 'none';
        const gb = document.getElementById('gsetGitSyncBtn');
        if (gb && gb.parentElement) gb.parentElement.style.display = 'none';
      }
    } catch {}
  }

  function finishRestartFlow(msg) {
    resultBox.innerHTML = `<b style="color:var(--success);">&#10003; ${esc(msg)}</b><br>Your projects and settings remain untouched.`;
    if (window.AndroidBridge && typeof window.AndroidBridge.restartEngine === 'function') {
      setTimeout(() => window.AndroidBridge.restartEngine(), 900);
    } else {
      resultBox.innerHTML += '<br><span style="color:var(--warn);">Restart the app to load the new version.</span>';
    }
  }

  async function checkOnlineUpdate(silent = false) {
    if (!silent) {
      checkBtn.disabled = true;
      installBtn.style.display = 'none';
      apkBtn.style.display = 'none';
      latestRemote = null;
      resultBox.textContent = 'Checking for updates...';
    }

    try {
      const r = await fetch('/api/studio/check-update');
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Could not reach update service.');

      const updBtn = document.getElementById('homeUpdaterBtn');
      if (updBtn) updBtn.classList.toggle('has-update', Boolean(d.reachable && d.hasUpdate));

      if (silent) return;
      if (!d.reachable) {
        resultBox.innerHTML = `<span style="color:var(--warn);">${esc(d.message)}</span>`;
        return;
      }
      latestRemote = d.remote;
      if (d.hasUpdate) {
        resultBox.innerHTML = `
          <b style="color:var(--success);">New Update Ready: v${esc(d.remote.versionName || '')}</b>
          <div style="margin-top:4px;color:var(--text);">${esc(d.remote.notes || 'Performance improvements and bug fixes.')}</div>
        `;
        if (d.remote.hasBundle || d.remote.bundleUrl) installBtn.style.display = 'inline-flex';
        if (d.remote.hasApk || d.remote.apkUrl) apkBtn.style.display = 'inline-flex';
      } else {
        resultBox.innerHTML = `<b style="color:var(--success);">&#10003; You're up to date!</b> (LoTusX Studio v${esc(d.current.versionName)})`;
      }
    } catch (err) {
      if (!silent) {
        resultBox.innerHTML = `<span style="color:var(--danger);">Could not check for updates: ${esc(err.message)}</span>`;
      }
    } finally {
      if (!silent) checkBtn.disabled = false;
    }
  }

  async function installOnlineUpdate() {
    if (!latestRemote) return;
    installBtn.disabled = true;
    checkBtn.disabled = true;
    resultBox.textContent = 'Downloading & installing update...';
    try {
      const r = await fetch('/api/studio/apply-update-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Update failed');
      finishRestartFlow(`Updated to v${d.meta?.versionName || ''}! Restarting...`);
    } catch (err) {
      resultBox.innerHTML = `<span style="color:var(--danger);">${esc(err.message)}</span>`;
    } finally {
      installBtn.disabled = false;
      checkBtn.disabled = false;
    }
  }

  async function runEngineDiag() {
    diagBtn.disabled = true;
    resultBox.textContent = 'Running LaTeX engine self-test...';
    try {
      const r = await fetch('/api/studio/diag?test=1');
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Diagnostic failed');
      const tc = d.testCompile;
      const okLine = tc && tc.ok
        ? `<b style="color:var(--success);">&#10003; Engine healthy!</b> Test PDF compiled in <b>${(tc.ms / 1000).toFixed(2)}s</b>.`
        : `<b style="color:var(--danger);">Test compile failed:</b> ${esc(tc ? (tc.stderr || tc.error || 'Unknown error') : 'Not run')}`;
      resultBox.innerHTML = `
        ${okLine}
        <div style="margin-top:6px;font-family:ui-monospace,monospace;font-size:11px;">
          Engine: ${esc(d.tectonicVersion || 'unknown')}<br>
          Offline cache: <b>${d.cachedFiles}</b> files (${d.cacheSizeMb} MB) · Format: <b>${d.hasFormats ? 'Ready' : 'Pending'}</b>
        </div>
      `;
    } catch (err) {
      resultBox.innerHTML = `<span style="color:var(--danger);">${esc(err.message)}</span>`;
    } finally {
      diagBtn.disabled = false;
    }
  }

  zipFileIn.addEventListener('change', async () => {
    const file = zipFileIn.files?.[0];
    zipFileIn.value = '';
    if (!file) return;
    localZipBtn.disabled = true;
    resultBox.textContent = `Applying ${file.name}...`;
    try {
      const fd = new FormData();
      fd.append('bundle', file);
      const { ok, data: d } = typeof window.lsFetchJson === 'function'
        ? await window.lsFetchJson('/api/studio/apply-update-zip', { method: 'POST', body: fd })
        : await fetch('/api/studio/apply-update-zip', { method: 'POST', body: fd }).then(async r => ({ ok: r.ok, data: await r.json() }));
      if (!ok || !d?.ok) throw new Error(d?.error || 'Update failed');
      finishRestartFlow(`Update applied (${d.updatedCount} files)! Restarting...`);
    } catch (err) {
      resultBox.innerHTML = `<span style="color:var(--danger);">${esc(err.message)}</span>`;
    } finally {
      localZipBtn.disabled = false;
    }
  });

  function openUpdaterModal() {
    modal.classList.add('open');
    loadCurrentVersion();
    checkOnlineUpdate(false);
  }
  window.openStudioUpdater = openUpdaterModal;

  document.getElementById('p29CloseBtn').onclick = () => modal.classList.remove('open');
  modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('open'); };
  setupModal.onclick = (e) => { if (e.target === setupModal) closeSetupModal(); };
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (modal.classList.contains('open')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      modal.classList.remove('open');
    } else if (setupModal.classList.contains('open')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeSetupModal();
    }
  }, true);
  checkBtn.onclick = () => checkOnlineUpdate(false);
  installBtn.onclick = installOnlineUpdate;
  localZipBtn.onclick = () => zipFileIn.click();
  diagBtn.onclick = runEngineDiag;
  apkBtn.onclick = () => { window.location.href = '/api/studio/download-apk'; };

  // Non-flickering Live Compile Phase watcher
  let progTimer = null;
  let progInFlight = false;
  function startCompileProgressWatcher() {
    const compileBtn = document.getElementById('compileBtn');
    if (!compileBtn) return;
    const obs = new MutationObserver(() => {
      if (compileBtn.disabled) {
        window.__lsCompilePhase = '';
        if (progTimer) return;
        let ticks = 0;
        progTimer = setInterval(async () => {
          ticks++;
          if (!compileBtn.disabled) {
            clearInterval(progTimer);
            progTimer = null;
            progInFlight = false;
            window.__lsCompilePhase = '';
            return;
          }
          if (ticks < 2 || progInFlight || typeof currentProject === 'undefined' || !currentProject) return;
          progInFlight = true;
          try {
            const r = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/compile-progress`);
            const d = await r.json().catch(() => ({}));
            if (d.active && d.progress && d.progress.phase) {
              window.__lsCompilePhase = d.progress.phase.replace(/\.\.\.$/, '');
            }
          } catch {} finally {
            progInFlight = false;
          }
        }, 900);
      } else {
        if (progTimer) {
          clearInterval(progTimer);
          progTimer = null;
        }
        progInFlight = false;
        window.__lsCompilePhase = '';
      }
    });
    obs.observe(compileBtn, { attributes: true, attributeFilter: ['disabled'] });
  }

  function mountEntryPoints() {
    loadCurrentVersion();
    mountAppearanceZoomControl();
    startCompileProgressWatcher();
    installStagnantTapGuard();

    const homeAnchor = document.getElementById('homeGitSyncBtn') || document.getElementById('homeThemeBtn');
    if (homeAnchor && homeAnchor.parentNode && !document.getElementById('homeUpdaterBtn')) {
      const btn = document.createElement('button');
      btn.id = 'homeUpdaterBtn';
      btn.type = 'button';
      btn.title = 'Check for LoTusX Studio Updates';
      btn.innerHTML = `${UPDATE_ICON_SVG}<span>Updates</span><span class="p29-upd-dot" title="Update available"></span>`;
      btn.onclick = openUpdaterModal;
      homeAnchor.parentNode.insertBefore(btn, homeAnchor);
    }

    const wfPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="workflow"]');
    if (wfPane && !document.getElementById('gsetUpdaterBtn')) {
      const row = document.createElement('div');
      row.style.cssText = 'border-top:1px solid var(--border);margin-top:8px;padding-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
      row.innerHTML = `
        <div class="gset-label"><b>Offline Engine &amp; App Updates</b><span>Prepare LaTeX kits or install the latest LoTusX Studio update</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button id="gsetSetupBtn" type="button" class="ghost-btn" style="height:30px;font-size:11.8px;">Prepare Engine</button>
          <button id="gsetUpdaterBtn" type="button" class="ghost-btn" style="height:30px;font-size:11.8px;">App Updates</button>
        </div>
      `;
      wfPane.appendChild(row);
      document.getElementById('gsetSetupBtn').onclick = () => {
        document.getElementById('genSettingsModal')?.classList.remove('open');
        openEngineSetup();
      };
      document.getElementById('gsetUpdaterBtn').onclick = () => {
        document.getElementById('genSettingsModal')?.classList.remove('open');
        openUpdaterModal();
      };
    }

    setTimeout(() => pollSetupStatus(true), 650);
    setTimeout(() => checkOnlineUpdate(true), 2200);
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(() => setTimeout(mountEntryPoints, 140), 98);
  } else {
    setTimeout(mountEntryPoints, 480);
  }
})();
