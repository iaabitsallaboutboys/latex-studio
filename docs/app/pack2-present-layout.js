(() => {
  const LAYOUT_KEY = 'latex_layout_mode_v1';
  const SPLIT_SWAP_KEY = 'latex_split_swapped_v1';
  const SPEN_KEY = 'latex_spen_bindings_v1';
  let layoutMode = localStorage.getItem(LAYOUT_KEY) || 'split';
  let splitSwapped = localStorage.getItem(SPLIT_SWAP_KEY) === '1';
  let spenBindings = { next: null, prev: null };
  try { spenBindings = { ...spenBindings, ...JSON.parse(localStorage.getItem(SPEN_KEY) || '{}') }; } catch {}
  const saveSpen = () => localStorage.setItem(SPEN_KEY, JSON.stringify(spenBindings));

  const style = document.createElement('style');
  style.textContent = `
    /* Split Stage Wrapper (keeps Explorer sidebar pinned on left even in Vertical Split) */
    .split-stage {
      flex: 1;
      display: flex;
      min-width: 0;
      min-height: 0;
      position: relative;
      overflow: hidden;
    }

    /* Layout Modes */
    .split-stage.layout-split.split-swapped { flex-direction: row-reverse; }
    .split-stage.layout-vertical { flex-direction: column; }
    .split-stage.layout-vertical.split-swapped { flex-direction: column-reverse; }
    #resizer { touch-action: none; }
    .split-stage.layout-vertical #editorPane {
      flex: 1 1 0%;
      min-height: 140px;
      min-width: 0;
      width: 100% !important;
    }
    .split-stage.layout-vertical #resizer {
      width: 100%;
      height: 8px;
      cursor: row-resize;
      border-left: none;
      border-right: none;
      border-top: 1px solid var(--border);
      border-bottom: 1px solid var(--border);
    }
    .split-stage.layout-vertical #resizer::after {
      width: 30px;
      height: 2px;
    }
    .split-stage.layout-vertical #pdfPane {
      width: 100% !important;
      min-width: 0;
      min-height: 150px;
      height: 46%;
      flex: 0 0 auto;
    }

    .split-stage.layout-focus #resizer,
    .split-stage.layout-focus #pdfPane { display: none !important; }
    .split-stage.layout-focus #editorPane { flex: 1 1 100%; width: 100% !important; }

    .split-stage.layout-pdf #editorPane,
    .split-stage.layout-pdf #resizer { display: none !important; }
    .split-stage.layout-pdf #pdfPane {
      flex: 1 1 100%;
      width: 100% !important;
      height: 100% !important;
    }

    /* Smooth Sliding Transitions (respects Smooth Micro-Animations & prefers-reduced-motion) */
    @media (prefers-reduced-motion: no-preference) {
      body.smooth-motion .split-stage.ls-pane-slide #editorPane,
      body.smooth-motion .split-stage.ls-pane-slide #pdfPane {
        transition:
          flex-basis 270ms cubic-bezier(0.22, 1, 0.36, 1),
          width 270ms cubic-bezier(0.22, 1, 0.36, 1),
          height 270ms cubic-bezier(0.22, 1, 0.36, 1),
          opacity 240ms cubic-bezier(0.22, 1, 0.36, 1),
          transform 270ms cubic-bezier(0.22, 1, 0.36, 1) !important;
        will-change: transform, opacity;
      }
      body.smooth-motion .split-stage.ls-pane-collapse-pdf #pdfPane,
      body.smooth-motion .split-stage.ls-pane-collapse-editor #editorPane {
        flex: 0 0 0px !important;
        width: 0 !important;
        min-width: 0 !important;
        min-height: 0 !important;
        opacity: 0 !important;
        pointer-events: none !important;
        overflow: hidden !important;
        border: 0 !important;
      }
      body.smooth-motion .split-stage.ls-pane-collapse-pdf #resizer,
      body.smooth-motion .split-stage.ls-pane-collapse-editor #resizer {
        opacity: 0;
        pointer-events: none;
        transition: opacity 180ms ease;
      }
      body.smooth-motion .split-stage.ls-push-stage #resizer {
        display: none !important;
      }
      body.smooth-motion .split-stage.ls-push-stage #editorPane,
      body.smooth-motion .split-stage.ls-push-stage #pdfPane {
        display: flex !important;
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        height: 100% !important;
        min-width: 0 !important;
        flex: none !important;
        will-change: transform, opacity;
        transition:
          transform 275ms cubic-bezier(0.22, 1, 0.36, 1),
          opacity 240ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      }
      body.smooth-motion .split-stage.ls-split-swapping #editorPane,
      body.smooth-motion .split-stage.ls-split-swapping #pdfPane {
        animation: lsSwapFade 240ms cubic-bezier(0.22, 1, 0.36, 1);
      }
    }
    @keyframes lsSwapFade {
      0% { opacity: 0.45; transform: scale(0.985); }
      100% { opacity: 1; transform: scale(1); }
    }

    /* Top Bar Layout Switcher Pill */
    .layout-seg {
      display: inline-flex;
      align-items: center;
      background: var(--panel-2);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 2px;
      gap: 1px;
      flex-shrink: 0;
    }
    .layout-seg button {
      width: 27px;
      height: 25px;
      padding: 0;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: var(--muted);
    }
    .layout-seg button:hover { background: var(--panel-3); color: var(--text); }
    .layout-seg button.active {
      background: var(--accent-soft);
      color: var(--text);
    }

    /* PDF Thumbnail Strip */
    .pdf-thumbs-drawer {
      position: absolute;
      top: 10px;
      right: 10px;
      bottom: 64px;
      width: 132px;
      background: rgba(16, 19, 28, 0.92);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
      display: none;
      flex-direction: column;
      overflow: hidden;
      z-index: 18;
    }
    .pdf-thumbs-drawer.open { display: flex; }
    [data-theme="light"] .pdf-thumbs-drawer {
      background: rgba(255, 255, 255, 0.94);
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.16);
    }
    .pdf-thumbs-head {
      padding: 6px 8px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 600;
      color: var(--muted);
    }
    .pdf-thumbs-list {
      flex: 1;
      overflow-y: auto;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .pdf-thumb-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 5px;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.03);
      cursor: pointer;
    }
    .pdf-thumb-item:hover { border-color: var(--accent); background: var(--accent-soft); }
    .pdf-thumb-item canvas {
      max-width: 100%;
      background: #fff;
      border-radius: 2px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    }
    .pdf-thumb-item span { font-size: 10.5px; color: var(--muted); font-variant-numeric: tabular-nums; }

    #pageCount { cursor: pointer; border-radius: 99px; transition: background 0.15s; }
    #pageCount:hover { background: rgba(255, 255, 255, 0.1); color: var(--text); }
    .present-pill-btn {
      background: var(--accent-soft) !important;
      color: var(--accent-light) !important;
      font-weight: 600;
      padding: 0 9px !important;
    }
    .present-pill-btn:hover { background: var(--accent) !important; color: #fff !important; }
    [data-theme="light"] .present-pill-btn { color: var(--accent) !important; }
    [data-theme="light"] .present-pill-btn:hover { color: #fff !important; }

    /* =====================================================================
       BEAMER PRESENTATION MODE OVERLAY
       ===================================================================== */
    .present-overlay {
      position: fixed;
      inset: 0;
      z-index: 95;
      background: #040507;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      user-select: none;
      -webkit-user-select: none;
      touch-action: none;
    }
    .present-overlay.open { display: flex; }

    .present-stage {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
    }
    .present-slide-box {
      position: relative;
      line-height: 0;
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.85);
    }
    #presentSlideCanvas {
      display: block;
      background: #fff;
      border-radius: 2px;
    }
    #presentInkCanvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      touch-action: none;
    }
    .present-overlay.draw-mode #presentInkCanvas {
      pointer-events: auto;
      cursor: crosshair;
    }

    /* Laser Pointer Dot */
    .present-laser {
      position: fixed;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #ff2a55;
      box-shadow: 0 0 12px 4px rgba(255, 42, 85, 0.8), 0 0 24px 8px rgba(255, 42, 85, 0.4);
      pointer-events: none;
      transform: translate(-50%, -50%);
      z-index: 99;
      display: none;
    }

    /* Blackout Screen */
    .present-blackout {
      position: fixed;
      inset: 0;
      background: #000;
      z-index: 97;
      display: none;
      align-items: flex-end;
      justify-content: center;
      padding-bottom: 24px;
      color: rgba(255, 255, 255, 0.28);
      font-size: 12px;
    }
    .present-blackout.open { display: flex; }

    /* Bottom Auto-Hiding Presentation HUD */
    .present-hud {
      position: fixed;
      bottom: 18px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 98;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 6px 10px;
      border-radius: 999px;
      background: rgba(16, 19, 28, 0.84);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.72);
      color: var(--accent-light);
      transition: opacity 0.25s ease, transform 0.25s ease;
      max-width: 96vw;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .present-hud::-webkit-scrollbar { display: none; }
    .present-hud.faded {
      opacity: 0;
      pointer-events: none;
      transform: translate(-50%, 10px);
    }
    .present-hud button {
      height: 28px;
      padding: 0 9px;
      border-radius: 999px;
      background: transparent;
      border: 1px solid transparent;
      color: #e2e8f0;
      font-size: 12px;
    }
    .present-hud button:hover { background: rgba(255, 255, 255, 0.12); }
    .present-hud button.active {
      background: rgba(var(--accent-rgb), 0.34);
      border-color: rgba(var(--accent-rgb), 0.7);
      color: #fff;
    }
    .present-hud button.laser-on {
      background: rgba(244, 63, 94, 0.3);
      border-color: rgba(251, 113, 133, 0.7);
      color: #ffe4e6;
    }
    .present-hud .p-sep { width: 1px; height: 15px; background: rgba(255, 255, 255, 0.16); margin: 0 2px; flex-shrink: 0; }
    .present-timer {
      font-family: monospace;
      font-size: 12px;
      padding: 0 8px;
      cursor: pointer;
      color: #a7f3d0;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .present-timer.paused { color: #fbbf24; }
    .present-counter {
      font-size: 12px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      padding: 0 7px;
      cursor: pointer;
      white-space: nowrap;
    }
    .present-toast {
      position: fixed;
      top: 18px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 99;
      background: rgba(16, 19, 28, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.16);
      color: #e2e8f0;
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 12px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s;
    }
    .present-toast.show { opacity: 1; }

    /* Slide Overview Grid */
    .present-grid-modal {
      position: fixed;
      inset: 0;
      z-index: 99;
      background: rgba(6, 8, 13, 0.95);
      backdrop-filter: blur(10px);
      display: none;
      flex-direction: column;
      padding: 18px 22px;
    }
    .present-grid-modal.open { display: flex; }
    .present-grid-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
      color: #fff;
    }
    .present-grid-body {
      flex: 1;
      overflow-y: auto;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      gap: 14px;
      align-content: start;
    }
    .pgrid-card {
      background: #121622;
      border: 2px solid rgba(255, 255, 255, 0.1);
      border-radius: 10px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      cursor: pointer;
    }
    .pgrid-card:hover { border-color: var(--accent-hover); }
    .pgrid-card.active { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(var(--accent-rgb), 0.35); }
    .pgrid-card canvas { max-width: 100%; background: #fff; border-radius: 3px; }
    .pgrid-card span { font-size: 11.5px; color: #cbd5e1; }

    /* S Pen Calibrator Modal */
    .spen-modal-bg {
      position: fixed;
      inset: 0;
      z-index: 100;
      background: rgba(4, 5, 9, 0.78);
      backdrop-filter: blur(8px);
      display: none;
      align-items: center;
      justify-content: center;
    }
    .spen-modal-bg.open { display: flex; }
    .spen-modal {
      background: #141824;
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 14px;
      padding: 20px;
      width: 400px;
      max-width: 92vw;
      color: var(--accent-light);
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.7);
    }
    .spen-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 9px 10px;
      border-radius: 8px;
      background: #0c0e14;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .spen-row.listening { border-color: var(--accent-hover); box-shadow: 0 0 0 2px rgba(var(--accent-rgb), 0.3); }
    .spen-val { font-family: monospace; font-size: 11.5px; color: #a7f3d0; }
    .spen-tip { font-size: 11.5px; color: #9aa5be; line-height: 1.5; }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. WORKSPACE LAYOUT MODES + SMART DUAL-AXIS RESIZER
  // =========================================================================
  const workspace = document.querySelector('.workspace');
  const editorPane = document.getElementById('editorPane');
  const oldResizer = document.getElementById('resizer');
  const pdfPane = document.getElementById('pdfPane');

  // Wrap editor + resizer + pdf inside #splitStage so sidebar stays left in vertical mode
  const splitStage = document.createElement('div');
  splitStage.id = 'splitStage';
  splitStage.className = 'split-stage' + (splitSwapped ? ' split-swapped' : '');
  workspace.insertBefore(splitStage, editorPane);
  const resizer = oldResizer.cloneNode(true);
  oldResizer.replaceWith(resizer);
  splitStage.append(editorPane, resizer, pdfPane);
  cm.refresh();

  // Unified Horizontal + Vertical Draggable Divider (swap-aware)
  let dragging = false;
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    resizer.classList.remove('dragging');
    cm.refresh();
  };
  resizer.addEventListener('pointerdown', (e) => {
    dragging = true;
    resizer.classList.add('dragging');
    try { resizer.setPointerCapture(e.pointerId); } catch {}
  });
  resizer.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const rect = splitStage.getBoundingClientRect();
    if (layoutMode === 'vertical') {
      const rawH = splitSwapped ? (e.clientY - rect.top) : (rect.bottom - e.clientY);
      const h = Math.max(110, Math.min(rect.height - 110, rawH));
      pdfPane.style.height = h + 'px';
    } else {
      const rawW = splitSwapped ? (e.clientX - rect.left) : (rect.right - e.clientX);
      const w = Math.max(120, Math.min(rect.width - 120, rawW));
      pdfPane.style.width = w + 'px';
    }
  });
  resizer.addEventListener('pointerup', endDrag);
  resizer.addEventListener('pointercancel', endDrag);
  resizer.addEventListener('lostpointercapture', endDrag);

  // Top Bar Segmented Layout Switcher
  const toolbarRight = document.querySelector('.toolbar-right');
  const layoutSeg = document.createElement('div');
  layoutSeg.className = 'layout-seg';
  layoutSeg.innerHTML = `
    <button data-layout="split" title="Side-by-Side Split (Ctrl+Shift+L — click again to swap)">
      <svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>
    </button>
    <button data-layout="vertical" title="Vertical Top/Bottom Split (Portrait)">
      <svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="12" x2="21" y2="12"/></svg>
    </button>
    <button data-layout="focus" title="Editor Focus (Zen Mode)">
      <svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="7" y1="8" x2="17" y2="8"/><line x1="7" y1="12" x2="15" y2="12"/><line x1="7" y1="16" x2="13" y2="16"/></svg>
    </button>
    <button data-layout="pdf" title="PDF Preview Only">
      <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
    </button>
  `;
  toolbarRight.insertBefore(layoutSeg, toolbarRight.firstChild);

  const LAYOUT_ORDER = ['split', 'vertical', 'focus', 'pdf'];
  let animGen = 0;

  function canAnimateLayout() {
    if (!document.body.classList.contains('smooth-motion')) return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return true;
  }

  function clearPaneAnimState() {
    splitStage.classList.remove('ls-pane-slide', 'ls-pane-collapse-pdf', 'ls-pane-collapse-editor', 'ls-push-stage');
    editorPane.style.transform = '';
    editorPane.style.opacity = '';
    pdfPane.style.transform = '';
    pdfPane.style.opacity = '';
  }

  function syncLayoutButtons(mode) {
    layoutSeg.querySelectorAll('button').forEach(b => {
      b.classList.toggle('active', b.dataset.layout === mode);
    });
    const trigger = document.getElementById('layoutMenuTrigger');
    const activePopBtn = document.querySelector(`#layoutPopover button[data-layout="${mode}"]`);
    if (activePopBtn) {
      document.querySelectorAll('#layoutPopover button[data-layout]').forEach(b => {
        b.classList.toggle('active', b.dataset.layout === mode);
      });
    }
    const vs = document.getElementById('lsViewSwitcher');
    if (vs) {
      const mapped = mode === 'vertical' ? 'split' : mode;
      vs.querySelectorAll('.ls-vs-btn[data-layout]').forEach(b => {
        const act = b.dataset.layout === mapped;
        b.classList.toggle('active', act);
        b.setAttribute('aria-pressed', act ? 'true' : 'false');
      });
      if (trigger) {
        trigger.classList.toggle('active', mode === 'vertical');
        trigger.title = mode === 'vertical'
          ? 'Current layout: Top / Bottom Split — click for options'
          : 'More view layouts (Side-by-Side, Top/Bottom, Code, PDF)';
      }
    } else if (trigger && activePopBtn && activePopBtn.querySelector('svg')) {
      trigger.innerHTML = activePopBtn.querySelector('svg').outerHTML;
    }
  }

  function finalizeLayoutMode(mode) {
    clearPaneAnimState();
    splitStage.classList.remove('layout-split', 'layout-vertical', 'layout-focus', 'layout-pdf');
    splitStage.classList.add('layout-' + mode);
    if (mode === 'split') {
      pdfPane.style.height = '';
      const curW = parseFloat(pdfPane.style.width);
      const stageW = splitStage.clientWidth || window.innerWidth;
      if (!Number.isNaN(curW) && (curW < 220 || curW > stageW * 0.72)) {
        pdfPane.style.width = '';
      }
    }
    syncLayoutButtons(mode);
    setTimeout(() => { try { cm.refresh(); } catch {} }, 30);
  }

  function applyLayout(mode, persist = true) {
    if (!LAYOUT_ORDER.includes(mode)) mode = 'split';
    const prevMode = splitStage.dataset.lsInitDone ? layoutMode : null;
    layoutMode = mode;
    if (persist) localStorage.setItem(LAYOUT_KEY, mode);
    splitStage.dataset.lsInitDone = '1';

    const myGen = ++animGen;
    if (!prevMode || prevMode === mode || !canAnimateLayout()) {
      finalizeLayoutMode(mode);
      return;
    }

    clearPaneAnimState();
    syncLayoutButtons(mode);

    // Direct Code <-> PDF horizontal push-slide
    const isCodeToPdf = prevMode === 'focus' && mode === 'pdf';
    const isPdfToCode = prevMode === 'pdf' && mode === 'focus';
    if (isCodeToPdf || isPdfToCode) {
      splitStage.classList.add('ls-push-stage');
      if (isCodeToPdf) {
        editorPane.style.transform = 'translateX(0)';
        editorPane.style.opacity = '1';
        pdfPane.style.transform = 'translateX(100%)';
        pdfPane.style.opacity = '1';
      } else {
        pdfPane.style.transform = 'translateX(0)';
        pdfPane.style.opacity = '1';
        editorPane.style.transform = 'translateX(-100%)';
        editorPane.style.opacity = '1';
      }
      // Force layout before starting transition
      void splitStage.offsetWidth;
      requestAnimationFrame(() => {
        if (myGen !== animGen) return;
        if (isCodeToPdf) {
          editorPane.style.transform = 'translateX(-100%)';
          editorPane.style.opacity = '0.35';
          pdfPane.style.transform = 'translateX(0)';
          pdfPane.style.opacity = '1';
        } else {
          pdfPane.style.transform = 'translateX(100%)';
          pdfPane.style.opacity = '0.35';
          editorPane.style.transform = 'translateX(0)';
          editorPane.style.opacity = '1';
        }
      });
      setTimeout(() => {
        if (myGen !== animGen) return;
        finalizeLayoutMode(mode);
      }, 285);
      return;
    }

    // Split <-> Code / PDF smooth slide/collapse
    const isCollapsingFromSplit = (prevMode === 'split' || prevMode === 'vertical') && (mode === 'focus' || mode === 'pdf');
    const isExpandingToSplit = (prevMode === 'focus' || prevMode === 'pdf') && (mode === 'split' || mode === 'vertical');

    if (isCollapsingFromSplit) {
      splitStage.classList.add('ls-pane-slide');
      void splitStage.offsetWidth;
      requestAnimationFrame(() => {
        if (myGen !== animGen) return;
        splitStage.classList.add(mode === 'focus' ? 'ls-pane-collapse-pdf' : 'ls-pane-collapse-editor');
      });
      setTimeout(() => {
        if (myGen !== animGen) return;
        finalizeLayoutMode(mode);
      }, 275);
      return;
    }

    if (isExpandingToSplit) {
      splitStage.classList.remove('layout-split', 'layout-vertical', 'layout-focus', 'layout-pdf');
      splitStage.classList.add('layout-' + mode, 'ls-pane-slide', prevMode === 'focus' ? 'ls-pane-collapse-pdf' : 'ls-pane-collapse-editor');
      if (mode === 'split') pdfPane.style.height = '';
      void splitStage.offsetWidth;
      requestAnimationFrame(() => {
        if (myGen !== animGen) return;
        splitStage.classList.remove('ls-pane-collapse-pdf', 'ls-pane-collapse-editor');
      });
      setTimeout(() => {
        if (myGen !== animGen) return;
        finalizeLayoutMode(mode);
      }, 280);
      return;
    }

    finalizeLayoutMode(mode);
  }

  function toggleSplitSwap() {
    splitSwapped = !splitSwapped;
    localStorage.setItem(SPLIT_SWAP_KEY, splitSwapped ? '1' : '0');
    splitStage.classList.toggle('split-swapped', splitSwapped);
    if (canAnimateLayout()) {
      splitStage.classList.remove('ls-split-swapping');
      void splitStage.offsetWidth;
      splitStage.classList.add('ls-split-swapping');
      setTimeout(() => splitStage.classList.remove('ls-split-swapping'), 260);
    }
    setTimeout(() => { try { cm.refresh(); } catch {} }, 40);
    const label = layoutMode === 'vertical'
      ? (splitSwapped ? 'Layout: PDF / Code' : 'Layout: Code / PDF')
      : (splitSwapped ? 'Layout: PDF | Code' : 'Layout: Code | PDF');
    if (typeof setStatus === 'function') setStatus(label, 'ok');
  }

  window.__lsApplyLayoutMode = applyLayout;
  window.__lsToggleSplitSwap = toggleSplitSwap;
  window.__lsIsSplitSwapped = () => splitSwapped;
  layoutSeg.querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      if (b.dataset.layout === 'split' && (layoutMode === 'split' || layoutMode === 'vertical')) {
        toggleSplitSwap();
      } else {
        applyLayout(b.dataset.layout, true);
      }
    };
  });
  applyLayout(layoutMode, false);

  // =========================================================================
  // 2. PDF THUMBNAIL STRIP, CLICKABLE PAGE JUMPER & PRESENT BUTTON
  // =========================================================================
  const floatBar = document.querySelector('.pdf-floating-bar');
  const thumbsDrawer = document.createElement('div');
  thumbsDrawer.id = 'pdfThumbsDrawer';
  thumbsDrawer.className = 'pdf-thumbs-drawer';
  thumbsDrawer.innerHTML = `
    <div class="pdf-thumbs-head">
      <span>Pages</span>
      <button id="closeThumbsBtn" class="icon-btn" style="width:20px;height:20px;">&#10005;</button>
    </div>
    <div id="pdfThumbsList" class="pdf-thumbs-list"></div>
  `;
  pdfPane.appendChild(thumbsDrawer);
  const resetPdfThumbsState = () => {
    thumbsDrawer.classList.remove('open');
    const list = document.getElementById('pdfThumbsList');
    if (list) list.innerHTML = '';
    const pres = document.getElementById('presentOverlay');
    if (pres && pres.classList.contains('open')) pres.classList.remove('open');
  };
  window.LSBus?.on('workspace-reset', resetPdfThumbsState, 20);
  window.LSBus?.on('project-switched', resetPdfThumbsState, 20);

  const sep1 = document.createElement('span'); sep1.className = 'pill-sep';
  const thumbsBtn = document.createElement('button');
  thumbsBtn.id = 'pdfThumbsBtn';
  thumbsBtn.title = 'Toggle page thumbnails';
  thumbsBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>';

  const presentBtn = document.createElement('button');
  presentBtn.id = 'presentModeBtn';
  presentBtn.className = 'present-pill-btn';
  presentBtn.title = 'Beamer Presentation Mode (F5)';
  presentBtn.innerHTML =
    '<svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>' +
    '<span>Present</span>';

  floatBar.append(sep1, thumbsBtn, presentBtn);

  function jumpToPdfPage(pageNum) {
    const wrap = document.querySelector(`.pdf-page-wrap[data-page="${pageNum}"]`);
    if (wrap) {
      const container = document.getElementById('pdfContainer');
      container.scrollTo({ top: Math.max(0, wrap.offsetTop - 14), behavior: 'smooth' });
    }
  }

  document.getElementById('pageCount').title = 'Click to jump to a page';
  document.getElementById('pageCount').onclick = async () => {
    if (!currentPdfDoc) return;
    const raw = (await window.lsPrompt(`Jump to page (1 - ${currentPdfDoc.numPages}):`, '1'));
    const n = parseInt(raw, 10);
    if (!isNaN(n) && n >= 1 && n <= currentPdfDoc.numPages) jumpToPdfPage(n);
  };

  let thumbSeq = 0;
  async function renderThumbs() {
    if (!currentPdfDoc || !thumbsDrawer.classList.contains('open')) return;
    const seq = ++thumbSeq;
    const list = document.getElementById('pdfThumbsList');
    list.innerHTML = '';
    for (let i = 1; i <= currentPdfDoc.numPages; i++) {
      if (seq !== thumbSeq) return;
      const item = document.createElement('div');
      item.className = 'pdf-thumb-item';
      const cv = document.createElement('canvas');
      const lbl = document.createElement('span');
      lbl.textContent = `Page ${i}`;
      item.append(cv, lbl);
      item.onclick = () => jumpToPdfPage(i);
      list.appendChild(item);

      const page = await currentPdfDoc.getPage(i);
      if (seq !== thumbSeq) return;
      const vp1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: 100 / vp1.width });
      cv.width = Math.floor(vp.width);
      cv.height = Math.floor(vp.height);
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    }
  }

  thumbsBtn.onclick = () => {
    if (!currentPdfDoc) return setStatus('Compile a PDF first', '');
    thumbsDrawer.classList.toggle('open');
    if (thumbsDrawer.classList.contains('open')) renderThumbs();
  };
  document.getElementById('closeThumbsBtn').onclick = () => thumbsDrawer.classList.remove('open');

  // Auto-refresh open thumbnail strip when PDF recompiles
  const origDrawPdf = window.drawPdfPages;
  window.drawPdfPages = async function() {
    await origDrawPdf();
    if (thumbsDrawer.classList.contains('open')) renderThumbs();
  };

  // =========================================================================
  // 3. BEAMER PRESENTATION MODE (S Pen Air Actions, Laser, Ink, Timer, Grid)
  // =========================================================================
  const overlay = document.createElement('div');
  overlay.id = 'presentOverlay';
  overlay.className = 'present-overlay';
  overlay.innerHTML = `
    <div id="presentStage" class="present-stage">
      <div id="presentSlideBox" class="present-slide-box">
        <canvas id="presentSlideCanvas"></canvas>
        <canvas id="presentInkCanvas"></canvas>
      </div>
    </div>
    <div id="presentLaser" class="present-laser"></div>
    <div id="presentBlackout" class="present-blackout">Screen blacked out — tap or press B to resume</div>
    <div id="presentToast" class="present-toast"></div>

    <div id="presentHud" class="present-hud">
      <button id="pPrevBtn" title="Previous slide (Left)">&#9664;</button>
      <span id="pCounter" class="present-counter" title="Open slide overview (G)">1 / 1</span>
      <button id="pNextBtn" title="Next slide (Right)">&#9654;</button>
      <span class="p-sep"></span>
      <span id="pTimer" class="present-timer" title="Tap to pause/resume">00:00</span>
      <button id="pTimerReset" title="Reset timer">&#8634;</button>
      <span class="p-sep"></span>
      <button id="pLaserBtn" title="S Pen / Mouse Laser Pointer (L)">Laser</button>
      <button id="pDrawBtn" title="Annotate with S Pen (D)">Draw</button>
      <button id="pClearInkBtn" title="Clear slide ink">Clear</button>
      <button id="pGridBtn" title="Slide Overview Grid (G)">Grid</button>
      <button id="pBlackBtn" title="Blackout screen (B)">Black</button>
      <button id="pSpenBtn" title="Calibrate Samsung S Pen Air Actions">S Pen</button>
      <span class="p-sep"></span>
      <button id="pExitBtn" title="Exit Presentation (Esc)" style="color:#fca5a5;">Exit</button>
    </div>

    <div id="presentGridModal" class="present-grid-modal">
      <div class="present-grid-head">
        <h3>Slide Overview</h3>
        <button id="pGridCloseBtn" class="ghost-btn">Close</button>
      </div>
      <div id="presentGridBody" class="present-grid-body"></div>
    </div>

    <div id="spenModalBg" class="spen-modal-bg">
      <div class="spen-modal">
        <h3 style="font-size:15px;">Samsung S Pen Controls</h3>
        <div class="spen-tip">
          Near-screen S Pen side-button clicks and swipes work automatically.
          To use <b>remote Bluetooth Air Actions</b> across the room, make sure Air Actions are enabled for your browser in <i>Android Settings → Advanced features → S Pen → Air actions</i>, then tap <b>Record</b> below and click your S Pen.
        </div>
        <div id="spenRowNext" class="spen-row">
          <div>
            <div style="font-size:13px;font-weight:600;">Next Slide</div>
            <div id="spenNextVal" class="spen-val">Default</div>
          </div>
          <button id="spenRecNext" class="primary" style="height:28px;">Record</button>
        </div>
        <div id="spenRowPrev" class="spen-row">
          <div>
            <div style="font-size:13px;font-weight:600;">Previous Slide</div>
            <div id="spenPrevVal" class="spen-val">Default</div>
          </div>
          <button id="spenRecPrev" class="primary" style="height:28px;">Record</button>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:4px;">
          <button id="spenResetBtn" class="ghost-btn">Reset</button>
          <button id="spenCloseBtn" class="primary">Done</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const slideCanvas = document.getElementById('presentSlideCanvas');
  const inkCanvas = document.getElementById('presentInkCanvas');
  const hud = document.getElementById('presentHud');
  const laserEl = document.getElementById('presentLaser');
  const blackoutEl = document.getElementById('presentBlackout');
  const toastEl = document.getElementById('presentToast');
  const gridModal = document.getElementById('presentGridModal');
  const spenModal = document.getElementById('spenModalBg');

  let pOpen = false;
  let pPage = 1;
  let pTotal = 1;
  let pRenderId = 0;
  let hudTimer = null;
  let toastTimer = null;
  let laserMode = false;
  let drawMode = false;
  let inkBySlide = {}; // slideNum -> array of strokes [{pts:[{x,y,p}]}]
  let timerSec = 0;
  let timerRunning = false;
  let timerInterval = null;
  let calibrating = null; // 'next' | 'prev' | null
  let lastSpenNavMs = 0;

  function pToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1400);
  }

  function showHud() {
    hud.classList.remove('faded');
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => {
      if (pOpen && !drawMode && !spenModal.classList.contains('open')) hud.classList.add('faded');
    }, 3400);
  }

  function formatTimer(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }
  function updateTimerUi() {
    const el = document.getElementById('pTimer');
    el.textContent = formatTimer(timerSec);
    el.classList.toggle('paused', !timerRunning);
  }
  function startTimer() {
    timerRunning = true;
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (timerRunning) { timerSec++; updateTimerUi(); }
    }, 1000);
    updateTimerUi();
  }

  function redrawInk() {
    const ctx = inkCanvas.getContext('2d');
    ctx.clearRect(0, 0, inkCanvas.width, inkCanvas.height);
    const strokes = inkBySlide[pPage] || [];
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ff3b5c';
    for (const s of strokes) {
      if (s.pts.length < 2) continue;
      for (let i = 1; i < s.pts.length; i++) {
        const a = s.pts[i - 1], b = s.pts[i];
        ctx.beginPath();
        ctx.lineWidth = Math.max(2, (b.p || 0.5) * 6) * (window.devicePixelRatio || 1);
        ctx.moveTo(a.x * inkCanvas.width, a.y * inkCanvas.height);
        ctx.lineTo(b.x * inkCanvas.width, b.y * inkCanvas.height);
        ctx.stroke();
      }
    }
  }

  async function renderPresentSlide(num) {
    if (!currentPdfDoc || !pOpen) return;
    pTotal = currentPdfDoc.numPages;
    pPage = Math.max(1, Math.min(pTotal, num));
    document.getElementById('pCounter').textContent = `${pPage} / ${pTotal}`;

    const myId = ++pRenderId;
    const page = await currentPdfDoc.getPage(pPage);
    if (myId !== pRenderId) return;

    const vp1 = page.getViewport({ scale: 1 });
    const maxW = window.innerWidth - 16;
    const maxH = window.innerHeight - 16;
    const fitScale = Math.min(maxW / vp1.width, maxH / vp1.height);
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const vp = page.getViewport({ scale: fitScale });

    const cssW = Math.floor(vp.width);
    const cssH = Math.floor(vp.height);
    slideCanvas.width = Math.floor(cssW * dpr);
    slideCanvas.height = Math.floor(cssH * dpr);
    slideCanvas.style.width = cssW + 'px';
    slideCanvas.style.height = cssH + 'px';

    inkCanvas.width = slideCanvas.width;
    inkCanvas.height = slideCanvas.height;

    const ctx = slideCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    if (myId !== pRenderId) return;
    redrawInk();
  }

  function nextSlide() {
    if (pPage < pTotal) renderPresentSlide(pPage + 1);
    else pToast('End of presentation');
  }
  function prevSlide() {
    if (pPage > 1) renderPresentSlide(pPage - 1);
  }

  function setLaser(on) {
    laserMode = on;
    document.getElementById('pLaserBtn').classList.toggle('laser-on', on);
    if (!on) laserEl.style.display = 'none';
    if (on && drawMode) setDraw(false);
  }
  function setDraw(on) {
    drawMode = on;
    overlay.classList.toggle('draw-mode', on);
    document.getElementById('pDrawBtn').classList.toggle('active', on);
    if (on && laserMode) setLaser(false);
    if (on) showHud();
  }

  async function openPresentGrid() {
    if (!currentPdfDoc) return;
    gridModal.classList.add('open');
    const body = document.getElementById('presentGridBody');
    body.innerHTML = '';
    for (let i = 1; i <= currentPdfDoc.numPages; i++) {
      const card = document.createElement('div');
      card.className = 'pgrid-card' + (i === pPage ? ' active' : '');
      const cv = document.createElement('canvas');
      const lbl = document.createElement('span');
      lbl.textContent = `Slide ${i}`;
      card.append(cv, lbl);
      card.onclick = () => {
        gridModal.classList.remove('open');
        renderPresentSlide(i);
      };
      body.appendChild(card);

      const page = await currentPdfDoc.getPage(i);
      const vp1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: 200 / vp1.width });
      cv.width = Math.floor(vp.width);
      cv.height = Math.floor(vp.height);
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    }
  }

  function openPresentMode() {
    if (!currentPdfDoc) {
      setStatus('Compile a PDF first to present', '');
      return;
    }
    pOpen = true;
    pTotal = currentPdfDoc.numPages;
    // Start near the slide currently visible in the PDF pane
    let startPage = 1;
    const container = document.getElementById('pdfContainer');
    const wraps = container.querySelectorAll('.pdf-page-wrap');
    for (const w of wraps) {
      if (w.offsetTop + w.offsetHeight > container.scrollTop + 40) {
        startPage = parseInt(w.dataset.page, 10) || 1;
        break;
      }
    }
    overlay.classList.add('open');
    blackoutEl.classList.remove('open');
    gridModal.classList.remove('open');
    spenModal.classList.remove('open');
    setLaser(false);
    setDraw(false);
    timerSec = 0;
    startTimer();
    showHud();

    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    renderPresentSlide(startPage);
    pToast('Presenting — swipe, tap, or click S Pen to advance');
  }

  function closePresentMode() {
    pOpen = false;
    calibrating = null;
    overlay.classList.remove('open');
    blackoutEl.classList.remove('open');
    gridModal.classList.remove('open');
    spenModal.classList.remove('open');
    setLaser(false);
    setDraw(false);
    clearInterval(timerInterval);
    clearTimeout(hudTimer);
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  // S Pen Calibration Helpers
  function updateSpenUi() {
    document.getElementById('spenNextVal').textContent = spenBindings.next || 'Default (Arrows / PageDown / Pen Btn)';
    document.getElementById('spenPrevVal').textContent = spenBindings.prev || 'Default (Arrows / PageUp)';
    document.getElementById('spenRowNext').classList.toggle('listening', calibrating === 'next');
    document.getElementById('spenRowPrev').classList.toggle('listening', calibrating === 'prev');
    document.getElementById('spenRecNext').textContent = calibrating === 'next' ? 'Click S Pen...' : 'Record';
    document.getElementById('spenRecPrev').textContent = calibrating === 'prev' ? 'Click S Pen...' : 'Record';
  }
  function captureSignature(sig) {
    if (!calibrating) return false;
    spenBindings[calibrating] = sig;
    saveSpen();
    const label = calibrating === 'next' ? 'Next Slide' : 'Previous Slide';
    calibrating = null;
    updateSpenUi();
    pToast(`Bound ${label} → ${sig}`);
    return true;
  }
  function checkCustomSpen(sig) {
    const now = Date.now();
    if (now - lastSpenNavMs < 220) return false;
    if (spenBindings.next && sig === spenBindings.next) {
      lastSpenNavMs = now;
      nextSlide();
      return true;
    }
    if (spenBindings.prev && sig === spenBindings.prev) {
      lastSpenNavMs = now;
      prevSlide();
      return true;
    }
    return false;
  }

  // Ink Drawing Handlers (S Pen / Touch / Mouse)
  let activeStroke = null;
  inkCanvas.addEventListener('pointerdown', (e) => {
    if (!drawMode) return;
    e.preventDefault();
    e.stopPropagation();
    inkCanvas.setPointerCapture(e.pointerId);
    const rect = inkCanvas.getBoundingClientRect();
    activeStroke = {
      pts: [{
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
        p: e.pressure || 0.5
      }]
    };
    if (!inkBySlide[pPage]) inkBySlide[pPage] = [];
    inkBySlide[pPage].push(activeStroke);
  });
  inkCanvas.addEventListener('pointermove', (e) => {
    if (!drawMode || !activeStroke) return;
    e.preventDefault();
    const rect = inkCanvas.getBoundingClientRect();
    activeStroke.pts.push({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      p: e.pressure || 0.5
    });
    redrawInk();
  });
  inkCanvas.addEventListener('pointerup', () => { activeStroke = null; });
  inkCanvas.addEventListener('pointercancel', () => { activeStroke = null; });

  // Presentation Pointer, Touch Swipe, Laser & Near-Screen S Pen Barrel Button
  let touchStartX = 0, touchStartY = 0, touchStartT = 0;
  const stage = document.getElementById('presentStage');

  overlay.addEventListener('contextmenu', (e) => {
    if (pOpen) e.preventDefault();
  });

  overlay.addEventListener('pointermove', (e) => {
    if (!pOpen) return;
    if (laserMode) {
      laserEl.style.display = 'block';
      laserEl.style.left = e.clientX + 'px';
      laserEl.style.top = e.clientY + 'px';
    } else if (e.pointerType === 'mouse' && e.clientY > window.innerHeight - 110) {
      showHud();
    }
  });

  stage.addEventListener('pointerdown', (e) => {
    if (!pOpen) return;
    // Detect S Pen side barrel button near screen (button 5 or 2 or buttons bit 32)
    if (e.pointerType === 'pen' && (e.button === 5 || e.button === 2 || (e.buttons & 32))) {
      e.preventDefault();
      const sig = 'penbtn:' + e.button;
      if (calibrating) { captureSignature(sig); return; }
      if (!checkCustomSpen(sig)) nextSlide();
      return;
    }
    if (drawMode) return;
    touchStartX = e.clientX;
    touchStartY = e.clientY;
    touchStartT = Date.now();
  });

  stage.addEventListener('pointerup', (e) => {
    if (!pOpen || drawMode || calibrating) return;
    if (e.pointerType === 'pen' && (e.button === 5 || e.button === 2)) return;
    const dx = e.clientX - touchStartX;
    const dy = e.clientY - touchStartY;
    const dt = Date.now() - touchStartT;

    // Swipe navigation
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 600) {
      if (dx < 0) nextSlide();
      else prevSlide();
      return;
    }
    // Tap navigation (bottom 80px reveals HUD; left 28% = Prev; right 72% = Next)
    if (Math.hypot(dx, dy) < 18 && dt < 400) {
      if (e.clientY > window.innerHeight - 85) { showHud(); return; }
      if (e.clientX < window.innerWidth * 0.28) prevSlide();
      else nextSlide();
    }
  });

  // Wheel / Air Action Scroll events in Presentation Mode
  window.addEventListener('wheel', (e) => {
    if (!pOpen || gridModal.classList.contains('open')) return;
    const dir = e.deltaY > 0 ? 'wheel:down' : (e.deltaY < 0 ? 'wheel:up' : null);
    if (!dir) return;
    e.preventDefault();
    if (calibrating) { captureSignature(dir); return; }
    if (checkCustomSpen(dir)) return;
    const now = Date.now();
    if (now - lastSpenNavMs < 280) return;
    lastSpenNavMs = now;
    if (e.deltaY > 0) nextSlide();
    else prevSlide();
  }, { passive: false });

  // Global Keyboard Shortcuts (Presentation Mode + S Pen Air Action Keys + Layout Cycle)
  window.addEventListener('keydown', (e) => {
    if (pOpen) {
      if (calibrating) {
        if (e.key === 'Escape') { calibrating = null; updateSpenUi(); return; }
        e.preventDefault();
        captureSignature('key:' + e.key);
        return;
      }
      if (spenModal.classList.contains('open')) {
        if (e.key === 'Escape') spenModal.classList.remove('open');
        return;
      }
      if (gridModal.classList.contains('open')) {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'g') gridModal.classList.remove('open');
        return;
      }

      const keySig = 'key:' + e.key;
      if (checkCustomSpen(keySig)) { e.preventDefault(); return; }

      if (e.key === 'Escape') { e.preventDefault(); closePresentMode(); }
      else if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'MediaTrackNext', 'AudioVolumeDown'].includes(e.key)) {
        e.preventDefault(); blackoutEl.classList.remove('open'); nextSlide();
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'MediaTrackPrevious', 'AudioVolumeUp'].includes(e.key)) {
        e.preventDefault(); blackoutEl.classList.remove('open'); prevSlide();
      } else if (e.key === 'Home') { e.preventDefault(); renderPresentSlide(1); }
      else if (e.key === 'End') { e.preventDefault(); renderPresentSlide(pTotal); }
      else if (e.key.toLowerCase() === 'b' || e.key === '.') { e.preventDefault(); blackoutEl.classList.toggle('open'); }
      else if (e.key.toLowerCase() === 'g') { e.preventDefault(); openPresentGrid(); }
      else if (e.key.toLowerCase() === 'l') { e.preventDefault(); setLaser(!laserMode); showHud(); }
      else if (e.key.toLowerCase() === 'd') { e.preventDefault(); setDraw(!drawMode); showHud(); }
      return;
    }

    // Outside presentation mode
    if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p')) {
      e.preventDefault();
      openPresentMode();
    } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      const next = LAYOUT_ORDER[(LAYOUT_ORDER.indexOf(layoutMode) + 1) % LAYOUT_ORDER.length];
      applyLayout(next);
      setStatus('Layout: ' + next, '');
    }
  }, true);

  window.addEventListener('resize', () => {
    if (pOpen) renderPresentSlide(pPage);
  });

  // HUD Button Wiring
  presentBtn.onclick = openPresentMode;
  document.getElementById('pPrevBtn').onclick = () => { prevSlide(); showHud(); };
  document.getElementById('pNextBtn').onclick = () => { nextSlide(); showHud(); };
  document.getElementById('pCounter').onclick = openPresentGrid;
  document.getElementById('pTimer').onclick = () => { timerRunning = !timerRunning; updateTimerUi(); showHud(); };
  document.getElementById('pTimerReset').onclick = () => { timerSec = 0; updateTimerUi(); showHud(); };
  document.getElementById('pLaserBtn').onclick = () => { setLaser(!laserMode); showHud(); };
  document.getElementById('pDrawBtn').onclick = () => { setDraw(!drawMode); showHud(); };
  document.getElementById('pClearInkBtn').onclick = () => { inkBySlide[pPage] = []; redrawInk(); pToast('Cleared slide ink'); };
  document.getElementById('pGridBtn').onclick = openPresentGrid;
  document.getElementById('pGridCloseBtn').onclick = () => gridModal.classList.remove('open');
  document.getElementById('pBlackBtn').onclick = () => blackoutEl.classList.toggle('open');
  blackoutEl.onclick = () => blackoutEl.classList.remove('open');
  document.getElementById('pExitBtn').onclick = closePresentMode;

  document.getElementById('pSpenBtn').onclick = () => {
    calibrating = null;
    updateSpenUi();
    spenModal.classList.add('open');
  };
  document.getElementById('spenRecNext').onclick = () => { calibrating = 'next'; updateSpenUi(); };
  document.getElementById('spenRecPrev').onclick = () => { calibrating = 'prev'; updateSpenUi(); };
  document.getElementById('spenResetBtn').onclick = () => {
    spenBindings = { next: null, prev: null };
    saveSpen();
    calibrating = null;
    updateSpenUi();
    pToast('S Pen bindings reset');
  };
  document.getElementById('spenCloseBtn').onclick = () => {
    calibrating = null;
    spenModal.classList.remove('open');
  };
})();
