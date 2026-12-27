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
