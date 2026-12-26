(() => {
  const style = document.createElement('style');
  style.textContent = `
    /* =====================================================================
       PORTRAIT & NARROW-VIEWPORT RESPONSIVE POLISH
       ===================================================================== */

    /* Prevent Status Bar from ever wrapping onto 2 lines or clipping */
    .ed-status {
      flex-wrap: nowrap !important;
      overflow-x: auto !important;
      scrollbar-width: none;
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
    }
    .pdf-floating-bar::-webkit-scrollbar { display: none; }
    .pdf-floating-bar > * { flex-shrink: 0 !important; }

    /* Allow Editor Action Bar to scroll cleanly when narrow (popovers live on #editorPane, so they won't clip) */
    @media (max-width: 1050px) {
      .ed-bar {
        overflow-x: auto !important;
        overflow-y: hidden !important;
        scrollbar-width: none;
      }
      .ed-bar::-webkit-scrollbar { display: none; }
      .ed-bar > * { flex-shrink: 0 !important; }
    }

    /* Portrait / Narrow Tablet Top Bar & Workspace Refinements */
    @media (max-width: 960px) {
      header {
        overflow-x: auto !important;
        scrollbar-width: none;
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

      /* Better vertical split proportions in portrait */
      .split-stage.layout-vertical #pdfPane {
        height: 48%;
      }
    }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // AUTO-PORTRAIT VERTICAL SPLIT (Restores Side-by-Side in Landscape)
  // =========================================================================
  const splitStage = document.getElementById('splitStage');
  let autoSwitchedToVertical = false;

  function clickLayoutMode(mode) {
    const btn = document.querySelector(`#layoutPopover button[data-layout="${mode}"]`);
    if (btn) btn.click();
  }

  function handleOrientationLayout() {
    if (!splitStage) return;
    const isPortrait = window.innerHeight > window.innerWidth && window.innerWidth <= 960;
    const curIsSplit = splitStage.classList.contains('layout-split');
    const curIsVertical = splitStage.classList.contains('layout-vertical');

    if (isPortrait && curIsSplit) {
      autoSwitchedToVertical = true;
      clickLayoutMode('vertical');
      // Auto-fit PDF width after switching to full-width portrait pane
      setTimeout(() => {
        const fitBtn = document.getElementById('fitWidthBtn');
        if (fitBtn && typeof currentPdfDoc !== 'undefined' && currentPdfDoc) fitBtn.click();
      }, 120);
    } else if (!isPortrait && curIsVertical && autoSwitchedToVertical) {
      autoSwitchedToVertical = false;
      clickLayoutMode('split');
    }
  }

  // If user manually picks a layout, respect it until next rotation
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#layoutPopover button[data-layout]');
    if (b && b.dataset.layout !== 'vertical') {
      autoSwitchedToVertical = false;
    }
  });

  window.addEventListener('resize', () => {
    clearTimeout(window.__portraitResizeT);
    window.__portraitResizeT = setTimeout(handleOrientationLayout, 140);
  });

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(handleOrientationLayout, 15);
  } else {
    setTimeout(handleOrientationLayout, 180);
  }
})();
