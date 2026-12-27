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
      cursor: pointer !important;
      user-select: none !important;
      transition: background-color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease, color 0.16s ease;
    }
    #statusPill:hover {
      border-color: var(--border-strong, rgba(255, 255, 255, 0.24));
      background: rgba(255, 255, 255, 0.07);
    }
    [data-theme="light"] #statusPill:hover {
      background: rgba(15, 23, 42, 0.06);
      border-color: rgba(15, 23, 42, 0.2);
    }
    #statusPill:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    #statusText {
      display: block !important;
      flex: 1 1 auto !important;
      min-width: 0 !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
    }
    #statusPill .ls-sp-caret {
      width: 11px;
      height: 11px;
      flex: 0 0 11px;
      opacity: 0.55;
      transition: opacity 0.15s ease, transform 0.16s ease;
    }
    #statusPill:hover .ls-sp-caret,
    #statusPill.err .ls-sp-caret,
    #statusPill.warn .ls-sp-caret {
      opacity: 0.95;
    }
    #statusPill[aria-expanded="true"] .ls-sp-caret {
      transform: rotate(180deg);
      opacity: 1;
    }

    @keyframes lsPillAttentionErr {
      0%, 100% { box-shadow: 0 0 0 0 rgba(248, 113, 113, 0.28); }
      50%      { box-shadow: 0 0 0 3px rgba(248, 113, 113, 0.16); }
    }
    @keyframes lsPillAttentionWarn {
      0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.30); }
      50%      { box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.16); }
    }
    .status-pill.warn {
      color: #fde68a;
      border-color: rgba(245, 158, 11, 0.45);
      background: rgba(245, 158, 11, 0.13);
      animation: lsPillAttentionWarn 2.4s ease-in-out infinite;
    }
    .status-pill.warn .status-dot {
      background: #f59e0b;
      box-shadow: 0 0 8px rgba(245, 158, 11, 0.75);
    }
    [data-theme="light"] .status-pill.warn {
      color: #b45309;
      border-color: rgba(217, 119, 6, 0.42);
      background: rgba(245, 158, 11, 0.12);
    }
    .status-pill.err {
      animation: lsPillAttentionErr 2.2s ease-in-out infinite;
    }
    .status-pill.err:hover {
      background: rgba(248, 113, 113, 0.18) !important;
      border-color: rgba(248, 113, 113, 0.62) !important;
    }
    .status-pill.warn:hover {
      background: rgba(245, 158, 11, 0.22) !important;
      border-color: rgba(245, 158, 11, 0.65) !important;
    }
    @media (prefers-reduced-motion: reduce) {
      .status-pill.err, .status-pill.warn { animation: none; }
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
      #statusPill .ls-sp-caret { display: none; }
    }

    /* ---------- NON-DISMISSING SETUP MODAL NUDGE ---------- */
    @keyframes p29CardNudge {
      0%, 100% { transform: translateX(0); }
      20%      { transform: translateX(-5px); }
      40%      { transform: translateX(5px); }
      60%      { transform: translateX(-3px); }
      80%      { transform: translateX(3px); }
    }
    .p29-card.p29-nudge {
      animation: p29CardNudge 0.34s ease;
      border-color: rgba(245, 158, 11, 0.65) !important;
    }

    /* ---------- DEDICATED LIVE STATUS & DETAILS POPOVER ---------- */
    #lsStatusPop {
      position: fixed;
      z-index: 168;
      width: 344px;
      max-width: calc(100vw - 20px);
      max-height: calc(100vh - 76px);
      overflow-y: auto;
      overflow-x: hidden;
      box-sizing: border-box;
      padding: 13px 14px;
      border-radius: 14px;
      background: rgba(16, 20, 30, 0.97);
      backdrop-filter: blur(20px) saturate(160%);
      -webkit-backdrop-filter: blur(20px) saturate(160%);
      border: 1px solid var(--border-strong, rgba(255, 255, 255, 0.14));
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.58);
      display: none;
      flex-direction: column;
      gap: 10px;
      font-size: 12px;
      color: var(--text);
    }
    [data-theme="light"] #lsStatusPop {
      background: rgba(255, 255, 255, 0.98);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 18px 44px rgba(15, 23, 42, 0.16);
      color: #0f172a;
    }
    #lsStatusPop.open {
      display: flex;
      animation: lsMenuUnfurl 0.17s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    .ls-sp-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .ls-sp-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 680;
      min-width: 0;
    }
    .ls-sp-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--faint, #64748b);
      flex-shrink: 0;
    }
    .ls-sp-dot.ok { background: #10b981; box-shadow: 0 0 8px rgba(16, 185, 129, 0.7); }
    .ls-sp-dot.err { background: #f87171; box-shadow: 0 0 8px rgba(248, 113, 113, 0.75); }
    .ls-sp-dot.warn { background: #f59e0b; box-shadow: 0 0 8px rgba(245, 158, 11, 0.75); }
    .ls-sp-dot.busy { background: var(--accent-hover); box-shadow: 0 0 8px rgba(var(--accent-rgb), 0.8); animation: pulse 1s infinite; }
    .ls-sp-badge {
      font-size: 10.2px;
      font-weight: 650;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--panel-2);
      border: 1px solid var(--border);
      color: var(--muted);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .ls-sp-badge.ok { background: rgba(16, 185, 129, 0.14); border-color: rgba(16, 185, 129, 0.34); color: #34d399; }
    .ls-sp-badge.err { background: rgba(248, 113, 113, 0.15); border-color: rgba(248, 113, 113, 0.38); color: #fca5a5; }
    .ls-sp-badge.warn { background: rgba(245, 158, 11, 0.15); border-color: rgba(245, 158, 11, 0.38); color: #fbbf24; }
    .ls-sp-badge.busy { background: rgba(var(--accent-rgb), 0.16); border-color: rgba(var(--accent-rgb), 0.4); color: var(--accent-light); }
    [data-theme="light"] .ls-sp-badge.ok { color: #047857; }
    [data-theme="light"] .ls-sp-badge.err { color: #b91c1c; }
    [data-theme="light"] .ls-sp-badge.warn { color: #b45309; }
    [data-theme="light"] .ls-sp-badge.busy { color: var(--accent-dark); }
    .ls-sp-summary {
      font-size: 11.7px;
      line-height: 1.45;
      color: var(--muted);
    }
    .ls-sp-metrics {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
    }
    .ls-sp-mcard {
      padding: 7px 6px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--bg);
      text-align: center;
      min-width: 0;
    }
    .ls-sp-mcard b {
      display: block;
      font-size: 12.6px;
      font-variant-numeric: tabular-nums;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ls-sp-mcard span {
      display: block;
      font-size: 9.8px;
      color: var(--muted);
      margin-top: 1px;
    }
    .ls-sp-errbox {
      padding: 8px 10px;
      border-radius: 9px;
      border: 1px solid rgba(248, 113, 113, 0.34);
      background: rgba(248, 113, 113, 0.09);
      color: #fecaca;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10.7px;
      line-height: 1.42;
      word-break: break-word;
      max-height: 86px;
      overflow-y: auto;
    }
    [data-theme="light"] .ls-sp-errbox {
      color: #991b1b;
      background: rgba(239, 68, 68, 0.08);
      border-color: rgba(220, 38, 38, 0.28);
    }
    .ls-sp-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .ls-sp-chip {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10px;
      padding: 2px 7px;
      border-radius: 6px;
      background: rgba(245, 158, 11, 0.14);
      border: 1px solid rgba(245, 158, 11, 0.34);
      color: #fde68a;
    }
    [data-theme="light"] .ls-sp-chip {
      color: #92400e;
      background: rgba(245, 158, 11, 0.12);
    }
    .ls-sp-actions {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-top: 2px;
    }
    .ls-sp-act-row {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .ls-sp-actions button {
      height: 31px;
      font-size: 11.6px;
      justify-content: center;
      flex: 1 1 auto;
      min-width: 0;
    }
    .ls-sp-hint-warn {
      color: #fbbf24 !important;
      font-weight: 500;
    }
    [data-theme="light"] .ls-sp-hint-warn {
      color: #b45309 !important;
    }
    .ls-sp-hint-ok {
      color: #34d399 !important;
    }
    [data-theme="light"] .ls-sp-hint-ok {
      color: #047857 !important;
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
      background: rgba(var(--accent-rgb), 0.075) !important;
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
      border-left: 2.3px solid var(--accent) !important;
      box-shadow: 0 0 6px rgba(var(--accent-rgb), 0.35);
    }
    [data-theme="light"] .cm-active-line-bg {
      background: rgba(var(--accent-rgb), 0.055) !important;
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
      border: 1px solid rgba(var(--accent-rgb), 0.4);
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
      border-color: rgba(var(--accent-rgb), 0.28);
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
      border: 1px solid rgba(var(--accent-rgb), 0.34) !important;
      background: rgba(var(--accent-rgb), 0.12) !important;
      color: var(--accent-hover) !important;
      font-size: 12px !important;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
    }
    #homeUpdaterBtn:hover {
      background: rgba(var(--accent-rgb), 0.22) !important;
      border-color: rgba(var(--accent-rgb), 0.55) !important;
    }
    [data-theme="light"] #homeUpdaterBtn {
      background: rgba(var(--accent-rgb), 0.09) !important;
      border-color: rgba(var(--accent-rgb), 0.28) !important;
      color: var(--accent-dark) !important;
    }
    [data-theme="light"] #homeUpdaterBtn:hover {
      background: rgba(var(--accent-rgb), 0.16) !important;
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
      background: linear-gradient(135deg, rgba(var(--accent-rgb), 0.24), rgba(var(--accent-rgb), 0.22));
      border: 1px solid rgba(var(--accent-rgb), 0.35);
      color: var(--accent-light);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    [data-theme="light"] .p29-head-icon {
      background: rgba(var(--accent-rgb), 0.1);
      color: var(--accent-dark);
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
      background: var(--accent-soft);
      color: var(--accent-hover);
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
      border-color: var(--accent);
      background: var(--accent-soft);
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
      background: linear-gradient(90deg, var(--accent), var(--accent), #10b981);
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

  // =========================================================================
  // SHARED LIVE STATUS STORE (powers #lsStatusPop across all packs)
  // =========================================================================
  const statusStore = (window.__lsStatusStore = Object.assign({
    compiling: false,
    compileStartedAt: 0,
    elapsedMs: 0,
    lastCompileAt: 0,
    durationMs: 0,
    rawPhase: '',
    phaseLabel: 'Idle',
    statusClass: '',
    statusText: 'Ready',
    modeLabel: '',
    cacheHit: false,
    passes: 0,
    downloadedPkgs: 0,
    engine: '',
    errorCount: 0,
    warningCount: 0,
    firstError: '',
    firstErrorLine: null,
    firstErrorFile: '',
    needsOnline: false,
    offlineReason: '',
    missingResources: [],
    project: '',
    mainFile: '',
    dismissedByUser: false,
    setup: {
      cachedFiles: 0,
      cacheSizeMb: '0.0',
      hasFormat: false,
      needsSetup: false,
      pendingKits: [],
      totalKits: 0,
      readyKits: 0,
      running: false,
      phase: '',
      percent: 0,
      error: '',
      dismissedByUser: false
    }
  }, window.__lsStatusStore || {}));
  statusStore.setup = Object.assign({
    cachedFiles: 0,
    cacheSizeMb: '0.0',
    hasFormat: false,
    needsSetup: false,
    pendingKits: [],
    totalKits: 0,
    readyKits: 0,
    running: false,
    phase: '',
    percent: 0,
    error: '',
    dismissedByUser: false
  }, statusStore.setup || {});

  let renderStatusPopoverFn = null;
  let syncSettingsSetupRowFn = null;

  window.__lsUpdateLiveStatus = function lsUpdateLiveStatus(patch) {
    if (!patch || typeof patch !== 'object') return statusStore;
    if (patch.setup && typeof patch.setup === 'object') {
      Object.assign(statusStore.setup, patch.setup);
    }
    const { setup: _ignoredSetup, turbo, ...rest } = patch;
    Object.assign(statusStore, rest);
    if (turbo && typeof turbo === 'object') {
      if (turbo.durationMs != null) statusStore.durationMs = turbo.durationMs;
      if (turbo.modeLabel != null) statusStore.modeLabel = turbo.modeLabel;
      if (turbo.cacheHit != null) statusStore.cacheHit = Boolean(turbo.cacheHit);
      if (turbo.passes != null) statusStore.passes = turbo.passes;
      if (turbo.downloadedPkgs != null) statusStore.downloadedPkgs = turbo.downloadedPkgs;
      if (turbo.engine != null) statusStore.engine = turbo.engine;
    }
    if (typeof syncSettingsSetupRowFn === 'function') syncSettingsSetupRowFn();
    if (typeof renderStatusPopoverFn === 'function' && statusPop.classList.contains('open')) {
      renderStatusPopoverFn();
    }
    return statusStore;
  };
  window.addEventListener('ls-status-change', () => {
    if (typeof syncSettingsSetupRowFn === 'function') syncSettingsSetupRowFn();
    if (typeof renderStatusPopoverFn === 'function' && statusPop.classList.contains('open')) {
      renderStatusPopoverFn();
    }
  });

  const nudgeSetupCard = () => {
    const card = setupModal.querySelector('.p29-card');
    if (!card) return;
    card.classList.remove('p29-nudge');
    void card.offsetWidth;
    card.classList.add('p29-nudge');
    setTimeout(() => card.classList.remove('p29-nudge'), 380);
  };

  const closeSetupModal = () => {
    sessionStorage.setItem(SETUP_SKIP_KEY, '1');
    setupModal.classList.remove('open');
    if (!allKitsReadyNow) {
      window.__lsUpdateLiveStatus({ setup: { dismissedByUser: true } });
      const pill = document.getElementById('statusPill');
      const isIdle = pill && !pill.classList.contains('busy') && !pill.classList.contains('err');
      if (isIdle && (statusStore.setup.needsSetup || (statusStore.missingResources && statusStore.missingResources.length > 0))) {
        if (typeof setStatus === 'function') {
          setStatus('Setup needed', 'warn');
        }
      }
    }
  };

  function renderSetupStatus(d) {
    lastSetupData = d;
    const kits = d.kits || [];
    const pendingKits = kits.filter(k => !k.ready);
    const allReady = kits.length > 0 && pendingKits.length === 0;
    const pendingCount = pendingKits.length;
    allKitsReadyNow = allReady;

    const fmtLabel = d.hasFormat ? 'Format Ready' : 'Format Pending';
    storageSummaryEl.textContent = `Local Cache: ${d.cachedFiles} files (${d.cacheSizeMb} MB) · ${fmtLabel}`;
    storageBadgeEl.textContent = allReady ? 'All Ready' : (d.needsSetup ? 'Setup Needed' : `${kits.length - pendingCount}/${kits.length} Ready`);
    storageBadgeEl.className = 'p29-pill ' + (allReady || !d.needsSetup ? 'ok' : 'warn');

    const running = Boolean(d.setup?.running);
    const curId = d.setup?.currentKitId;

    window.__lsUpdateLiveStatus({
      setup: {
        cachedFiles: Number(d.cachedFiles || 0),
        cacheSizeMb: String(d.cacheSizeMb || '0.0'),
        hasFormat: Boolean(d.hasFormat),
        needsSetup: Boolean(d.needsSetup),
        pendingKits: pendingKits.map(k => ({ id: k.id, name: k.name || k.id })),
        totalKits: kits.length,
        readyKits: kits.length - pendingCount,
        running,
        phase: d.setup?.phase || '',
        percent: Math.max(0, Math.min(100, Number(d.setup?.percent || 0))),
        error: d.setup?.error || '',
        dismissedByUser: allReady ? false : statusStore.setup.dismissedByUser
      }
    });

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
  // Never dismiss resource/engine setup prompt on accidental backdrop tap — require explicit button
  setupModal.onclick = (e) => {
    if (e.target === setupModal) nudgeSetupCard();
  };
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (statusPop.classList.contains('open')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeStatusPopover();
      return;
    }
    if (modal.classList.contains('open')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      modal.classList.remove('open');
    } else if (setupModal.classList.contains('open')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      nudgeSetupCard();
    }
  }, true);
  checkBtn.onclick = () => checkOnlineUpdate(false);
  installBtn.onclick = installOnlineUpdate;
  localZipBtn.onclick = () => zipFileIn.click();
  diagBtn.onclick = runEngineDiag;
  apkBtn.onclick = () => { window.location.href = '/api/studio/download-apk'; };

  // =========================================================================
  // DEDICATED LIVE STATUS & DETAILS POPOVER (#lsStatusPop)
  // =========================================================================
  const statusPop = document.createElement('div');
  statusPop.id = 'lsStatusPop';
  statusPop.setAttribute('role', 'dialog');
  statusPop.setAttribute('aria-label', 'Live Build Status');
  document.body.appendChild(statusPop);

  let statusPopTick = null;

  const fmtDuration = (ms) => {
    const n = Math.max(0, Number(ms) || 0);
    if (!n) return '–';
    if (n < 1000) return `${Math.round(n)}ms`;
    return `${(n / 1000).toFixed(n < 10000 ? 1 : 0)}s`;
  };

  function getPillVisualState() {
    const pill = document.getElementById('statusPill');
    const txtEl = document.getElementById('statusText');
    const cls = pill ? pill.className : '';
    const text = txtEl ? (txtEl.textContent || '').trim() : (statusStore.statusText || 'Ready');
    let state = '';
    if (cls.includes('busy')) state = 'busy';
    else if (cls.includes('err')) state = 'err';
    else if (cls.includes('warn')) state = 'warn';
    else if (cls.includes('ok')) state = 'ok';
    return { pill, state, text };
  }

  function resolveLiveStatusView() {
    const { state, text } = getPillVisualState();
    const s = statusStore;
    const setup = s.setup || {};
    const missingList = Array.isArray(s.missingResources) ? s.missingResources.filter(Boolean) : [];
    const pendingKits = Array.isArray(setup.pendingKits) ? setup.pendingKits : [];
    const needsSetupAction = Boolean(
      s.needsOnline ||
      missingList.length > 0 ||
      setup.needsSetup ||
      (pendingKits.length > 0 && setup.dismissedByUser)
    );

    const rawPhase = String(s.rawPhase || window.__lsCompilePhase || '');
    const lowPhase = (rawPhase + ' ' + text).toLowerCase();

    let tone = state || 'idle';
    let title = 'Idle';
    let badge = 'Ready';
    let summary = 'Ready to compile. Tap Compile (or press Ctrl+S) to build your PDF.';

    if (setup.running) {
      tone = 'busy';
      title = 'Preparing Engine';
      badge = `${Math.max(0, Math.min(100, Number(setup.percent || 0)))}%`;
      summary = setup.phase || 'Downloading and preparing offline LaTeX packages…';
    } else if (s.compiling || state === 'busy') {
      tone = 'busy';
      const elapsed = s.compileStartedAt ? Date.now() - s.compileStartedAt : (s.elapsedMs || 0);
      if (/download|fetch|pack|cache|hydrat/i.test(lowPhase)) {
        title = 'Downloading packages';
      } else if (/pass|rerun|typeset|bibtex|compile/i.test(lowPhase)) {
        title = 'Typesetting pass';
      } else if (/pdf|output|write|build|sync|pack/i.test(lowPhase)) {
        title = 'Building PDF';
      } else if (rawPhase) {
        title = rawPhase;
      } else {
        title = 'Compiling';
      }
      badge = elapsed > 0 ? fmtDuration(elapsed) : 'Running';
      summary = rawPhase
        ? `${rawPhase}${s.mainFile ? ` · ${s.mainFile}` : ''}`
        : `Building ${s.mainFile || 'your document'}…`;
    } else if (s.needsOnline || missingList.length > 0) {
      tone = 'warn';
      title = 'Missing Resources';
      badge = 'Action needed';
      summary = s.offlineReason || 'Some LaTeX packages or resources need to be downloaded before this project can compile.';
    } else if (state === 'err' || (s.errorCount > 0 && /error|fail/i.test(text))) {
      tone = 'err';
      title = 'Compile Error';
      badge = s.errorCount > 0 ? `${s.errorCount} error${s.errorCount === 1 ? '' : 's'}` : 'Failed';
      summary = s.firstError
        ? 'Compilation stopped with an error. Inspect the line below, open logs, or let AI fix it.'
        : (text || 'Compilation failed — open Compiler Logs for details.');
    } else if (state === 'warn' || setup.needsSetup) {
      tone = 'warn';
      title = setup.needsSetup ? 'Setup Needed' : 'Warning';
      badge = pendingKits.length ? `${pendingKits.length} pending` : 'Attention';
      summary = setup.needsSetup
        ? 'Offline LaTeX engine kits are still pending. Download them anytime to compile reliably offline.'
        : (text || 'Check status details below.');
    } else if (state === 'ok' && s.lastCompileAt > 0) {
      const hasWarn = s.warningCount > 0;
      tone = hasWarn ? 'warn' : 'ok';
      title = s.cacheHit ? 'Compiled (Cached)' : (hasWarn ? 'Compiled with warnings' : 'Compiled');
      badge = s.durationMs ? fmtDuration(s.durationMs) : 'OK';
      const parts = [];
      if (s.modeLabel) parts.push(`${s.modeLabel} mode`);
      if (s.passes > 0) parts.push(`${s.passes} pass${s.passes === 1 ? '' : 'es'}`);
      if (s.downloadedPkgs > 0) parts.push(`+${s.downloadedPkgs} pkg${s.downloadedPkgs === 1 ? '' : 's'} downloaded`);
      if (hasWarn) parts.push(`${s.warningCount} warning${s.warningCount === 1 ? '' : 's'}`);
      summary = parts.length ? `Finished cleanly · ${parts.join(' · ')}.` : `Compiled successfully${s.durationMs ? ` in ${fmtDuration(s.durationMs)}` : ''}.`;
    } else if (state === 'ok' && text) {
      tone = 'ok';
      title = text;
      badge = 'OK';
      summary = s.durationMs
        ? `Last compile finished in ${fmtDuration(s.durationMs)}.`
        : 'All systems ready.';
    } else if (text && !/^ready$/i.test(text)) {
      tone = 'idle';
      title = text;
      badge = 'Status';
      summary = 'Current editor activity status.';
    }

    return {
      tone,
      title,
      badge,
      summary,
      missingList,
      pendingKits,
      needsSetupAction,
      isErrorState: tone === 'err' || (s.errorCount > 0 && !s.needsOnline && !s.compiling)
    };
  }

  function renderStatusPopover() {
    const view = resolveLiveStatusView();
    const s = statusStore;
    const setup = s.setup || {};
    const timeVal = (s.compiling && s.compileStartedAt)
      ? fmtDuration(Date.now() - s.compileStartedAt)
      : (s.durationMs ? fmtDuration(s.durationMs) : '–');

    const filesVal = setup.totalKits > 0
      ? `${setup.readyKits}/${setup.totalKits} kits`
      : (s.downloadedPkgs > 0 ? `+${s.downloadedPkgs} pkg` : (setup.cachedFiles > 0 ? `${setup.cachedFiles} files` : '0'));

    const diagVal = (s.errorCount > 0 || s.warningCount > 0)
      ? `${s.errorCount}E / ${s.warningCount}W`
      : (s.compiling ? '…' : '0E / 0W');

    const errLine = s.firstError
      ? `${s.firstErrorFile ? s.firstErrorFile : ''}${s.firstErrorLine ? `:${s.firstErrorLine}` : ''}${s.firstErrorFile || s.firstErrorLine ? ' — ' : ''}${s.firstError}`
      : '';

    let extraHtml = '';
    if (setup.running) {
      const pct = Math.max(0, Math.min(100, Number(setup.percent || 0)));
      extraHtml += `
        <div style="display:flex;flex-direction:column;gap:5px;">
          <div class="p29-prog-track"><div class="p29-prog-fill" style="width:${pct}%;"></div></div>
          <div style="font-size:10.6px;color:var(--muted);">${esc(setup.phase || 'Preparing…')} (${pct}%)</div>
        </div>
      `;
    }
    if (view.missingList.length > 0) {
      extraHtml += `
        <div style="display:flex;flex-direction:column;gap:4px;">
          <span style="font-size:10.2px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;">Missing Resources</span>
          <div class="ls-sp-chips">${view.missingList.slice(0, 12).map(r => `<span class="ls-sp-chip">${esc(r)}</span>`).join('')}</div>
        </div>
      `;
    }
    if (errLine && (view.isErrorState || view.tone === 'err')) {
      extraHtml += `<div class="ls-sp-errbox">${esc(errLine)}</div>`;
    }
    if (setup.error) {
      extraHtml += `<div class="ls-sp-errbox">Setup error: ${esc(setup.error)}</div>`;
    }

    let actionsHtml = '';
    if (s.compiling) {
      actionsHtml = `
        <div class="ls-sp-act-row">
          <button id="lsSpCancelBtn" type="button" class="ghost-btn">Stop Compile</button>
          <button id="lsSpLogsBtn" type="button" class="ghost-btn">Open Compiler Logs</button>
        </div>
      `;
    } else if (view.needsSetupAction && view.isErrorState) {
      actionsHtml = `
        <button id="lsSpSetupBtn" type="button" class="primary">Download Resources / Prepare Engine</button>
        <div class="ls-sp-act-row">
          <button id="lsSpLogsBtn" type="button" class="ghost-btn">Open Compiler Logs</button>
          <button id="lsSpFixAiBtn" type="button" class="ai-btn">Fix with AI</button>
          <button id="lsSpRetryBtn" type="button" class="ghost-btn">Retry Compile</button>
        </div>
      `;
    } else if (view.needsSetupAction) {
      actionsHtml = `
        <button id="lsSpSetupBtn" type="button" class="primary">Download Resources / Prepare Engine</button>
        <div class="ls-sp-act-row">
          ${s.needsOnline ? '<button id="lsSpRetryBtn" type="button" class="ghost-btn">Retry Compile</button>' : ''}
          <button id="lsSpLogsBtn" type="button" class="ghost-btn">Open Compiler Logs</button>
        </div>
      `;
    } else if (view.isErrorState) {
      actionsHtml = `
        <div class="ls-sp-act-row">
          <button id="lsSpLogsBtn" type="button" class="ghost-btn">Open Compiler Logs</button>
          <button id="lsSpFixAiBtn" type="button" class="ai-btn">Fix with AI</button>
        </div>
        <button id="lsSpRetryBtn" type="button" class="primary">Retry Compile</button>
      `;
    } else {
      actionsHtml = `
        <div class="ls-sp-act-row">
          <button id="lsSpRetryBtn" type="button" class="primary">Recompile</button>
          <button id="lsSpLogsBtn" type="button" class="ghost-btn">Open Compiler Logs</button>
        </div>
        ${view.pendingKits.length > 0 ? '<button id="lsSpSetupBtn" type="button" class="ghost-btn">Download Resources / Prepare Engine</button>' : ''}
      `;
    }

    statusPop.innerHTML = `
      <div class="ls-sp-head">
        <div class="ls-sp-title">
          <span class="ls-sp-dot ${esc(view.tone)}"></span>
          <span>${esc(view.title)}</span>
        </div>
        <span class="ls-sp-badge ${esc(view.tone)}">${esc(view.badge)}</span>
      </div>
      <div class="ls-sp-summary">${esc(view.summary)}</div>
      <div class="ls-sp-metrics">
        <div class="ls-sp-mcard"><b>${esc(timeVal)}</b><span>${s.compiling ? 'Elapsed' : 'Build Time'}</span></div>
        <div class="ls-sp-mcard"><b>${esc(filesVal)}</b><span>${setup.totalKits > 0 ? 'Offline Kits' : 'Packages'}</span></div>
        <div class="ls-sp-mcard"><b>${esc(diagVal)}</b><span>Errors / Warn</span></div>
      </div>
      ${extraHtml}
      <div class="ls-sp-actions">${actionsHtml}</div>
    `;

    const setupBtn = document.getElementById('lsSpSetupBtn');
    if (setupBtn) {
      setupBtn.onclick = () => {
        closeStatusPopover();
        if (s.needsOnline && typeof window.openMissingPackagesPrompt === 'function' && !setup.needsSetup && !view.pendingKits.length) {
          window.openMissingPackagesPrompt();
        } else {
          openEngineSetup();
        }
      };
    }
    const logsBtn = document.getElementById('lsSpLogsBtn');
    if (logsBtn) {
      logsBtn.onclick = () => {
        closeStatusPopover();
        document.getElementById('logDrawer')?.classList.add('open');
      };
    }
    const fixAiBtn = document.getElementById('lsSpFixAiBtn');
    if (fixAiBtn) {
      fixAiBtn.onclick = () => {
        closeStatusPopover();
        if (typeof window.askAiWithPrompt === 'function') {
          window.askAiWithPrompt('Fix the compile error in my current file based on the compiler log and return the complete corrected .tex file.', true);
        } else {
          document.getElementById('fixErrorBtn')?.click();
        }
      };
    }
    const retryBtn = document.getElementById('lsSpRetryBtn');
    if (retryBtn) {
      retryBtn.onclick = () => {
        closeStatusPopover();
        if (typeof window.saveAndCompile === 'function') {
          window.saveAndCompile(false);
        }
      };
    }
    const cancelBtn = document.getElementById('lsSpCancelBtn');
    if (cancelBtn) {
      cancelBtn.onclick = () => {
        closeStatusPopover();
        document.getElementById('cancelCompileBtn')?.click();
      };
    }
  }
  renderStatusPopoverFn = renderStatusPopover;

  function closeStatusPopover() {
    statusPop.classList.remove('open');
    const pill = document.getElementById('statusPill');
    if (pill) pill.setAttribute('aria-expanded', 'false');
    if (statusPopTick) {
      clearInterval(statusPopTick);
      statusPopTick = null;
    }
  }

  function openStatusPopover(anchor) {
    if (statusPop.classList.contains('open')) {
      closeStatusPopover();
      return;
    }
    // Close sibling header popovers for clean UX
    document.getElementById('turboPop')?.classList.remove('open');
    document.getElementById('lsNetPopover')?.classList.remove('open');
    document.getElementById('lsWasmPopover')?.classList.remove('open');

    renderStatusPopover();
    statusPop.classList.add('open');
    if (anchor) anchor.setAttribute('aria-expanded', 'true');

    const r = (anchor || document.getElementById('statusPill'))?.getBoundingClientRect();
    if (r) {
      const pw = statusPop.offsetWidth || 344;
      statusPop.style.top = (r.bottom + 7) + 'px';
      statusPop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 10)) + 'px';
    }

    if (statusPopTick) clearInterval(statusPopTick);
    statusPopTick = setInterval(() => {
      if (!statusPop.classList.contains('open')) {
        clearInterval(statusPopTick);
        statusPopTick = null;
        return;
      }
      if (statusStore.compiling || statusStore.setup?.running) {
        renderStatusPopover();
      }
    }, 1000);
  }

  function wireStatusPillTrigger() {
    const pill = document.getElementById('statusPill');
    if (!pill || pill.dataset.lsStatusWired === '1') return;
    pill.dataset.lsStatusWired = '1';
    pill.setAttribute('role', 'button');
    pill.setAttribute('tabindex', '0');
    pill.setAttribute('aria-haspopup', 'true');
    pill.setAttribute('aria-expanded', 'false');
    pill.title = 'Live status & build details — tap to inspect';

    if (!pill.querySelector('.ls-sp-caret')) {
      const caret = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      caret.setAttribute('class', 'ic ls-sp-caret');
      caret.setAttribute('viewBox', '0 0 24 24');
      caret.setAttribute('aria-hidden', 'true');
      caret.innerHTML = '<polyline points="6 9 12 15 18 9"/>';
      pill.appendChild(caret);
    }

    pill.addEventListener('click', (e) => {
      e.stopPropagation();
      openStatusPopover(pill);
    });
    pill.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        openStatusPopover(pill);
      }
    });

    const txtEl = document.getElementById('statusText');
    const syncFromDom = () => {
      const { state, text } = getPillVisualState();
      statusStore.statusClass = state;
      statusStore.statusText = text;
      if (statusPop.classList.contains('open')) renderStatusPopover();
    };
    new MutationObserver(syncFromDom).observe(pill, { attributes: true, attributeFilter: ['class'] });
    if (txtEl) {
      new MutationObserver(syncFromDom).observe(txtEl, { childList: true, characterData: true, subtree: true });
    }
  }

  document.addEventListener('click', (e) => {
    if (statusPop.classList.contains('open') && !statusPop.contains(e.target) && !e.target.closest?.('#statusPill')) {
      closeStatusPopover();
    }
  });
  window.addEventListener('resize', closeStatusPopover);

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
            if (!compileBtn.disabled) return;
            if (d.active && d.progress && d.progress.phase) {
              const cleanPhase = d.progress.phase.replace(/\.\.\.$/, '');
              window.__lsCompilePhase = cleanPhase;
              window.__lsUpdateLiveStatus({
                compiling: true,
                rawPhase: cleanPhase,
                setup: typeof d.progress.percent === 'number' ? { percent: d.progress.percent } : undefined
              });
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

  function syncSettingsSetupRow() {
    const btn = document.getElementById('gsetSetupBtn');
    const hint = document.getElementById('gsetSetupHint');
    const setup = statusStore.setup || {};
    const pendingCount = Array.isArray(setup.pendingKits) ? setup.pendingKits.length : 0;
    const needsDl = Boolean(setup.needsSetup || pendingCount > 0 || statusStore.needsOnline || (statusStore.missingResources && statusStore.missingResources.length > 0));
    if (btn) {
      btn.textContent = needsDl ? 'Download Resources / Prepare Engine' : 'Prepare Engine';
      btn.classList.toggle('primary', needsDl);
      btn.classList.toggle('ghost-btn', !needsDl);
    }
    if (hint) {
      if (needsDl) {
        hint.className = 'ls-sp-hint-warn';
        hint.textContent = pendingCount > 0
          ? `Setup needed — ${pendingCount} kit${pendingCount === 1 ? '' : 's'} pending`
          : 'Resources needed — tap to download offline packages';
      } else if (setup.totalKits > 0) {
        hint.className = 'ls-sp-hint-ok';
        hint.textContent = `All ${setup.totalKits} offline kit${setup.totalKits === 1 ? '' : 's'} ready (${setup.cachedFiles} files cached)`;
      } else {
        hint.className = '';
        hint.textContent = 'Prepare LaTeX kits or install the latest LoTusX Studio update';
      }
    }
  }
  syncSettingsSetupRowFn = syncSettingsSetupRow;

  function mountEntryPoints() {
    loadCurrentVersion();
    mountAppearanceZoomControl();
    wireStatusPillTrigger();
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
      row.id = 'gsetSetupRow';
      row.style.cssText = 'border-top:1px solid var(--border);margin-top:8px;padding-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
      row.innerHTML = `
        <div class="gset-label"><b>Offline Engine &amp; App Updates</b><span id="gsetSetupHint">Prepare LaTeX kits or install the latest LoTusX Studio update</span></div>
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
      syncSettingsSetupRow();
    }

    setTimeout(() => pollSetupStatus(true), 650);
    setTimeout(() => checkOnlineUpdate(true), 2200);
  }

  // Wire #statusPill early so clicks work even before delayed entry mounts
  wireStatusPillTrigger();

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(() => setTimeout(mountEntryPoints, 140), 98);
  } else {
    setTimeout(mountEntryPoints, 480);
  }
})();
