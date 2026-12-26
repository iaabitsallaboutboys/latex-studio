(() => {
  if (window.__pack28Installed) return;
  window.__pack28Installed = true;

  const esc = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // =========================================================================
  // GLOBAL STYLES FOR PACK 28 (Matches Dark & Light Glass / Chic Theme)
  // =========================================================================
  const style = document.createElement('style');
  style.id = 'pack28Styles';
  style.textContent = `
    /* ---------- 1. OPEN-FILE TAB STRIP ---------- */
    #p28TabStrip {
      display: flex;
      align-items: center;
      gap: 4px;
      height: 31px;
      padding: 3px 8px 0;
      background: var(--panel);
      border-bottom: 1px solid var(--border);
      overflow-x: auto;
      overflow-y: hidden;
      scrollbar-width: none;
      flex-shrink: 0;
      user-select: none;
    }
    #p28TabStrip::-webkit-scrollbar { display: none; }
    #p28TabStrip:empty { display: none; }

    .p28-tab {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 27px;
      max-width: 180px;
      padding: 0 7px 0 9px;
      border-radius: 8px 8px 0 0;
      border: 1px solid transparent;
      border-bottom: none;
      background: transparent;
      color: var(--muted);
      font-size: 11.5px;
      font-weight: 500;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
    }
    .p28-tab:hover {
      background: var(--panel-2);
      color: var(--text);
    }
    .p28-tab.active {
      background: var(--bg);
      color: var(--text);
      font-weight: 600;
      border-color: var(--border);
      box-shadow: inset 0 2px 0 var(--accent, #6366f1);
    }
    .p28-tab-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      flex-shrink: 0;
      background: var(--accent, #6366f1);
    }
    .p28-tab-dot.bib { background: #f59e0b; }
    .p28-tab-dot.sty { background: #a855f7; }
    .p28-tab-dot.img { background: #10b981; }
    .p28-tab-dot.pdf { background: #f43f5e; }
    .p28-tab-dot.txt { background: #64748b; }
    .p28-tab-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .p28-tab-dirty {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--warn, #f59e0b);
      flex-shrink: 0;
      display: none;
    }
    .p28-tab.dirty .p28-tab-dirty { display: inline-block; }
    .p28-tab-close {
      width: 17px !important;
      height: 17px !important;
      min-width: 17px !important;
      padding: 0 !important;
      border: none !important;
      border-radius: 4px !important;
      background: transparent !important;
      color: var(--muted) !important;
      font-size: 11px !important;
      line-height: 1;
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      opacity: 0.55;
      cursor: pointer;
    }
    .p28-tab:hover .p28-tab-close,
    .p28-tab.active .p28-tab-close { opacity: 0.9; }
    .p28-tab-close:hover {
      background: rgba(239, 68, 68, 0.16) !important;
      color: #ef4444 !important;
      opacity: 1 !important;
    }

    /* ---------- 2. PDF FLOATING BAR ERGONOMICS + NIGHT-PAPER MODE ---------- */
    .pdf-floating-bar {
      max-width: calc(100% - 16px);
      overflow-x: auto;
      scrollbar-width: none;
    }
    .pdf-floating-bar::-webkit-scrollbar { display: none; }
    .pdf-floating-bar button.p28-pill-active {
      background: var(--accent-soft, rgba(99, 102, 241, 0.24)) !important;
      color: var(--accent-hover, #818cf8) !important;
      box-shadow: inset 0 0 0 1px rgba(129, 140, 248, 0.4);
    }
    [data-theme="light"] .pdf-floating-bar button.p28-pill-active {
      background: rgba(79, 70, 229, 0.14) !important;
      color: #4338ca !important;
    }

    .pdf-pane.p28-pdf-night .pdf-page-wrap {
      background: #171a21 !important;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.08) !important;
    }
    .pdf-pane.p28-pdf-night .pdf-page-wrap canvas {
      filter: invert(0.90) hue-rotate(180deg) contrast(0.96) brightness(0.98);
      transition: filter 0.2s ease;
    }
    .pdf-pane.p28-pdf-night .pdf-page-placeholder {
      color: #94a3b8;
    }

    /* ---------- 3. PDF COORDINATE & MARGIN RULER OVERLAY ---------- */
    .pdf-pane.p28-ruler-on .pdf-page-wrap {
      cursor: crosshair !important;
      touch-action: pan-y;
    }
    #p28RulerHud {
      position: absolute;
      top: 10px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 46;
      display: none;
      align-items: center;
      gap: 6px;
      flex-wrap: nowrap;
      max-width: calc(100% - 20px);
      padding: 5px 9px;
      border-radius: 12px;
      background: rgba(15, 19, 30, 0.92);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(129, 140, 248, 0.34);
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
      color: #f8fafc;
      font-size: 11.4px;
      white-space: nowrap;
      overflow-x: auto;
      scrollbar-width: none;
    }
    #p28RulerHud::-webkit-scrollbar { display: none; }
    [data-theme="light"] #p28RulerHud {
      background: rgba(255, 255, 255, 0.94);
      color: #0f172a;
      border-color: rgba(79, 70, 229, 0.25);
      box-shadow: 0 10px 26px rgba(15, 23, 42, 0.16);
    }
    #p28RulerHud.open { display: flex; }
    .p28-hud-readout {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-weight: 600;
      font-size: 11.4px;
      padding: 2px 7px;
      border-radius: 6px;
      background: rgba(99, 102, 241, 0.16);
      color: var(--accent-hover, #a5b4fc);
    }
    [data-theme="light"] .p28-hud-readout { color: #4338ca; background: rgba(79, 70, 229, 0.1); }
    .p28-hud-btn {
      height: 24px !important;
      padding: 0 7px !important;
      border-radius: 6px !important;
      border: 1px solid var(--border-strong) !important;
      background: var(--panel-2) !important;
      color: var(--text) !important;
      font-size: 11px !important;
      font-weight: 600;
      cursor: pointer;
    }
    .p28-hud-btn.active {
      background: var(--accent, #6366f1) !important;
      border-color: transparent !important;
      color: #fff !important;
    }

    .p28-margin-guide {
      position: absolute;
      pointer-events: none;
      z-index: 12;
      border: 1px dashed rgba(99, 102, 241, 0.65);
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.28);
    }
    .p28-crosshair-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 15;
      overflow: hidden;
    }
    .p28-ch-x, .p28-ch-y {
      position: absolute;
      background: rgba(236, 72, 153, 0.85);
      box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.4);
    }
    .p28-ch-x { left: 0; right: 0; height: 1px; }
    .p28-ch-y { top: 0; bottom: 0; width: 1px; }
    .p28-ch-dot {
      position: absolute;
      width: 9px;
      height: 9px;
      margin: -4.5px 0 0 -4.5px;
      border-radius: 50%;
      background: #ec4899;
      border: 2px solid #fff;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
    }
    .p28-ch-tag {
      position: absolute;
      padding: 2px 6px;
      border-radius: 5px;
      background: rgba(15, 23, 42, 0.9);
      color: #fff;
      font-family: ui-monospace, monospace;
      font-size: 10px;
      font-weight: 600;
      white-space: nowrap;
      transform: translate(10px, -22px);
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35);
    }

    /* ---------- 9. SEARCH INSIDE PDF PREVIEW ---------- */
    #p28PdfSearchBar {
      position: absolute;
      top: 10px;
      right: 12px;
      z-index: 48;
      display: none;
      align-items: center;
      gap: 5px;
      padding: 6px 8px;
      border-radius: 12px;
      background: rgba(16, 20, 32, 0.95);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--border-strong);
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.5);
      color: var(--text);
      max-width: calc(100% - 24px);
    }
    [data-theme="light"] #p28PdfSearchBar {
      background: rgba(255, 255, 255, 0.96);
      border-color: rgba(15, 23, 42, 0.14);
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.16);
    }
    #p28PdfSearchBar.open { display: flex; }
    #p28PdfSearchInput {
      width: 170px;
      height: 26px !important;
      padding: 0 8px !important;
      border-radius: 7px !important;
      border: 1px solid var(--border-strong) !important;
      background: var(--bg) !important;
      color: var(--text) !important;
      font-size: 12px !important;
      outline: none;
    }
    #p28PdfSearchInput:focus { border-color: var(--accent, #6366f1) !important; }
    #p28PdfSearchCount {
      min-width: 44px;
      text-align: center;
      font-size: 11px;
      font-family: ui-monospace, monospace;
      color: var(--muted);
    }
    .p28-pdf-hl-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 14;
      overflow: hidden;
    }
    .p28-pdf-hl {
      position: absolute;
      border-radius: 2px;
      background: rgba(250, 204, 21, 0.36);
      box-shadow: 0 0 0 1px rgba(234, 179, 8, 0.45);
    }
    .p28-pdf-hl.active {
      background: rgba(249, 115, 22, 0.52);
      box-shadow: 0 0 0 2px #f97316, 0 0 12px rgba(249, 115, 22, 0.65);
      z-index: 2;
    }

    /* ---------- 11. LIVE INLINE COLOR SWATCHES & DESIGNER PICKER ---------- */
    .p28-swatch {
      display: inline-block;
      width: 11px;
      height: 11px;
      border-radius: 3px;
      vertical-align: -1.5px;
      margin-right: 4px;
      margin-left: 1px;
      border: 1px solid rgba(255, 255, 255, 0.48);
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.32), inset 0 0 0 1px rgba(255, 255, 255, 0.14);
      cursor: pointer;
      transition: transform 0.13s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.13s ease;
      position: relative;
      background-clip: padding-box;
    }
    [data-theme="light"] .p28-swatch {
      border-color: rgba(15, 23, 42, 0.32);
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.18);
    }
    .p28-swatch:hover {
      transform: scale(1.26);
      box-shadow: 0 0 0 2px var(--accent, #6366f1), 0 3px 8px rgba(0, 0, 0, 0.35);
      z-index: 5;
    }
    .p28-swatch.p28-sw-ref {
      border-radius: 50%;
    }

    #p28ColorPop {
      position: fixed;
      z-index: 260;
      width: 264px;
      padding: 12px;
      border-radius: 15px;
      background: rgba(17, 21, 33, 0.96);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.62), 0 0 0 1px rgba(129, 140, 248, 0.14);
      color: var(--text);
      display: none;
      flex-direction: column;
      gap: 10px;
      user-select: none;
    }
    [data-theme="light"] #p28ColorPop {
      background: rgba(255, 255, 255, 0.98);
      border-color: rgba(15, 23, 42, 0.13);
      box-shadow: 0 20px 52px rgba(15, 23, 42, 0.2);
    }
    #p28ColorPop.open {
      display: flex;
      animation: lsMenuUnfurl 0.16s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    .p28-cp-head {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .p28-cp-preview {
      width: 26px;
      height: 26px;
      border-radius: 8px;
      border: 1px solid var(--border-strong);
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.16);
      flex-shrink: 0;
    }
    .p28-cp-title {
      flex: 1;
      min-width: 0;
    }
    .p28-cp-title b {
      display: block;
      font-size: 12.2px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .p28-cp-title span {
      display: block;
      font-size: 10.4px;
      color: var(--muted);
    }
    .p28-sv-box {
      position: relative;
      width: 100%;
      height: 136px;
      border-radius: 10px;
      overflow: hidden;
      cursor: crosshair;
      touch-action: none;
      border: 1px solid var(--border);
    }
    .p28-sv-white {
      position: absolute;
      inset: 0;
      background: linear-gradient(to right, #fff, rgba(255, 255, 255, 0));
    }
    .p28-sv-black {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, #000, rgba(0, 0, 0, 0));
    }
    .p28-sv-knob {
      position: absolute;
      width: 14px;
      height: 14px;
      margin: -7px 0 0 -7px;
      border-radius: 50%;
      border: 2px solid #fff;
      box-shadow: 0 0 0 1.5px rgba(0, 0, 0, 0.65), 0 2px 6px rgba(0, 0, 0, 0.45);
      pointer-events: none;
    }
    .p28-hue-bar {
      position: relative;
      width: 100%;
      height: 14px;
      border-radius: 999px;
      background: linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%);
      cursor: ew-resize;
      touch-action: none;
      border: 1px solid rgba(255, 255, 255, 0.16);
    }
    .p28-hue-knob {
      position: absolute;
      top: 50%;
      width: 16px;
      height: 16px;
      margin: -8px 0 0 -8px;
      border-radius: 50%;
      background: #fff;
      border: 2px solid #0f172a;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
      pointer-events: none;
    }
    .p28-cp-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    #p28HexIn {
      width: 84px !important;
      height: 28px !important;
      padding: 0 7px !important;
      border-radius: 7px !important;
      border: 1px solid var(--border-strong) !important;
      background: var(--bg) !important;
      color: var(--text) !important;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px !important;
      font-weight: 600;
      text-transform: uppercase;
    }
    .p28-wcag-pill {
      flex: 1;
      height: 28px;
      padding: 0 8px;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--panel);
      font-size: 10.6px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: var(--muted);
    }
    .p28-wcag-pill b.pass { color: #10b981; }
    .p28-wcag-pill b.warn { color: #f59e0b; }
    .p28-wcag-pill b.fail { color: #ef4444; }
    .p28-cp-code {
      padding: 6px 8px;
      border-radius: 8px;
      background: var(--bg);
      border: 1px solid var(--border);
      font-family: ui-monospace, monospace;
      font-size: 10.4px;
      color: var(--muted);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .p28-cp-code span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .p28-pal-lbl {
      font-size: 10.2px;
      font-weight: 650;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      margin-bottom: 4px;
    }
    .p28-pal-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .p28-pal-dot {
      width: 20px;
      height: 20px;
      border-radius: 6px;
      border: 1px solid rgba(255, 255, 255, 0.25);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.28);
      cursor: pointer;
      transition: transform 0.12s ease;
    }
    [data-theme="light"] .p28-pal-dot { border-color: rgba(15, 23, 42, 0.18); }
    .p28-pal-dot:hover { transform: scale(1.18); }

    /* ---------- 4. ONE-TAP GITHUB SYNC MODAL ---------- */
    #p28GitModal {
      position: fixed;
      inset: 0;
      z-index: 245;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(8, 11, 18, 0.66);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
    }
    [data-theme="light"] #p28GitModal { background: rgba(15, 23, 42, 0.36); }
    #p28GitModal.open { display: flex; }
    .p28-git-card {
      width: 490px;
      max-width: 100%;
      border-radius: 17px;
      background: rgba(18, 22, 34, 0.97);
      border: 1px solid rgba(255, 255, 255, 0.13);
      box-shadow: 0 28px 66px rgba(0, 0, 0, 0.62);
      color: var(--text);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      animation: lsMenuUnfurl 0.18s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    [data-theme="light"] .p28-git-card {
      background: rgba(255, 255, 255, 0.99);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 22px 54px rgba(15, 23, 42, 0.18);
    }
    .p28-git-head {
      padding: 14px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .p28-git-head h3 { margin: 0; font-size: 15px; display: flex; align-items: center; gap: 8px; }
    .p28-git-body {
      padding: 14px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .p28-git-pill-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 11.6px;
    }
    .p28-git-badge {
      padding: 3px 9px;
      border-radius: 999px;
      background: var(--accent-soft, rgba(99, 102, 241, 0.16));
      color: var(--accent-hover, #818cf8);
      font-weight: 600;
      font-family: ui-monospace, monospace;
      font-size: 11px;
    }
    .p28-git-files {
      max-height: 124px;
      overflow-y: auto;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--bg);
      padding: 7px 10px;
      font-family: ui-monospace, monospace;
      font-size: 11px;
      color: var(--muted);
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .p28-git-foot {
      padding: 12px 18px;
      border-top: 1px solid var(--border);
      background: var(--panel);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // FEATURE 11 (FLAGSHIP): LIVE INLINE LATEX COLOR SWATCHES & DESIGNER PICKER
  // =========================================================================
  const XCOLOR_BUILTINS = {
    red: 'FF0000', green: '00FF00', blue: '0000FF', cyan: '00FFFF', magenta: 'FF00FF',
    yellow: 'FFFF00', black: '000000', white: 'FFFFFF', gray: '808080', darkgray: '404040',
    lightgray: 'BFBFBF', brown: 'BF8040', lime: 'BFFF00', olive: '808000', orange: 'FF8000',
    pink: 'FFBFBF', purple: 'BF0040', teal: '008080', violet: '800080',
    // Popular dvipsnames
    navyblue: '0E4D92', forestgreen: '228B22', royalblue: '0071BC', brickred: 'B6321C',
    plum: '92268F', maroon: 'AF3235', midnightblue: '006795', emerald: '00A99D',
    goldenrod: 'FFDF42', sepia: '671800', lavender: 'F49EC4', periwinkle: '7977B8',
    wildstrawberry: 'EE2967', burntorange: 'F7921D', pinegreen: '008B72', tealblue: '00AEB3',
    cadetblue: '74729A', cornflowerblue: '41B0E4', mahogany: 'A9341F', orchid: 'AF72B0',
    salmon: 'F69289', tan: 'DA9D76', turquoise: '00B4CE', violetred: 'EF58A0',
    olivegreen: '3C8031', skyblue: '46C5DD', rubinered: 'ED017D', royalpurple: '613F99',
    cerulean: '00A2E3', cyanblue: '00AEEF', springgreen: 'C6DC67', peach: 'F7965A'
  };

  const EDITORIAL_PRESETS = [
    { name: 'Colloquium Sage', hex: '31572C' },
    { name: 'Forest Ink', hex: '123A13' },
    { name: 'Lavender Plum', hex: '6D28D9' },
    { name: 'Soft Lilac', hex: 'A78BFA' },
    { name: 'Oxford Navy', hex: '1E3A5F' },
    { name: 'Warm Terracotta', hex: 'C2410C' },
    { name: 'Crimson Rose', hex: 'BE123C' },
    { name: 'Slate Charcoal', hex: '1E293B' }
  ];

  function stripTexComment(line) {
    let escape = false;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '\\') { escape = !escape; continue; }
      if (line[i] === '%' && !escape) return line.slice(0, i);
      escape = false;
    }
    return line;
  }

  function hexToRgb(hex) {
    let h = String(hex || '').trim().replace(/^#/, '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function rgbToHex({ r, g, b }) {
    const h = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
    return (h(r) + h(g) + h(b)).toUpperCase();
  }

  function rgbToHsv({ r, g, b }) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === rn) h = ((gn - bn) / d) % 6;
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h = Math.round(h * 60);
      if (h < 0) h += 360;
    }
    const s = max === 0 ? 0 : d / max;
    return { h, s, v: max };
  }

  function hsvToRgb({ h, s, v }) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255)
    };
  }

  function rgbToCmyk({ r, g, b }) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const k = 1 - Math.max(rn, gn, bn);
    if (k >= 0.9999) return { c: 0, m: 0, y: 0, k: 1 };
    return {
      c: (1 - rn - k) / (1 - k),
      m: (1 - gn - k) / (1 - k),
      y: (1 - bn - k) / (1 - k),
      k
    };
  }

  function parseModelColor(model, rawVal) {
    const m = String(model || '').trim();
    const v = String(rawVal || '').trim();
    if (m === 'HTML') return hexToRgb(v);
    const nums = v.split(/[\s,]+/).filter(Boolean).map(Number);
    if (nums.some(n => Number.isNaN(n))) return null;
    if (m === 'RGB' && nums.length >= 3) {
      return { r: clamp(nums[0], 0, 255), g: clamp(nums[1], 0, 255), b: clamp(nums[2], 0, 255) };
    }
    if (m === 'rgb' && nums.length >= 3) {
      return { r: clamp(Math.round(nums[0] * 255), 0, 255), g: clamp(Math.round(nums[1] * 255), 0, 255), b: clamp(Math.round(nums[2] * 255), 0, 255) };
    }
    if (m === 'cmyk' && nums.length >= 4) {
      const [c, mm, y, k] = nums.map(n => clamp(n, 0, 1));
      return {
        r: Math.round(255 * (1 - c) * (1 - k)),
        g: Math.round(255 * (1 - mm) * (1 - k)),
        b: Math.round(255 * (1 - y) * (1 - k))
      };
    }
    if (m === 'gray' && nums.length >= 1) {
      const g = Math.round(clamp(nums[0], 0, 1) * 255);
      return { r: g, g, b: g };
    }
    return null;
  }

  function formatColorForModel(rgb, model, keepHash = false) {
    const f3 = (n) => Number(n.toFixed(3)).toString();
    if (model === 'HTML') return (keepHash ? '#' : '') + rgbToHex(rgb);
    if (model === 'RGB') return `${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}`;
    if (model === 'rgb') return `${f3(rgb.r / 255)}, ${f3(rgb.g / 255)}, ${f3(rgb.b / 255)}`;
    if (model === 'cmyk') {
      const c = rgbToCmyk(rgb);
      return `${f3(c.c)}, ${f3(c.m)}, ${f3(c.y)}, ${f3(c.k)}`;
    }
    if (model === 'gray') {
      const lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
      return f3(lum);
    }
    return rgbToHex(rgb);
  }

  function contrastOnWhite({ r, g, b }) {
    const lin = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    return (1.05) / (L + 0.05);
  }

  function lookupSingleColor(name, definedMap) {
    const key = String(name || '').trim();
    if (!key) return null;
    if (definedMap.has(key)) return definedMap.get(key).rgb;
    const low = key.toLowerCase();
    for (const [k, v] of definedMap.entries()) {
      if (k.toLowerCase() === low) return v.rgb;
    }
    if (XCOLOR_BUILTINS[low]) return hexToRgb(XCOLOR_BUILTINS[low]);
    return null;
  }

  function resolveXcolorExpr(expr, definedMap) {
    const raw = String(expr || '').trim();
    if (!raw) return null;
    const parts = raw.split('!').map(s => s.trim()).filter(Boolean);
    if (!parts.length) return null;
    let cur = lookupSingleColor(parts[0], definedMap);
    if (!cur) return null;

    let i = 1;
    while (i < parts.length) {
      const pct = parseFloat(parts[i]);
      if (Number.isNaN(pct)) return null;
      const t = clamp(pct, 0, 100) / 100;
      let other = { r: 255, g: 255, b: 255 }; // xcolor default second color is white
      if (i + 1 < parts.length && Number.isNaN(parseFloat(parts[i + 1]))) {
        const nextC = lookupSingleColor(parts[i + 1], definedMap);
        if (!nextC) return null;
        other = nextC;
        i += 2;
      } else {
        i += 1;
      }
      cur = {
        r: Math.round(cur.r * t + other.r * (1 - t)),
        g: Math.round(cur.g * t + other.g * (1 - t)),
        b: Math.round(cur.b * t + other.b * (1 - t))
      };
    }
    return cur;
  }

  // Color Picker Popover DOM
  const colorPop = document.createElement('div');
  colorPop.id = 'p28ColorPop';
  colorPop.innerHTML = `
    <div class="p28-cp-head">
      <div id="p28CpPreview" class="p28-cp-preview"></div>
      <div class="p28-cp-title">
        <b id="p28CpName">Color</b>
        <span id="p28CpSub">HTML</span>
      </div>
      <button id="p28CpJumpBtn" type="button" class="p28-hud-btn" style="display:none;" title="Jump to \\definecolor line">Jump</button>
      <button id="p28CpCloseBtn" type="button" class="p28-hud-btn" title="Close">&#10005;</button>
    </div>
    <div id="p28SvBox" class="p28-sv-box">
      <div class="p28-sv-white"></div>
      <div class="p28-sv-black"></div>
      <div id="p28SvKnob" class="p28-sv-knob"></div>
    </div>
    <div id="p28HueBar" class="p28-hue-bar">
      <div id="p28HueKnob" class="p28-hue-knob"></div>
    </div>
    <div class="p28-cp-row">
      <input id="p28HexIn" spellcheck="false" maxlength="7" placeholder="#31572C" />
      <div class="p28-wcag-pill" title="Contrast ratio against white paper">
        <span>Paper</span>
        <b id="p28WcagBadge">–</b>
      </div>
    </div>
    <div class="p28-cp-code">
      <span id="p28CpSnippet">\\definecolor{...}</span>
      <button id="p28CpCopyBtn" type="button" class="p28-hud-btn" style="flex-shrink:0;">Copy</button>
    </div>
    <div id="p28DocPalWrap" style="display:none;">
      <div class="p28-pal-lbl">Document Palette</div>
      <div id="p28DocPalGrid" class="p28-pal-grid"></div>
    </div>
    <div>
      <div class="p28-pal-lbl">Editorial Presets</div>
      <div id="p28PresetGrid" class="p28-pal-grid"></div>
    </div>
  `;
  document.body.appendChild(colorPop);

  const cpPreview = document.getElementById('p28CpPreview');
  const cpName = document.getElementById('p28CpName');
  const cpSub = document.getElementById('p28CpSub');
  const cpJumpBtn = document.getElementById('p28CpJumpBtn');
  const svBox = document.getElementById('p28SvBox');
  const svKnob = document.getElementById('p28SvKnob');
  const hueBar = document.getElementById('p28HueBar');
  const hueKnob = document.getElementById('p28HueKnob');
  const hexIn = document.getElementById('p28HexIn');
  const wcagBadge = document.getElementById('p28WcagBadge');
  const cpSnippet = document.getElementById('p28CpSnippet');
  const cpCopyBtn = document.getElementById('p28CpCopyBtn');
  const docPalWrap = document.getElementById('p28DocPalWrap');
  const docPalGrid = document.getElementById('p28DocPalGrid');
  const presetGrid = document.getElementById('p28PresetGrid');

  let activeColorMarks = [];
  let lastDefinedMap = new Map();
  let activeSwatchElsByDefName = new Map();
  let colorScanTimer = null;
  let isDraggingColor = false;
  let pickerState = null; // { target, hsv, swatchEl }

  function renderPickerVisuals() {
    if (!pickerState) return;
    const rgb = hsvToRgb(pickerState.hsv);
    const hex = rgbToHex(rgb);
    const pureHueHex = rgbToHex(hsvToRgb({ h: pickerState.hsv.h, s: 1, v: 1 }));

    svBox.style.backgroundColor = '#' + pureHueHex;
    svKnob.style.left = (pickerState.hsv.s * 100) + '%';
    svKnob.style.top = ((1 - pickerState.hsv.v) * 100) + '%';
    hueKnob.style.left = ((pickerState.hsv.h / 360) * 100) + '%';
    cpPreview.style.backgroundColor = '#' + hex;

    if (document.activeElement !== hexIn) {
      hexIn.value = '#' + hex;
    }

    const ratio = contrastOnWhite(rgb);
    const grade = ratio >= 7 ? 'AAA' : (ratio >= 4.5 ? 'AA' : (ratio >= 3 ? 'Lg' : 'Low'));
    wcagBadge.textContent = `${ratio.toFixed(1)}:1 ${grade}`;
    wcagBadge.className = ratio >= 4.5 ? 'pass' : (ratio >= 3 ? 'warn' : 'fail');

    const t = pickerState.target;
    const latexName = t.defName || 'mycolor';
    const model = t.model || 'HTML';
    const formattedVal = formatColorForModel(rgb, model, t.keepHash);
    cpSnippet.textContent = `\\definecolor{${latexName}}{${model}}{${formattedVal}}`;
  }

  function applyPickerColorToEditor() {
    if (!pickerState || typeof cm === 'undefined') return;
    const rgb = hsvToRgb(pickerState.hsv);
    const hex = rgbToHex(rgb);
    const t = pickerState.target;

    // Live-update CodeMirror if target has an editable value range
    if (t.editable && typeof t.line === 'number') {
      const nextVal = formatColorForModel(rgb, t.model, t.keepHash);
      const from = { line: t.line, ch: t.valStart };
      const to = { line: t.line, ch: t.valEnd };
      cm.replaceRange(nextVal, from, to, '+p28color');
      t.valEnd = t.valStart + nextVal.length;
    }

    // Smoothly update active swatch(es) in DOM without rescanning mid-drag
    if (pickerState.swatchEl) {
      pickerState.swatchEl.style.backgroundColor = '#' + hex;
    }
    if (t.defName && activeSwatchElsByDefName.has(t.defName)) {
      for (const el of activeSwatchElsByDefName.get(t.defName)) {
        el.style.backgroundColor = '#' + hex;
      }
    }
    renderPickerVisuals();
  }

  function closeColorPicker() {
    colorPop.classList.remove('open');
    pickerState = null;
  }

  function openColorPicker(target, swatchEl) {
    const hsv = rgbToHsv(target.rgb);
    pickerState = { target: { ...target }, hsv, swatchEl };

    cpName.textContent = target.defName
      ? target.defName
      : (target.expr || (target.model ? `${target.model} color` : 'Color'));

    if (target.editable && target.fromRef) {
      cpSub.textContent = `Editing \\definecolor{${target.defName}} · Ln ${target.line + 1} (${target.model})`;
      cpJumpBtn.style.display = 'inline-flex';
      cpJumpBtn.onclick = () => {
        if (typeof cm !== 'undefined') {
          cm.setCursor({ line: target.line, ch: target.valStart });
          cm.scrollIntoView({ line: target.line, ch: target.valStart }, 120);
          cm.focus();
        }
        closeColorPicker();
      };
    } else if (target.editable) {
      cpSub.textContent = `Live edit · ${target.model} · Ln ${target.line + 1}`;
      cpJumpBtn.style.display = 'none';
    } else {
      cpSub.textContent = `Built-in / mixed (${target.expr}) · Preview & Copy`;
      cpJumpBtn.style.display = 'none';
    }

    // Document palette strip
    const defs = [...lastDefinedMap.entries()].filter(([, d]) => d && d.rgb);
    if (defs.length) {
      docPalWrap.style.display = 'block';
      docPalGrid.innerHTML = '';
      for (const [name, d] of defs) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'p28-pal-dot';
        const hx = rgbToHex(d.rgb);
        dot.style.backgroundColor = '#' + hx;
        dot.title = `${name} (#${hx})`;
        dot.onclick = () => {
          pickerState.hsv = rgbToHsv(d.rgb);
          applyPickerColorToEditor();
          scheduleColorScan(80);
        };
        docPalGrid.appendChild(dot);
      }
    } else {
      docPalWrap.style.display = 'none';
    }

    // Editorial presets
    presetGrid.innerHTML = '';
    for (const pr of EDITORIAL_PRESETS) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'p28-pal-dot';
      dot.style.backgroundColor = '#' + pr.hex;
      dot.title = `${pr.name} (#${pr.hex})`;
      dot.onclick = () => {
        const rgb = hexToRgb(pr.hex);
        if (!rgb) return;
        pickerState.hsv = rgbToHsv(rgb);
        applyPickerColorToEditor();
        scheduleColorScan(80);
      };
      presetGrid.appendChild(dot);
    }

    renderPickerVisuals();
    colorPop.classList.add('open');

    const r = swatchEl.getBoundingClientRect();
    const pw = colorPop.offsetWidth || 264;
    const ph = colorPop.offsetHeight || 355;
    let left = r.left;
    let top = r.bottom + 8;
    if (left + pw > window.innerWidth - 10) left = window.innerWidth - pw - 10;
    if (top + ph > window.innerHeight - 10) top = Math.max(10, r.top - ph - 8);
    colorPop.style.left = Math.max(10, left) + 'px';
    colorPop.style.top = Math.max(10, top) + 'px';
  }

  // Smooth pointer drag for SV box & Hue bar (Mouse + Touch + S Pen)
  function bindDrag(el, onPos) {
    const handle = (e) => {
      const rect = el.getBoundingClientRect();
      const x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const y = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      onPos(x, y);
    };
    el.addEventListener('pointerdown', (e) => {
      if (!pickerState) return;
      e.preventDefault();
      isDraggingColor = true;
      el.setPointerCapture?.(e.pointerId);
      handle(e);
    });
    el.addEventListener('pointermove', (e) => {
      if (!isDraggingColor || !pickerState) return;
      if (e.buttons === 0 && e.pointerType === 'mouse') return;
      handle(e);
    });
    const endDrag = () => {
      if (!isDraggingColor) return;
      isDraggingColor = false;
      scheduleColorScan(120);
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
  }

  bindDrag(svBox, (x, y) => {
    pickerState.hsv.s = x;
    pickerState.hsv.v = 1 - y;
    applyPickerColorToEditor();
  });

  bindDrag(hueBar, (x) => {
    pickerState.hsv.h = Math.round(x * 359);
    applyPickerColorToEditor();
  });

  hexIn.addEventListener('input', () => {
    if (!pickerState) return;
    const rgb = hexToRgb(hexIn.value);
    if (!rgb) return;
    pickerState.hsv = rgbToHsv(rgb);
    applyPickerColorToEditor();
    scheduleColorScan(260);
  });

  cpCopyBtn.onclick = async () => {
    try { await navigator.clipboard.writeText(cpSnippet.textContent); } catch {}
    if (typeof setStatus === 'function') setStatus('Copied LaTeX color', 'ok');
  };
  document.getElementById('p28CpCloseBtn').onclick = closeColorPicker;

  document.addEventListener('pointerdown', (e) => {
    if (colorPop.classList.contains('open') && !colorPop.contains(e.target) && !e.target.closest('.p28-swatch')) {
      closeColorPicker();
    }
  });

  function clearColorMarks() {
    for (const mk of activeColorMarks) {
      try { mk.clear(); } catch {}
    }
    activeColorMarks = [];
    activeSwatchElsByDefName.clear();
  }

  function scanLatexColors() {
    if (isDraggingColor || typeof cm === 'undefined' || !cm) return;
    const wrapper = cm.getWrapperElement();
    if (!wrapper || wrapper.style.display === 'none') return;

    const totalLines = cm.lineCount();
    const definedMap = new Map();
    const pendingSwatches = [];

    const defRe = /\\(?:define|provide)color\s*\{([^}]+)\}\s*\{(HTML|RGB|rgb|cmyk|gray)\}\s*\{([^}]+)\}/g;
    const letRe = /\\colorlet\s*\{([^}]+)\}\s*\{([^}]+)\}/g;
    const inlineRe = /\\(?:text|page|box|fbox|row|cell|column)?color\s*\[(HTML|RGB|rgb|cmyk|gray)\]\s*\{([^}]+)\}/g;
    const namedCmdRe = /\\(?:text|page|box|row|cell|column)?color\s*\{([A-Za-z][A-Za-z0-9_.-]*(?:!\d+(?:![A-Za-z][A-Za-z0-9_.-]*)?)*)\}/g;
    const fboxRe = /\\fcolorbox\s*\{([A-Za-z][A-Za-z0-9_.-]*(?:!\d+(?:![A-Za-z][A-Za-z0-9_.-]*)?)*)\}\s*\{([A-Za-z][A-Za-z0-9_.-]*(?:!\d+(?:![A-Za-z][A-Za-z0-9_.-]*)?)*)\}/g;
    const kvRe = /\b(?:fill|draw|color|fg|bg|top color|bottom color|left color|right color|inner color|outer color)\s*=\s*([A-Za-z][A-Za-z0-9_.-]*(?:!\d+(?:![A-Za-z][A-Za-z0-9_.-]*)?)*)/g;

    // Pass 1: Collect \definecolor / \providecolor / \colorlet across the entire file
    const cleanLines = new Array(totalLines);
    for (let ln = 0; ln < totalLines; ln++) {
      const code = stripTexComment(cm.getLine(ln) || '');
      cleanLines[ln] = code;
      if (!code.includes('color')) continue;

      defRe.lastIndex = 0;
      let m;
      while ((m = defRe.exec(code)) !== null) {
        const name = m[1].trim();
        const model = m[2];
        const rawVal = m[3];
        const rgb = parseModelColor(model, rawVal);
        if (!rgb) continue;
        const valOffsetInMatch = m[0].lastIndexOf('{' + rawVal + '}') + 1;
        const valStart = m.index + valOffsetInMatch;
        const valEnd = valStart + rawVal.length;
        const defObj = {
          defName: name,
          model,
          rgb,
          line: ln,
          valStart,
          valEnd,
          keepHash: rawVal.trim().startsWith('#'),
          editable: true,
          fromRef: false
        };
        definedMap.set(name, defObj);
      }

      letRe.lastIndex = 0;
      while ((m = letRe.exec(code)) !== null) {
        const alias = m[1].trim();
        const expr = m[2].trim();
        const rgb = resolveXcolorExpr(expr, definedMap);
        if (!rgb) continue;
        definedMap.set(alias, {
          defName: alias,
          expr,
          rgb,
          line: ln,
          editable: false
        });
      }
    }

    lastDefinedMap = definedMap;

    // Pass 2: Place crisp inline swatches (deduplicated per line+ch)
    const placed = new Set();
    const queueSwatch = (line, ch, info) => {
      const key = `${line}:${ch}`;
      if (placed.has(key)) return;
      placed.add(key);
      pendingSwatches.push({ line, ch, info });
    };

    for (let ln = 0; ln < totalLines; ln++) {
      const code = cleanLines[ln];
      if (!code || (!code.includes('color') && !code.includes('='))) continue;

      let m;
      // 1. \definecolor / \providecolor
      defRe.lastIndex = 0;
      while ((m = defRe.exec(code)) !== null) {
        const name = m[1].trim();
        const model = m[2];
        const rawVal = m[3];
        const rgb = parseModelColor(model, rawVal);
        if (!rgb) continue;
        const valStart = m.index + m[0].lastIndexOf('{' + rawVal + '}') + 1;
        queueSwatch(ln, valStart, {
          defName: name,
          model,
          rgb,
          line: ln,
          valStart,
          valEnd: valStart + rawVal.length,
          keepHash: rawVal.trim().startsWith('#'),
          editable: true,
          fromRef: false,
          isRef: false
        });
      }

      // 2. \colorlet
      letRe.lastIndex = 0;
      while ((m = letRe.exec(code)) !== null) {
        const expr = m[2].trim();
        const rgb = resolveXcolorExpr(expr, definedMap);
        if (!rgb) continue;
        const exprStart = m.index + m[0].lastIndexOf('{' + m[2] + '}') + 1;
        queueSwatch(ln, exprStart, { expr, rgb, editable: false, isRef: true });
      }

      // 3. Inline model commands: \color[HTML]{RRGGBB}
      inlineRe.lastIndex = 0;
      while ((m = inlineRe.exec(code)) !== null) {
        const model = m[1];
        const rawVal = m[2];
        const rgb = parseModelColor(model, rawVal);
        if (!rgb) continue;
        const valStart = m.index + m[0].lastIndexOf('{' + rawVal + '}') + 1;
        queueSwatch(ln, valStart, {
          defName: '',
          model,
          rgb,
          line: ln,
          valStart,
          valEnd: valStart + rawVal.length,
          keepHash: rawVal.trim().startsWith('#'),
          editable: true,
          fromRef: false,
          isRef: false
        });
      }

      // 4. Named commands: \color{darkgreen}, \textcolor{bodygreen}
      const makeRefInfo = (expr) => {
        const rgb = resolveXcolorExpr(expr, definedMap);
        if (!rgb) return null;
        const baseName = expr.split('!')[0].trim();
        const isPureDef = !expr.includes('!') && definedMap.has(baseName) && definedMap.get(baseName).editable;
        if (isPureDef) {
          const d = definedMap.get(baseName);
          return { ...d, expr, fromRef: true, isRef: true };
        }
        return { expr, rgb, editable: false, isRef: true };
      };

      namedCmdRe.lastIndex = 0;
      while ((m = namedCmdRe.exec(code)) !== null) {
        // Ignore \definecolor{...} itself
        const before = code.slice(Math.max(0, m.index - 10), m.index + 12);
        if (/\\(?:define|provide)color/.test(before)) continue;
        const info = makeRefInfo(m[1]);
        if (!info) continue;
        const ch = m.index + m[0].indexOf('{') + 1;
        queueSwatch(ln, ch, info);
      }

      // 5. \fcolorbox{c1}{c2}
      fboxRe.lastIndex = 0;
      while ((m = fboxRe.exec(code)) !== null) {
        const i1 = makeRefInfo(m[1]);
        if (i1) queueSwatch(ln, m.index + m[0].indexOf('{') + 1, i1);
        const i2 = makeRefInfo(m[2]);
        if (i2) queueSwatch(ln, m.index + m[0].lastIndexOf('{') + 1, i2);
      }

      // 6. TikZ / Beamer key-value color specs: fill=darkgreen!20
      kvRe.lastIndex = 0;
      while ((m = kvRe.exec(code)) !== null) {
        const info = makeRefInfo(m[1]);
        if (!info) continue;
        const ch = m.index + m[0].lastIndexOf(m[1]);
        queueSwatch(ln, ch, info);
      }
    }

    cm.operation(() => {
      clearColorMarks();
      for (const item of pendingSwatches) {
        const sw = document.createElement('span');
        sw.className = 'p28-swatch' + (item.info.isRef ? ' p28-sw-ref' : '');
        const hx = rgbToHex(item.info.rgb);
        sw.style.backgroundColor = '#' + hx;
        sw.title = item.info.editable
          ? `${item.info.defName || item.info.model} · #${hx} — Click to edit live`
          : `${item.info.expr} · #${hx} — Click to inspect`;

        sw.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
        sw.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          openColorPicker(item.info, sw);
        });

        if (item.info.defName && item.info.editable) {
          if (!activeSwatchElsByDefName.has(item.info.defName)) {
            activeSwatchElsByDefName.set(item.info.defName, []);
          }
          activeSwatchElsByDefName.get(item.info.defName).push(sw);
        }

        const mk = cm.setBookmark({ line: item.line, ch: item.ch }, { widget: sw, insertLeft: true });
        activeColorMarks.push(mk);
      }
    });
  }

  function scheduleColorScan(delay = 140) {
    clearTimeout(colorScanTimer);
    colorScanTimer = setTimeout(scanLatexColors, delay);
  }

  // =========================================================================
  // FEATURE 1: OPEN-FILE TAB STRIP (Above Editor Toolbar)
  // =========================================================================
  const TABS_KEY = 'ls_open_tabs_v1';
  const editorPane = document.getElementById('editorPane');
  const edActionBar = document.getElementById('edActionBar');
  const tabStrip = document.createElement('div');
  tabStrip.id = 'p28TabStrip';
  if (editorPane) {
    editorPane.insertBefore(tabStrip, edActionBar || editorPane.firstChild);
  }

  function loadAllTabMap() {
    try { return JSON.parse(localStorage.getItem(TABS_KEY) || '{}') || {}; } catch { return {}; }
  }
  function saveAllTabMap(map) {
    try { localStorage.setItem(TABS_KEY, JSON.stringify(map)); } catch {}
  }
  function getProjectTabs(proj) {
    if (!proj) return [];
    const m = loadAllTabMap();
    return Array.isArray(m[proj]) ? m[proj] : [];
  }
  function setProjectTabs(proj, list) {
    if (!proj) return;
    const m = loadAllTabMap();
    m[proj] = list.slice(-14); // cap at 14 clean tabs
    saveAllTabMap(m);
  }

  function tabDotClass(name) {
    const low = String(name || '').toLowerCase();
    if (low.endsWith('.bib')) return 'bib';
    if (low.endsWith('.sty') || low.endsWith('.cls')) return 'sty';
    if (low.endsWith('.pdf')) return 'pdf';
    if (/\.(png|jpe?g|gif|webp|svg)$/.test(low)) return 'img';
    if (!low.endsWith('.tex')) return 'txt';
    return '';
  }

  function renderTabs() {
    const proj = typeof currentProject !== 'undefined' ? currentProject : '';
    const active = typeof currentFile !== 'undefined' ? currentFile : '';
    const dirty = typeof isDirty !== 'undefined' ? Boolean(isDirty) : false;
    const tabs = getProjectTabs(proj);

    tabStrip.innerHTML = '';
    if (!proj || !tabs.length) return;

    for (const file of tabs) {
      const tab = document.createElement('div');
      const isAct = file === active;
      tab.className = 'p28-tab' + (isAct ? ' active' : '') + (isAct && dirty ? ' dirty' : '');
      tab.dataset.file = file;
      tab.title = file;
      const base = file.split('/').pop();
      tab.innerHTML = `
        <span class="p28-tab-dot ${tabDotClass(file)}"></span>
        <span class="p28-tab-name">${esc(base)}</span>
        <span class="p28-tab-dirty" title="Unsaved changes"></span>
        <button type="button" class="p28-tab-close" title="Close tab">&#10005;</button>
      `;

      tab.onclick = (e) => {
        if (e.target.closest('.p28-tab-close')) return;
        if (file !== currentFile && typeof window.openFile === 'function') {
          window.openFile(file);
        }
      };
      tab.onauxclick = (e) => {
        if (e.button === 1) {
          e.preventDefault();
          closeTab(file);
        }
      };
      tab.querySelector('.p28-tab-close').onclick = (e) => {
        e.stopPropagation();
        closeTab(file);
      };
      tab.oncontextmenu = async (e) => {
        e.preventDefault();
        const others = tabs.filter(t => t !== file);
        if (!others.length) return;
        setProjectTabs(proj, [file]);
        if (file !== currentFile && typeof window.openFile === 'function') await window.openFile(file);
        renderTabs();
        if (typeof setStatus === 'function') setStatus('Closed other tabs', 'ok');
      };

      tabStrip.appendChild(tab);
      if (isAct) {
        requestAnimationFrame(() => tab.scrollIntoView({ inline: 'nearest', block: 'nearest' }));
      }
    }
  }

  async function closeTab(file) {
    const proj = typeof currentProject !== 'undefined' ? currentProject : '';
    if (!proj) return;
    if (file === currentFile && typeof isDirty !== 'undefined' && isDirty && typeof window.confirmUnsavedChanges === 'function') {
      const ok = await window.confirmUnsavedChanges(`closing "${file.split('/').pop()}"`);
      if (!ok) return;
    }
    const tabs = getProjectTabs(proj);
    const idx = tabs.indexOf(file);
    if (idx === -1) return;
    tabs.splice(idx, 1);
    setProjectTabs(proj, tabs);

    if (file === currentFile && tabs.length) {
      const next = tabs[Math.min(idx, tabs.length - 1)];
      if (typeof window.openFile === 'function') await window.openFile(next);
    }
    renderTabs();
  }

  function addOrActivateTab(file) {
    const proj = typeof currentProject !== 'undefined' ? currentProject : '';
    if (!proj || !file) return;
    const tabs = getProjectTabs(proj);
    if (!tabs.includes(file)) {
      tabs.push(file);
      setProjectTabs(proj, tabs);
    }
    renderTabs();
  }

  function pruneDeletedTabs() {
    const proj = typeof currentProject !== 'undefined' ? currentProject : '';
    if (!proj) return;
    const existing = new Set([...document.querySelectorAll('#fileList .file-item')].map(el => el.dataset.name));
    if (!existing.size) return;
    const tabs = getProjectTabs(proj).filter(f => existing.has(f));
    if (typeof currentFile !== 'undefined' && currentFile && existing.has(currentFile) && !tabs.includes(currentFile)) {
      tabs.push(currentFile);
    }
    setProjectTabs(proj, tabs);
    renderTabs();
  }

  // =========================================================================
  // FEATURE 2: PDF NIGHT-PAPER TOGGLE
  // FEATURE 3: PDF INCH/CM/PT COORDINATE & MARGIN RULER OVERLAY
  // FEATURE 9: SEARCH INSIDE PDF PREVIEW
  // =========================================================================
  const NIGHT_KEY = 'ls_pdf_night_paper_v1';
  const RULER_UNIT_KEY = 'ls_pdf_ruler_unit_v1';
  const pdfPane = document.getElementById('pdfPane');
  const pdfContainer = document.getElementById('pdfContainer');
  const floatBar = document.querySelector('.pdf-floating-bar');

  let pdfNightOn = localStorage.getItem(NIGHT_KEY) === '1';
  let rulerOn = false;
  let rulerMarginsOn = true;
  let rulerUnit = localStorage.getItem(RULER_UNIT_KEY) || 'in';
  let lastCoord = null; // { page, xPt, yPt, wPt, hPt }

  // Inject compact icon buttons into .pdf-floating-bar
  const nightBtn = document.createElement('button');
  nightBtn.id = 'p28PdfNightBtn';
  nightBtn.title = 'PDF Night-Paper Preview (soft-dark filter; does not alter exported PDF)';
  nightBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  const rulerBtn = document.createElement('button');
  rulerBtn.id = 'p28PdfRulerBtn';
  rulerBtn.title = 'PDF Coordinate & Margin Ruler (read exact inches/cm for textblock* & photos)';
  rulerBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21.3 8.7 8.7 21.3c-1 1-2.5 1-3.4 0l-2.6-2.6c-1-1-1-2.5 0-3.4L15.3 2.7c1-1 2.5-1 3.4 0l2.6 2.6c1 1 1 2.5 0 3.4Z"/><path d="m7.5 10.5 2 2"/><path d="m10.5 7.5 2 2"/><path d="m13.5 4.5 2 2"/><path d="m4.5 13.5 2 2"/></svg>';

  const pdfSearchBtn = document.createElement('button');
  pdfSearchBtn.id = 'p28PdfSearchBtn';
  pdfSearchBtn.title = 'Search text inside PDF preview (Ctrl+Shift+F)';
  pdfSearchBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';

  if (floatBar) {
    const sep = document.createElement('span');
    sep.className = 'pill-sep';
    const anchor = document.getElementById('presentModeBtn') || null;
    floatBar.insertBefore(sep, anchor);
    floatBar.insertBefore(nightBtn, anchor);
    floatBar.insertBefore(rulerBtn, anchor);
    floatBar.insertBefore(pdfSearchBtn, anchor);
  }

  function applyPdfNight() {
    if (!pdfPane) return;
    pdfPane.classList.toggle('p28-pdf-night', pdfNightOn);
    nightBtn.classList.toggle('p28-pill-active', pdfNightOn);
  }
  nightBtn.onclick = () => {
    pdfNightOn = !pdfNightOn;
    localStorage.setItem(NIGHT_KEY, pdfNightOn ? '1' : '0');
    applyPdfNight();
    if (typeof setStatus === 'function') setStatus(pdfNightOn ? 'PDF Night Paper ON' : 'PDF Night Paper OFF', pdfNightOn ? 'ok' : '');
  };
  applyPdfNight();

  // --- Feature 3: PDF Coordinate & Margin Ruler HUD ---
  const rulerHud = document.createElement('div');
  rulerHud.id = 'p28RulerHud';
  rulerHud.innerHTML = `
    <span id="p28RulerReadout" class="p28-hud-readout">Tap or hover PDF page...</span>
    <button id="p28UnitBtn" type="button" class="p28-hud-btn" title="Switch unit (in / cm / pt)">in</button>
    <button id="p28MarginBtn" type="button" class="p28-hud-btn active" title="Show 1-inch page margin guides">1" Guide</button>
    <button id="p28CopyCoordBtn" type="button" class="p28-hud-btn" title="Copy (X, Y) coordinates">Copy (X,Y)</button>
    <button id="p28CopyTbBtn" type="button" class="p28-hud-btn" title="Copy \\begin{textblock*} snippet">textblock*</button>
    <button id="p28RulerCloseBtn" type="button" class="p28-hud-btn" title="Close Ruler">&#10005;</button>
  `;
  if (pdfPane) pdfPane.appendChild(rulerHud);

  const rulerReadout = document.getElementById('p28RulerReadout');
  const unitBtn = document.getElementById('p28UnitBtn');
  const marginBtn = document.getElementById('p28MarginBtn');
  unitBtn.textContent = rulerUnit;

  function fmtPt(pt, unit) {
    if (unit === 'cm') return (pt / 28.3464567).toFixed(2) + 'cm';
    if (unit === 'pt') return Math.round(pt) + 'pt';
    return (pt / 72).toFixed(2) + 'in';
  }

  function updateRulerReadout() {
    if (!lastCoord) {
      rulerReadout.textContent = 'Tap or hover any PDF page...';
      return;
    }
    const { page, xPt, yPt, wPt, hPt } = lastCoord;
    rulerReadout.textContent = `p.${page} · X: ${fmtPt(xPt, rulerUnit)} · Y: ${fmtPt(yPt, rulerUnit)}  (${fmtPt(wPt, rulerUnit)}×${fmtPt(hPt, rulerUnit)})`;
  }

  function renderMarginGuides() {
    if (!pdfContainer) return;
    pdfContainer.querySelectorAll('.p28-margin-guide').forEach(el => el.remove());
    if (!rulerOn || !rulerMarginsOn) return;
    pdfContainer.querySelectorAll('.pdf-page-wrap').forEach(wrap => {
      const wPt = wrap._pageW || 612;
      const hPt = wrap._pageH || 792;
      const guide = document.createElement('div');
      guide.className = 'p28-margin-guide';
      guide.style.left = ((72 / wPt) * 100) + '%';
      guide.style.right = ((72 / wPt) * 100) + '%';
      guide.style.top = ((72 / hPt) * 100) + '%';
      guide.style.bottom = ((72 / hPt) * 100) + '%';
      wrap.appendChild(guide);
    });
  }

  function clearCrosshairs() {
    if (!pdfContainer) return;
    pdfContainer.querySelectorAll('.p28-crosshair-layer').forEach(el => el.remove());
  }

  function showCrosshairOnWrap(wrap, clientX, clientY) {
    const rect = wrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rx = clamp((clientX - rect.left) / rect.width, 0, 1);
    const ry = clamp((clientY - rect.top) / rect.height, 0, 1);
    const wPt = wrap._pageW || 612;
    const hPt = wrap._pageH || 792;
    const xPt = rx * wPt;
    const yPt = ry * hPt;
    const page = parseInt(wrap.dataset.page || '1', 10);

    lastCoord = { page, xPt, yPt, wPt, hPt };
    updateRulerReadout();

    clearCrosshairs();
    const layer = document.createElement('div');
    layer.className = 'p28-crosshair-layer';
    const px = (rx * 100).toFixed(3) + '%';
    const py = (ry * 100).toFixed(3) + '%';
    layer.innerHTML = `
      <div class="p28-ch-x" style="top:${py};"></div>
      <div class="p28-ch-y" style="left:${px};"></div>
      <div class="p28-ch-dot" style="left:${px};top:${py};"></div>
      <div class="p28-ch-tag" style="left:${px};top:${py};">${fmtPt(xPt, rulerUnit)}, ${fmtPt(yPt, rulerUnit)}</div>
    `;
    wrap.appendChild(layer);
  }

  function setRulerActive(on) {
    rulerOn = Boolean(on);
    if (pdfPane) pdfPane.classList.toggle('p28-ruler-on', rulerOn);
    rulerBtn.classList.toggle('p28-pill-active', rulerOn);
    rulerHud.classList.toggle('open', rulerOn);
    if (rulerOn) {
      renderMarginGuides();
    } else {
      clearCrosshairs();
      renderMarginGuides();
    }
  }

  rulerBtn.onclick = () => setRulerActive(!rulerOn);
  document.getElementById('p28RulerCloseBtn').onclick = () => setRulerActive(false);

  unitBtn.onclick = () => {
    rulerUnit = rulerUnit === 'in' ? 'cm' : (rulerUnit === 'cm' ? 'pt' : 'in');
    localStorage.setItem(RULER_UNIT_KEY, rulerUnit);
    unitBtn.textContent = rulerUnit;
    updateRulerReadout();
  };
  marginBtn.onclick = () => {
    rulerMarginsOn = !rulerMarginsOn;
    marginBtn.classList.toggle('active', rulerMarginsOn);
    renderMarginGuides();
  };
  document.getElementById('p28CopyCoordBtn').onclick = async () => {
    if (!lastCoord) return;
    const txt = `(${fmtPt(lastCoord.xPt, rulerUnit)}, ${fmtPt(lastCoord.yPt, rulerUnit)})`;
    try { await navigator.clipboard.writeText(txt); } catch {}
    if (typeof setStatus === 'function') setStatus(`Copied ${txt}`, 'ok');
  };
  document.getElementById('p28CopyTbBtn').onclick = async () => {
    if (!lastCoord) return;
    const x = fmtPt(lastCoord.xPt, rulerUnit);
    const y = fmtPt(lastCoord.yPt, rulerUnit);
    const w = fmtPt(Math.max(72, lastCoord.wPt - lastCoord.xPt * 2), rulerUnit);
    const txt = `\\begin{textblock*}{${w}}(${x}, ${y})\n  % content\n\\end{textblock*}`;
    try { await navigator.clipboard.writeText(txt); } catch {}
    if (typeof setStatus === 'function') setStatus(`Copied textblock*(${x}, ${y})`, 'ok');
  };

  if (pdfContainer) {
    // Capture-phase tap/click stops SyncTeX jump while measuring coordinates
    pdfContainer.addEventListener('click', (e) => {
      if (!rulerOn) return;
      const wrap = e.target.closest?.('.pdf-page-wrap');
      if (!wrap) return;
      e.preventDefault();
      e.stopPropagation();
      showCrosshairOnWrap(wrap, e.clientX, e.clientY);
    }, true);

    pdfContainer.addEventListener('pointermove', (e) => {
      if (!rulerOn) return;
      if (e.pointerType === 'touch' && e.buttons === 0) return;
      const wrap = e.target.closest?.('.pdf-page-wrap');
      if (!wrap) return;
      showCrosshairOnWrap(wrap, e.clientX, e.clientY);
    });
  }

  // --- Feature 9: Search Inside PDF Preview ---
  const pdfSearchBar = document.createElement('div');
  pdfSearchBar.id = 'p28PdfSearchBar';
  pdfSearchBar.innerHTML = `
    <input id="p28PdfSearchInput" placeholder="Search in PDF..." autocomplete="off" />
    <span id="p28PdfSearchCount">0 / 0</span>
    <button id="p28PdfCaseBtn" type="button" class="p28-hud-btn" title="Match case">Aa</button>
    <button id="p28PdfPrevBtn" type="button" class="p28-hud-btn" title="Previous match">&#9650;</button>
    <button id="p28PdfNextBtn" type="button" class="p28-hud-btn" title="Next match">&#9660;</button>
    <button id="p28PdfSearchCloseBtn" type="button" class="p28-hud-btn" title="Close">&#10005;</button>
  `;
  if (pdfPane) pdfPane.appendChild(pdfSearchBar);

  const pdfSearchIn = document.getElementById('p28PdfSearchInput');
  const pdfSearchCnt = document.getElementById('p28PdfSearchCount');
  const pdfCaseBtn = document.getElementById('p28PdfCaseBtn');

  let pdfCaseSensitive = false;
  let pdfMatches = []; // [{ page, rects: [{l,t,w,h}] }]
  let pdfMatchIdx = -1;
  let pdfSearchTimer = null;
  const pdfTextIndexCache = new WeakMap(); // currentPdfDoc -> [{ page, vpW, vpH, chunks }]

  async function getPdfSearchIndex(doc) {
    if (!doc) return [];
    if (pdfTextIndexCache.has(doc)) return pdfTextIndexCache.get(doc);

    const pagesData = [];
    for (let p = 1; p <= doc.numPages; p++) {
      try {
        const page = await doc.getPage(p);
        const vp = page.getViewport({ scale: 1 });
        const tc = await page.getTextContent();
        const chunks = [];
        let joined = '';
        for (const it of (tc.items || [])) {
          if (!it || !it.str) continue;
          const tx = pdfjsLib.Util.transform(vp.transform, it.transform);
          const fontH = Math.hypot(tx[2], tx[3]) || Math.abs(it.height) || 10;
          const x = tx[4];
          const y = tx[5] - fontH * 0.85;
          const w = it.width > 0 ? it.width : (it.str.length * fontH * 0.5);
          const startIdx = joined.length;
          joined += it.str;
          chunks.push({
            start: startIdx,
            end: joined.length,
            len: it.str.length,
            x, y, w, h: fontH * 1.18
          });
          if (it.hasEOL) joined += '\n';
          else joined += ' ';
        }
        pagesData.push({ page: p, vpW: vp.width, vpH: vp.height, text: joined, chunks });
      } catch {}
    }
    pdfTextIndexCache.set(doc, pagesData);
    return pagesData;
  }

  function clearPdfSearchHighlights() {
    if (!pdfContainer) return;
    pdfContainer.querySelectorAll('.p28-pdf-hl-layer').forEach(el => el.remove());
  }

  function renderPdfSearchHighlights() {
    clearPdfSearchHighlights();
    if (!pdfContainer || !pdfMatches.length) return;

    const byPage = new Map();
    pdfMatches.forEach((m, idx) => {
      if (!byPage.has(m.page)) byPage.set(m.page, []);
      byPage.get(m.page).push({ ...m, idx });
    });

    for (const [pageNum, list] of byPage.entries()) {
      const wrap = pdfContainer.querySelector(`.pdf-page-wrap[data-page="${pageNum}"]`);
      if (!wrap) continue;
      const layer = document.createElement('div');
      layer.className = 'p28-pdf-hl-layer';
      for (const m of list) {
        for (const r of m.rects) {
          const box = document.createElement('div');
          box.className = 'p28-pdf-hl' + (m.idx === pdfMatchIdx ? ' active' : '');
          box.style.left = r.l + '%';
          box.style.top = r.t + '%';
          box.style.width = r.w + '%';
          box.style.height = r.h + '%';
          layer.appendChild(box);
        }
      }
      wrap.appendChild(layer);
    }
  }

  function jumpToPdfMatch(idx) {
    if (!pdfMatches.length) {
      pdfMatchIdx = -1;
      pdfSearchCnt.textContent = '0 / 0';
      clearPdfSearchHighlights();
      return;
    }
    pdfMatchIdx = ((idx % pdfMatches.length) + pdfMatches.length) % pdfMatches.length;
    pdfSearchCnt.textContent = `${pdfMatchIdx + 1} / ${pdfMatches.length}`;
    renderPdfSearchHighlights();

    const m = pdfMatches[pdfMatchIdx];
    const wrap = pdfContainer?.querySelector(`.pdf-page-wrap[data-page="${m.page}"]`);
    if (wrap && m.rects.length) {
      const r0 = m.rects[0];
      const topPx = wrap.offsetTop + (parseFloat(r0.t) / 100) * wrap.clientHeight;
      pdfContainer.scrollTo({
        top: Math.max(0, topPx - pdfContainer.clientHeight * 0.38),
        behavior: 'smooth'
      });
    }
  }

  async function runPdfSearch() {
    const q = pdfSearchIn.value.trim();
    if (!q || typeof currentPdfDoc === 'undefined' || !currentPdfDoc) {
      pdfMatches = [];
      pdfMatchIdx = -1;
      pdfSearchCnt.textContent = '0 / 0';
      clearPdfSearchHighlights();
      return;
    }
    pdfSearchCnt.textContent = '...';
    const index = await getPdfSearchIndex(currentPdfDoc);
    const needle = pdfCaseSensitive ? q : q.toLowerCase();
    const results = [];

    for (const pg of index) {
      const hay = pdfCaseSensitive ? pg.text : pg.text.toLowerCase();
      let pos = 0;
      while ((pos = hay.indexOf(needle, pos)) !== -1) {
        const mEnd = pos + needle.length;
        const rects = [];
        for (const ch of pg.chunks) {
          if (ch.end <= pos) continue;
          if (ch.start >= mEnd) break;
          const ovStart = Math.max(pos, ch.start) - ch.start;
          const ovEnd = Math.min(mEnd, ch.end) - ch.start;
          const frac0 = ch.len > 0 ? ovStart / ch.len : 0;
          const frac1 = ch.len > 0 ? ovEnd / ch.len : 1;
          const rx = ch.x + ch.w * frac0;
          const rw = Math.max(4, ch.w * (frac1 - frac0));
          rects.push({
            l: ((rx / pg.vpW) * 100).toFixed(3),
            t: ((ch.y / pg.vpH) * 100).toFixed(3),
            w: ((rw / pg.vpW) * 100).toFixed(3),
            h: ((ch.h / pg.vpH) * 100).toFixed(3)
          });
        }
        if (rects.length) results.push({ page: pg.page, rects });
        pos += Math.max(1, needle.length);
      }
    }

    pdfMatches = results;
    if (pdfMatches.length) jumpToPdfMatch(0);
    else {
      pdfMatchIdx = -1;
      pdfSearchCnt.textContent = '0 / 0';
      clearPdfSearchHighlights();
    }
  }

  function togglePdfSearch(forceOpen = null) {
    const open = forceOpen === null ? !pdfSearchBar.classList.contains('open') : forceOpen;
    pdfSearchBar.classList.toggle('open', open);
    pdfSearchBtn.classList.toggle('p28-pill-active', open);
    if (open) {
      pdfSearchIn.focus();
      pdfSearchIn.select();
      if (pdfSearchIn.value.trim()) runPdfSearch();
    } else {
      clearPdfSearchHighlights();
    }
  }

  pdfSearchBtn.onclick = () => togglePdfSearch();
  document.getElementById('p28PdfSearchCloseBtn').onclick = () => togglePdfSearch(false);
  document.getElementById('p28PdfNextBtn').onclick = () => jumpToPdfMatch(pdfMatchIdx + 1);
  document.getElementById('p28PdfPrevBtn').onclick = () => jumpToPdfMatch(pdfMatchIdx - 1);
  pdfCaseBtn.onclick = () => {
    pdfCaseSensitive = !pdfCaseSensitive;
    pdfCaseBtn.classList.toggle('active', pdfCaseSensitive);
    runPdfSearch();
  };
  pdfSearchIn.addEventListener('input', () => {
    clearTimeout(pdfSearchTimer);
    pdfSearchTimer = setTimeout(runPdfSearch, 180);
  });
  pdfSearchIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      jumpToPdfMatch(pdfMatchIdx + (e.shiftKey ? -1 : 1));
    } else if (e.key === 'Escape') {
      togglePdfSearch(false);
    }
  });

  // =========================================================================
  // FEATURE 4: ONE-TAP GITHUB SYNC MODAL (Home Topbar + Settings -> Workflow)
  // =========================================================================
  const gitModal = document.createElement('div');
  gitModal.id = 'p28GitModal';
  gitModal.innerHTML = `
    <div class="p28-git-card">
      <div class="p28-git-head">
        <h3>
          <svg class="ic" viewBox="0 0 24 24"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/></svg>
          One-Tap GitHub Sync
        </h3>
        <button id="p28GitCloseBtn" type="button" class="ghost-btn" style="height:28px;padding:0 9px;">&#10005;</button>
      </div>
      <div class="p28-git-body">
        <div class="p28-git-pill-row">
          <span id="p28GitRepoBadge" class="p28-git-badge">Checking repo...</span>
          <span id="p28GitBranchBadge" class="p28-git-badge">main</span>
          <span id="p28GitCommitMeta" style="color:var(--muted);font-size:11.2px;"></span>
        </div>
        <div>
          <div style="font-size:11.2px;font-weight:600;color:var(--muted);margin-bottom:5px;" id="p28GitFilesHdr">Local Changes</div>
          <div id="p28GitFilesList" class="p28-git-files">Loading status...</div>
        </div>
        <div>
          <label for="p28GitMsgIn" style="display:block;font-size:11.2px;font-weight:600;color:var(--muted);margin-bottom:4px;">Commit Message (optional)</label>
          <input id="p28GitMsgIn" style="width:100%;height:32px;font-size:12.2px;" placeholder="Leave blank for auto timestamp (e.g. Studio sync)" />
        </div>
        <div id="p28GitStatusMsg" style="font-size:11.8px;color:var(--muted);min-height:18px;"></div>
      </div>
      <div class="p28-git-foot">
        <button id="p28GitPullBtn" type="button" class="ghost-btn" style="height:32px;">Pull Updates</button>
        <div style="display:flex;gap:8px;">
          <button id="p28GitBothBtn" type="button" class="ghost-btn" style="height:32px;">Full Sync</button>
          <button id="p28GitPushBtn" type="button" class="primary" style="height:32px;padding:0 15px;">Save &amp; Push</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(gitModal);

  const gitRepoBadge = document.getElementById('p28GitRepoBadge');
  const gitBranchBadge = document.getElementById('p28GitBranchBadge');
  const gitCommitMeta = document.getElementById('p28GitCommitMeta');
  const gitFilesHdr = document.getElementById('p28GitFilesHdr');
  const gitFilesList = document.getElementById('p28GitFilesList');
  const gitMsgIn = document.getElementById('p28GitMsgIn');
  const gitStatusMsg = document.getElementById('p28GitStatusMsg');
  const gitPullBtn = document.getElementById('p28GitPullBtn');
  const gitBothBtn = document.getElementById('p28GitBothBtn');
  const gitPushBtn = document.getElementById('p28GitPushBtn');

  async function refreshGitStatus() {
    gitFilesList.textContent = 'Checking local Git status...';
    gitStatusMsg.style.color = 'var(--muted)';
    gitStatusMsg.textContent = '';
    try {
      const r = await fetch('/api/git/status');
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Could not check Git status');
      if (!d.isRepo) {
        gitRepoBadge.textContent = 'Not linked';
        gitBranchBadge.textContent = '–';
        gitFilesList.textContent = d.message || 'No .git repository found.';
        return;
      }
      gitRepoBadge.textContent = d.repoLabel || 'GitHub';
      gitBranchBadge.textContent = d.branch || 'main';
      gitCommitMeta.textContent = d.lastCommit
        ? `Last: ${d.lastCommit.hash} (${d.lastCommit.relTime})`
        : '';
      gitFilesHdr.textContent = d.dirtyCount
        ? `Local Changes (${d.dirtyCount} file${d.dirtyCount === 1 ? '' : 's'})`
        : 'Working Tree Clean';

      if (!d.changedFiles || !d.changedFiles.length) {
        gitFilesList.innerHTML = '<span style="color:var(--success);">&#10003; No uncommitted studio code changes.</span>';
      } else {
        gitFilesList.innerHTML = d.changedFiles
          .slice(0, 40)
          .map(f => `<div><b style="color:var(--accent-hover);">${esc(f.status)}</b> ${esc(f.file)}</div>`)
          .join('') + (d.changedFiles.length > 40 ? `<div>...and ${d.changedFiles.length - 40} more</div>` : '');
      }
    } catch (err) {
      gitFilesList.textContent = err.message;
    }
  }

  async function runGitAction(action) {
    [gitPullBtn, gitBothBtn, gitPushBtn].forEach(b => { b.disabled = true; });
    gitStatusMsg.style.color = 'var(--muted)';
    gitStatusMsg.textContent = action === 'pull' ? 'Pulling updates from GitHub...' : 'Syncing with GitHub...';
    try {
      const r = await fetch('/api/git/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, message: gitMsgIn.value.trim() })
      });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Sync failed');
      gitStatusMsg.style.color = 'var(--success)';
      gitStatusMsg.textContent = d.summary || 'GitHub sync complete!';
      gitMsgIn.value = '';
      if (typeof setStatus === 'function') setStatus('GitHub synced', 'ok');
      await refreshGitStatus();
      if (d.pulledChanges) {
        gitStatusMsg.textContent += ' (Reload page or restart Termux if server files updated.)';
      }
    } catch (err) {
      gitStatusMsg.style.color = 'var(--danger)';
      gitStatusMsg.textContent = err.message;
    } finally {
      [gitPullBtn, gitBothBtn, gitPushBtn].forEach(b => { b.disabled = false; });
    }
  }

  function openGitSyncModal() {
    gitModal.classList.add('open');
    refreshGitStatus();
  }
  window.openGitSyncModal = openGitSyncModal;

  document.getElementById('p28GitCloseBtn').onclick = () => gitModal.classList.remove('open');
  gitModal.onclick = (e) => { if (e.target === gitModal) gitModal.classList.remove('open'); };
  gitPullBtn.onclick = () => runGitAction('pull');
  gitBothBtn.onclick = () => runGitAction('sync');
  gitPushBtn.onclick = () => runGitAction('push');

  // Mount GitHub Sync buttons in Home Topbar + General Settings -> Workflow
  function mountGitSyncEntryPoints() {
    const homeThemeBtn = document.getElementById('homeThemeBtn');
    if (homeThemeBtn && homeThemeBtn.parentNode && !document.getElementById('homeGitSyncBtn')) {
      const hb = document.createElement('button');
      hb.id = 'homeGitSyncBtn';
      hb.className = 'icon-btn';
      hb.title = 'One-Tap GitHub Sync (Push / Pull)';
      hb.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/></svg>';
      hb.onclick = openGitSyncModal;
      homeThemeBtn.parentNode.insertBefore(hb, homeThemeBtn);
    }

    const wfPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="workflow"]');
    if (wfPane && !document.getElementById('gsetGitSyncBtn')) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'border-top:1px solid var(--border);margin-top:8px;padding-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
      wrap.innerHTML = `
        <div class="gset-label"><b>GitHub Code Sync</b><span>Back up or pull your LaTeX Studio app updates in one tap</span></div>
        <button id="gsetGitSyncBtn" type="button" class="ghost-btn" style="height:30px;font-size:11.8px;">Open GitHub Sync</button>
      `;
      wfPane.appendChild(wrap);
      document.getElementById('gsetGitSyncBtn').onclick = () => {
        document.getElementById('genSettingsModal')?.classList.remove('open');
        openGitSyncModal();
      };
    }
  }

  // =========================================================================
  // HOOKS: CodeMirror, openFile, loadFiles, setDirtyIndicator, drawPdfPages
  // =========================================================================
  function wireHooks() {
    mountGitSyncEntryPoints();

    if (typeof cm !== 'undefined' && cm) {
      cm.on('changes', (_inst, changes) => {
        // Ignore our own live drag edits until pointerup triggers rescan
        if (isDraggingColor && changes.every(c => c.origin === '+p28color')) return;
        scheduleColorScan(150);
      });
      scheduleColorScan(220);
    }

    const origOpenFile28 = window.openFile;
    if (typeof origOpenFile28 === 'function' && !origOpenFile28.__p28Wrapped) {
      const wrappedOpen = async function(name) {
        const res = await origOpenFile28.apply(this, arguments);
        if (res !== false) {
          addOrActivateTab(name);
          scheduleColorScan(70);
        }
        return res;
      };
      wrappedOpen.__p28Wrapped = true;
      window.openFile = wrappedOpen;
    }

    const origLoadFiles28 = window.loadFiles;
    if (typeof origLoadFiles28 === 'function' && !origLoadFiles28.__p28Wrapped) {
      const wrappedLoad = async function() {
        const r = await origLoadFiles28.apply(this, arguments);
        pruneDeletedTabs();
        return r;
      };
      wrappedLoad.__p28Wrapped = true;
      window.loadFiles = wrappedLoad;
    }

    const origDirty28 = window.setDirtyIndicator;
    if (typeof origDirty28 === 'function' && !origDirty28.__p28Wrapped) {
      const wrappedDirty = function(dirty) {
        const r = origDirty28.apply(this, arguments);
        const actTab = tabStrip.querySelector('.p28-tab.active');
        if (actTab) actTab.classList.toggle('dirty', Boolean(dirty));
        return r;
      };
      wrappedDirty.__p28Wrapped = true;
      window.setDirtyIndicator = wrappedDirty;
    }

    const origDrawPdf28 = window.drawPdfPages;
    if (typeof origDrawPdf28 === 'function' && !origDrawPdf28.__p28Wrapped) {
      const wrappedDraw = async function() {
        const r = await origDrawPdf28.apply(this, arguments);
        if (rulerOn) renderMarginGuides();
        if (pdfSearchBar.classList.contains('open') && pdfSearchIn.value.trim()) {
          runPdfSearch();
        }
        return r;
      };
      wrappedDraw.__p28Wrapped = true;
      window.drawPdfPages = wrappedDraw;
    }

    // Seed current open file into tab strip if already loaded
    if (typeof currentFile !== 'undefined' && currentFile) {
      addOrActivateTab(currentFile);
    }
  }

  // Global keyboard shortcuts (Ctrl+Shift+F -> PDF Search, Escape closes overlays)
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
      if (typeof currentPdfDoc !== 'undefined' && currentPdfDoc) {
        e.preventDefault();
        togglePdfSearch(true);
      }
    } else if (e.key === 'Escape') {
      if (colorPop.classList.contains('open')) closeColorPicker();
      if (gitModal.classList.contains('open')) gitModal.classList.remove('open');
      if (pdfSearchBar.classList.contains('open')) togglePdfSearch(false);
    }
  }, true);

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(() => setTimeout(wireHooks, 90), 90);
  } else {
    setTimeout(wireHooks, 380);
  }
})();
