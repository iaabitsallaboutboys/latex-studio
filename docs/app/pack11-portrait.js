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
    .mof-main-wrap {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .mof-main-row {
      width: 100%;
      min-height: 36px;
      padding: 6px 10px;
      border: none;
      border-radius: 9px;
      background: transparent;
      color: var(--text);
      font-size: 12.8px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      text-align: left;
      transition: background 0.14s ease;
    }
    .mof-main-row:hover {
      background: var(--chic-hover-bg, var(--accent-soft));
    }
    .mof-main-row .ic {
      color: var(--muted);
      flex-shrink: 0;
    }
    .mof-main-row .mof-main-lbl {
      font-size: 12.6px;
      font-weight: 500;
      color: var(--text);
      flex-shrink: 0;
    }
    .mof-main-pill {
      margin-left: auto;
      max-width: 132px;
      height: 24px;
      padding: 0 9px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--panel-2);
      color: var(--text);
      font-size: 11.4px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      transition: border-color 0.14s ease, background 0.14s ease;
    }
    .mof-main-row[aria-expanded="true"] .mof-main-pill {
      border-color: var(--accent);
      background: var(--accent-soft);
      color: var(--text);
    }
    .mof-main-chev {
      width: 14px;
      height: 14px;
      color: var(--muted);
      flex-shrink: 0;
      transition: transform 0.18s ease;
    }
    .mof-main-row[aria-expanded="true"] .mof-main-chev {
      transform: rotate(180deg);
    }
    .mof-main-list {
      display: none;
      flex-direction: column;
      gap: 2px;
      margin: 0 6px 4px;
      padding: 4px;
      max-height: 168px;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      border-radius: 10px;
      border: 1px solid var(--border-strong);
      background: var(--bg);
    }
    [data-theme="light"] .mof-main-list {
      background: #f8fafc;
      border-color: rgba(15, 23, 42, 0.12);
    }
    .mof-main-list.open {
      display: flex;
    }
    .mof-main-opt {
      width: 100%;
      min-height: 30px;
      padding: 5px 8px;
      border: none;
      border-radius: 7px;
      background: transparent;
      color: var(--text);
      font-size: 12px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 7px;
      cursor: pointer;
      text-align: left;
      transition: background 0.12s ease;
    }
    .mof-main-opt:hover {
      background: var(--panel-2);
    }
    .mof-main-opt.active {
      background: var(--accent-soft);
      color: var(--accent-hover);
      font-weight: 600;
    }
    [data-theme="light"] .mof-main-opt.active {
      color: var(--accent-dark);
    }
    .mof-main-opt .mof-opt-name {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .mof-main-opt .mof-opt-chk {
      width: 14px;
      flex-shrink: 0;
      text-align: center;
      font-size: 12px;
      color: var(--accent);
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
        display: inline-flex !important;
        width: 34px !important;
        height: 34px !important;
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
        padding: 0 11px !important;
        font-size: 12.5px !important;
      }
      #compileBtn span {
        display: inline !important;
      }
      #cancelCompileBtn {
        height: 34px !important;
        width: 34px !important;
        min-width: 34px !important;
        padding: 0 !important;
        justify-content: center !important;
        overflow: hidden !important;
        flex-shrink: 0 !important;
      }
      #cancelCompileBtn span {
        display: none !important;
      }
      #cancelCompileBtn::before {
        content: "\\25A0";
        font-size: 13px;
        line-height: 1;
      }
      #statusPill {
        order: 4;
        flex: 1 1 0 !important;
        min-width: 0 !important;
        width: auto !important;
        max-width: 132px !important;
        height: 34px !important;
        padding: 0 8px !important;
        gap: 5px !important;
        overflow: hidden !important;
      }
      #statusPill .dot {
        flex-shrink: 0 !important;
      }
      #statusText {
        font-size: 11.5px !important;
        min-width: 0 !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
      }
      #statusPill .ls-sp-caret {
        display: none !important;
      }
      header .toolbar-right {
        order: 6;
        margin-left: auto !important;
        gap: 4px !important;
        flex-shrink: 0;
        align-items: center;
      }
      header .toolbar-right > :not(#mobileOverflowBtn):not(#toggleSideBtn):not(#lsNetPill) {
        display: none !important;
      }
      #lsNetPill {
        display: inline-flex !important;
      }
      #mobileOverflowBtn {
        display: inline-flex !important;
        width: 34px !important;
        height: 34px !important;
      }

      /* Phones default to single-pane Code | PDF, but honor explicit Split selection from ⋯ */
      #mobileViewSwitchBar {
        display: flex !important;
      }
      body.p11-phone-split #mobileViewSwitchBar {
        display: none !important;
      }
      #splitStage.layout-focus #resizer,
      #splitStage.layout-focus #pdfPane,
      #splitStage.layout-pdf #resizer,
      #splitStage.layout-pdf #editorPane {
        display: none !important;
      }
      #splitStage.layout-focus #editorPane,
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
      #splitStage.layout-split {
        flex-direction: row !important;
      }
      #splitStage.layout-split.split-swapped {
        flex-direction: row-reverse !important;
      }
      #splitStage.layout-split #editorPane,
      #splitStage.layout-split #pdfPane {
        display: flex !important;
        min-width: 110px !important;
        height: 100% !important;
      }
      #splitStage.layout-split #resizer {
        display: block !important;
        width: 10px !important;
        height: auto !important;
        touch-action: none;
      }
      #splitStage.layout-vertical {
        flex-direction: column !important;
      }
      #splitStage.layout-vertical.split-swapped {
        flex-direction: column-reverse !important;
      }
      #splitStage.layout-vertical #editorPane,
      #splitStage.layout-vertical #pdfPane {
        display: flex !important;
        min-height: 110px !important;
        width: 100% !important;
      }
      #splitStage.layout-vertical #resizer {
        display: block !important;
        height: 10px !important;
        width: 100% !important;
        touch-action: none;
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
      #mobileViewSwitchBar {
        display: none !important;
      }
      .ls-side-backdrop {
        display: none !important;
      }
    }
    /* Adaptive Header Stage 2 (Tight) & Stage 3 (Overflow Guard) — Any Width or Zoom */
    header.ls-hdr-tight {
      gap: 4px !important;
      padding-left: 8px !important;
      padding-right: 8px !important;
    }
    header.ls-hdr-tight .spacer {
      min-width: 4px !important;
    }
    header.ls-hdr-tight .toolbar-right {
      gap: 4px !important;
    }
    header.ls-hdr-tight .brand-stack {
      display: none !important;
    }
    header.ls-hdr-tight .seg-group select,
    header.ls-hdr-tight .seg-group .ls-sel-btn {
      max-width: 96px !important;
      font-size: 11.5px !important;
    }
    header.ls-hdr-tight #mainFileSelect,
    header.ls-hdr-tight #mainFileSelect + .ls-sel-btn {
      max-width: 76px !important;
    }
    header.ls-hdr-tight #unifiedExportBtn .erg-btn-txt,
    header.ls-hdr-tight #logsBtn span,
    header.ls-hdr-tight #newProjectBtn span,
    header.ls-hdr-tight #lsNetPill .ls-net-lbl,
    header.ls-hdr-tight #autoCompileBtn span,
    header.ls-hdr-tight #fsToggleBtn span {
      display: none !important;
    }
    header.ls-hdr-tight #lsNetPill {
      width: 28px !important;
      padding: 0 !important;
      justify-content: center !important;
    }
    header.ls-hdr-has-overflow #mobileOverflowBtn {
      display: inline-flex !important;
    }
    .ls-hdr-spilled {
      display: none !important;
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
       6. UNIVERSAL PORTRAIT & LANDSCAPE MODAL HARDENING
       ===================================================================== */
    .cstudio-modal,
    .gset-modal,
    .hist-modal,
    .p14-modal,
    .ch-modal,
    .p13-modal,
    .ide-modal,
    .ms-modal,
    .tz-modal,
    .spen-modal,
    .bm-dialog,
    .p20-card,
    .p28-git-card,
    .p29-card,
    .p30-card,
    .ls-nc-card {
      display: flex !important;
      flex-direction: column !important;
      max-height: calc(100dvh - 16px) !important;
      max-width: calc(100vw - 16px) !important;
      overflow: hidden !important;
      box-sizing: border-box !important;
    }
    .modal:not(.cstudio-modal):not(.gset-modal):not(.hist-modal):not(.p14-modal):not(.ch-modal):not(.p13-modal):not(.ide-modal):not(.ms-modal):not(.tz-modal):not(.spen-modal):not(.p29-card):not(.p30-card) {
      display: flex !important;
      flex-direction: column !important;
      max-height: calc(100dvh - 16px) !important;
      max-width: calc(100vw - 16px) !important;
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch;
      box-sizing: border-box !important;
    }
    .cstudio-head,
    .cstudio-tabs,
    .cstudio-foot,
    .gset-head,
    .gset-tabs,
    .gset-nav,
    .gset-foot,
    .hist-head,
    .hist-create-bar,
    .p14-head,
    .p13-head,
    .p13-foot,
    .ide-modal-head,
    .ide-modal-bar,
    .ms-head,
    .ms-tabs,
    .tz-head,
    .tz-tabs,
    .bm-head,
    .bm-foot,
    .p20-foot,
    .p28-git-head,
    .p28-git-foot,
    .p29-head,
    .p29-foot,
    .p30-head,
    .p30-foot,
    .ls-nc-head,
    .ls-nc-foot,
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
      -webkit-overflow-scrolling: touch;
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
    .p14-body,
    .p13-body,
    .ide-modal-body,
    .bm-body,
    .p28-git-body,
    .p29-body,
    .p30-body,
    .ls-nc-body {
      flex: 1 1 auto !important;
      min-height: 0 !important;
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch;
    }

    /* Inline Code | PDF Switcher in header on landscape phones */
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

    /* =====================================================================
       7. SHORT LANDSCAPE HEIGHT (UNIFIED <= 560px)
       ===================================================================== */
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
      #cancelCompileBtn,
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
      .modal-bg,
      #lsNetCompileModal,
      #bookMergerModal,
      #p29Modal,
      #p29SetupModal {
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
      #homeOverlay .proj-thumb,
      #homeOverlay .proj-preview {
        height: 118px !important;
        min-height: 110px !important;
      }
    }

    /* =====================================================================
       8. HOME DASHBOARD MOBILE VERTICAL OPTIMIZATION (<= 767px OR <= 560px)
       ===================================================================== */
    @media (max-width: 767px), (max-height: 560px) {
      :root {
        --ls-home-topbar-h: 44px;
      }
      #homeOverlay {
        overflow-y: auto !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch;
      }
      #homeOverlay .home-topbar {
        position: sticky !important;
        top: 0 !important;
        z-index: 25 !important;
        height: calc(44px + env(safe-area-inset-top, 0px)) !important;
        min-height: calc(44px + env(safe-area-inset-top, 0px)) !important;
        padding: env(safe-area-inset-top, 0px) 12px 0 !important;
        gap: 8px !important;
        flex-shrink: 0 !important;
      }
      #homeOverlay .home-topbar .brand-mark {
        width: 26px !important;
        height: 26px !important;
      }
      #homeOverlay .home-topbar .brand-mark img {
        width: 26px !important;
        height: 26px !important;
      }
      #homeOverlay .home-subbar {
        position: static !important;
        flex-shrink: 0 !important;
        padding: 10px 12px 8px !important;
        gap: 8px !important;
      }
      #homeOverlay .home-controls {
        justify-content: flex-start !important;
        width: 100% !important;
        gap: 6px !important;
      }
      #homeOverlay .home-search {
        flex: 1 1 150px !important;
        width: auto !important;
      }
      #homeOverlay #p18FilterBar,
      #homeOverlay .p18-filter-bar {
        position: static !important;
        flex-shrink: 0 !important;
        padding: 6px 12px !important;
        gap: 6px !important;
        flex-wrap: nowrap !important;
        overflow-x: auto !important;
        overflow-y: hidden !important;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
      }
      #homeOverlay #p18FilterBar::-webkit-scrollbar,
      #homeOverlay .p18-filter-bar::-webkit-scrollbar {
        display: none;
      }
      #homeOverlay .p18-chips {
        flex-wrap: nowrap !important;
        flex-shrink: 0 !important;
        gap: 6px !important;
      }
      #homeOverlay .p18-chip,
      #homeOverlay .p18-filter-bar > * {
        flex-shrink: 0 !important;
        white-space: nowrap !important;
      }
      #homeOverlay #homePendingBanner,
      #homeOverlay .home-pending-banner {
        margin: 8px 12px 0 !important;
        padding: 8px 10px !important;
        flex-shrink: 0 !important;
      }
      #homeOverlay #homeBody,
      #homeOverlay .home-body {
        flex: 0 0 auto !important;
        overflow: visible !important;
        padding: 12px 12px 36px !important;
      }
    }

    /* Narrow Modals & Compiler Logs Close Button Fix */
    @media (max-width: 540px) {
      .modal-bg,
      #p29Modal,
      #p29SetupModal {
        padding: max(8px, var(--ls-safe-top, env(safe-area-inset-top, 0px))) max(8px, var(--ls-safe-right, env(safe-area-inset-right, 0px))) max(8px, var(--ls-safe-bottom, env(safe-area-inset-bottom, 0px))) max(8px, var(--ls-safe-left, env(safe-area-inset-left, 0px))) !important;
      }
      .modal,
      .gset-modal,
      .cstudio-modal,
      .p29-card,
      .p30-card {
        width: calc(100vw - 16px) !important;
        max-width: calc(100vw - 16px) !important;
        max-height: calc(100dvh - max(16px, var(--ls-safe-top, 0px)) - max(16px, var(--ls-safe-bottom, 0px))) !important;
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
      .log-head {
        padding: 0 8px !important;
        gap: 5px !important;
      }
      .log-head > span {
        flex: 1 1 40px !important;
        min-width: 0 !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
      }
      .log-head > .spacer {
        display: none !important;
      }
      #fullCompileBtn,
      #cleanAuxBtn,
      #fixErrorBtn {
        padding: 0 6px !important;
        font-size: 10.5px !important;
        flex-shrink: 0 !important;
        white-space: nowrap !important;
      }
      #closeLogsBtn {
        flex-shrink: 0 !important;
        width: 26px !important;
        height: 26px !important;
      }
    }

    @media (max-width: 430px) {
      .tpl-grid,
      .proj-grid {
        grid-template-columns: 1fr !important;
      }
    }

    /* Fullscreen Button & First-Time Mobile Tip Banner */
    #homeFullscreenBtn.fs-active {
      background: var(--accent-soft);
      border-color: rgba(var(--accent-rgb), 0.45);
      color: var(--accent-hover);
    }
    #lsFullscreenTip {
      position: fixed;
      left: 50%;
      bottom: calc(14px + env(safe-area-inset-bottom, 0px));
      transform: translateX(-50%);
      z-index: 260;
      display: flex;
      align-items: center;
      gap: 8px;
      max-width: calc(100vw - 24px);
      padding: 8px 10px 8px 12px;
      border-radius: 12px;
      background: rgba(18, 22, 34, 0.94);
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: 0 14px 34px rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      color: var(--text);
      font-size: 11.8px;
      line-height: 1.35;
      transition: opacity 0.2s ease, transform 0.2s ease;
    }
    [data-theme="light"] #lsFullscreenTip {
      background: rgba(255, 255, 255, 0.97);
      border-color: rgba(15, 23, 42, 0.14);
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.18);
    }
    #lsFullscreenTip.hiding {
      opacity: 0;
      transform: translate(-50%, 10px);
      pointer-events: none;
    }
    #lsFullscreenTip .ls-fst-txt {
      flex: 1 1 auto;
      min-width: 0;
    }
    #lsFullscreenTip .ls-fst-go {
      height: 26px;
      padding: 0 9px;
      border-radius: 7px;
      border: 1px solid rgba(var(--accent-rgb), 0.45);
      background: var(--accent-soft);
      color: var(--text);
      font-size: 11.2px;
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
      cursor: pointer;
    }
    #lsFullscreenTip .ls-fst-close {
      width: 24px;
      height: 24px;
      padding: 0;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: var(--muted);
      flex-shrink: 0;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    #lsFullscreenTip .ls-fst-close:hover {
      background: var(--panel-2);
      color: var(--text);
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
  let phoneExplicitSplit = false;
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
    if (window.userZoomLocked) return;
    setTimeout(() => {
      if (window.userZoomLocked) return;
      if (typeof window.lsFitPdfWidth === 'function' && typeof currentPdfDoc !== 'undefined' && currentPdfDoc) {
        window.lsFitPdfWidth(true);
      }
    }, 240);
  }

  window.__lsOnCompileSuccessPhoneAutoPdf = function(isAuto) {
    if (isAuto) return;
    if (window.innerWidth > MOBILE_BP) return;
    const homeEl = document.getElementById('homeOverlay');
    if (homeEl && homeEl.classList.contains('open')) return;
    if (!splitStage || !splitStage.classList.contains('layout-focus')) return;
    lastMobileView = 'pdf';
    applyLayoutMode('pdf', false);
    syncMobileSwitcher();
    if (!window.userZoomLocked) {
      fitPdfSafely();
    }
  };

  function refreshEditorSafely() {
    if (typeof cm !== 'undefined' && cm) {
      setTimeout(() => {
        if (window.__lsLayoutAnimating) return;
        try { cm.refresh(); } catch {}
      }, 240);
    }
  }

  // =========================================================================
  // 2. SLEEK SLIM CODE | PDF SEGMENTED SWITCHER
  // =========================================================================
  function syncMobileSwitcher() {
    if (!splitStage) return;
    const isPhone = window.innerWidth <= MOBILE_BP;
    const isSplit = splitStage.classList.contains('layout-split') || splitStage.classList.contains('layout-vertical');
    document.body.classList.toggle('p11-phone-split', isPhone && isSplit);
    if (!switchBar) return;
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

    // Phone View Layout section
    if (isPhone && splitStage) {
      const curMode = splitStage.classList.contains('layout-pdf')
        ? 'pdf'
        : splitStage.classList.contains('layout-vertical')
          ? 'vertical'
          : splitStage.classList.contains('layout-split')
            ? 'split'
            : 'focus';
      const isInSplit = curMode === 'split' || curMode === 'vertical';
      addHdr('View Layout');
      addItem('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>', 'Code Only', curMode === 'focus' ? 'Active' : '', () => {
        phoneExplicitSplit = false;
        lastMobileView = 'focus';
        applyLayoutMode('focus', false);
        syncMobileSwitcher();
        refreshEditorSafely();
      });
      addItem('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>', 'PDF Only', curMode === 'pdf' ? 'Active' : '', () => {
        phoneExplicitSplit = false;
        lastMobileView = 'pdf';
        applyLayoutMode('pdf', false);
        syncMobileSwitcher();
        fitPdfSafely();
      });
      addItem('<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/>', 'Split Side-by-Side', curMode === 'split' ? 'Active' : '', () => {
        phoneExplicitSplit = true;
        applyLayoutMode('split', false);
        syncMobileSwitcher();
        refreshEditorSafely();
        fitPdfSafely();
      });
      addItem('<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="12" x2="21" y2="12"/>', 'Split Top / Bottom', curMode === 'vertical' ? 'Active' : '', () => {
        phoneExplicitSplit = true;
        applyLayoutMode('vertical', false);
        syncMobileSwitcher();
        refreshEditorSafely();
        fitPdfSafely();
      });
      if (isInSplit && typeof window.__lsToggleSplitSwap === 'function') {
        const swapped = Boolean(typeof window.__lsIsSplitSwapped === 'function' && window.__lsIsSplitSwapped());
        addItem('<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>', 'Swap Split Sides', swapped ? 'PDF first' : 'Code first', () => {
          window.__lsToggleSplitSwap();
        });
      }
      addDiv();
    }

    // Workspace section
    addHdr('Workspace');
    if (isPhone && mainFileSel && mainFileOptions.length > 0) {
      const wrap = document.createElement('div');
      wrap.className = 'mof-main-wrap';

      const curOpt = mainFileOptions.find(o => o.value === curMainFile) || mainFileOptions[0];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'mofMainFileBtn';
      btn.className = 'mof-main-row';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'mofMainFileList');
      btn.innerHTML =
        `${svgIc('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>')}` +
        `<span class="mof-main-lbl">Main</span>` +
        `<span class="mof-main-pill"></span>` +
        `<svg class="mof-main-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;
      btn.querySelector('.mof-main-pill').textContent = curOpt ? curOpt.textContent : (curMainFile || 'main.tex');

      const list = document.createElement('div');
      list.id = 'mofMainFileList';
      list.className = 'mof-main-list';
      list.setAttribute('role', 'listbox');
      for (const opt of mainFileOptions) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'mof-main-opt' + (opt.value === curMainFile ? ' active' : '');
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', opt.value === curMainFile ? 'true' : 'false');
        item.innerHTML = `<span class="mof-opt-chk">${opt.value === curMainFile ? '&#10003;' : ''}</span><span class="mof-opt-name"></span>`;
        item.querySelector('.mof-opt-name').textContent = opt.textContent;
        item.onclick = (ev) => {
          ev.stopPropagation();
          mainFileSel.value = opt.value;
          mainFileSel.dispatchEvent(new Event('change', { bubbles: true }));
          closeOverflowMenu();
        };
        list.appendChild(item);
      }

      btn.onclick = (ev) => {
        ev.stopPropagation();
        const open = list.classList.toggle('open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      };

      wrap.append(btn, list);
      overflowMenu.appendChild(wrap);
    }
    if (document.getElementById('newProjectBtn')) {
      addItem('<path d="M12 5v14M5 12h14"/>', 'New Project', '', () => {
        document.getElementById('newProjectBtn')?.click();
      });
    }
    const histBtnEl = document.getElementById('unifiedHistBtn') || document.getElementById('edHistoryBtn');
    if (isPhone || !histBtnEl || !isElVisible(histBtnEl)) {
      addItem('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>', 'Version History', '', () => {
        if (typeof window.openHistoryModal === 'function') {
          window.openHistoryModal();
        } else {
          document.getElementById('edHistoryBtn')?.click();
        }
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
    if (typeof window.__lsToggleFullscreen === 'function') {
      const fsActive = Boolean(typeof window.__lsIsFullscreen === 'function' && window.__lsIsFullscreen());
      const fsIcon = fsActive
        ? '<path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>'
        : '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>';
      addItem(fsIcon, fsActive ? 'Exit Fullscreen' : 'Toggle Fullscreen', fsActive ? 'On' : 'Off', () => {
        window.__lsToggleFullscreen();
      });
    }
    if (document.getElementById('themeToggleBtn')) {
      const icon = isLight
        ? '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
        : '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
      addItem(icon, isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode', isLight ? 'Light' : 'Dark', () => {
        document.getElementById('themeToggleBtn')?.click();
      });
    }
    if (document.getElementById('genSettingsBtn')) {
      addItem('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>', 'General Settings', '', () => {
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
      const curIsSplit = splitStage.classList.contains('layout-split') || splitStage.classList.contains('layout-vertical');
      if (phoneExplicitSplit && curIsSplit) {
        // Honor user's explicit split choice from the phone ⋯ menu
      } else if (!splitStage.classList.contains('layout-focus') && !curIsPdf) {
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
    scheduleAdaptiveHeader();
  }

  // =========================================================================
  // 5b. ZOOM-PROOF ADAPTIVE TOP HEADER (ResizeObserver + Overflow Spill)
  // =========================================================================
  const HEADER_SPILL_ORDER = [
    '#lsNetPill',
    '#fsToggleBtn',
    '#autoCompileBtn',
    '#fastCompileBtn',
    '#unifiedHistBtn',
    '#unifiedExportBtn',
    '#logsBtn',
    '#themeToggleBtn',
    '#wifiShareBtn',
    '#turboModeBtn',
    '#newProjectBtn',
    '#statusPill'
  ];
  let adaptiveHdrRaf = 0;
  let hdrResizeObserver = null;

  function scheduleAdaptiveHeader() {
    if (adaptiveHdrRaf) cancelAnimationFrame(adaptiveHdrRaf);
    adaptiveHdrRaf = requestAnimationFrame(() => {
      adaptiveHdrRaf = 0;
      syncAdaptiveHeader();
    });
  }

  function syncAdaptiveHeader() {
    const hdr = document.querySelector('header');
    if (!hdr) return;

    const toolbarRight = hdr.querySelector('.toolbar-right');
    const toggleSideBtn = document.getElementById('toggleSideBtn');
    if (toggleSideBtn && toolbarRight && toggleSideBtn.parentNode === toolbarRight && overflowBtn && toggleSideBtn.nextElementSibling !== overflowBtn) {
      toolbarRight.insertBefore(toggleSideBtn, overflowBtn);
    }
    if (overflowBtn && toolbarRight && overflowBtn.parentNode === toolbarRight && toolbarRight.lastElementChild !== overflowBtn) {
      toolbarRight.appendChild(overflowBtn);
    }

    // Clear previous adaptive state
    hdr.classList.remove('ls-hdr-tight', 'ls-hdr-has-overflow');
    HEADER_SPILL_ORDER.forEach(sel => {
      const el = hdr.querySelector(sel);
      if (el) el.classList.remove('ls-hdr-spilled');
    });
    hdr.querySelectorAll('.toolbar-right .erg-sep').forEach(sep => sep.classList.remove('ls-hdr-spilled'));

    // Phone layout uses its own dedicated CSS
    if (window.innerWidth <= MOBILE_BP) return;

    const aiBtn = document.getElementById('toggleAiBtn');
    const isOverflowing = () => {
      if (hdr.scrollWidth > hdr.clientWidth + 1) return true;
      if (aiBtn && isElVisible(aiBtn)) {
        const hdrRect = hdr.getBoundingClientRect();
        const aiRect = aiBtn.getBoundingClientRect();
        if (aiRect.right > hdrRect.right - 1) return true;
      }
      return false;
    };

    // Stage 2: Compact tight mode before hiding any button
    if (isOverflowing()) {
      hdr.classList.add('ls-hdr-tight');
    }

    // Stage 3: Progressively spill lower-priority controls into #mobileOverflowMenu
    if (isOverflowing()) {
      hdr.classList.add('ls-hdr-has-overflow');
      hdr.querySelectorAll('.toolbar-right .erg-sep').forEach(sep => sep.classList.add('ls-hdr-spilled'));
      for (const sel of HEADER_SPILL_ORDER) {
        if (!isOverflowing()) break;
        const el = hdr.querySelector(sel);
        if (el) el.classList.add('ls-hdr-spilled');
      }
    }
  }
  window.__lsSyncAdaptiveHeader = scheduleAdaptiveHeader;

  function mountAdaptiveHeaderObserver() {
    const hdr = document.querySelector('header');
    if (!hdr || hdrResizeObserver || typeof ResizeObserver === 'undefined') return;
    hdrResizeObserver = new ResizeObserver(() => scheduleAdaptiveHeader());
    hdrResizeObserver.observe(hdr);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', scheduleAdaptiveHeader);
    }
  }

  // Track user's wide-screen layout preference when changed from switcher or layout popover
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#layoutPopover button[data-layout], #lsViewSwitcher button[data-layout]');
    if (!b) return;
    if (window.innerWidth > MOBILE_BP) {
      savedWideLayout = b.dataset.layout;
    } else {
      const m = b.dataset.layout;
      if (m === 'split' || m === 'vertical') {
        phoneExplicitSplit = true;
      } else {
        phoneExplicitSplit = false;
        lastMobileView = m === 'pdf' ? 'pdf' : 'focus';
      }
    }
  });

  window.addEventListener('resize', () => {
    closeOverflowMenu();
    scheduleAdaptiveHeader();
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
    mountAdaptiveHeaderObserver();
    handleOrientationLayout();
    setTimeout(scheduleAdaptiveHeader, 400);
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(initPack11, 120);
  } else {
    setTimeout(initPack11, 220);
  }
})();

// =========================================================================
// LANDSCAPE INLINE SWITCHER, FULLSCREEN MODE & BACK-BUTTON GUARD (v1.1.5)
// =========================================================================
(() => {
  // 1. Landscape Inline Switcher
  function syncLandscapeInlineSwitcher() {
    const hdr = document.querySelector('header');
    const ws = document.querySelector('.workspace');
    const bar = document.getElementById('mobileViewSwitchBar');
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

  // 2. Fullscreen API Manager (Home + Editor) & First-Time Mobile Tip
  const FS_TIP_KEY = 'ls_mobile_fullscreen_tip_dismissed_v1';
  const FS_ENTER_SVG = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>';
  const FS_EXIT_SVG = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>';

  function isFullscreenActive() {
    return Boolean(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.msFullscreenElement
    );
  }

  function canUseFullscreen() {
    const el = document.documentElement;
    return Boolean(
      el && (el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen)
    );
  }

  function dismissFullscreenTip(persist = true) {
    if (persist) {
      try { localStorage.setItem(FS_TIP_KEY, '1'); } catch {}
    }
    const tip = document.getElementById('lsFullscreenTip');
    if (tip) {
      tip.classList.add('hiding');
      setTimeout(() => { try { tip.remove(); } catch {} }, 220);
    }
  }

  function syncFullscreenUi() {
    const active = isFullscreenActive();
    const btn = document.getElementById('homeFullscreenBtn');
    if (btn) {
      btn.classList.toggle('fs-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.title = active ? 'Exit Fullscreen' : 'Enter Fullscreen';
      btn.setAttribute('aria-label', active ? 'Exit Fullscreen' : 'Enter Fullscreen');
      btn.innerHTML = active ? FS_EXIT_SVG : FS_ENTER_SVG;
    }
    if (active) dismissFullscreenTip(true);
  }

  async function toggleFullscreen() {
    try {
      if (isFullscreenActive()) {
        const exitFn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
        if (exitFn) await exitFn.call(document);
      } else {
        const el = document.documentElement;
        const reqFn = el && (el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen);
        if (reqFn) {
          await reqFn.call(el);
        } else if (typeof window.setStatus === 'function') {
          window.setStatus('Tip: Use "Add to Home Screen" for full-screen mode on this browser.', 'ok');
        }
      }
    } catch {
      if (typeof window.setStatus === 'function') {
        window.setStatus('Tip: Use "Add to Home Screen" for full-screen mode on this browser.', 'ok');
      }
    } finally {
      setTimeout(syncFullscreenUi, 60);
    }
  }

  window.__lsIsFullscreen = isFullscreenActive;
  window.__lsToggleFullscreen = toggleFullscreen;

  function mountHomeFullscreenBtn() {
    const topbar = document.querySelector('#homeOverlay .home-topbar');
    if (!topbar || document.getElementById('homeFullscreenBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'homeFullscreenBtn';
    btn.type = 'button';
    btn.className = 'icon-btn';
    btn.title = 'Enter Fullscreen';
    btn.setAttribute('aria-label', 'Enter Fullscreen');
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = FS_ENTER_SVG;
    btn.onclick = () => toggleFullscreen();

    const themeBtn = document.getElementById('homeThemeBtn');
    const settingsBtn = document.getElementById('homeSettingsBtn');
    if (themeBtn && themeBtn.parentNode === topbar) {
      topbar.insertBefore(btn, themeBtn);
    } else if (settingsBtn && settingsBtn.parentNode === topbar) {
      topbar.insertBefore(btn, settingsBtn);
    } else {
      topbar.appendChild(btn);
    }
    syncFullscreenUi();
  }

  function maybeShowFirstTimeMobileTip() {
    if (document.getElementById('lsFullscreenTip')) return;
    if (typeof window.AndroidBridge !== 'undefined') return;
    try {
      if (localStorage.getItem(FS_TIP_KEY)) return;
    } catch {}
    const isStandalone = Boolean(
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true
    );
    if (isStandalone || isFullscreenActive()) return;
    const isMobileBrowser = window.innerWidth <= 900 || Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    if (!isMobileBrowser) return;

    const tip = document.createElement('div');
    tip.id = 'lsFullscreenTip';
    tip.setAttribute('role', 'status');
    tip.innerHTML = `
      <span class="ls-fst-txt">Tip: Tap <b>&#x26F6;</b> for Fullscreen (or Add to Home Screen) to hide the browser bar.</span>
      ${canUseFullscreen() ? '<button type="button" class="ls-fst-go">Fullscreen</button>' : ''}
      <button type="button" class="ls-fst-close" aria-label="Dismiss tip" title="Dismiss">&#10005;</button>
    `;
    const goBtn = tip.querySelector('.ls-fst-go');
    if (goBtn) {
      goBtn.onclick = () => {
        dismissFullscreenTip(true);
        toggleFullscreen();
      };
    }
    const closeBtn = tip.querySelector('.ls-fst-close');
    if (closeBtn) {
      closeBtn.onclick = () => dismissFullscreenTip(true);
    }
    document.body.appendChild(tip);
  }

  document.addEventListener('fullscreenchange', syncFullscreenUi);
  document.addEventListener('webkitfullscreenchange', syncFullscreenUi);

  // 3. Hardware & Browser Back-Button Protection (Mobile Web / PWA)
  function initBackButtonGuard() {
    if (window.__lsBackGuardInstalled) return;
    // Keep native AndroidBridge APK back handling completely untouched
    if (typeof window.AndroidBridge !== 'undefined') return;
    if (typeof history === 'undefined' || typeof history.pushState !== 'function') return;
    window.__lsBackGuardInstalled = true;

    let allowExit = false;
    let exitPromptOpen = false;
    let lastPushAt = 0;

    function pushGuardState(kind = 'layer') {
      const now = Date.now();
      if (now - lastPushAt < 180) return;
      lastPushAt = now;
      try {
        history.pushState({ lsGuard: kind, ts: now }, '');
      } catch {}
    }

    // Seed initial root guard state
    if (!history.state || !history.state.lsGuard) {
      try {
        history.pushState({ lsGuard: 'root', ts: Date.now() }, '');
      } catch {}
    }

    // Push a lightweight guard entry whenever a modal, drawer, popover, or Editor view opens
    const watchTargets = new Set();
    const isLayerOpen = (el) => {
      if (!el || !el.classList) return false;
      if (el.id === 'homeOverlay') return !el.classList.contains('open'); // entering Editor
      if (el.id === 'sidebar') return !el.classList.contains('collapsed') && window.innerWidth <= 1023;
      if (el.id === 'aiSidebar') return !el.classList.contains('hidden');
      return el.classList.contains('open');
    };

    const classObserver = new MutationObserver((mutations) => {
      if (allowExit || exitPromptOpen) return;
      for (const m of mutations) {
        const el = m.target;
        if (!(el instanceof Element)) continue;
        const wasOpen = el.dataset.p11GuardOpen === '1';
        const nowOpen = isLayerOpen(el);
        el.dataset.p11GuardOpen = nowOpen ? '1' : '0';
        if (!wasOpen && nowOpen) {
          pushGuardState('layer');
        }
      }
    });

    const LAYER_SELECTOR = [
      '#homeOverlay',
      '#sidebar',
      '#aiSidebar',
      '#logDrawer',
      '#mobileOverflowMenu',
      '#presentOverlay',
      '#p29Modal',
      '#p29SetupModal',
      '#p30HelpModal',
      '#lsNetCompileModal',
      '#bookMergerModal',
      '#p28GitModal',
      '#lsDialogBackdrop',
      '#lsWebStarterModal',
      '.modal-bg'
    ].join(', ');

    let observeLayersRaf = 0;
    function observeExistingLayers() {
      document.querySelectorAll(LAYER_SELECTOR).forEach((el) => {
        if (watchTargets.has(el)) return;
        watchTargets.add(el);
        el.dataset.p11GuardOpen = isLayerOpen(el) ? '1' : '0';
        classObserver.observe(el, { attributes: true, attributeFilter: ['class'] });
      });
    }
    function scheduleObserveLayers() {
      if (observeLayersRaf) return;
      observeLayersRaf = requestAnimationFrame(() => {
        observeLayersRaf = 0;
        observeExistingLayers();
      });
    }

    observeExistingLayers();
    new MutationObserver(scheduleObserveLayers).observe(document.body, { childList: true });

    async function handlePopState() {
      if (allowExit) return;

      // Close topmost open modal/popover/drawer or return from Editor to Home
      let handled = false;
      if (typeof window.__lsHandleAndroidBack === 'function') {
        handled = Boolean(window.__lsHandleAndroidBack());
      } else {
        const mof = document.getElementById('mobileOverflowMenu');
        if (mof && mof.classList.contains('open')) {
          mof.classList.remove('open');
          handled = true;
        } else {
          const openModal = document.querySelector('.modal-bg.open');
          if (openModal) {
            openModal.classList.remove('open');
            handled = true;
          } else {
            const homeEl = document.getElementById('homeOverlay');
            if (homeEl && !homeEl.classList.contains('open') && typeof window.openHome === 'function') {
              Promise.resolve(window.openHome()).catch(() => {});
              handled = true;
            }
          }
        }
      }

      if (handled) {
        pushGuardState('root');
        return;
      }

      // Already on Home Dashboard with no modals open -> confirm before leaving app
      pushGuardState('root');
      if (exitPromptOpen) return;
      exitPromptOpen = true;
      try {
        let shouldExit = false;
        if (typeof window.lsConfirm === 'function') {
          shouldExit = await window.lsConfirm({
            title: 'Exit LoTusX Studio?',
            message: 'Your projects are saved locally on this device. Return to the previous page?',
            confirmText: 'Exit',
            cancelText: 'Stay'
          });
        } else {
          shouldExit = window.confirm('Exit LoTusX Studio?');
        }
        if (shouldExit) {
          allowExit = true;
          history.go(-2);
        }
      } finally {
        exitPromptOpen = false;
      }
    }

    window.addEventListener('popstate', handlePopState);
  }

  const initBatch1Features = () => {
    syncLandscapeInlineSwitcher();
    mountHomeFullscreenBtn();
    initBackButtonGuard();
    setTimeout(maybeShowFirstTimeMobileTip, 900);
  };

  window.addEventListener('resize', () => {
    clearTimeout(window.__p11LsFixT);
    window.__p11LsFixT = setTimeout(syncLandscapeInlineSwitcher, 60);
  });
  window.addEventListener('orientationchange', () => {
    setTimeout(syncLandscapeInlineSwitcher, 150);
  });

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(initBatch1Features, 130);
  } else {
    setTimeout(initBatch1Features, 260);
  }
  syncLandscapeInlineSwitcher();
})();
