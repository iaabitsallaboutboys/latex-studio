(() => {
  const style = document.createElement('style');
  style.textContent = `
    #edTikzBtn span { display: none; }
    @media (min-width: 1380px) { #edTikzBtn span { display: inline; } }

    #tikzStudioModal { z-index: 75 !important; }
    .tz-modal {
      width: 1120px !important;
      max-width: calc(100vw - 16px) !important;
      height: 90dvh;
      max-height: calc(100dvh - 16px) !important;
      padding: 0 !important;
      gap: 0 !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
      box-sizing: border-box;
    }
    .tz-modal * { box-sizing: border-box; }
    .tz-head {
      padding: 8px 14px;
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 7px;
      flex-shrink: 0;
      min-width: 0;
    }
    .tz-head-top {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-width: 0;
    }
    .tz-head-top h3 {
      margin: 0;
      font-size: 14.5px;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .tz-head-top .spacer { flex: 1 1 auto; min-width: 4px; }
    .tz-head-top button { flex-shrink: 0; }
    .tz-tabs {
      display: flex;
      align-items: center;
      flex-wrap: nowrap;
      overflow-x: auto;
      overflow-y: hidden;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
      background: var(--panel-2);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 2px;
      gap: 2px;
      width: 100%;
      flex-shrink: 0;
    }
    .tz-tabs::-webkit-scrollbar { display: none; }
    .tz-tab {
      height: 27px;
      padding: 0 11px;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: var(--muted);
      font-size: 12px;
      font-weight: 500;
      flex-shrink: 0;
      white-space: nowrap;
    }
    .tz-tab.active { background: var(--accent-soft); color: var(--text); font-weight: 600; }

    .tz-pane { flex: 1 1 auto; min-height: 0; display: none; flex-direction: column; overflow: hidden; }
    .tz-pane.active { display: flex; }

    .tz-bar {
      padding: 6px 11px;
      border-bottom: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.015);
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }
    .tz-bar-sep { width: 1px; height: 16px; background: var(--border); margin: 0 2px; flex-shrink: 0; }
    .tz-tool {
      height: 27px;
      padding: 0 9px;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--panel-2);
      color: var(--muted);
      font-size: 11.5px;
      gap: 4px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .tz-tool:hover { color: var(--text); border-color: var(--border-strong); }
    .tz-tool.active {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--text);
      font-weight: 600;
    }
    .tz-tool.paper-on {
      background: rgba(52, 211, 153, 0.16);
      border-color: rgba(52, 211, 153, 0.48);
      color: #6ee7b7;
      font-weight: 600;
    }
    [data-theme="light"] .tz-tool.paper-on { background: #d1fae5; color: #065f46; border-color: #10b981; }

    .tz-split { flex: 1 1 auto; min-height: 0; display: flex; overflow: hidden; }

    /* Interactive Stage + Realistic Paper Sheet Backdrop */
    .tz-stage {
      flex: 1 1 auto;
      min-width: 0;
      min-height: 220px;
      position: relative;
      overflow: hidden;
      background-color: var(--bg);
      background-image:
        linear-gradient(to right, rgba(255, 255, 255, 0.035) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(255, 255, 255, 0.035) 1px, transparent 1px);
      background-size: 32px 32px;
      touch-action: none;
      user-select: none;
    }
    [data-theme="light"] .tz-stage {
      background-image:
        linear-gradient(to right, rgba(15, 23, 42, 0.06) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(15, 23, 42, 0.06) 1px, transparent 1px);
    }
    .tz-stage.paper-mode {
      background-color: #181c27;
      background-image: none;
    }
    [data-theme="light"] .tz-stage.paper-mode { background-color: #cbd5e1; }

    .tz-paper-sheet {
      position: absolute;
      inset: 12px 22px;
      background: #ffffff;
      border-radius: 6px;
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.42);
      pointer-events: none;
      display: none;
      flex-direction: column;
      justify-content: flex-end;
      padding: 14px 24px;
      overflow: hidden;
    }
    .tz-stage.paper-mode .tz-paper-sheet { display: flex; }
    .tz-paper-margin {
      position: absolute;
      inset: 12px 24px;
      border-left: 1px dashed rgba(var(--accent-rgb), 0.18);
      border-right: 1px dashed rgba(var(--accent-rgb), 0.18);
      pointer-events: none;
    }
    .tz-paper-caption {
      text-align: center;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 12px;
      color: #1e293b;
      margin-top: 4px;
    }

    .tz-svg { position: relative; z-index: 2; width: 100%; height: 100%; min-height: 220px; display: block; }
    .tz-katex-layer { position: absolute; inset: 0; z-index: 3; pointer-events: none; overflow: hidden; }
    .tz-lbl-badge {
      position: absolute;
      transform: translate(-50%, -50%);
      padding: 1px 4px;
      border-radius: 4px;
      font-size: 13px;
      color: var(--text);
      white-space: nowrap;
      pointer-events: none;
      line-height: 1.15;
    }
    .tz-stage.paper-mode .tz-lbl-badge { color: #0f172a; }
    .tz-lbl-badge.halo {
      background: rgba(12, 15, 24, 0.86);
      border-radius: 4px;
    }
    [data-theme="light"] .tz-lbl-badge.halo,
    .tz-stage.paper-mode .tz-lbl-badge.halo {
      background: rgba(255, 255, 255, 0.94);
      color: #0f172a;
    }
    .tz-lbl-badge.weight-lbl {
      font-size: 11.5px;
      color: var(--accent-light);
      font-weight: 600;
    }
    [data-theme="light"] .tz-lbl-badge.weight-lbl,
    .tz-stage.paper-mode .tz-lbl-badge.weight-lbl { color: var(--accent-dark); }

    /* Live Compiled Paper Overlay inside Directed Graph Stage */
    .tz-tex-overlay {
      position: absolute;
      inset: 0;
      z-index: 12;
      background: rgba(15, 19, 30, 0.92);
      backdrop-filter: blur(8px);
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      padding: 14px;
      gap: 10px;
      overflow: auto;
      -webkit-overflow-scrolling: touch;
    }
    .tz-tex-overlay.open { display: flex; }
    .tz-tex-paper {
      background: #ffffff;
      color: #0f172a;
      border-radius: 6px;
      box-shadow: 0 22px 60px rgba(0, 0, 0, 0.58);
      width: min(560px, 96%);
      padding: 18px 22px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }
    .tz-tex-paper canvas { max-width: 100%; height: auto !important; display: block; }
    .tz-tex-cap {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 12.5px;
      color: #0f172a;
      text-align: center;
    }

    /* Right Inspector + Live Code Column */
    .tz-side {
      width: 336px;
      flex-shrink: 0;
      border-left: 1px solid var(--border);
      background: var(--panel);
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    @media (max-width: 860px) {
      .tz-modal {
        width: calc(100vw - 16px) !important;
        height: calc(100dvh - 16px) !important;
      }
      .tz-head { padding: 8px 10px; gap: 6px; }
      .tz-bar {
        flex-wrap: nowrap;
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
        padding: 6px 10px;
      }
      .tz-bar::-webkit-scrollbar { display: none; }
      .tz-bar > * { flex-shrink: 0; }
      .tz-split {
        flex-direction: column;
        overflow-y: auto;
        overflow-x: hidden;
        -webkit-overflow-scrolling: touch;
      }
      .tz-stage {
        flex: 0 0 auto;
        min-height: 250px;
        height: 280px;
      }
      .tz-paper-sheet { inset: 8px 10px; padding: 10px 14px; }
      .tz-paper-margin { inset: 8px 14px; }
      .tz-side {
        width: 100%;
        height: auto;
        flex: 0 0 auto;
        border-left: none;
        border-top: 1px solid var(--border);
        overflow: visible;
      }
      .tz-props {
        max-height: none;
        overflow: visible;
      }
      .tz-code-box {
        flex: 0 0 auto;
        min-height: 175px;
      }
      .tz-code-box textarea {
        min-height: 110px;
      }
      .cd-stage {
        flex: 0 0 auto;
        min-height: 240px;
      }
    }
    .tz-props {
      padding: 10px 12px;
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 7px;
      font-size: 12px;
      overflow-y: auto;
      max-height: 55%;
    }
    .tz-prop-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 1px; }
    .tz-prop-row { display: flex; align-items: center; gap: 7px; }
    .tz-prop-row label { width: 72px; flex-shrink: 0; font-size: 11px; color: var(--muted); }
    .tz-prop-row input[type="text"],
    .tz-prop-row select { flex: 1; height: 26px; font-size: 11.8px; padding: 0 7px; min-width: 0; }
    .tz-prop-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .tz-swatches { display: inline-flex; gap: 5px; flex-wrap: wrap; }
    .tz-swatch {
      width: 18px; height: 18px; border-radius: 50%; border: 2px solid transparent;
      padding: 0; cursor: pointer;
    }
    .tz-swatch.active { border-color: #ffffff; box-shadow: 0 0 0 1.5px var(--accent); }
    [data-theme="light"] .tz-swatch.active { border-color: #0f172a; }

    .tz-code-box { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 8px 12px 10px; gap: 6px; }
    .tz-code-box textarea {
      flex: 1; min-height: 76px; resize: none;
      font-family: "JetBrains Mono", Menlo, Consolas, monospace;
      font-size: 11.3px; line-height: 1.42; background: var(--bg);
    }
    .tz-code-acts { display: flex; gap: 6px; flex-wrap: wrap; }
    .tz-code-acts button { height: 27px; font-size: 11.5px; }

    /* tikz-cd Grid Layer */
    .cd-stage {
      flex: 1; min-width: 0; position: relative; overflow: auto;
      background: var(--bg); padding: 26px; display: flex; align-items: center; justify-content: center;
    }
    .cd-board { position: relative; display: grid; gap: 54px 72px; }
    .cd-arrows-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
    .cd-arrows-svg path.cd-hit { pointer-events: stroke; cursor: pointer; }
    .cd-cell {
      position: relative; z-index: 2; width: 108px; height: 54px; border-radius: 10px;
      border: 1.5px dashed var(--border-strong); background: rgba(255, 255, 255, 0.02);
      display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 4px 6px;
      text-align: center; transition: border-color 0.14s, background 0.14s; overflow: hidden;
    }
    .cd-cell.filled { border-style: solid; border-color: var(--border-strong); background: var(--panel); box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22); }
    .cd-cell.selected { border-color: var(--accent) !important; background: var(--accent-soft) !important; box-shadow: 0 0 0 2px rgba(var(--accent-rgb), 0.3); }
    .cd-cell.connect-src { border-color: var(--success) !important; box-shadow: 0 0 0 2px rgba(52, 211, 153, 0.35); }
    .cd-cell-empty { font-size: 11px; color: var(--faint); }

    /* Sandbox Preview Tab */
    .sb-split { flex: 1 1 auto; min-height: 0; display: flex; overflow: hidden; }
    @media (max-width: 860px) {
      .sb-split { flex-direction: column; overflow-y: auto; -webkit-overflow-scrolling: touch; }
    }
    .sb-code-pane { width: 44%; min-width: 240px; border-right: 1px solid var(--border); display: flex; flex-direction: column; background: var(--panel); padding: 10px 12px; gap: 8px; }
    @media (max-width: 860px) { .sb-code-pane { width: 100%; min-width: 0; height: auto; min-height: 180px; flex: 0 0 auto; border-right: none; border-bottom: 1px solid var(--border); } }
    .sb-code-pane textarea { flex: 1; min-height: 120px; resize: none; font-family: "JetBrains Mono", Menlo, Consolas, monospace; font-size: 12px; line-height: 1.5; background: var(--bg); }
    .sb-preview-pane { flex: 1 1 auto; min-width: 0; min-height: 220px; display: flex; flex-direction: column; background: var(--bg); position: relative; overflow: hidden; }
    .sb-canvas-scroll {
      flex: 1; overflow: auto; display: flex; align-items: center; justify-content: center; padding: 20px;
      background-image: radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px); background-size: 20px 20px;
    }
    [data-theme="light"] .sb-canvas-scroll { background-image: radial-gradient(rgba(15, 23, 42, 0.09) 1px, transparent 1px); }
    .sb-canvas-scroll canvas { background: #ffffff; border-radius: 6px; box-shadow: 0 14px 40px rgba(0, 0, 0, 0.45); }
    .sb-log { max-height: 120px; overflow-y: auto; padding: 8px 12px; border-top: 1px solid var(--border); background: var(--panel); font-family: monospace; font-size: 11px; color: var(--danger); white-space: pre-wrap; display: none; }
    .sb-log.open { display: block; }
  `;
  document.head.appendChild(style);

  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const safeKatex = (expr) => {
    const clean = String(expr || '').trim().replace(/^\$+|\$+$/g, '');
    if (!clean) return '';
    if (typeof katex === 'undefined') return esc(clean);
    try { return katex.renderToString(clean, { throwOnError: false, strict: false }); }
    catch { return esc(clean); }
  };

  const COLORS = [
    { key: 'black',   tik: 'black',      darkHex: '#e2e8f0', lightHex: '#111827', label: 'Ink' },
    { key: 'indigo',  tik: 'blue!75!black', darkHex: 'var(--accent-hover)', lightHex: 'var(--accent-dark)', label: 'Royal Blue' },
    { key: 'teal',    tik: 'teal!85!black', darkHex: '#2dd4bf', lightHex: '#0f766e', label: 'Teal' },
    { key: 'crimson', tik: 'red!75!black',  darkHex: '#fb7185', lightHex: '#b91c1c', label: 'Crimson' },
    { key: 'amber',   tik: 'orange!85!black', darkHex: '#fbbf24', lightHex: '#b45309', label: 'Amber' },
    { key: 'gray',    tik: 'gray!80!black', darkHex: '#94a3b8', lightHex: '#475569', label: 'Slate' }
  ];
  const colorObj = (k) => COLORS.find(c => c.key === k) || COLORS[0];
  const compassDir = (deg) => {
    const a = ((deg % 360) + 360) % 360;
    if (a < 22.5 || a >= 337.5) return 'right';
    if (a < 67.5) return 'above right';
    if (a < 112.5) return 'above';
    if (a < 157.5) return 'above left';
    if (a < 202.5) return 'left';
    if (a < 247.5) return 'below left';
    if (a < 292.5) return 'below';
    return 'below right';
  };
  const nodeRadiusPx = (n) => {
    const mult = n.size === 'sm' ? 0.8 : (n.size === 'lg' ? 1.25 : 1);
    if (n.shape === 'dot') return Math.round(5.5 * mult);
    if (n.shape === 'box') return Math.round(22 * mult);
    return Math.round(17 * mult);
  };

  // =========================================================================
  // 1. EDITOR BAR BUTTON & MODAL SHELL
  // =========================================================================
  const edOutlineBtn = document.getElementById('edOutlineBtn');
  if (edOutlineBtn && !document.getElementById('edTikzBtn')) {
    const tzBtn = document.createElement('button');
    tzBtn.id = 'edTikzBtn';
    tzBtn.className = 'ed-btn';
    tzBtn.title = 'TikZ Studio: Directed Graph / tikz-cd Builder & Isolated Preview (Ctrl+Shift+T)';
    tzBtn.innerHTML =
      '<svg class="ic ic-sm" viewBox="0 0 24 24">' +
        '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.6 7.6"/><circle cx="11" cy="11" r="2"/>' +
      '</svg>' +
      '<span>TikZ</span>';
    tzBtn.onclick = () => {
      const blk = findTikzBlockAtCursor();
      if (blk) openSandboxFromCursor();
      else openTikzStudio('graph');
    };
    edOutlineBtn.parentNode.insertBefore(tzBtn, edOutlineBtn);
  }

  const modalBg = document.createElement('div');
  modalBg.id = 'tikzStudioModal';
  modalBg.className = 'modal-bg';
  modalBg.innerHTML = `
    <div class="modal tz-modal">
      <div class="tz-head">
        <div class="tz-head-top">
          <svg class="ic" style="color:var(--accent-hover);flex-shrink:0;" viewBox="0 0 24 24"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.6 7.6"/><circle cx="11" cy="11" r="2"/></svg>
          <h3>TikZ Visual Studio</h3>
          <div class="spacer"></div>
          <button id="tzCloseBtn" class="icon-btn" title="Close (Esc)">&#10005;</button>
        </div>
        <div class="tz-tabs">
          <button class="tz-tab active" data-tab="graph">Directed Graph</button>
          <button class="tz-tab" data-tab="cd">tikz-cd Diagram</button>
          <button class="tz-tab" data-tab="sandbox">Sandbox Preview</button>
        </div>
      </div>

      <!-- TAB 1: FULL-FEATURED DIRECTED GRAPH BUILDER -->
      <div class="tz-pane active" data-pane="graph">
        <div class="tz-bar">
          <button class="tz-tool active" data-gtool="select" title="Select, drag vertices, or drag purple loop/curve handles">Select</button>
          <button class="tz-tool" data-gtool="node" title="Tap canvas to place a vertex">+ Vertex</button>
          <button class="tz-tool" data-gtool="edge" title="Drag vertex-to-vertex, or onto same vertex for a loop">&#8594; Edge / Loop</button>
          <span class="tz-bar-sep"></span>
          <button id="gUndoBtn" class="tz-tool" title="Undo (Ctrl+Z)">&#8630;</button>
          <button id="gRedoBtn" class="tz-tool" title="Redo (Ctrl+Y)">&#8631;</button>
          <button id="gCenterBtn" class="tz-tool" title="Center graph cleanly on page">Center</button>
          <select id="gArrangeSel" style="height:27px;font-size:11.5px;padding:0 6px;">
            <option value="">Arrange...</option>
            <option value="circle">Circle Layout</option>
            <option value="line">Horizontal Line</option>
            <option value="grid">Clean Grid</option>
            <option value="spread">Spread Out (+20%)</option>
            <option value="tight">Compact (-15%)</option>
          </select>
          <select id="gPresetSel" style="height:27px;font-size:11.5px;padding:0 6px;">
            <option value="">Presets...</option>
            <option value="rose3">Rose Graph R_3 (L_k(1,3))</option>
            <option value="toeplitz">Toeplitz Graph (Loop + Sink)</option>
            <option value="weighted">Weighted Directed Graph</option>
            <option value="cycle3">3-Vertex Cycle</option>
            <option value="parallel">Parallel &amp; Antiparallel</option>
          </select>
          <span class="tz-bar-sep"></span>
          <button id="gPaperBtn" class="tz-tool paper-on" title="Toggle realistic white thesis paper backdrop">Paper View</button>
          <button id="gTexPreviewBtn" class="primary" style="height:27px;font-size:11.5px;padding:0 10px;" title="Compile exact Tectonic preview on paper">&#9654; TeX Preview</button>
          <div class="spacer"></div>
          <label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--muted);cursor:pointer;">
            <input id="gSnapChk" type="checkbox" checked style="accent-color:var(--accent);" /> Snap
          </label>
          <button id="gSettingsBtn" class="tz-tool" title="Graph &amp; Figure Paper Settings">Paper &amp; Style</button>
          <button id="gClearBtn" class="ghost-btn" style="height:26px;font-size:11px;">Clear</button>
        </div>
        <div class="tz-split">
          <div id="gStage" class="tz-stage paper-mode">
            <div class="tz-paper-sheet">
              <div class="tz-paper-margin"></div>
              <div id="gPaperCapPreview" class="tz-paper-caption"></div>
            </div>
            <svg id="gSvg" class="tz-svg"></svg>
            <div id="gKatexLayer" class="tz-katex-layer"></div>

            <!-- Inline Compiled Paper Preview Overlay -->
            <div id="gTexOverlay" class="tz-tex-overlay">
              <div style="display:flex;align-items:center;gap:8px;width:min(560px,96%);color:#e2e8f0;font-size:12px;">
                <b id="gTexStatus">Compiling exact LaTeX...</b>
                <div class="spacer"></div>
                <button id="gTexRefreshBtn" class="ghost-btn" style="height:26px;font-size:11.5px;">Re-render</button>
                <button id="gTexCloseBtn" class="primary" style="height:26px;font-size:11.5px;">Back to Editor</button>
              </div>
              <div class="tz-tex-paper">
                <div id="gTexCanvasHolder" style="min-height:140px;display:flex;align-items:center;justify-content:center;width:100%;">
                  <span style="color:#64748b;font-size:12px;">Rendering with Tectonic...</span>
                </div>
                <div id="gTexCapLine" class="tz-tex-cap"></div>
              </div>
            </div>
          </div>

          <div class="tz-side">
            <div id="gProps" class="tz-props"></div>
            <div class="tz-code-box">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <b style="font-size:11.5px;color:var(--muted);">Publication-Grade TikZ Code</b>
                <button id="gSendSandboxBtn" class="ghost-btn" style="height:23px;font-size:11px;">Open in Sandbox</button>
              </div>
              <textarea id="gCodeOut" readonly></textarea>
              <div class="tz-code-acts">
                <button id="gCopyBtn" class="ghost-btn">Copy</button>
                <button id="gInsertBtn" class="primary" style="flex:1;">Insert at Cursor</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: TIKZ-CD COMMUTATIVE DIAGRAM BUILDER -->
      <div class="tz-pane" data-pane="cd">
        <div class="tz-bar">
          <button class="tz-tool active" data-cdtool="edit">Select / Edit Cell</button>
          <button class="tz-tool" data-cdtool="arrow">&#8594; Connect Morphism</button>
          <span class="tz-bar-sep"></span>
          <label style="font-size:11.5px;color:var(--muted);">Rows
            <select id="cdRowsSel" style="height:26px;font-size:11.5px;margin-left:3px;">
              <option value="2">2</option><option value="3" selected>3</option><option value="4">4</option>
            </select>
          </label>
          <label style="font-size:11.5px;color:var(--muted);">Cols
            <select id="cdColsSel" style="height:26px;font-size:11.5px;margin-left:3px;">
              <option value="2">2</option><option value="3" selected>3</option><option value="4">4</option><option value="5">5</option>
            </select>
          </label>
          <select id="cdPresetSel" style="height:27px;font-size:11.5px;padding:0 7px;">
            <option value="">Presets...</option>
            <option value="square">Commutative Square</option>
            <option value="ses">Short Exact Sequence</option>
            <option value="triangle">Factorization Triangle</option>
          </select>
          <button id="cdClearBtn" class="ghost-btn" style="height:26px;font-size:11.5px;">Clear</button>
          <div class="spacer"></div>
          <span id="cdHintTxt" style="font-size:11px;color:var(--muted);">Tap any cell to enter a LaTeX object</span>
        </div>
        <div class="tz-split">
          <div id="cdStage" class="cd-stage"><div id="cdBoard" class="cd-board"></div></div>
          <div class="tz-side">
            <div id="cdProps" class="tz-props"></div>
            <div class="tz-code-box">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <b style="font-size:11.5px;color:var(--muted);">Generated tikz-cd Code</b>
                <button id="cdSendSandboxBtn" class="ghost-btn" style="height:23px;font-size:11px;">Preview in Sandbox</button>
              </div>
              <textarea id="cdCodeOut" readonly></textarea>
              <div class="tz-code-acts">
                <button id="cdCopyBtn" class="ghost-btn">Copy</button>
                <button id="cdInsertBtn" class="primary" style="flex:1;">Insert at Cursor</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 3: ISOLATED TIKZ SANDBOX PREVIEW -->
      <div class="tz-pane" data-pane="sandbox">
        <div class="tz-bar">
          <button id="sbCompileBtn" class="primary" style="height:27px;">&#9654; Render Diagram</button>
          <button id="sbGrabCursorBtn" class="ghost-btn" style="height:27px;font-size:11.5px;">Load Block at Cursor</button>
          <span id="sbStatusBadge" style="font-size:11.5px;color:var(--muted);margin-left:4px;">Ready</span>
          <div class="spacer"></div>
          <button id="sbZoomOut" class="ghost-btn" style="height:26px;width:28px;padding:0;">−</button>
          <span id="sbZoomLbl" style="font-size:11.5px;color:var(--muted);min-width:38px;text-align:center;">150%</span>
          <button id="sbZoomIn" class="ghost-btn" style="height:26px;width:28px;padding:0;">+</button>
          <button id="sbPngBtn" class="ghost-btn" style="height:27px;font-size:11.5px;">Save PNG</button>
          <button id="sbApplyEditorBtn" class="primary" style="height:27px;font-size:11.5px;">Apply to Editor</button>
        </div>
        <div class="sb-split">
          <div class="sb-code-pane">
            <div style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--muted);">
              <span id="sbSourceInfo">Standalone TikZ / tikz-cd source</span>
              <span>Uses master preamble macros</span>
            </div>
            <textarea id="sbCodeIn" spellcheck="false" placeholder="Paste or load a \\begin{tikzpicture}...\\end{tikzpicture} or \\begin{tikzcd}...\\end{tikzcd} block..."></textarea>
          </div>
          <div class="sb-preview-pane">
            <div id="sbCanvasScroll" class="sb-canvas-scroll">
              <div style="color:var(--muted);font-size:12.5px;">Tap <b>Render Diagram</b> to compile only this TikZ block in ~1s.</div>
            </div>
            <div id="sbLog" class="sb-log"></div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modalBg);

  let activeTab = 'graph';
  function setTab(tab) {
    activeTab = tab;
    modalBg.querySelectorAll('.tz-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    modalBg.querySelectorAll('.tz-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === tab));
    if (tab === 'graph') setTimeout(() => renderGraph(), 20);
    else if (tab === 'cd') renderCd();
  }
  modalBg.querySelectorAll('.tz-tab').forEach(b => { b.onclick = () => setTab(b.dataset.tab); });

  function openTikzStudio(tab = 'graph') {
    modalBg.classList.add('open');
    setTab(tab);
  }
  document.getElementById('tzCloseBtn').onclick = () => modalBg.classList.remove('open');
  modalBg.addEventListener('click', (e) => { if (e.target === modalBg) modalBg.classList.remove('open'); });

  // =========================================================================
  // 2. FULL-FEATURED DIRECTED GRAPH BUILDER
  // =========================================================================
  let gTool = 'select';
  let gPaperMode = true;
  let gNextNodeId = 1, gNextEdgeId = 1;
  let gNodes = [];
  let gEdges = [];
  let gSel = null; // { kind: 'node'|'edge', id } | null
  let gConfig = {
    scale: 1.0,
    arrowTip: 'Stealth',
    thickness: 'thick',
    wrapper: 'center', // 'center' | 'figure' | 'bare'
    caption: 'Directed graph representation.',
    figLabel: 'fig:graph'
  };

  let gHistory = [], gHistoryIdx = -1;
  let gDrag = null; // { mode: 'node'|'loop'|'curve'|'edgeDraft', ... }

  const gStage = document.getElementById('gStage');
  const gSvg = document.getElementById('gSvg');
  const gKatexLayer = document.getElementById('gKatexLayer');
  const gProps = document.getElementById('gProps');
  const gCodeOut = document.getElementById('gCodeOut');
  const gSnapChk = document.getElementById('gSnapChk');
  const gTexOverlay = document.getElementById('gTexOverlay');

  function pushGraphHistory() {
    const snap = JSON.stringify({ gNodes, gEdges, gNextNodeId, gNextEdgeId, gConfig });
    if (gHistoryIdx >= 0 && gHistory[gHistoryIdx] === snap) return;
    gHistory = gHistory.slice(0, gHistoryIdx + 1);
    gHistory.push(snap);
    if (gHistory.length > 30) gHistory.shift();
    gHistoryIdx = gHistory.length - 1;
  }
  function undoGraph() {
    if (gHistoryIdx <= 0) return;
    gHistoryIdx--;
    const s = JSON.parse(gHistory[gHistoryIdx]);
    gNodes = s.gNodes; gEdges = s.gEdges; gNextNodeId = s.gNextNodeId; gNextEdgeId = s.gNextEdgeId; gConfig = s.gConfig;
    gSel = null;
    renderGraph();
  }
  function redoGraph() {
    if (gHistoryIdx >= gHistory.length - 1) return;
    gHistoryIdx++;
    const s = JSON.parse(gHistory[gHistoryIdx]);
    gNodes = s.gNodes; gEdges = s.gEdges; gNextNodeId = s.gNextNodeId; gNextEdgeId = s.gNextEdgeId; gConfig = s.gConfig;
    gSel = null;
    renderGraph();
  }

  function centerGraphOnStage() {
    if (!gNodes.length) return;
    const w = gStage.clientWidth || 640;
    const h = gStage.clientHeight || 420;
    const minX = Math.min(...gNodes.map(n => n.x));
    const maxX = Math.max(...gNodes.map(n => n.x));
    const minY = Math.min(...gNodes.map(n => n.y));
    const maxY = Math.max(...gNodes.map(n => n.y));
    const dx = Math.round(w / 2 - (minX + maxX) / 2);
    const dy = Math.round(h / 2 - (minY + maxY) / 2);
    gNodes.forEach(n => { n.x += dx; n.y += dy; });
  }

  function mkNode(id, x, y, label, opts = {}) {
    return {
      id, x, y, label,
      labelPos: opts.labelPos || 'below',
      weight: opts.weight || '',
      shape: opts.shape || 'dot',
      size: opts.size || 'md',
      color: opts.color || 'black'
    };
  }
  function mkEdge(id, from, to, label, opts = {}) {
    return {
      id, from, to, label,
      weight: opts.weight || '',
      style: opts.style || '->',
      thickness: opts.thickness || '',
      color: opts.color || 'black',
      bend: opts.bend || 0,
      pos: opts.pos ?? 0.5,
      labelPos: opts.labelPos || 'above',
      sloped: Boolean(opts.sloped),
      halo: opts.halo !== undefined ? opts.halo : false,
      loopAngle: opts.loopAngle ?? 90,
      loopSpread: opts.loopSpread ?? 30,
      loopDist: opts.loopDist ?? 68 // px (10mm = 64px)
    };
  }

  function loadGraphPreset(name) {
    gNodes = []; gEdges = []; gNextNodeId = 1; gNextEdgeId = 1; gSel = null;
    const cx = Math.round((gStage.clientWidth || 640) / 2);
    const cy = Math.round((gStage.clientHeight || 420) / 2);

    if (name === 'rose3') {
      gNodes.push(mkNode('v1', cx, cy, 'v', { shape: 'dot', labelPos: 'below right' }));
      gEdges.push(
        mkEdge('e1', 'v1', 'v1', 'e_1', { loopAngle: 90,  loopSpread: 32, loopDist: 78 }),
        mkEdge('e2', 'v1', 'v1', 'e_2', { loopAngle: 210, loopSpread: 32, loopDist: 78 }),
        mkEdge('e3', 'v1', 'v1', 'e_3', { loopAngle: 330, loopSpread: 32, loopDist: 78 })
      );
      gNextNodeId = 2; gNextEdgeId = 4;
      gConfig.caption = 'The rose graph $R_3$ with three petals.';
    } else if (name === 'toeplitz') {
      gNodes.push(
        mkNode('v1', cx - 76, cy, 'v', { shape: 'dot', labelPos: 'below' }),
        mkNode('v2', cx + 76, cy, 'w', { shape: 'dot', labelPos: 'below' })
      );
      gEdges.push(
        mkEdge('e1', 'v1', 'v1', 'e', { loopAngle: 180, loopSpread: 34, loopDist: 74 }),
        mkEdge('e2', 'v1', 'v2', 'f', { bend: 0, labelPos: 'above' })
      );
      gNextNodeId = 3; gNextEdgeId = 3;
      gConfig.caption = 'The Toeplitz graph with one loop and one sink.';
    } else if (name === 'weighted') {
      gNodes.push(
        mkNode('v1', cx - 128, cy, 'v_1', { shape: 'circle', labelPos: 'inside' }),
        mkNode('v2', cx, cy - 80, 'v_2', { shape: 'circle', labelPos: 'inside' }),
        mkNode('v3', cx, cy + 80, 'v_3', { shape: 'circle', labelPos: 'inside' }),
        mkNode('v4', cx + 128, cy, 'v_4', { shape: 'circle', labelPos: 'inside' })
      );
      gEdges.push(
        mkEdge('e1', 'v1', 'v2', 'e_1', { weight: '2', labelPos: 'above left' }),
        mkEdge('e2', 'v1', 'v3', 'e_2', { weight: '5', labelPos: 'below left' }),
        mkEdge('e3', 'v2', 'v4', 'e_3', { weight: '1', labelPos: 'above right' }),
        mkEdge('e4', 'v3', 'v4', 'e_4', { weight: '3', labelPos: 'below right' }),
        mkEdge('e5', 'v2', 'v3', 'e_5', { weight: '4', bend: 18, labelPos: 'left' }),
        mkEdge('e6', 'v2', 'v2', 'e_6', { weight: '0', loopAngle: 90, loopSpread: 30, loopDist: 70 })
      );
      gNextNodeId = 5; gNextEdgeId = 7;
      gConfig.caption = 'A weighted directed graph.';
    } else if (name === 'cycle3') {
      gNodes.push(
        mkNode('v1', cx, cy - 84, 'v_1', { shape: 'circle', labelPos: 'inside' }),
        mkNode('v2', cx + 96, cy + 64, 'v_2', { shape: 'circle', labelPos: 'inside' }),
        mkNode('v3', cx - 96, cy + 64, 'v_3', { shape: 'circle', labelPos: 'inside' })
      );
      gEdges.push(
        mkEdge('e1', 'v1', 'v2', 'e_1', { labelPos: 'above right' }),
        mkEdge('e2', 'v2', 'v3', 'e_2', { labelPos: 'below' }),
        mkEdge('e3', 'v3', 'v1', 'e_3', { labelPos: 'above left' })
      );
      gNextNodeId = 4; gNextEdgeId = 4;
      gConfig.caption = 'A 3-vertex directed cycle $C_3$.';
    } else if (name === 'parallel') {
      gNodes.push(
        mkNode('v1', cx - 104, cy, 'u', { shape: 'circle', labelPos: 'inside' }),
        mkNode('v2', cx + 104, cy, 'v', { shape: 'circle', labelPos: 'inside' })
      );
      gEdges.push(
        mkEdge('e1', 'v1', 'v2', 'e_1', { bend: 30, labelPos: 'above' }),
        mkEdge('e2', 'v1', 'v2', 'e_2', { bend: 0, labelPos: 'above', halo: true }),
        mkEdge('e3', 'v2', 'v1', 'f',   { bend: 30, labelPos: 'below' })
      );
      gNextNodeId = 3; gNextEdgeId = 4;
      gConfig.caption = 'Parallel and antiparallel directed edges.';
    }
    pushGraphHistory();
    renderGraph();
  }

  function arrangeGraph(mode) {
    if (!gNodes.length) return;
    const cx = Math.round((gStage.clientWidth || 640) / 2);
    const cy = Math.round((gStage.clientHeight || 420) / 2);
    if (mode === 'circle') {
      const r = Math.min(150, Math.max(84, gNodes.length * 26));
      gNodes.forEach((n, i) => {
        const ang = -Math.PI / 2 + (2 * Math.PI * i) / gNodes.length;
        n.x = Math.round(cx + r * Math.cos(ang));
        n.y = Math.round(cy + r * Math.sin(ang));
      });
    } else if (mode === 'line') {
      const gap = Math.min(136, Math.max(80, Math.round((gStage.clientWidth - 140) / Math.max(1, gNodes.length - 1))));
      const startX = cx - ((gNodes.length - 1) * gap) / 2;
      gNodes.forEach((n, i) => { n.x = Math.round(startX + i * gap); n.y = cy; });
    } else if (mode === 'grid') {
      const cols = Math.ceil(Math.sqrt(gNodes.length));
      const rows = Math.ceil(gNodes.length / cols);
      const gx = 128, gy = 104;
      const sx = cx - ((cols - 1) * gx) / 2, sy = cy - ((rows - 1) * gy) / 2;
      gNodes.forEach((n, i) => {
        n.x = Math.round(sx + (i % cols) * gx);
        n.y = Math.round(sy + Math.floor(i / cols) * gy);
      });
    } else if (mode === 'spread' || mode === 'tight') {
      const k = mode === 'spread' ? 1.2 : 0.85;
      const mx = gNodes.reduce((s, n) => s + n.x, 0) / gNodes.length;
      const my = gNodes.reduce((s, n) => s + n.y, 0) / gNodes.length;
      gNodes.forEach(n => {
        n.x = Math.round(mx + (n.x - mx) * k);
        n.y = Math.round(my + (n.y - my) * k);
      });
    }
    pushGraphHistory();
    renderGraph();
  }

  // Toolbar bindings
  modalBg.querySelectorAll('[data-gtool]').forEach(b => {
    b.onclick = () => {
      gTool = b.dataset.gtool;
      modalBg.querySelectorAll('[data-gtool]').forEach(x => x.classList.toggle('active', x === b));
    };
  });
  document.getElementById('gUndoBtn').onclick = undoGraph;
  document.getElementById('gRedoBtn').onclick = redoGraph;
  document.getElementById('gCenterBtn').onclick = () => { centerGraphOnStage(); pushGraphHistory(); renderGraph(); };
  document.getElementById('gArrangeSel').onchange = (e) => { if (e.target.value) { arrangeGraph(e.target.value); e.target.value = ''; } };
  document.getElementById('gPresetSel').onchange = (e) => { if (e.target.value) { loadGraphPreset(e.target.value); e.target.value = ''; } };
  document.getElementById('gPaperBtn').onclick = (e) => {
    gPaperMode = !gPaperMode;
    gStage.classList.toggle('paper-mode', gPaperMode);
    e.currentTarget.classList.toggle('paper-on', gPaperMode);
    renderGraph(false);
  };
  document.getElementById('gSettingsBtn').onclick = () => { gSel = null; renderGraph(); };
  document.getElementById('gClearBtn').onclick = () => {
    gNodes = []; gEdges = []; gNextNodeId = 1; gNextEdgeId = 1; gSel = null;
    pushGraphHistory();
    renderGraph();
  };

  function snapCoord(v) { return gSnapChk.checked ? Math.round(v / 16) * 16 : Math.round(v); }
  function getStagePos(e) { const r = gStage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function hitTestNode(x, y) {
    for (let i = gNodes.length - 1; i >= 0; i--) {
      const n = gNodes[i];
      if (Math.hypot(x - n.x, y - n.y) <= Math.max(20, nodeRadiusPx(n) + 8)) return n;
    }
    return null;
  }

  function pickSmartLoopAngle(nodeId) {
    const existing = gEdges.filter(e => e.from === nodeId && e.to === nodeId).map(e => ((e.loopAngle % 360) + 360) % 360);
    if (!existing.length) return 90;
    // Choose the angle maximizing minimum angular distance from existing loops
    let bestAng = 90, bestMinDist = -1;
    for (let deg = 0; deg < 360; deg += 15) {
      let minD = 360;
      for (const ex of existing) {
        const d = Math.min(Math.abs(deg - ex), 360 - Math.abs(deg - ex));
        if (d < minD) minD = d;
      }
      if (minD > bestMinDist) { bestMinDist = minD; bestAng = deg; }
    }
    return bestAng;
  }

  function addDirectedEdge(fromId, toId) {
    const id = 'e' + gNextEdgeId++;
    if (fromId === toId) {
      const ang = pickSmartLoopAngle(fromId);
      gEdges.push(mkEdge(id, fromId, toId, `e_${gNextEdgeId - 1}`, { loopAngle: ang, loopSpread: 32, loopDist: 76 }));
    } else {
      const existing = gEdges.filter(e => (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId));
      let bend = 0;
      if (existing.length === 1) {
        if (existing[0].bend === 0) existing[0].bend = 24;
        bend = existing[0].from === fromId ? -24 : 24;
      } else if (existing.length >= 2) {
        const mag = 24 + Math.floor(existing.length / 2) * 18;
        bend = existing.length % 2 === 0 ? mag : -mag;
      }
      gEdges.push(mkEdge(id, fromId, toId, `e_${gNextEdgeId - 1}`, { bend, labelPos: bend < 0 ? 'below' : 'above' }));
    }
    gSel = { kind: 'edge', id };
    pushGraphHistory();
    renderGraph();
  }

  // Exact SVG Loop & Curve Geometry (1-to-1 with TikZ out/in/distance & bend)
  function computeLoopGeom(n, e) {
    const R = nodeRadiusPx(n);
    const spread = Math.max(12, Math.min(72, e.loopSpread || 32));
    const dist = Math.max(32, Math.min(180, e.loopDist || 74));
    const aOut = -((e.loopAngle + spread) * Math.PI) / 180;
    const aIn  = -((e.loopAngle - spread) * Math.PI) / 180;
    const aMid = -(e.loopAngle * Math.PI) / 180;

    const p0 = { x: n.x + R * Math.cos(aOut), y: n.y + R * Math.sin(aOut) };
    const p3 = { x: n.x + R * Math.cos(aIn),  y: n.y + R * Math.sin(aIn) };
    const p1 = { x: p0.x + dist * Math.cos(aOut), y: p0.y + dist * Math.sin(aOut) };
    const p2 = { x: p3.x + dist * Math.cos(aIn),  y: p3.y + dist * Math.sin(aIn) };

    const apex = {
      x: 0.125 * p0.x + 0.375 * p1.x + 0.375 * p2.x + 0.125 * p3.x,
      y: 0.125 * p0.y + 0.375 * p1.y + 0.375 * p2.y + 0.125 * p3.y
    };
    const lbl = { x: apex.x + 17 * Math.cos(aMid), y: apex.y + 17 * Math.sin(aMid) };
    const wgt = { x: apex.x - 16 * Math.cos(aMid), y: apex.y - 16 * Math.sin(aMid) };
    const d = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;
    return { d, apex, lbl, wgt };
  }

  function computeCurveGeom(a, b, e) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    const rA = nodeRadiusPx(a) + 3, rB = nodeRadiusPx(b) + 5;
    const sx = a.x + (dx / dist) * rA, sy = a.y + (dy / dist) * rA;
    const ex = b.x - (dx / dist) * rB, ey = b.y - (dy / dist) * rB;

    const chord = Math.hypot(ex - sx, ey - sy) || 1;
    const mx = (sx + ex) / 2, my = (sy + ey) / 2;
    const nx = dy / dist, ny = -dx / dist; // left normal
    const rad = ((e.bend || 0) * Math.PI) / 180;
    const h = Math.tan(Math.max(-1.35, Math.min(1.35, rad))) * (chord / 2);
    const cx = mx + nx * h, cy = my + ny * h;

    const evalPt = (t) => ({
      x: (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * ex,
      y: (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ey
    });
    const mid = evalPt(0.5);
    const posPt = evalPt(Math.max(0.15, Math.min(0.85, e.pos ?? 0.5)));

    // Label offset
    const off = 15;
    let ox = 0, oy = 0;
    const lp = e.labelPos || 'above';
    if (lp === 'above') oy = -off;
    else if (lp === 'below') oy = off;
    else if (lp === 'left') ox = -off - 4;
    else if (lp === 'right') ox = off + 4;
    else if (lp === 'above left') { ox = -off; oy = -off + 2; }
    else if (lp === 'above right') { ox = off; oy = -off + 2; }
    else if (lp === 'below left') { ox = -off; oy = off - 2; }
    else if (lp === 'below right') { ox = off; oy = off - 2; }

    return {
      d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
      mid,
      mx, my, nx, ny, chord,
      lbl: { x: posPt.x + ox, y: posPt.y + oy },
      wgt: { x: posPt.x - ox * 0.95, y: posPt.y - oy * 0.95 }
    };
  }

  gStage.addEventListener('pointerdown', (e) => {
    if (gTexOverlay.classList.contains('open')) return;
    if (e.target.closest('.g-handle-loop') || e.target.closest('.g-handle-curve')) return;

    const pt = getStagePos(e);
    const hit = hitTestNode(pt.x, pt.y);

    if (gTool === 'node') {
      if (hit) { gSel = { kind: 'node', id: hit.id }; renderGraph(); return; }
      const idx = gNextNodeId++;
      const node = mkNode('v' + idx, snapCoord(pt.x), snapCoord(pt.y), `v_${idx}`, { shape: 'dot' });
      gNodes.push(node);
      gSel = { kind: 'node', id: node.id };
      pushGraphHistory();
      renderGraph();
      return;
    }

    if (gTool === 'edge') {
      if (!hit) return;
      gDrag = { mode: 'edgeDraft', fromId: hit.id, x: pt.x, y: pt.y };
      gStage.setPointerCapture(e.pointerId);
      renderGraph(false);
      return;
    }

    if (hit) {
      gSel = { kind: 'node', id: hit.id };
      gDrag = { mode: 'node', id: hit.id, ox: pt.x - hit.x, oy: pt.y - hit.y, moved: false };
      gStage.setPointerCapture(e.pointerId);
      renderGraph();
    } else if (!e.target.closest('.g-edge-hit')) {
      gSel = null;
      renderGraph();
    }
  });

  gStage.addEventListener('pointermove', (e) => {
    if (!gDrag) return;
    const pt = getStagePos(e);

    if (gDrag.mode === 'node') {
      const n = gNodes.find(x => x.id === gDrag.id);
      if (n) {
        n.x = Math.max(28, Math.min(gStage.clientWidth - 28, snapCoord(pt.x - gDrag.ox)));
        n.y = Math.max(28, Math.min(gStage.clientHeight - 28, snapCoord(pt.y - gDrag.oy)));
        gDrag.moved = true;
        renderGraph(false);
      }
    } else if (gDrag.mode === 'edgeDraft') {
      gDrag.x = pt.x; gDrag.y = pt.y;
      renderGraph(false);
    } else if (gDrag.mode === 'loop') {
      const edge = gEdges.find(x => x.id === gDrag.edgeId);
      const node = edge && gNodes.find(x => x.id === edge.from);
      if (edge && node) {
        let deg = Math.round((Math.atan2(-(pt.y - node.y), pt.x - node.x) * 180) / Math.PI);
        if (deg < 0) deg += 360;
        if (gSnapChk.checked) deg = Math.round(deg / 15) * 15;
        edge.loopAngle = deg % 360;

        const apexDist = Math.hypot(pt.x - node.x, pt.y - node.y);
        const cosS = Math.max(0.25, Math.cos(((edge.loopSpread || 32) * Math.PI) / 180));
        const R = nodeRadiusPx(node);
        edge.loopDist = Math.round(Math.max(36, Math.min(165, (apexDist - R * cosS) / (0.75 * cosS))));
        gDrag.moved = true;
        renderGraph(false);
        // Live update slider displays if open
        const aIn = document.getElementById('gpLoopAng'), dIn = document.getElementById('gpLoopDist');
        if (aIn) { aIn.value = edge.loopAngle; aIn.previousElementSibling.textContent = `Angle (${edge.loopAngle}°)`; }
        if (dIn) { dIn.value = edge.loopDist; dIn.previousElementSibling.textContent = `Stretch (${(edge.loopDist / 6.4).toFixed(0)}mm)`; }
      }
    } else if (gDrag.mode === 'curve') {
      const edge = gEdges.find(x => x.id === gDrag.edgeId);
      const a = edge && gNodes.find(x => x.id === edge.from);
      const b = edge && gNodes.find(x => x.id === edge.to);
      if (edge && a && b) {
        const gm = computeCurveGeom(a, b, edge);
        const signed = (pt.x - gm.mx) * gm.nx + (pt.y - gm.my) * gm.ny;
        let deg = Math.round((Math.atan2(signed * 2, gm.chord / 2) * 180) / Math.PI);
        if (Math.abs(deg) < 5) deg = 0;
        edge.bend = Math.max(-72, Math.min(72, deg));
        gDrag.moved = true;
        renderGraph(false);
        const bIn = document.getElementById('gpBend');
        if (bIn) { bIn.value = edge.bend; bIn.previousElementSibling.textContent = `Curve (${edge.bend}°)`; }
      }
    }
  });

  gStage.addEventListener('pointerup', (e) => {
    if (!gDrag) return;
    if (gDrag.mode === 'edgeDraft') {
      const pt = getStagePos(e);
      const target = hitTestNode(pt.x, pt.y);
      const fromId = gDrag.fromId;
      gDrag = null;
      if (target) addDirectedEdge(fromId, target.id);
      else renderGraph(false);
      return;
    }
    const wasMoved = gDrag.moved;
    gDrag = null;
    if (wasMoved) pushGraphHistory();
  });

  // Publication-Grade LaTeX Code Generator
  function generateGraphTikz() {
    if (!gNodes.length) return '% Tap "+ Vertex" to place vertices on the canvas.';
    const minX = Math.min(...gNodes.map(n => n.x));
    const maxY = Math.max(...gNodes.map(n => n.y));
    const pxPerCm = 64;
    const fmt = (v) => Number(v.toFixed(2)).toString();

    const arrowTipMap = {
      Stealth: '{Stealth[length=6pt, width=4.5pt]}',
      Latex: '{Latex[length=6pt, width=4.5pt]}',
      To: 'To',
      Straight: 'Straight Barb'
    };
    const tip = arrowTipMap[gConfig.arrowTip] || arrowTipMap.Stealth;
    const scaleOpt = gConfig.scale !== 1 ? `, scale=${fmt(gConfig.scale)}, transform shape` : '';

    const tikz = [
      `\\begin{tikzpicture}[`,
      `  >=${tip},`,
      `  every edge/.style={draw, ${gConfig.thickness || 'thick'}},`,
      `  vdot/.style={circle, fill=black, minimum size=5.5pt, inner sep=0pt},`,
      `  vcirc/.style={circle, draw, thick, fill=white, minimum size=20pt, inner sep=1pt},`,
      `  vhollow/.style={circle, draw, thick, fill=white, minimum size=7pt, inner sep=0pt},`,
      `  vsq/.style={rectangle, draw, thick, fill=white, minimum size=18pt, inner sep=1.5pt},`,
      `  vbox/.style={rectangle, draw, thick, rounded corners=3pt, fill=white, inner sep=4pt}${scaleOpt}`,
      `]`
    ];

    for (const n of gNodes) {
      const tx = fmt((n.x - minX) / pxPerCm);
      const ty = fmt((maxY - n.y) / pxPerCm);
      const col = colorObj(n.color);
      const mathLbl = n.label ? `$${n.label.replace(/^\$+|\$+$/g, '')}$` : '';
      const wgtLbl = n.weight ? `$${n.weight.replace(/^\$+|\$+$/g, '')}$` : '';
      const sizeOpt = n.size === 'sm' ? 'scale=0.82' : (n.size === 'lg' ? 'scale=1.22' : '');

      const opts = [];
      let innerText = '';

      if (n.shape === 'dot') {
        opts.push('vdot');
        if (col.key !== 'black') opts.push(`fill=${col.tik}`);
        if (sizeOpt) opts.push(sizeOpt);
        if (mathLbl) opts.push(`label={[label distance=2pt]${n.labelPos === 'inside' ? 'below' : n.labelPos}:${mathLbl}}`);
      } else if (n.shape === 'hollow') {
        opts.push('vhollow');
        if (col.key !== 'black') opts.push(`draw=${col.tik}`);
        if (sizeOpt) opts.push(sizeOpt);
        if (mathLbl) opts.push(`label={[label distance=2pt]${n.labelPos === 'inside' ? 'below' : n.labelPos}:${mathLbl}}`);
      } else {
        if (n.shape === 'circle') opts.push('vcirc');
        else if (n.shape === 'square') opts.push('vsq');
        else if (n.shape === 'box') opts.push('vbox');
        if (col.key !== 'black') opts.push(n.shape === 'plain' ? `text=${col.tik}` : `draw=${col.tik}, text=${col.tik}`);
        if (sizeOpt) opts.push(sizeOpt);
        if (n.labelPos === 'inside' || n.shape === 'plain') {
          innerText = mathLbl;
        } else if (mathLbl) {
          opts.push(`label={[label distance=2pt]${n.labelPos}:${mathLbl}}`);
        }
      }
      if (wgtLbl) {
        const opp = n.labelPos === 'above' ? 'below' : 'above';
        opts.push(`label={[font=\\scriptsize, text=blue!70!black]${opp}:${wgtLbl}}`);
      }

      const optStr = opts.length ? `[${opts.join(', ')}]` : '';
      tikz.push(`  \\node${optStr} (${n.id}) at (${tx}, ${ty}) {${innerText}};`);
    }

    const styleMap = {
      '->': '->',
      '<-': '<-',
      '<->': '<->',
      '-': '-',
      'dashed': '->, dashed',
      'dotted': '->, dotted',
      'hook': '{Hooks[right]}->',
      'epi': '->>',
      'double': '->, double'
    };

    for (const e of gEdges) {
      const opts = [styleMap[e.style] || '->'];
      if (e.thickness && e.thickness !== gConfig.thickness) opts.push(e.thickness);
      const col = colorObj(e.color);
      if (col.key !== 'black') opts.push(`draw=${col.tik}`);

      const isLoop = e.from === e.to;
      let labelPlacement = e.labelPos || 'above';

      if (isLoop) {
        const outA = Math.round((e.loopAngle + (e.loopSpread || 32)) % 360);
        const inA = Math.round(((e.loopAngle - (e.loopSpread || 32)) % 360 + 360) % 360);
        const distMm = Math.max(5, Math.round((e.loopDist || 74) / 6.4));
        opts.push(`out=${outA}`, `in=${inA}`, `distance=${distMm}mm`);
        labelPlacement = compassDir(e.loopAngle);
      } else if (e.bend) {
        opts.push(e.bend > 0 ? `bend left=${Math.abs(e.bend)}` : `bend right=${Math.abs(e.bend)}`);
      }

      const nodeParts = [];
      const mathLbl = e.label ? `$${e.label.replace(/^\$+|\$+$/g, '')}$` : '';
      const wgtLbl = e.weight ? `$${e.weight.replace(/^\$+|\$+$/g, '')}$` : '';

      if (mathLbl) {
        const nOpts = [labelPlacement];
        if (!isLoop && Math.abs((e.pos ?? 0.5) - 0.5) > 0.02) nOpts.push(`pos=${fmt(e.pos)}`);
        if (!isLoop && e.sloped) nOpts.push('sloped');
        if (e.halo) nOpts.push('fill=white', 'inner sep=1.5pt');
        nodeParts.push(`node[${nOpts.join(', ')}] {${mathLbl}}`);
      }
      if (wgtLbl) {
        const oppMap = { above: 'below', below: 'above', left: 'right', right: 'left', 'above left': 'below right', 'above right': 'below left', 'below left': 'above right', 'below right': 'above left' };
        const wOpts = [isLoop ? 'midway, fill=white, inner sep=1pt' : (oppMap[labelPlacement] || 'below')];
        if (!isLoop && Math.abs((e.pos ?? 0.5) - 0.5) > 0.02) wOpts.push(`pos=${fmt(e.pos)}`);
        wOpts.push('font=\\footnotesize');
        nodeParts.push(`node[${wOpts.join(', ')}] {${wgtLbl}}`);
      }

      const nodesStr = nodeParts.length ? ' ' + nodeParts.join(' ') : '';
      tikz.push(`  \\path (${e.from}) edge[${opts.join(', ')}]${nodesStr} (${e.to});`);
    }

    tikz.push('\\end{tikzpicture}');
    const core = tikz.join('\n');

    if (gConfig.wrapper === 'figure') {
      const cap = (gConfig.caption || '').trim();
      const lab = (gConfig.figLabel || '').trim();
      return [
        '% Requires \\usepackage{tikz} and \\usetikzlibrary{arrows.meta}',
        '\\begin{figure}[htbp]',
        '  \\centering',
        core.split('\n').map(l => '  ' + l).join('\n'),
        cap ? `  \\caption{${cap}}` : '',
        lab ? `  \\label{${lab}}` : '',
        '\\end{figure}'
      ].filter(Boolean).join('\n');
    }
    if (gConfig.wrapper === 'center') {
      return [
        '% Requires \\usepackage{tikz} and \\usetikzlibrary{arrows.meta}',
        '\\begin{center}',
        core,
        '\\end{center}'
      ].join('\n');
    }
    return core;
  }

  function renderColorSwatches(currentKey, idPrefix) {
    return `<div class="tz-swatches">${COLORS.map(c =>
      `<button type="button" class="tz-swatch ${c.key === currentKey ? 'active' : ''}" data-ckey="${c.key}" title="${c.label}" style="background:${c.lightHex};"></button>`
    ).join('')}</div>`;
  }

  function renderGraphProps() {
    if (!gSel) {
      gProps.innerHTML = `
        <div class="tz-prop-head">
          <b>Paper &amp; Graph Settings</b>
          <span style="font-size:10.5px;color:var(--muted);">${gNodes.length}V · ${gEdges.length}E</span>
        </div>
        <div class="tz-prop-row"><label>Wrapper</label>
          <select id="gcWrap">
            <option value="center" ${gConfig.wrapper === 'center' ? 'selected' : ''}>Centered (\\begin{center})</option>
            <option value="figure" ${gConfig.wrapper === 'figure' ? 'selected' : ''}>Figure (+ Caption &amp; Label)</option>
            <option value="bare" ${gConfig.wrapper === 'bare' ? 'selected' : ''}>Bare tikzpicture</option>
          </select>
        </div>
        ${gConfig.wrapper === 'figure' ? `
          <div class="tz-prop-row"><label>Caption</label><input id="gcCap" type="text" value="${esc(gConfig.caption)}" placeholder="Figure caption..." /></div>
          <div class="tz-prop-row"><label>Label</label><input id="gcLab" type="text" value="${esc(gConfig.figLabel)}" placeholder="fig:graph" /></div>
        ` : ''}
        <div class="tz-prop-row"><label>Scale (${gConfig.scale.toFixed(2)}x)</label>
          <input id="gcScale" type="range" min="0.6" max="1.8" step="0.05" value="${gConfig.scale}" style="flex:1;accent-color:var(--accent);" />
        </div>
        <div class="tz-prop-grid2">
          <div class="tz-prop-row"><label style="width:44px;">Arrow</label>
            <select id="gcTip">
              <option value="Stealth" ${gConfig.arrowTip === 'Stealth' ? 'selected' : ''}>Stealth</option>
              <option value="Latex" ${gConfig.arrowTip === 'Latex' ? 'selected' : ''}>LaTeX</option>
              <option value="To" ${gConfig.arrowTip === 'To' ? 'selected' : ''}>Classic To</option>
            </select>
          </div>
          <div class="tz-prop-row"><label style="width:44px;">Line</label>
            <select id="gcThick">
              <option value="thin" ${gConfig.thickness === 'thin' ? 'selected' : ''}>Thin</option>
              <option value="semithick" ${gConfig.thickness === 'semithick' ? 'selected' : ''}>Semithick</option>
              <option value="thick" ${gConfig.thickness === 'thick' ? 'selected' : ''}>Thick</option>
              <option value="very thick" ${gConfig.thickness === 'very thick' ? 'selected' : ''}>Very Thick</option>
            </select>
          </div>
        </div>
        <div style="font-size:11px;color:var(--muted);line-height:1.4;margin-top:2px;">
          <b>Tip:</b> Tap any vertex, edge, or loop to edit labels, weights, and colors—or drag the <b>purple handle</b> on a selected loop/edge to stretch &amp; curve it directly.
        </div>
      `;
      document.getElementById('gcWrap').onchange = (e) => { gConfig.wrapper = e.target.value; pushGraphHistory(); renderGraph(); };
      const capEl = document.getElementById('gcCap'), labEl = document.getElementById('gcLab');
      if (capEl) capEl.oninput = (e) => { gConfig.caption = e.target.value; renderGraph(false); };
      if (labEl) labEl.oninput = (e) => { gConfig.figLabel = e.target.value; renderGraph(false); };
      document.getElementById('gcScale').oninput = (e) => {
        gConfig.scale = parseFloat(e.target.value) || 1;
        e.target.previousElementSibling.textContent = `Scale (${gConfig.scale.toFixed(2)}x)`;
        renderGraph(false);
      };
      document.getElementById('gcTip').onchange = (e) => { gConfig.arrowTip = e.target.value; renderGraph(false); };
      document.getElementById('gcThick').onchange = (e) => { gConfig.thickness = e.target.value; renderGraph(false); };
      return;
    }

    if (gSel.kind === 'node') {
      const n = gNodes.find(x => x.id === gSel.id);
      if (!n) { gSel = null; return renderGraphProps(); }
      gProps.innerHTML = `
        <div class="tz-prop-head">
          <b>Vertex (${n.id})</b>
          <div style="display:flex;gap:5px;">
            <button id="gpAddLoopBtn" class="ghost-btn" style="height:23px;font-size:11px;">+ Loop</button>
            <button id="gpDelBtn" class="ghost-btn" style="height:23px;font-size:11px;color:var(--danger);">Delete</button>
          </div>
        </div>
        <div class="tz-prop-row"><label>Label ($)</label><input id="gpLbl" type="text" value="${esc(n.label)}" placeholder="v_1" /></div>
        <div class="tz-prop-row"><label>Weight ($)</label><input id="gpWgt" type="text" value="${esc(n.weight)}" placeholder="optional vertex weight" /></div>
        <div class="tz-prop-grid2">
          <div class="tz-prop-row"><label style="width:44px;">Shape</label>
            <select id="gpShape">
              <option value="dot" ${n.shape === 'dot' ? 'selected' : ''}>Dot (•)</option>
              <option value="circle" ${n.shape === 'circle' ? 'selected' : ''}>Circle</option>
              <option value="hollow" ${n.shape === 'hollow' ? 'selected' : ''}>Hollow (◦)</option>
              <option value="square" ${n.shape === 'square' ? 'selected' : ''}>Square</option>
              <option value="box" ${n.shape === 'box' ? 'selected' : ''}>Rounded Box</option>
              <option value="plain" ${n.shape === 'plain' ? 'selected' : ''}>Math Text</option>
            </select>
          </div>
          <div class="tz-prop-row"><label style="width:44px;">Size</label>
            <select id="gpSize">
              <option value="sm" ${n.size === 'sm' ? 'selected' : ''}>Small</option>
              <option value="md" ${n.size === 'md' ? 'selected' : ''}>Medium</option>
              <option value="lg" ${n.size === 'lg' ? 'selected' : ''}>Large</option>
            </select>
          </div>
        </div>
        <div class="tz-prop-row"><label>Label Pos</label>
          <select id="gpLPos">
            ${['inside','below','above','left','right','above left','above right','below left','below right']
              .map(p => `<option value="${p}" ${n.labelPos === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="tz-prop-row"><label>Color</label>${renderColorSwatches(n.color, 'nv')}</div>
      `;
      document.getElementById('gpLbl').oninput = (e) => { n.label = e.target.value; renderGraph(false); };
      document.getElementById('gpWgt').oninput = (e) => { n.weight = e.target.value; renderGraph(false); };
      document.getElementById('gpShape').onchange = (e) => {
        n.shape = e.target.value;
        if (['circle','square','box','plain'].includes(n.shape) && n.labelPos === 'below') n.labelPos = 'inside';
        else if (['dot','hollow'].includes(n.shape) && n.labelPos === 'inside') n.labelPos = 'below';
        pushGraphHistory(); renderGraph();
      };
      document.getElementById('gpSize').onchange = (e) => { n.size = e.target.value; pushGraphHistory(); renderGraph(false); };
      document.getElementById('gpLPos').onchange = (e) => { n.labelPos = e.target.value; pushGraphHistory(); renderGraph(false); };
      gProps.querySelectorAll('.tz-swatch').forEach(sw => {
        sw.onclick = () => { n.color = sw.dataset.ckey; pushGraphHistory(); renderGraph(); };
      });
      document.getElementById('gpAddLoopBtn').onclick = () => addDirectedEdge(n.id, n.id);
      document.getElementById('gpDelBtn').onclick = () => {
        gNodes = gNodes.filter(x => x.id !== n.id);
        gEdges = gEdges.filter(e => e.from !== n.id && e.to !== n.id);
        gSel = null; pushGraphHistory(); renderGraph();
      };
    } else {
      const e = gEdges.find(x => x.id === gSel.id);
      if (!e) { gSel = null; return renderGraphProps(); }
      const isLoop = e.from === e.to;
      gProps.innerHTML = `
        <div class="tz-prop-head">
          <b>${isLoop ? 'Self-Loop' : 'Edge'} (${e.from} &rarr; ${e.to})</b>
          <div style="display:flex;gap:5px;">
            ${!isLoop ? '<button id="gpFlipBtn" class="ghost-btn" style="height:23px;font-size:11px;">Reverse</button>' : ''}
            <button id="gpDelBtn" class="ghost-btn" style="height:23px;font-size:11px;color:var(--danger);">Delete</button>
          </div>
        </div>
        <div class="tz-prop-grid2">
          <div class="tz-prop-row"><label style="width:44px;">Label</label><input id="gpLbl" type="text" value="${esc(e.label)}" placeholder="e_1" /></div>
          <div class="tz-prop-row"><label style="width:48px;">Weight</label><input id="gpWgt" type="text" value="${esc(e.weight)}" placeholder="e.g. 2" /></div>
        </div>
        <div class="tz-prop-grid2">
          <div class="tz-prop-row"><label style="width:44px;">Arrow</label>
            <select id="gpStyle">
              <option value="->" ${e.style === '->' ? 'selected' : ''}>Directed (&rarr;)</option>
              <option value="<->" ${e.style === '<->' ? 'selected' : ''}>Bidirectional (&harr;)</option>
              <option value="dashed" ${e.style === 'dashed' ? 'selected' : ''}>Dashed</option>
              <option value="dotted" ${e.style === 'dotted' ? 'selected' : ''}>Dotted</option>
              <option value="hook" ${e.style === 'hook' ? 'selected' : ''}>Inclusion (&hookrightarrow;)</option>
              <option value="epi" ${e.style === 'epi' ? 'selected' : ''}>Surjection (&twoheadrightarrow;)</option>
              <option value="double" ${e.style === 'double' ? 'selected' : ''}>Double (&Rightarrow;)</option>
              <option value="-" ${e.style === '-' ? 'selected' : ''}>Undirected (—)</option>
            </select>
          </div>
          <div class="tz-prop-row"><label style="width:44px;">Line</label>
            <select id="gpThick">
              <option value="" ${!e.thickness ? 'selected' : ''}>Default</option>
              <option value="thin" ${e.thickness === 'thin' ? 'selected' : ''}>Thin</option>
              <option value="semithick" ${e.thickness === 'semithick' ? 'selected' : ''}>Semithick</option>
              <option value="thick" ${e.thickness === 'thick' ? 'selected' : ''}>Thick</option>
              <option value="very thick" ${e.thickness === 'very thick' ? 'selected' : ''}>Very Thick</option>
            </select>
          </div>
        </div>
        ${isLoop ? `
          <div class="tz-prop-row"><label>Angle (${e.loopAngle}°)</label>
            <input id="gpLoopAng" type="range" min="0" max="355" step="5" value="${e.loopAngle}" style="flex:1;accent-color:var(--accent);" />
          </div>
          <div class="tz-prop-row"><label>Stretch (${(e.loopDist / 6.4).toFixed(0)}mm)</label>
            <input id="gpLoopDist" type="range" min="36" max="165" step="2" value="${e.loopDist}" style="flex:1;accent-color:var(--accent);" />
          </div>
          <div class="tz-prop-row"><label>Spread (${e.loopSpread}°)</label>
            <input id="gpLoopSpread" type="range" min="15" max="65" step="2" value="${e.loopSpread}" style="flex:1;accent-color:var(--accent);" />
          </div>
        ` : `
          <div class="tz-prop-row"><label>Curve (${e.bend}°)</label>
            <input id="gpBend" type="range" min="-72" max="72" step="2" value="${e.bend}" style="flex:1;accent-color:var(--accent);" />
          </div>
          <div class="tz-prop-row"><label>Slide (${Math.round((e.pos ?? 0.5) * 100)}%)</label>
            <input id="gpPosSlider" type="range" min="0.15" max="0.85" step="0.05" value="${e.pos ?? 0.5}" style="flex:1;accent-color:var(--accent);" />
          </div>
          <div class="tz-prop-grid2">
            <div class="tz-prop-row"><label style="width:44px;">Side</label>
              <select id="gpLPos">
                ${['above','below','left','right','above left','above right','below left','below right']
                  .map(p => `<option value="${p}" ${e.labelPos === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>
            <div style="display:flex;align-items:center;gap:8px;font-size:11px;color:var(--muted);">
              <label style="display:inline-flex;align-items:center;gap:3px;cursor:pointer;"><input id="gpSloped" type="checkbox" ${e.sloped ? 'checked' : ''} style="accent-color:var(--accent);" /> Sloped</label>
              <label style="display:inline-flex;align-items:center;gap:3px;cursor:pointer;"><input id="gpHalo" type="checkbox" ${e.halo ? 'checked' : ''} style="accent-color:var(--accent);" /> Halo</label>
            </div>
          </div>
        `}
        <div class="tz-prop-row"><label>Color</label>${renderColorSwatches(e.color, 'eg')}</div>
      `;

      document.getElementById('gpLbl').oninput = (ev) => { e.label = ev.target.value; renderGraph(false); };
      document.getElementById('gpWgt').oninput = (ev) => { e.weight = ev.target.value; renderGraph(false); };
      document.getElementById('gpStyle').onchange = (ev) => { e.style = ev.target.value; pushGraphHistory(); renderGraph(false); };
      document.getElementById('gpThick').onchange = (ev) => { e.thickness = ev.target.value; pushGraphHistory(); renderGraph(false); };
      gProps.querySelectorAll('.tz-swatch').forEach(sw => {
        sw.onclick = () => { e.color = sw.dataset.ckey; pushGraphHistory(); renderGraph(); };
      });
      if (isLoop) {
        document.getElementById('gpLoopAng').oninput = (ev) => {
          e.loopAngle = parseInt(ev.target.value, 10) || 0;
          ev.target.previousElementSibling.textContent = `Angle (${e.loopAngle}°)`;
          renderGraph(false);
        };
        document.getElementById('gpLoopDist').oninput = (ev) => {
          e.loopDist = parseInt(ev.target.value, 10) || 74;
          ev.target.previousElementSibling.textContent = `Stretch (${(e.loopDist / 6.4).toFixed(0)}mm)`;
          renderGraph(false);
        };
        document.getElementById('gpLoopSpread').oninput = (ev) => {
          e.loopSpread = parseInt(ev.target.value, 10) || 32;
          ev.target.previousElementSibling.textContent = `Spread (${e.loopSpread}°)`;
          renderGraph(false);
        };
      } else {
        document.getElementById('gpFlipBtn').onclick = () => {
          const t = e.from; e.from = e.to; e.to = t; e.bend = -e.bend;
          pushGraphHistory(); renderGraph();
        };
        document.getElementById('gpBend').oninput = (ev) => {
          e.bend = parseInt(ev.target.value, 10) || 0;
          ev.target.previousElementSibling.textContent = `Curve (${e.bend}°)`;
          renderGraph(false);
        };
        document.getElementById('gpPosSlider').oninput = (ev) => {
          e.pos = parseFloat(ev.target.value) || 0.5;
          ev.target.previousElementSibling.textContent = `Slide (${Math.round(e.pos * 100)}%)`;
          renderGraph(false);
        };
        document.getElementById('gpLPos').onchange = (ev) => { e.labelPos = ev.target.value; renderGraph(false); };
        document.getElementById('gpSloped').onchange = (ev) => { e.sloped = ev.target.checked; renderGraph(false); };
        document.getElementById('gpHalo').onchange = (ev) => { e.halo = ev.target.checked; renderGraph(false); };
      }
      document.getElementById('gpDelBtn').onclick = () => {
        gEdges = gEdges.filter(x => x.id !== e.id);
        gSel = null; pushGraphHistory(); renderGraph();
      };
    }
  }

  function renderGraph(rebuildProps = true) {
    const useLightInk = gPaperMode || document.documentElement.getAttribute('data-theme') === 'light';
    const selCol = 'var(--accent)';
    const ns = 'http://www.w3.org/2000/svg';

    // Update live paper caption preview
    const capPrev = document.getElementById('gPaperCapPreview');
    if (capPrev) {
      capPrev.innerHTML = gConfig.wrapper === 'figure' && gConfig.caption
        ? `<b>Figure 1:</b> ${esc(gConfig.caption)}`
        : '';
    }

    const markerDefs = COLORS.map(c => {
      const hex = useLightInk ? c.lightHex : c.darkHex;
      return `<marker id="tzArr_${c.key}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1.5 L 10 5 L 0 8.5 L 2.2 5 z" fill="${hex}" /></marker>`;
    }).join('') + `<marker id="tzArr_sel" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1.5 L 10 5 L 0 8.5 L 2.2 5 z" fill="${selCol}" /></marker>`;

    gSvg.innerHTML = `<defs>${markerDefs}</defs>`;
    gKatexLayer.innerHTML = '';

    const nodeById = new Map(gNodes.map(n => [n.id, n]));
    const thickPx = (t) => ({ thin: 1.2, semithick: 1.6, thick: 2.1, 'very thick': 2.8 }[t || gConfig.thickness] || 2.1);

    // 1. Render Edges & Loops
    for (const e of gEdges) {
      const a = nodeById.get(e.from), b = nodeById.get(e.to);
      if (!a || !b) continue;
      const isSel = gSel && gSel.kind === 'edge' && gSel.id === e.id;
      const isLoop = e.from === e.to;
      const col = colorObj(e.color);
      const strokeHex = isSel ? selCol : (useLightInk ? col.lightHex : col.darkHex);
      const arrId = isSel ? 'url(#tzArr_sel)' : `url(#tzArr_${col.key})`;

      const geom = isLoop ? computeLoopGeom(a, e) : computeCurveGeom(a, b, e);

      const pathEl = document.createElementNS(ns, 'path');
      pathEl.setAttribute('d', geom.d);
      pathEl.setAttribute('fill', 'none');
      pathEl.setAttribute('stroke', strokeHex);
      pathEl.setAttribute('stroke-width', isSel ? thickPx(e.thickness) + 0.7 : (e.style === 'double' ? 3.8 : thickPx(e.thickness)));
      if (e.style === 'dashed') pathEl.setAttribute('stroke-dasharray', '6,4');
      else if (e.style === 'dotted') pathEl.setAttribute('stroke-dasharray', '2,4');
      if (e.style !== '-' && e.style !== '<-') pathEl.setAttribute('marker-end', arrId);
      if (e.style === '<-' || e.style === '<->') pathEl.setAttribute('marker-start', arrId);
      gSvg.appendChild(pathEl);

      // Wide clickable hit path
      const hitEl = document.createElementNS(ns, 'path');
      hitEl.setAttribute('class', 'g-edge-hit');
      hitEl.setAttribute('d', geom.d);
      hitEl.setAttribute('fill', 'none');
      hitEl.setAttribute('stroke', 'transparent');
      hitEl.setAttribute('stroke-width', '18');
      hitEl.style.cursor = 'pointer';
      hitEl.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        gSel = { kind: 'edge', id: e.id };
        renderGraph();
      });
      gSvg.appendChild(hitEl);

      // Direct-Drag Interactive Handle on selected loop or edge
      if (isSel) {
        const hp = isLoop ? geom.apex : geom.mid;
        const handle = document.createElementNS(ns, 'circle');
        handle.setAttribute('class', isLoop ? 'g-handle-loop' : 'g-handle-curve');
        handle.setAttribute('cx', hp.x);
        handle.setAttribute('cy', hp.y);
        handle.setAttribute('r', '7');
        handle.setAttribute('fill', 'var(--accent)');
        handle.setAttribute('stroke', '#ffffff');
        handle.setAttribute('stroke-width', '2.2');
        handle.style.cursor = 'grab';
        handle.addEventListener('pointerdown', (ev) => {
          ev.stopPropagation();
          gDrag = { mode: isLoop ? 'loop' : 'curve', edgeId: e.id, moved: false };
          gStage.setPointerCapture(ev.pointerId);
        });
        gSvg.appendChild(handle);
      }

      if (e.label) {
        const lbl = document.createElement('div');
        lbl.className = 'tz-lbl-badge' + (e.halo || !gPaperMode ? ' halo' : '');
        lbl.style.left = geom.lbl.x + 'px';
        lbl.style.top = geom.lbl.y + 'px';
        lbl.innerHTML = safeKatex(e.label);
        gKatexLayer.appendChild(lbl);
      }
      if (e.weight) {
        const wEl = document.createElement('div');
        wEl.className = 'tz-lbl-badge weight-lbl halo';
        wEl.style.left = geom.wgt.x + 'px';
        wEl.style.top = geom.wgt.y + 'px';
        wEl.innerHTML = safeKatex(e.weight);
        gKatexLayer.appendChild(wEl);
      }
    }

    // Draft edge preview while dragging
    if (gDrag && gDrag.mode === 'edgeDraft') {
      const src = nodeById.get(gDrag.fromId);
      if (src) {
        const dl = document.createElementNS(ns, 'line');
        dl.setAttribute('x1', src.x); dl.setAttribute('y1', src.y);
        dl.setAttribute('x2', gDrag.x); dl.setAttribute('y2', gDrag.y);
        dl.setAttribute('stroke', selCol); dl.setAttribute('stroke-width', '2');
        dl.setAttribute('stroke-dasharray', '5,4'); dl.setAttribute('marker-end', 'url(#tzArr_sel)');
        gSvg.appendChild(dl);
      }
    }

    // 2. Render Vertices
    for (const n of gNodes) {
      const isSel = gSel && gSel.kind === 'node' && gSel.id === n.id;
      const col = colorObj(n.color);
      const inkHex = isSel ? selCol : (useLightInk ? col.lightHex : col.darkHex);
      const R = nodeRadiusPx(n);
      const g = document.createElementNS(ns, 'g');
      g.style.cursor = gTool === 'edge' ? 'crosshair' : 'grab';

      if (n.shape === 'dot') {
        const c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', n.x); c.setAttribute('cy', n.y); c.setAttribute('r', isSel ? R + 1.5 : R);
        c.setAttribute('fill', inkHex);
        if (isSel) { c.setAttribute('stroke', '#ffffff'); c.setAttribute('stroke-width', '2'); }
        g.appendChild(c);
      } else if (n.shape === 'hollow') {
        const c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', n.x); c.setAttribute('cy', n.y); c.setAttribute('r', Math.max(6, R * 0.45));
        c.setAttribute('fill', useLightInk ? '#ffffff' : '#141824');
        c.setAttribute('stroke', inkHex); c.setAttribute('stroke-width', isSel ? '2.8' : '2');
        g.appendChild(c);
      } else if (n.shape === 'square' || n.shape === 'box') {
        const w = n.shape === 'box' ? R * 2.2 : R * 1.85;
        const h = R * 1.6;
        const r = document.createElementNS(ns, 'rect');
        r.setAttribute('x', n.x - w / 2); r.setAttribute('y', n.y - h / 2);
        r.setAttribute('width', w); r.setAttribute('height', h);
        r.setAttribute('rx', n.shape === 'box' ? '6' : '2');
        r.setAttribute('fill', useLightInk ? '#ffffff' : '#141824');
        r.setAttribute('stroke', inkHex); r.setAttribute('stroke-width', isSel ? '2.5' : '1.8');
        g.appendChild(r);
      } else {
        const c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', n.x); c.setAttribute('cy', n.y); c.setAttribute('r', R);
        c.setAttribute('fill', n.shape === 'circle' ? (useLightInk ? '#ffffff' : '#141824') : 'transparent');
        c.setAttribute('stroke', n.shape === 'circle' ? inkHex : (isSel ? selCol : 'rgba(var(--accent-rgb), 0.32)'));
        c.setAttribute('stroke-width', isSel ? '2.5' : '1.7');
        if (n.shape === 'plain' && !isSel) c.setAttribute('stroke-dasharray', '3,3');
        g.appendChild(c);
      }
      gSvg.appendChild(g);

      // Vertex label positioning
      if (n.label) {
        const lp = n.labelPos || 'below';
        const d = R + 13;
        let lx = n.x, ly = n.y;
        if (lp !== 'inside' || n.shape === 'dot' || n.shape === 'hollow') {
          if (lp.includes('above')) ly -= d;
          if (lp.includes('below') || lp === 'inside') ly += d;
          if (lp.includes('left')) lx -= d + 3;
          if (lp.includes('right')) lx += d + 3;
        }
        const lbl = document.createElement('div');
        lbl.className = 'tz-lbl-badge';
        lbl.style.left = lx + 'px';
        lbl.style.top = ly + 'px';
        if (col.key !== 'black') lbl.style.color = inkHex;
        lbl.innerHTML = safeKatex(n.label);
        gKatexLayer.appendChild(lbl);
      }
      if (n.weight) {
        const oppY = (n.labelPos === 'above') ? n.y + R + 14 : n.y - R - 14;
        const wl = document.createElement('div');
        wl.className = 'tz-lbl-badge weight-lbl';
        wl.style.left = n.x + 'px';
        wl.style.top = oppY + 'px';
        wl.innerHTML = safeKatex(n.weight);
        gKatexLayer.appendChild(wl);
      }
    }

    gCodeOut.value = generateGraphTikz();
    if (rebuildProps) renderGraphProps();
  }

  // Inline Tectonic Paper Preview inside Directed Graph Tab
  async function runInlineTexPaperPreview() {
    if (!currentProject) return;
    gTexOverlay.classList.add('open');
    const st = document.getElementById('gTexStatus');
    const holder = document.getElementById('gTexCanvasHolder');
    const capLine = document.getElementById('gTexCapLine');
    st.style.color = '#fbbf24';
    st.textContent = 'Compiling exact LaTeX with Tectonic...';
    holder.innerHTML = '<span style="color:#64748b;font-size:12px;">Compiling graph...</span>';
    capLine.innerHTML = gConfig.wrapper === 'figure' && gConfig.caption ? `<b>Figure 1:</b> ${esc(gConfig.caption)}` : '';

    let doc = null;
    let page = null;
    try {
      const mainFile = document.getElementById('mainFileSelect')?.value || 'main.tex';
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/tikz-sandbox`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: gCodeOut.value, mainFile, border: 8 })
      });
      const data = await res.json();
      if (!data.ok || !data.pdfUrl) {
        st.style.color = '#fca5a5';
        st.textContent = 'Compile Error';
        holder.innerHTML = `<pre style="color:#b91c1c;font-size:11px;white-space:pre-wrap;max-height:180px;overflow:auto;width:100%;">${esc(data.log || data.error || 'Compile failed')}</pre>`;
        return;
      }
      doc = await pdfjsLib.getDocument(data.pdfUrl).promise;
      page = await doc.getPage(1);
      const vp = page.getViewport({ scale: 1.55 });
      const dpr = Math.min(3, Math.max(2.25, (window.devicePixelRatio || 1) * 1.5));
      const cv = document.createElement('canvas');
      cv.width = Math.round(vp.width * dpr);
      cv.height = Math.round(vp.height * dpr);
      cv.style.width = Math.round(vp.width) + 'px';
      cv.style.height = Math.round(vp.height) + 'px';
      const ctx = cv.getContext('2d', { alpha: false });
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvasContext: ctx, viewport: vp, transform: [dpr, 0, 0, dpr, 0, 0] }).promise;

      holder.innerHTML = '';
      holder.appendChild(cv);
      st.style.color = '#6ee7b7';
      st.textContent = `Exact Tectonic Paper Preview (${(data.durationMs / 1000).toFixed(1)}s)`;
    } catch (err) {
      st.style.color = '#fca5a5';
      st.textContent = 'Error: ' + err.message;
    } finally {
      try { page?.cleanup?.(); } catch {}
      try { doc?.destroy?.(); } catch {}
    }
  }

  document.getElementById('gTexPreviewBtn').onclick = runInlineTexPaperPreview;
  document.getElementById('gTexRefreshBtn').onclick = runInlineTexPaperPreview;
  document.getElementById('gTexCloseBtn').onclick = () => gTexOverlay.classList.remove('open');

  document.getElementById('gCopyBtn').onclick = () => { navigator.clipboard?.writeText(gCodeOut.value); setStatus('Copied TikZ graph', 'ok'); };
  document.getElementById('gInsertBtn').onclick = async () => {
    if (!currentFile || isBinary(currentFile)) return (await window.lsAlert('Open a .tex file first.'));
    cm.replaceSelection(gCodeOut.value + '\n');
    modalBg.classList.remove('open');
    cm.focus();
    setStatus('Inserted TikZ graph', 'ok');
  };
  document.getElementById('gSendSandboxBtn').onclick = () => {
    sbEditorRange = null;
    document.getElementById('sbCodeIn').value = gCodeOut.value;
    document.getElementById('sbSourceInfo').textContent = 'Previewing from Directed Graph Builder';
    setTab('sandbox');
    compileSandbox();
  };

  // Initialize with Toeplitz preset
  loadGraphPreset('toeplitz');

  // =========================================================================
  // 3. COMMUTATIVE DIAGRAM (tikz-cd) BUILDER
  // =========================================================================
  let cdRows = 3, cdCols = 3, cdTool = 'edit', cdCells = {}, cdArrows = [], cdNextArrId = 1, cdSel = null, cdConnectFrom = null;
  const cdBoard = document.getElementById('cdBoard');
  const cdProps = document.getElementById('cdProps');
  const cdCodeOut = document.getElementById('cdCodeOut');

  function loadCdPreset(name) {
    cdCells = {}; cdArrows = []; cdNextArrId = 1; cdSel = null; cdConnectFrom = null;
    if (name === 'square') {
      cdRows = 2; cdCols = 2;
      cdCells = { '0,0': 'A', '0,1': 'B', '1,0': 'C', '1,1': 'D' };
      cdArrows = [
        { id: 'a1', fr: 0, fc: 0, tr: 0, tc: 1, label: 'f', style: '', bend: 0, swap: false },
        { id: 'a2', fr: 0, fc: 0, tr: 1, tc: 0, label: 'g', style: '', bend: 0, swap: true },
        { id: 'a3', fr: 0, fc: 1, tr: 1, tc: 1, label: 'h', style: '', bend: 0, swap: false },
        { id: 'a4', fr: 1, fc: 0, tr: 1, tc: 1, label: 'k', style: '', bend: 0, swap: true }
      ];
      cdNextArrId = 5;
    } else if (name === 'ses') {
      cdRows = 2; cdCols = 5;
      cdCells = { '0,0': '0', '0,1': 'I', '0,2': 'A', '0,3': 'A/I', '0,4': '0' };
      cdArrows = [
        { id: 'a1', fr: 0, fc: 0, tr: 0, tc: 1, label: '', style: '', bend: 0, swap: false },
        { id: 'a2', fr: 0, fc: 1, tr: 0, tc: 2, label: '\\iota', style: 'hook', bend: 0, swap: false },
        { id: 'a3', fr: 0, fc: 2, tr: 0, tc: 3, label: '\\pi', style: 'two heads', bend: 0, swap: false },
        { id: 'a4', fr: 0, fc: 3, tr: 0, tc: 4, label: '', style: '', bend: 0, swap: false }
      ];
      cdNextArrId = 5;
    } else if (name === 'triangle') {
      cdRows = 2; cdCols = 2;
      cdCells = { '0,0': 'R', '0,1': 'R/\\ker\\varphi', '1,1': 'S' };
      cdArrows = [
        { id: 'a1', fr: 0, fc: 0, tr: 0, tc: 1, label: '\\pi', style: 'two heads', bend: 0, swap: false },
        { id: 'a2', fr: 0, fc: 0, tr: 1, tc: 1, label: '\\varphi', style: '', bend: 0, swap: true },
        { id: 'a3', fr: 0, fc: 1, tr: 1, tc: 1, label: '\\bar{\\varphi}', style: 'dashed', bend: 0, swap: false }
      ];
      cdNextArrId = 4;
    }
    document.getElementById('cdRowsSel').value = String(cdRows);
    document.getElementById('cdColsSel').value = String(cdCols);
    renderCd();
  }
  loadCdPreset('square');

  modalBg.querySelectorAll('[data-cdtool]').forEach(b => {
    b.onclick = () => {
      cdTool = b.dataset.cdtool; cdConnectFrom = null;
      modalBg.querySelectorAll('[data-cdtool]').forEach(x => x.classList.toggle('active', x === b));
      document.getElementById('cdHintTxt').textContent = cdTool === 'arrow' ? 'Tap source object, then target object to connect' : 'Tap any cell to enter a LaTeX object';
      renderCd();
    };
  });
  document.getElementById('cdRowsSel').onchange = (e) => { cdRows = parseInt(e.target.value, 10) || 3; renderCd(); };
  document.getElementById('cdColsSel').onchange = (e) => { cdCols = parseInt(e.target.value, 10) || 3; renderCd(); };
  document.getElementById('cdPresetSel').onchange = (e) => { if (e.target.value) { loadCdPreset(e.target.value); e.target.value = ''; } };
  document.getElementById('cdClearBtn').onclick = () => { cdCells = {}; cdArrows = []; cdSel = null; cdConnectFrom = null; renderCd(); };

  function generateCdLatex() {
    let maxR = 0, maxC = 0, hasAny = false;
    for (let r = 0; r < cdRows; r++) for (let c = 0; c < cdCols; c++) {
      if ((cdCells[`${r},${c}`] || '').trim()) { hasAny = true; if (r > maxR) maxR = r; if (c > maxC) maxC = c; }
    }
    if (!hasAny) return '% Tap cells in the grid to add objects.';
    const rowLines = [];
    for (let r = 0; r <= maxR; r++) {
      const colStrs = [];
      for (let c = 0; c <= maxC; c++) {
        const obj = (cdCells[`${r},${c}`] || '').trim();
        const outArrows = cdArrows.filter(a => a.fr === r && a.fc === c && a.tr <= maxR && a.tc <= maxC);
        const arrowCode = outArrows.map(a => {
          const dr = a.tr - a.fr, dc = a.tc - a.fc;
          const dir = (dr > 0 ? 'd'.repeat(dr) : 'u'.repeat(-dr)) + (dc > 0 ? 'r'.repeat(dc) : 'l'.repeat(-dc));
          const opts = [dir];
          if (a.label && a.label.trim()) opts.push(`"${a.label.trim()}"` + (a.swap ? "'" : ''));
          if (a.style) opts.push(a.style);
          if (a.bend > 0) opts.push(`bend left=${a.bend}`);
          else if (a.bend < 0) opts.push(`bend right=${Math.abs(a.bend)}`);
          return `\\arrow[${opts.join(', ')}]`;
        }).join(' ');
        colStrs.push([obj, arrowCode].filter(Boolean).join(' '));
      }
      rowLines.push('  ' + colStrs.join(' & ') + (r < maxR ? ' \\\\' : ''));
    }
    return ['% Requires \\usepackage{tikz-cd}', '\\begin{center}', '\\begin{tikzcd}', ...rowLines, '\\end{tikzcd}', '\\end{center}'].join('\n');
  }

  function renderCdProps() {
    if (!cdSel) {
      cdProps.innerHTML = `<div style="color:var(--muted);line-height:1.45;"><b>tikz-cd Inspector</b><br>Tap any cell to enter a LaTeX object, or use <b>Connect Morphism</b> to draw arrows.</div>`;
      return;
    }
    if (cdSel.kind === 'cell') {
      const key = `${cdSel.r},${cdSel.c}`, val = cdCells[key] || '';
      cdProps.innerHTML = `
        <div class="tz-prop-head"><b>Cell (Row ${cdSel.r + 1}, Col ${cdSel.c + 1})</b><button id="cdpClearCell" class="ghost-btn" style="height:23px;font-size:11px;color:var(--danger);">Clear</button></div>
        <div class="tz-prop-row"><label>Object</label><input id="cdpObj" type="text" value="${esc(val)}" placeholder="e.g. L_k(1,n)" /></div>
      `;
      const inp = document.getElementById('cdpObj');
      inp.oninput = (e) => { cdCells[key] = e.target.value; renderCd(false); };
      inp.focus();
      document.getElementById('cdpClearCell').onclick = () => {
        delete cdCells[key];
        cdArrows = cdArrows.filter(a => !(a.fr === cdSel.r && a.fc === cdSel.c) && !(a.tr === cdSel.r && a.tc === cdSel.c));
        renderCd();
      };
    } else {
      const a = cdArrows.find(x => x.id === cdSel.id);
      if (!a) { cdSel = null; return renderCdProps(); }
      cdProps.innerHTML = `
        <div class="tz-prop-head"><b>Morphism Arrow</b><button id="cdpDelArr" class="ghost-btn" style="height:23px;font-size:11px;color:var(--danger);">Delete</button></div>
        <div class="tz-prop-row"><label>Label</label><input id="cdpLbl" type="text" value="${esc(a.label)}" placeholder="f, \\varphi, \\cong" /></div>
        <div class="tz-prop-row"><label>Style</label>
          <select id="cdpStyle">
            <option value="" ${a.style === '' ? 'selected' : ''}>Standard (&rarr;)</option>
            <option value="hook" ${a.style === 'hook' ? 'selected' : ''}>Inclusion (&hookrightarrow;)</option>
            <option value="two heads" ${a.style === 'two heads' ? 'selected' : ''}>Surjection (&twoheadrightarrow;)</option>
            <option value="dashed" ${a.style === 'dashed' ? 'selected' : ''}>Dashed</option>
            <option value="mapsto" ${a.style === 'mapsto' ? 'selected' : ''}>Maps to (&mapsto;)</option>
            <option value="Rightarrow" ${a.style === 'Rightarrow' ? 'selected' : ''}>2-Morphism (&Rightarrow;)</option>
            <option value="equal" ${a.style === 'equal' ? 'selected' : ''}>Equality (=)</option>
            <option value="leftrightarrow" ${a.style === 'leftrightarrow' ? 'selected' : ''}>Bijection (&harr;)</option>
          </select>
        </div>
        <div class="tz-prop-row"><label>Bend (${a.bend}°)</label><input id="cdpBend" type="range" min="-50" max="50" step="5" value="${a.bend}" style="flex:1;accent-color:var(--accent);" /></div>
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:var(--muted);cursor:pointer;"><input id="cdpSwap" type="checkbox" ${a.swap ? 'checked' : ''} style="accent-color:var(--accent);" /> Swap label side (')</label>
      `;
      document.getElementById('cdpLbl').oninput = (e) => { a.label = e.target.value; renderCd(false); };
      document.getElementById('cdpStyle').onchange = (e) => { a.style = e.target.value; renderCd(false); };
      document.getElementById('cdpBend').oninput = (e) => { a.bend = parseInt(e.target.value, 10) || 0; e.target.previousElementSibling.textContent = `Bend (${a.bend}°)`; renderCd(false); };
      document.getElementById('cdpSwap').onchange = (e) => { a.swap = e.target.checked; renderCd(false); };
      document.getElementById('cdpDelArr').onclick = () => { cdArrows = cdArrows.filter(x => x.id !== a.id); cdSel = null; renderCd(); };
    }
  }

  function renderCd(rebuildProps = true) {
    cdBoard.style.gridTemplateColumns = `repeat(${cdCols}, 108px)`;
    cdBoard.innerHTML = '';
    for (let r = 0; r < cdRows; r++) {
      for (let c = 0; c < cdCols; c++) {
        const key = `${r},${c}`, val = (cdCells[key] || '').trim();
        const isSel = cdSel && cdSel.kind === 'cell' && cdSel.r === r && cdSel.c === c;
        const isSrc = cdConnectFrom && cdConnectFrom.r === r && cdConnectFrom.c === c;
        const el = document.createElement('div');
        el.className = 'cd-cell' + (val ? ' filled' : '') + (isSel ? ' selected' : '') + (isSrc ? ' connect-src' : '');
        el.innerHTML = val ? safeKatex(val) : '<span class="cd-cell-empty">+</span>';
        el.onclick = () => {
          if (cdTool === 'arrow') {
            if (!cdConnectFrom) { if (!cdCells[key]) cdCells[key] = 'X'; cdConnectFrom = { r, c }; renderCd(); }
            else if (cdConnectFrom.r === r && cdConnectFrom.c === c) { cdConnectFrom = null; renderCd(); }
            else {
              if (!cdCells[key]) cdCells[key] = 'Y';
              const id = 'a' + cdNextArrId++;
              const dup = cdArrows.some(x => (x.fr === cdConnectFrom.r && x.fc === cdConnectFrom.c && x.tr === r && x.tc === c) || (x.fr === r && x.fc === c && x.tr === cdConnectFrom.r && x.tc === cdConnectFrom.c));
              cdArrows.push({ id, fr: cdConnectFrom.r, fc: cdConnectFrom.c, tr: r, tc: c, label: 'f', style: '', bend: dup ? 20 : 0, swap: false });
              cdConnectFrom = null; cdSel = { kind: 'arrow', id }; renderCd();
            }
          } else { cdSel = { kind: 'cell', r, c }; renderCd(); }
        };
        cdBoard.appendChild(el);
      }
    }

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const strokeCol = isLight ? '#1e293b' : '#cbd5e1', selCol = 'var(--accent-hover)', ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'cd-arrows-svg');
    svg.innerHTML = `<defs><marker id="cdArr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${strokeCol}" /></marker><marker id="cdArrSel" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${selCol}" /></marker></defs>`;
    cdBoard.appendChild(svg);
    const kLayer = document.createElement('div');
    kLayer.className = 'tz-katex-layer';
    cdBoard.appendChild(kLayer);

    const CELL_W = 108, CELL_H = 54, GAP_X = 72, GAP_Y = 54;
    const centerOf = (r, c) => ({ x: c * (CELL_W + GAP_X) + CELL_W / 2, y: r * (CELL_H + GAP_Y) + CELL_H / 2 });
    for (const a of cdArrows) {
      if (a.fr >= cdRows || a.tr >= cdRows || a.fc >= cdCols || a.tc >= cdCols) continue;
      const p1 = centerOf(a.fr, a.fc), p2 = centerOf(a.tr, a.tc);
      const dx = p2.x - p1.x, dy = p2.y - p1.y, dist = Math.hypot(dx, dy) || 1;
      const pad = Math.min(dist * 0.42, Math.hypot(Math.abs(dx / dist) * (CELL_W / 2 + 5), Math.abs(dy / dist) * (CELL_H / 2 + 5)) * 0.78);
      const sx = p1.x + (dx / dist) * pad, sy = p1.y + (dy / dist) * pad, ex = p2.x - (dx / dist) * pad, ey = p2.y - (dy / dist) * pad;
      const mx = (sx + ex) / 2, my = (sy + ey) / 2, nx = dy / dist, ny = -dx / dist;
      const cx = mx + nx * (a.bend * 1.4), cy = my + ny * (a.bend * 1.4);
      const d = `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`;
      const isSel = cdSel && cdSel.kind === 'arrow' && cdSel.id === a.id;

      const pathEl = document.createElementNS(ns, 'path');
      pathEl.setAttribute('d', d); pathEl.setAttribute('fill', 'none');
      pathEl.setAttribute('stroke', isSel ? selCol : strokeCol);
      pathEl.setAttribute('stroke-width', isSel ? '2.5' : (a.style === 'equal' || a.style === 'Rightarrow' ? '3.2' : '1.8'));
      if (a.style === 'dashed') pathEl.setAttribute('stroke-dasharray', '6,4');
      if (a.style !== 'equal') pathEl.setAttribute('marker-end', isSel ? 'url(#cdArrSel)' : 'url(#cdArr)');
      if (a.style === 'leftrightarrow') pathEl.setAttribute('marker-start', isSel ? 'url(#cdArrSel)' : 'url(#cdArr)');
      svg.appendChild(pathEl);

      const hit = document.createElementNS(ns, 'path');
      hit.setAttribute('class', 'cd-hit'); hit.setAttribute('d', d); hit.setAttribute('fill', 'none'); hit.setAttribute('stroke', 'transparent'); hit.setAttribute('stroke-width', '16');
      hit.onclick = (ev) => { ev.stopPropagation(); cdSel = { kind: 'arrow', id: a.id }; renderCd(); };
      svg.appendChild(hit);

      if (a.label) {
        const qx = 0.25 * sx + 0.5 * cx + 0.25 * ex, qy = 0.25 * sy + 0.5 * cy + 0.25 * ey, sign = a.swap ? -1 : 1;
        const lbl = document.createElement('div');
        lbl.className = 'tz-lbl-badge halo';
        lbl.style.left = (qx + nx * 15 * sign) + 'px'; lbl.style.top = (qy + ny * 15 * sign) + 'px';
        lbl.innerHTML = safeKatex(a.label);
        kLayer.appendChild(lbl);
      }
    }
    cdCodeOut.value = generateCdLatex();
    if (rebuildProps) renderCdProps();
  }

  document.getElementById('cdCopyBtn').onclick = () => { navigator.clipboard?.writeText(cdCodeOut.value); setStatus('Copied tikz-cd diagram', 'ok'); };
  document.getElementById('cdInsertBtn').onclick = async () => {
    if (!currentFile || isBinary(currentFile)) return (await window.lsAlert('Open a .tex file first.'));
    cm.replaceSelection(cdCodeOut.value + '\n');
    modalBg.classList.remove('open'); cm.focus(); setStatus('Inserted tikz-cd diagram', 'ok');
  };
  document.getElementById('cdSendSandboxBtn').onclick = () => {
    sbEditorRange = null;
    document.getElementById('sbCodeIn').value = cdCodeOut.value;
    document.getElementById('sbSourceInfo').textContent = 'Previewing from tikz-cd Builder';
    setTab('sandbox'); compileSandbox();
  };

  // =========================================================================
  // 4. ISOLATED TIKZ SANDBOX PREVIEW
  // =========================================================================
  let sbEditorRange = null, sbPdfDoc = null, sbScale = 1.5;

  function findTikzBlockAtCursor() {
    if (!currentFile || isBinary(currentFile)) return null;
    const total = cm.lineCount(), curLine = cm.getCursor().line;
    for (let start = curLine; start >= 0; start--) {
      const txt = cm.getLine(start) || '';
      const bm = txt.match(/\\begin\{(tikzpicture|tikzcd)\}/);
      if (!bm) continue;
      const env = bm[1], endTag = `\\end{${env}}`;
      for (let end = start; end < total; end++) {
        const et = cm.getLine(end) || '';
        const ei = et.indexOf(endTag);
        if (ei !== -1) {
          if (curLine >= start && curLine <= end) {
            const from = { line: start, ch: bm.index }, to = { line: end, ch: ei + endTag.length };
            return { env, from, to, code: cm.getRange(from, to), file: currentFile };
          }
          break;
        }
      }
    }
    return null;
  }

  async function renderSandboxCanvas() {
    if (!sbPdfDoc) return;
    document.getElementById('sbZoomLbl').textContent = `${Math.round(sbScale * 100)}%`;
    const scroll = document.getElementById('sbCanvasScroll');
    const page = await sbPdfDoc.getPage(1);
    const vp = page.getViewport({ scale: sbScale });
    const dpr = Math.min(3, Math.max(2.25, (window.devicePixelRatio || 1) * 1.5));
    const cv = document.createElement('canvas');
    cv.id = 'sbPreviewCanvas';
    cv.width = Math.round(vp.width * dpr); cv.height = Math.round(vp.height * dpr);
    cv.style.width = Math.round(vp.width) + 'px'; cv.style.height = Math.round(vp.height) + 'px';
    const ctx = cv.getContext('2d', { alpha: false });
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: ctx, viewport: vp, transform: [dpr, 0, 0, dpr, 0, 0] }).promise;
    scroll.innerHTML = ''; scroll.appendChild(cv);
  }

  async function compileSandbox() {
    if (!currentProject) return;
    const code = document.getElementById('sbCodeIn').value.trim();
    const badge = document.getElementById('sbStatusBadge'), logEl = document.getElementById('sbLog'), btn = document.getElementById('sbCompileBtn');
    if (!code) { badge.textContent = 'Enter TikZ code first'; return; }
    btn.disabled = true; badge.style.color = 'var(--warn)'; badge.textContent = 'Compiling diagram...'; logEl.classList.remove('open');
    try {
      const mainFile = document.getElementById('mainFileSelect')?.value || 'main.tex';
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/tikz-sandbox`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, mainFile, border: 12 })
      });
      const data = await res.json();
      if (!data.ok || !data.pdfUrl) {
        badge.style.color = 'var(--danger)'; badge.textContent = 'Compile Error';
        logEl.textContent = data.log || data.error || 'TikZ compilation failed.'; logEl.classList.add('open'); return;
      }
      badge.style.color = 'var(--success)'; badge.textContent = `Rendered in ${(data.durationMs / 1000).toFixed(1)}s`;
      const prevDoc = sbPdfDoc;
      sbPdfDoc = await pdfjsLib.getDocument(data.pdfUrl).promise;
      if (prevDoc && prevDoc !== sbPdfDoc) {
        try { prevDoc.destroy(); } catch {}
      }
      await renderSandboxCanvas();
    } catch (err) {
      badge.style.color = 'var(--danger)'; badge.textContent = 'Error'; logEl.textContent = err.message; logEl.classList.add('open');
    } finally { btn.disabled = false; }
  }

  function openSandboxFromCursor() {
    const blk = findTikzBlockAtCursor();
    if (blk) {
      sbEditorRange = { from: blk.from, to: blk.to, file: blk.file };
      document.getElementById('sbCodeIn').value = blk.code;
      document.getElementById('sbSourceInfo').textContent = `Loaded \\begin{${blk.env}} from ${blk.file}:${blk.from.line + 1}`;
      openTikzStudio('sandbox'); compileSandbox();
    } else {
      sbEditorRange = null;
      document.getElementById('sbSourceInfo').textContent = 'Place cursor inside a tikzpicture/tikzcd block, or paste code below';
      openTikzStudio('sandbox');
    }
  }

  document.getElementById('sbCompileBtn').onclick = compileSandbox;
  document.getElementById('sbGrabCursorBtn').onclick = () => {
    const blk = findTikzBlockAtCursor();
    if (!blk) { document.getElementById('sbStatusBadge').textContent = 'Cursor is not inside a tikzpicture/tikzcd block'; return; }
    sbEditorRange = { from: blk.from, to: blk.to, file: blk.file };
    document.getElementById('sbCodeIn').value = blk.code;
    document.getElementById('sbSourceInfo').textContent = `Loaded \\begin{${blk.env}} from ${blk.file}:${blk.from.line + 1}`;
    compileSandbox();
  };
  document.getElementById('sbZoomIn').onclick = () => { sbScale = Math.min(4, sbScale + 0.25); renderSandboxCanvas(); };
  document.getElementById('sbZoomOut').onclick = () => { sbScale = Math.max(0.5, sbScale - 0.25); renderSandboxCanvas(); };
  document.getElementById('sbPngBtn').onclick = () => {
    const cv = document.getElementById('sbPreviewCanvas');
    if (!cv) return setStatus('Render a diagram first', '');
    const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = `tikz_diagram_${Date.now()}.png`; a.click();
    setStatus('Downloaded PNG', 'ok');
  };
  document.getElementById('sbApplyEditorBtn').onclick = async () => {
    if (!currentFile || isBinary(currentFile)) return (await window.lsAlert('Open a .tex file first.'));
    const code = document.getElementById('sbCodeIn').value.trim();
    if (!code) return;
    if (sbEditorRange && sbEditorRange.file === currentFile) cm.replaceRange(code, sbEditorRange.from, sbEditorRange.to, '+tikzsandbox');
    else cm.replaceSelection(code + '\n');
    modalBg.classList.remove('open'); cm.focus(); setStatus('Applied TikZ to editor', 'ok');
  };

  // Global Shortcuts
  window.addEventListener('keydown', (e) => {
    if (modalBg.classList.contains('open') && activeTab === 'graph' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undoGraph(); return; }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); redoGraph(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && gSel) {
        e.preventDefault();
        if (gSel.kind === 'node') {
          gNodes = gNodes.filter(x => x.id !== gSel.id);
          gEdges = gEdges.filter(x => x.from !== gSel.id && x.to !== gSel.id);
        } else {
          gEdges = gEdges.filter(x => x.id !== gSel.id);
        }
        gSel = null; pushGraphHistory(); renderGraph(); return;
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 't') { e.preventDefault(); openSandboxFromCursor(); }
    else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') { e.preventDefault(); openTikzStudio('graph'); }
    else if (e.key === 'Escape' && modalBg.classList.contains('open')) {
      if (gTexOverlay.classList.contains('open')) gTexOverlay.classList.remove('open');
      else modalBg.classList.remove('open');
    }
  }, true);
})();
