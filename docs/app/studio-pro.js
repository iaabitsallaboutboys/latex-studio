(() => {
  const STORAGE_KEY = 'latex_studio_settings_v1';
  const ACCENTS = {
    indigo:  { main: '#6366f1', hover: '#7579ff', dark: '#4338ca', light: '#c7d2fe', rgb: '99, 102, 241',  soft: 'rgba(99, 102, 241, 0.18)',  glow: 'rgba(99, 102, 241, 0.32)' },
    prism:   { main: '#10b981', hover: '#34d399', dark: '#047857', light: '#a7f3d0', rgb: '16, 185, 129',  soft: 'rgba(16, 185, 129, 0.18)',  glow: 'rgba(16, 185, 129, 0.32)' },
    violet:  { main: '#8b5cf6', hover: '#a78bfa', dark: '#6d28d9', light: '#ddd6fe', rgb: '139, 92, 246',  soft: 'rgba(139, 92, 246, 0.18)',  glow: 'rgba(139, 92, 246, 0.32)' },
    sky:     { main: '#0ea5e9', hover: '#38bdf8', dark: '#0369a1', light: '#bae6fd', rgb: '14, 165, 233',  soft: 'rgba(14, 165, 233, 0.18)',  glow: 'rgba(14, 165, 233, 0.32)' },
    rose:    { main: '#f43f5e', hover: '#fb7185', dark: '#be123c', light: '#fecdd3', rgb: '244, 63, 94',   soft: 'rgba(244, 63, 94, 0.18)',   glow: 'rgba(244, 63, 94, 0.32)' },
    amber:   { main: '#f59e0b', hover: '#fbbf24', dark: '#b45309', light: '#fde68a', rgb: '245, 158, 11',  soft: 'rgba(245, 158, 11, 0.18)',  glow: 'rgba(245, 158, 11, 0.32)' }
  };
  const FONTS = {
    jetbrains: '"JetBrains Mono", "Fira Code", Menlo, Consolas, monospace',
    fira: '"Fira Code", Menlo, Consolas, monospace',
    dejavu: '"DejaVu Sans Mono", Consolas, monospace',
    system: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
  };
  const DEFAULTS = {
    fontSize: 12,
    lineHeight: 1.55,
    fontFamily: 'jetbrains',
    tabSize: 2,
    lineWrapping: true,
    lineNumbers: true,
    activeLine: true,
    autoPairs: true,
    accent: 'indigo',
    compactUi: false,
    pdfGrid: true,
    autoSaveSec: 0,
    saveCompiles: false,
    homeView: 'gallery',
    homeSort: 'opened'
  };

  function loadSettings() {
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') };
    } catch {
      return { ...DEFAULTS };
    }
  }
  let settings = loadSettings();
  function saveSettings() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }

  const style = document.createElement('style');
  style.textContent = `
    .brand-wrap {
      cursor: pointer;
      padding: 4px 8px 4px 4px;
      border-radius: 8px;
      transition: background 0.15s;
    }
    .brand-wrap:hover { background: var(--panel-2); }

    #editorPane .CodeMirror {
      flex: 1 1 0% !important;
      min-height: 0 !important;
      height: 0 !important;
      font-size: var(--editor-font-size, 12px) !important;
      line-height: var(--editor-line-height, 1.55) !important;
      font-family: var(--editor-font-family, "JetBrains Mono", monospace) !important;
    }
    .cm-active-line-bg { background: rgba(255, 255, 255, 0.04) !important; }
    [data-theme="light"] .cm-active-line-bg { background: rgba(15, 23, 42, 0.045) !important; }

    /* Keep Find/Replace cleanly below the Editor Action Bar */
    .fr-bar { top: 44px !important; }

    body.compact-ui header { height: 42px; padding: 0 8px; gap: 6px; }
    body.compact-ui header button, body.compact-ui #toggleSnippetsBtn { height: 26px; font-size: 12px; }
    body.compact-ui .seg-group select, body.compact-ui .seg-group button { height: 24px; }
    body.pdf-solid-bg .pdf-pane { background-image: none !important; }

    /* Rich Editor Action Bar */
    .ed-bar {
      height: 36px;
      background: var(--panel);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 0 8px;
      flex-shrink: 0;
      overflow-x: auto;
      scrollbar-width: none;
      user-select: none;
    }
    .ed-bar::-webkit-scrollbar { display: none; }
    .ed-file-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 500;
      color: var(--text);
      padding: 0 8px;
      height: 24px;
      border-radius: 6px;
      background: var(--panel-2);
      border: 1px solid var(--border);
      max-width: 150px;
      flex-shrink: 0;
    }
    .ed-file-pill span.name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ed-dirty-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--success);
      flex-shrink: 0;
      transition: background 0.15s;
    }
    .ed-dirty-dot.dirty { background: var(--warn); box-shadow: 0 0 6px var(--warn); }

    .ed-btn {
      height: 25px;
      min-width: 26px;
      padding: 0 7px;
      border-radius: 6px;
      background: transparent;
      border: 1px solid transparent;
      color: var(--muted);
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      flex-shrink: 0;
    }
    .ed-btn:hover { background: var(--panel-2); color: var(--text); border-color: var(--border); }
    .ed-btn.save-btn {
      border-color: var(--border);
      background: var(--panel-2);
      color: var(--text);
      padding: 0 9px;
    }
    .ed-btn.save-btn.dirty {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: #fff;
    }
    [data-theme="light"] .ed-btn.save-btn.dirty { color: var(--accent); }
    .ed-btn.mono { font-family: monospace; font-size: 11.5px; }
    .ed-sep { width: 1px; height: 16px; background: var(--border); margin: 0 3px; flex-shrink: 0; }

    /* Document Outline Popover */
    .outline-pop {
      position: absolute;
      top: 40px;
      right: 10px;
      z-index: 36;
      width: 270px;
      max-height: 310px;
      overflow-y: auto;
      background: var(--panel);
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.55);
      padding: 6px;
      display: none;
      flex-direction: column;
      gap: 2px;
    }
    .outline-pop.open { display: flex; }
    .outline-head {
      padding: 4px 8px 6px;
      font-size: 10.5px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--faint);
      border-bottom: 1px solid var(--border);
      margin-bottom: 4px;
    }
    .outline-item {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 6px 8px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12px;
      color: var(--text);
    }
    .outline-item:hover { background: var(--accent-soft); }
    .outline-tag {
      font-size: 9.5px;
      font-family: monospace;
      padding: 1px 5px;
      border-radius: 4px;
      background: var(--panel-2);
      color: var(--muted);
      flex-shrink: 0;
    }
    .outline-title { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .outline-ln { font-size: 10.5px; color: var(--faint); font-family: monospace; }

    /* Bottom Editor Status Bar */
    .ed-status {
      height: 26px;
      background: var(--panel);
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 10px;
      font-size: 11px;
      color: var(--muted);
      flex-shrink: 0;
      user-select: none;
    }
    .ed-stat-btn {
      background: transparent;
      border: none;
      color: var(--muted);
      font-size: 11px;
      height: 20px;
      padding: 0 5px;
      border-radius: 4px;
      cursor: pointer;
    }
    .ed-stat-btn:hover { background: var(--panel-2); color: var(--text); }
    .ed-font-ctrl { display: inline-flex; align-items: center; gap: 2px; }

    /* TRUE FULL-SCREEN HOME DASHBOARD (Covers Editor Top Bar!) */
    .home-overlay {
      position: fixed;
      inset: 0;
      z-index: 52;
      background: var(--bg);
      display: none;
      flex-direction: column;
      overflow: hidden;
    }
    .home-overlay.open { display: flex; }
    .home-topbar {
      height: 54px;
      padding: 0 22px;
      background: var(--panel);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 12px;
      flex-shrink: 0;
    }
    .home-brand { display: inline-flex; align-items: center; gap: 9px; font-weight: 650; font-size: 15px; color: var(--text); }
    .home-subbar {
      padding: 16px 22px 14px;
      border-bottom: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.01);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }
    .home-title-col { display: flex; flex-direction: column; gap: 2px; margin-right: 12px; }
    .home-title-col h2 { font-size: 18px; font-weight: 650; letter-spacing: -0.02em; color: var(--text); }
    .home-title-col span { font-size: 12px; color: var(--muted); }
    .home-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; flex: 1; justify-content: flex-end; }
    .home-search { width: 220px; max-width: 100%; height: 32px; background: var(--panel); padding: 0 10px; font-size: 12.5px; }
    .view-toggle {
      display: inline-flex;
      background: var(--panel-2);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 2px;
      gap: 2px;
    }
    .view-toggle button { height: 26px; padding: 0 9px; border: none; background: transparent; color: var(--muted); border-radius: 6px; font-size: 12px; }
    .view-toggle button.active { background: var(--accent-soft); color: var(--text); }

    .home-body { flex: 1; overflow-y: auto; padding: 20px 22px 44px; }
    .proj-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(255px, 1fr)); gap: 16px; }
    .proj-list { display: flex; flex-direction: column; gap: 10px; max-width: 1040px; margin: 0 auto; }

    .proj-card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      transition: transform 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
    }
    .proj-card:hover { transform: translateY(-2px); border-color: var(--accent); box-shadow: 0 12px 30px rgba(0, 0, 0, 0.28); }
    .proj-card.current { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
    .proj-thumb {
      height: 152px;
      background: #090b10;
      border-bottom: 1px solid var(--border);
      position: relative;
      z-index: 1;
      isolation: isolate;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    [data-theme="light"] .proj-thumb { background: #e8edf5; }
    .proj-thumb canvas,
    .proj-thumb img.proj-thumb-img {
      width: auto;
      height: auto;
      max-width: 92%;
      max-height: 92%;
      object-fit: contain;
      background: #fff;
      border-radius: 3px;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
      position: relative;
      z-index: 1;
      opacity: 0;
      transition: opacity 0.24s ease;
    }
    .proj-thumb canvas.loaded,
    .proj-thumb img.proj-thumb-img.loaded {
      opacity: 1;
    }

    @keyframes lsThumbSheen {
      0%   { transform: translate3d(-120%, 0, 0); }
      100% { transform: translate3d(120%, 0, 0); }
    }
    @keyframes lsThumbBarPulse {
      0%, 100% { opacity: 0.72; }
      50%      { opacity: 1; }
    }
    .proj-thumb-skeleton {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1;
      background: radial-gradient(circle at 50% 45%, rgba(var(--accent-rgb), 0.14), transparent 70%);
    }
    [data-theme="light"] .proj-thumb-skeleton {
      background: radial-gradient(circle at 50% 45%, rgba(var(--accent-rgb), 0.09), transparent 72%);
    }
    .proj-skel-sheet {
      position: relative;
      overflow: hidden;
      width: 92px;
      height: 120px;
      border-radius: 5px;
      padding: 13px 11px;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 7px;
      background: rgba(19, 24, 38, 0.92);
      box-shadow: 0 5px 18px rgba(var(--accent-rgb), 0.18), 0 0 0 1px rgba(var(--accent-rgb), 0.24);
    }
    .proj-skel-sheet::after {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(105deg, transparent 22%, rgba(var(--accent-rgb), 0.22) 50%, transparent 78%);
      transform: translate3d(-120%, 0, 0);
      will-change: transform;
      animation: lsThumbSheen 1.55s cubic-bezier(0.22, 1, 0.36, 1) infinite;
      pointer-events: none;
    }
    [data-theme="light"] .proj-skel-sheet {
      background: #f8fafc;
      box-shadow: 0 5px 18px rgba(var(--accent-rgb), 0.12), 0 0 0 1px rgba(15, 23, 42, 0.07);
    }
    [data-theme="light"] .proj-skel-sheet::after {
      background: linear-gradient(105deg, transparent 22%, rgba(224, 231, 255, 0.9) 50%, transparent 78%);
    }
    .proj-skel-bar {
      height: 5px;
      border-radius: 3px;
      background: rgba(148, 163, 184, 0.24);
      animation: lsThumbBarPulse 1.8s ease-in-out infinite;
    }
    [data-theme="light"] .proj-skel-bar {
      background: rgba(100, 116, 139, 0.18);
    }
    .proj-skel-bar.title { height: 7px; width: 72%; margin-bottom: 4px; background: rgba(var(--accent-rgb), 0.34); }
    .proj-skel-bar.short { width: 58%; }
    .proj-skel-bar.med { width: 84%; }
    .proj-skel-bar.full { width: 100%; }
    .proj-thumb-skeleton.compact .proj-skel-sheet {
      width: 34px;
      height: 44px;
      padding: 6px 5px;
      gap: 3px;
      border-radius: 3px;
    }
    .proj-thumb-skeleton.compact .proj-skel-bar { height: 3px; }
    .proj-thumb-skeleton.compact .proj-skel-bar.title { height: 4px; margin-bottom: 1px; }

    .proj-empty-paper {
      width: 100%;
      height: 100%;
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      box-sizing: border-box;
      background: linear-gradient(180deg, rgba(15, 19, 30, 0.55) 0%, rgba(9, 11, 16, 0.85) 100%);
    }
    [data-theme="light"] .proj-empty-paper {
      background: linear-gradient(180deg, #edf1f8 0%, #e4eaf4 100%);
    }
    .proj-paper-sheet {
      position: relative;
      width: 102px;
      height: 126px;
      border-radius: 5px;
      border: 1px solid rgba(255, 255, 255, 0.11);
      background: linear-gradient(160deg, #181e2f 0%, #121725 100%);
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.34);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 7px;
      padding: 10px 8px;
      text-align: center;
      box-sizing: border-box;
      overflow: hidden;
    }
    .proj-paper-sheet::after {
      content: "";
      position: absolute;
      top: 0;
      right: 0;
      width: 16px;
      height: 16px;
      background: linear-gradient(225deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.11) 50%, transparent 51%);
      pointer-events: none;
    }
    [data-theme="light"] .proj-paper-sheet {
      background: linear-gradient(160deg, #ffffff 0%, #f8fafc 100%);
      border-color: rgba(15, 23, 42, 0.1);
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1);
    }
    [data-theme="light"] .proj-paper-sheet::after {
      background: linear-gradient(225deg, rgba(15, 23, 42, 0.08) 0%, rgba(15, 23, 42, 0.08) 50%, transparent 51%);
    }
    .home-refresh-btn {
      width: 30px;
      height: 30px;
      padding: 0;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--panel-2);
      color: var(--muted);
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .home-refresh-btn:hover {
      background: var(--panel-3);
      color: var(--text);
      border-color: var(--border-strong);
    }
    @keyframes lsHomeRefreshSpin {
      from { transform: rotate(0deg); }
      to   { transform: rotate(360deg); }
    }
    .home-refresh-btn.spinning svg {
      animation: lsHomeRefreshSpin 0.56s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @media (max-width: 420px) {
      .home-brand .brand-by { display: none; }
    }
    .proj-paper-sheet.is-beamer {
      width: 136px;
      height: 92px;
      padding: 10px 11px;
      align-items: flex-start;
      justify-content: flex-start;
      text-align: left;
      gap: 4px;
    }
    .proj-paper-sheet.is-tex-card {
      width: 106px;
      height: 128px;
      padding: 10px 9px;
      align-items: flex-start;
      justify-content: flex-start;
      text-align: left;
      gap: 5px;
    }
    .proj-paper-cls {
      font-size: 7.5px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      padding: 1px 5px;
      border-radius: 99px;
      background: rgba(var(--accent-rgb), 0.16);
      color: var(--accent-light);
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    [data-theme="light"] .proj-paper-cls {
      background: rgba(var(--accent-rgb), 0.12);
      color: var(--accent-dark);
    }
    .proj-paper-title {
      font-size: 8.8px;
      font-weight: 700;
      line-height: 1.24;
      color: var(--text);
      width: 100%;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .proj-paper-snippet {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 6.7px;
      line-height: 1.32;
      color: var(--muted);
      opacity: 0.85;
      width: 100%;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      word-break: break-word;
    }
    .proj-paper-sheet.is-beamer .proj-paper-snippet {
      -webkit-line-clamp: 2;
    }
    .proj-empty-paper.compact .proj-paper-cls,
    .proj-empty-paper.compact .proj-paper-title,
    .proj-empty-paper.compact .proj-paper-snippet {
      display: none;
    }
    .proj-paper-icon {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: rgba(var(--accent-rgb), 0.14);
      color: var(--accent-light);
      border: 1px solid rgba(var(--accent-rgb), 0.24);
    }
    [data-theme="light"] .proj-paper-icon {
      background: rgba(var(--accent-rgb), 0.08);
      color: var(--accent);
      border-color: rgba(var(--accent-rgb), 0.18);
    }
    .proj-paper-icon svg { width: 16px; height: 16px; stroke: currentColor; fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .proj-paper-label {
      font-size: 9.2px;
      line-height: 1.28;
      color: var(--muted, #94a3b8);
      font-weight: 500;
      letter-spacing: 0.01em;
    }
    .proj-empty-paper.compact { padding: 4px; }
    .proj-empty-paper.compact .proj-paper-sheet {
      width: 36px;
      height: 44px;
      border-radius: 3px;
      padding: 4px;
      gap: 0;
      align-items: center;
      justify-content: center;
    }
    .proj-empty-paper.compact .proj-paper-sheet::after { width: 8px; height: 8px; }
    .proj-empty-paper.compact .proj-paper-icon {
      width: 20px;
      height: 20px;
      border-radius: 5px;
      border: none;
      background: transparent;
    }
    .proj-empty-paper.compact .proj-paper-icon svg { width: 14px; height: 14px; }
    .proj-empty-paper.compact .proj-paper-label { display: none; }
    @media (prefers-reduced-motion: reduce) {
      .proj-skel-sheet { animation: none; }
      .home-refresh-btn.spinning svg { animation: none; }
    }
    .proj-badge {
      position: absolute; top: 8px; right: 8px; z-index: 10; pointer-events: none;
      font-size: 10px; font-weight: 600;
      padding: 2px 7px; border-radius: 99px; background: rgba(15, 18, 28, 0.78);
      backdrop-filter: blur(8px); color: #e2e8f0; border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
    }
    .proj-card-info { padding: 11px 12px; display: flex; flex-direction: column; gap: 6px; }
    .proj-name-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .proj-name { font-size: 13.5px; font-weight: 600; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .proj-sub { font-size: 11.5px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .proj-meta-row { display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: var(--faint); margin-top: 2px; }
    .proj-actions { display: inline-flex; gap: 4px; }
    .proj-actions button {
      width: 26px; height: 26px; padding: 0; border-radius: 6px;
      background: var(--panel-2); border: 1px solid var(--border); color: var(--muted);
    }
    .proj-actions button:hover { color: var(--text); border-color: var(--border-strong); }
    .proj-actions button.del:hover { color: var(--danger); border-color: var(--danger); }

    .proj-row {
      background: var(--panel); border: 1px solid var(--border); border-radius: 10px;
      padding: 10px 12px; display: flex; align-items: center; gap: 14px; cursor: pointer;
      transition: border-color 0.14s, background 0.14s;
    }
    .proj-row:hover { border-color: var(--accent); background: var(--panel-2); }
    .proj-row.current { border-color: var(--accent); }
    .proj-row-thumb {
      width: 82px; height: 54px; border-radius: 6px; background: #090b10;
      border: 1px solid var(--border); overflow: hidden; flex-shrink: 0;
      position: relative; z-index: 1; isolation: isolate;
      display: flex; align-items: center; justify-content: center;
    }
    [data-theme="light"] .proj-row-thumb { background: #e8edf5; }
    .proj-row-thumb canvas,
    .proj-row-thumb img.proj-thumb-img {
      max-width: 94%; max-height: 94%; background: #fff; border-radius: 2px;
      position: relative; z-index: 1; opacity: 0; transition: opacity 0.24s ease;
    }
    .proj-row-thumb canvas.loaded,
    .proj-row-thumb img.proj-thumb-img.loaded { opacity: 1; }
    .proj-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    .proj-row-top { display: flex; align-items: center; gap: 8px; }
    .proj-pill { font-size: 10.5px; padding: 1px 7px; border-radius: 99px; background: var(--accent-soft); color: var(--text); font-weight: 500; }
    .proj-row-meta { font-size: 11.5px; color: var(--muted); white-space: nowrap; }

    /* General Settings Modal (above Home overlay) */
    #genSettingsModal { z-index: 68 !important; }
    .gset-ver-badge {
      display: inline-flex;
      align-items: center;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.02em;
      padding: 2px 8px;
      border-radius: 999px;
      margin-left: 7px;
      vertical-align: middle;
      background: rgba(var(--accent-rgb), 0.24);
      color: #eef2ff;
      border: 1px solid rgba(var(--accent-rgb), 0.44);
    }
    [data-theme="light"] .gset-ver-badge {
      background: rgba(var(--accent-rgb), 0.13);
      color: var(--accent-dark);
      border: 1px solid rgba(var(--accent-rgb), 0.3);
    }
    .gset-modal {
      width: 560px !important;
      max-width: calc(100vw - max(20px, var(--ls-safe-left, 0px)) - max(20px, var(--ls-safe-right, 0px))) !important;
      max-height: calc(100dvh - max(24px, var(--ls-safe-top, 0px)) - max(24px, var(--ls-safe-bottom, 0px))) !important;
      padding: 0 !important;
      gap: 0 !important;
      overflow: hidden !important;
      display: flex !important;
      flex-direction: column !important;
    }
    .gset-head {
      flex-shrink: 0;
      padding: 14px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .gset-tabs {
      flex-shrink: 0;
      display: flex;
      flex-wrap: nowrap;
      gap: 6px;
      padding: 8px 14px;
      border-bottom: 1px solid var(--border);
      background: rgba(255,255,255,0.015);
      overflow: visible;
    }
    [data-theme="light"] .gset-tabs { background: rgba(15, 23, 42, 0.02); }
    .gset-tab {
      flex: 1 1 0;
      min-width: 0;
      height: 32px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--muted);
      font-size: 12.5px;
      font-weight: 600;
      justify-content: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .gset-tab.active { background: var(--accent-soft); border-color: var(--accent); color: var(--text); }
    [data-theme="light"] .gset-tab.active { color: var(--accent-dark); }
    .gset-body {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
      padding: 14px 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .gset-pane { display: none; flex-direction: column; gap: 14px; }
    .gset-pane.active { display: flex; }
    .gset-item { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding-bottom: 12px; border-bottom: 1px solid var(--border); }
    .gset-item:last-child { border-bottom: none; padding-bottom: 0; }
    .gset-label { display: flex; flex-direction: column; gap: 2px; }
    .gset-label b { font-size: 13px; font-weight: 550; color: var(--text); }
    .gset-label span { font-size: 11.5px; color: var(--muted); }
    .gset-ctrl { display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .gset-ctrl input[type="range"] { width: 130px; padding: 0; height: auto; accent-color: var(--accent); background: transparent; border: none; }
    .gset-ctrl input[type="checkbox"] { width: 16px; height: 16px; accent-color: var(--accent); cursor: pointer; }
    .gset-val { min-width: 40px; text-align: right; font-size: 12px; font-family: monospace; color: var(--text); }
    .swatch-row { display: inline-flex; gap: 7px; }
    .swatch { width: 22px; height: 22px; border-radius: 50%; border: 2px solid transparent; padding: 0; cursor: pointer; }
    .swatch.active { border-color: #fff; box-shadow: 0 0 0 2px var(--accent); }
    [data-theme="light"] .swatch.active { border-color: #0f172a; }
    .gset-foot {
      flex-shrink: 0;
      padding: 12px 18px;
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    @media (max-width: 520px) {
      .gset-tabs {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px;
        padding: 8px 12px;
      }
      .gset-tab {
        width: 100%;
        height: 34px;
        padding: 0 8px;
        font-size: 12.2px;
        border-radius: 9px;
      }
      .gset-head { padding: 12px 14px; }
      .gset-body { padding: 12px 14px; }
      .gset-foot { padding: 10px 14px; }
      #gsetApiKey,
      #gsetAiModelSelect,
      #gsetAiModel {
        width: 100% !important;
        max-width: 100% !important;
      }
    }
    @media (max-height: 500px) {
      .gset-modal {
        max-height: calc(100dvh - max(12px, var(--ls-safe-top, 0px)) - max(12px, var(--ls-safe-bottom, 0px))) !important;
      }
      .gset-head { padding: 8px 14px; }
      .gset-tabs {
        display: flex;
        flex-wrap: nowrap;
        padding: 6px 12px;
        gap: 5px;
      }
      .gset-tab {
        height: 28px;
        font-size: 11.8px;
      }
      .gset-body { padding: 10px 14px; gap: 10px; }
      .gset-foot { padding: 8px 14px; }
    }
  `;
  document.head.appendChild(style);

  if (!document.querySelector('link[rel="icon"]')) {
    const fav = document.createElement('link');
    fav.rel = 'icon';
    fav.type = 'image/svg+xml';
    fav.href = './favicon.svg?v=1.1.5';
    document.head.appendChild(fav);
  }

  // =========================================================================
  // 1. RICH EDITOR ACTION BAR & BOTTOM STATUS BAR
  // =========================================================================
  const editorPane = document.getElementById('editorPane');
  const edBar = document.createElement('div');
  edBar.id = 'edActionBar';
  edBar.className = 'ed-bar';
  edBar.innerHTML = `
    <div class="ed-file-pill" title="Active file">
      <span id="edDirtyDot" class="ed-dirty-dot"></span>
      <span id="edFileName" class="name">main.tex</span>
    </div>
    <button id="edSaveBtn" class="ed-btn save-btn" title="Save file (Ctrl+S)">
      <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
      <span>Save</span>
    </button>
    <span class="ed-sep"></span>
    <button id="edUndoBtn" class="ed-btn" title="Undo (Ctrl+Z)">
      <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>
    </button>
    <button id="edRedoBtn" class="ed-btn" title="Redo (Ctrl+Y)">
      <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/></svg>
    </button>
    <span class="ed-sep"></span>
    <button class="ed-btn" data-wrap-l="\\textbf{" data-wrap-r="}" title="Bold (\\textbf)"><b>B</b></button>
    <button class="ed-btn" data-wrap-l="\\emph{" data-wrap-r="}" title="Italic (\\emph)"><i>I</i></button>
    <button class="ed-btn" data-wrap-l="\\underline{" data-wrap-r="}" title="Underline"><u>U</u></button>
    <button class="ed-btn mono" data-wrap-l="\\texttt{" data-wrap-r="}" title="Monospace">&lt;/&gt;</button>
    <span class="ed-sep"></span>
    <button class="ed-btn mono" data-wrap-l="$" data-wrap-r="$" title="Inline math ($...$)">$x$</button>
    <button class="ed-btn mono" data-wrap-l="\\[\n  " data-wrap-r="\n\\]" title="Display math (\\[...\\])">\\[\\]</button>
    <button id="edListBtn" class="ed-btn" title="Insert bullet list">
      <svg class="ic ic-sm" viewBox="0 0 24 24"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>
    </button>
    <button id="edCommentBtn" class="ed-btn mono" title="Toggle comment % (Ctrl+/)">%</button>
    <div class="spacer"></div>
    <button id="edOutlineBtn" class="ed-btn" title="Jump to section or slide">
      <svg class="ic ic-sm" viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="7" y1="12" x2="21" y2="12"/><line x1="7" y1="18" x2="17" y2="18"/></svg>
      <span>Outline</span>
    </button>
  `;
  editorPane.insertBefore(edBar, editorPane.firstChild);

  const outlinePop = document.createElement('div');
  outlinePop.id = 'edOutlinePop';
  outlinePop.className = 'outline-pop';
  editorPane.appendChild(outlinePop);

  const edStatus = document.createElement('div');
  edStatus.id = 'edStatusBar';
  edStatus.className = 'ed-status';
  edStatus.innerHTML = `
    <button id="edLnColBtn" class="ed-stat-btn" title="Click or press Ctrl+G to jump to line">Ln 1, Col 1</button>
    <span id="edWordStat">0 words</span>
    <span id="edLineStat">0 lines</span>
    <div class="spacer"></div>
    <span id="edSaveStat">Saved</span>
    <div class="ed-font-ctrl">
      <button id="edFontDec" class="ed-stat-btn" title="Smaller coding font">A−</button>
      <span id="edFontBadge" style="font-family:monospace;min-width:28px;text-align:center;">12px</span>
      <button id="edFontInc" class="ed-stat-btn" title="Larger coding font">A+</button>
    </div>
  `;
  editorPane.appendChild(edStatus);

  function setDirtyIndicator(dirty) {
    document.getElementById('edDirtyDot').classList.toggle('dirty', dirty);
    document.getElementById('edSaveBtn').classList.toggle('dirty', dirty);
    document.getElementById('edSaveStat').textContent = dirty ? 'Unsaved' : 'Saved';
    document.getElementById('edSaveStat').style.color = dirty ? 'var(--warn)' : 'var(--muted)';
    if (!dirty) {
      document.querySelectorAll('.ed-tab.dirty').forEach(el => el.classList.remove('dirty'));
    }
    if (currentFile) document.getElementById('edFileName').textContent = currentFile;
  }
  window.setDirtyIndicator = setDirtyIndicator;

  async function doManualSave() {
    if (!currentProject || !currentFile || isBinary(currentFile)) return false;
    const ok = await saveCurrentFile();
    if (ok !== false) {
      if (!isDirty) setDirtyIndicator(false);
      setStatus('Saved', 'ok');
      return true;
    }
    return false;
  }

  window.lsHandleSaveShortcut = async function() {
    if (settings.saveCompiles) {
      const btn = document.getElementById('compileBtn');
      if (btn && !btn.disabled && typeof window.saveAndCompile === 'function') {
        return window.saveAndCompile(false);
      }
    }
    return doManualSave();
  };

  function wrapSelection(left, right) {
    if (!currentFile || isBinary(currentFile) || cm.isReadOnly?.()) return;
    const sel = cm.getSelection();
    const from = cm.getCursor('from');
    cm.operation(() => {
      cm.replaceSelection(left + sel + right);
      if (!sel) {
        const lines = left.split('\n');
        const ch = lines.length === 1 ? from.ch + lines[0].length : lines[lines.length - 1].length;
        cm.setCursor({ line: from.line + lines.length - 1, ch });
      }
    });
    cm.focus();
  }

  function toggleComment() {
    if (!currentFile || isBinary(currentFile) || cm.isReadOnly?.()) return;
    const from = cm.getCursor('from').line;
    const to = cm.getCursor('to').line;
    const lines = [];
    for (let i = from; i <= to; i++) lines.push(cm.getLine(i));
    const nonEmpty = lines.filter(l => l.trim().length > 0);
    const allCommented = nonEmpty.length > 0 && nonEmpty.every(l => /^\s*%/.test(l));
    cm.operation(() => {
      for (let i = from; i <= to; i++) {
        const line = cm.getLine(i);
        if (allCommented) {
          cm.replaceRange(line.replace(/^(\s*)%\s?/, '$1'), { line: i, ch: 0 }, { line: i, ch: line.length });
        } else {
          cm.replaceRange('% ' + line, { line: i, ch: 0 }, { line: i, ch: line.length });
        }
      }
    });
    cm.focus();
  }

  async function promptGoToLine() {
    const raw = (await window.lsPrompt(`Go to line (1 - ${cm.lineCount()}):`, String(cm.getCursor().line + 1)));
    const n = parseInt(raw, 10);
    if (!isNaN(n) && n >= 1) {
      const target = Math.min(cm.lineCount() - 1, n - 1);
      cm.setCursor({ line: target, ch: 0 });
      cm.scrollIntoView({ line: target, ch: 0 }, 120);
      cm.focus();
    }
  }

  function buildOutline() {
    outlinePop.innerHTML = '<div class="outline-head">Sections &amp; Slides</div>';
    const lines = cm.getValue().split('\n');
    const items = [];
    lines.forEach((line, i) => {
      let m;
      if ((m = line.match(/\\(part|chapter|section|subsection|subsubsection)\*?\{([^}]+)\}/))) {
        items.push({ line: i, tag: m[1].slice(0, 3), title: m[2].trim() });
      } else if ((m = line.match(/\\begin\{frame\}(?:\[[^\]]*\])?(?:\{([^}]+)\})?/))) {
        let title = m[1] || '';
        if (!title) {
          for (let j = i + 1; j < Math.min(i + 4, lines.length); j++) {
            const fm = lines[j].match(/\\frametitle\{([^}]+)\}/);
            if (fm) { title = fm[1]; break; }
          }
        }
        items.push({ line: i, tag: 'slide', title: (title || 'Slide').trim() });
      }
    });
    if (!items.length) {
      outlinePop.innerHTML += '<div style="padding:10px 8px;font-size:12px;color:var(--muted);">No \\section or Beamer frames found yet.</div>';
      return;
    }
    items.forEach(it => {
      const row = document.createElement('div');
      row.className = 'outline-item';
      row.innerHTML = `<span class="outline-tag">${it.tag}</span><span class="outline-title"></span><span class="outline-ln">:${it.line + 1}</span>`;
      row.querySelector('.outline-title').textContent = it.title;
      row.onclick = () => {
        cm.setCursor({ line: it.line, ch: 0 });
        cm.scrollIntoView({ line: it.line, ch: 0 }, 100);
        cm.focus();
        outlinePop.classList.remove('open');
      };
      outlinePop.appendChild(row);
    });
  }

  let statTimer = null;
  function updateEditorStats(recountWords = false) {
    const cur = cm.getCursor();
    document.getElementById('edLnColBtn').textContent = `Ln ${cur.line + 1}, Col ${cur.ch + 1}`;
    document.getElementById('edLineStat').textContent = `${cm.lineCount()} lines`;
    if (currentFile) document.getElementById('edFileName').textContent = currentFile;
    if (!recountWords) return;
    clearTimeout(statTimer);
    statTimer = setTimeout(() => {
      const stripped = cm.getValue()
        .replace(/%.*$/gm, ' ')
        .replace(/\\[a-zA-Z]+\*?(?:\[[^\]]*\])?/g, ' ')
        .replace(/[{}[\]$&_^~]/g, ' ');
      const words = stripped.trim() ? stripped.trim().split(/\s+/).length : 0;
      document.getElementById('edWordStat').textContent = `${words} word${words === 1 ? '' : 's'}`;
    }, 240);
  }

  edBar.querySelectorAll('[data-wrap-l]').forEach(btn => {
    btn.onmousedown = (e) => e.preventDefault();
    btn.onclick = () => wrapSelection(btn.dataset.wrapL, btn.dataset.wrapR);
  });
  document.getElementById('edSaveBtn').onclick = doManualSave;
  document.getElementById('edUndoBtn').onmousedown = (e) => e.preventDefault();
  document.getElementById('edUndoBtn').onclick = () => { cm.undo(); cm.focus(); };
  document.getElementById('edRedoBtn').onmousedown = (e) => e.preventDefault();
  document.getElementById('edRedoBtn').onclick = () => { cm.redo(); cm.focus(); };
  document.getElementById('edListBtn').onmousedown = (e) => e.preventDefault();
  document.getElementById('edListBtn').onclick = () => wrapSelection('\\begin{itemize}\n  \\item ', '\n\\end{itemize}');
  document.getElementById('edCommentBtn').onmousedown = (e) => e.preventDefault();
  document.getElementById('edCommentBtn').onclick = toggleComment;
  document.getElementById('edOutlineBtn').onclick = (e) => {
    e.stopPropagation();
    buildOutline();
    outlinePop.classList.toggle('open');
  };
  document.getElementById('edLnColBtn').onclick = promptGoToLine;
  document.getElementById('edFontDec').onclick = () => {
    settings.fontSize = Math.max(9, Number(settings.fontSize) - 1);
    saveSettings();
    applySettings();
  };
  document.getElementById('edFontInc').onclick = () => {
    settings.fontSize = Math.min(22, Number(settings.fontSize) + 1);
    saveSettings();
    applySettings();
  };
  document.addEventListener('click', (e) => {
    if (!outlinePop.contains(e.target) && e.target.id !== 'edOutlineBtn') {
      outlinePop.classList.remove('open');
    }
  });

  // Active-line highlight & live stats
  let activeLineHandle = null;
  let activeLineDoc = null;
  function updateActiveLine() {
    if (activeLineHandle && activeLineDoc === cm.getDoc()) {
      try { cm.removeLineClass(activeLineHandle, 'background', 'cm-active-line-bg'); } catch {}
    }
    activeLineHandle = null;
    activeLineDoc = cm.getDoc();
    if (!settings.activeLine) return;
    const h = cm.getLineHandle(cm.getCursor().line);
    if (h) {
      cm.addLineClass(h, 'background', 'cm-active-line-bg');
      activeLineHandle = h;
    }
  }
  cm.on('cursorActivity', () => { updateActiveLine(); updateEditorStats(false); });
  cm.on('change', (_, chg) => {
    setDirtyIndicator(chg.origin !== 'setValue');
    updateEditorStats(true);
  });
  cm.on('swapDoc', () => {
    activeLineHandle = null;
    activeLineDoc = cm.getDoc();
    updateActiveLine();
    updateEditorStats(true);
  });

  // Auto-save timer (verifies save succeeded before clearing dirty state)
  let autoSaveTimer = null;
  function applyAutoSave() {
    if (autoSaveTimer) clearInterval(autoSaveTimer);
    autoSaveTimer = null;
    const sec = Number(settings.autoSaveSec) || 0;
    if (sec > 0) {
      autoSaveTimer = setInterval(() => {
        if (typeof isDirty !== 'undefined' && isDirty && currentFile && !isBinary(currentFile)) {
          saveCurrentFile().then((ok) => {
            if (ok !== false) {
              if (!isDirty) setDirtyIndicator(false);
              setStatus('Auto-saved', 'ok');
            }
          });
        }
      }, sec * 1000);
    }
  }

  function applySettings() {
    const root = document.documentElement;
    root.style.setProperty('--editor-font-size', settings.fontSize + 'px');
    root.style.setProperty('--editor-line-height', String(settings.lineHeight));
    root.style.setProperty('--editor-font-family', FONTS[settings.fontFamily] || FONTS.jetbrains);
    document.getElementById('edFontBadge').textContent = settings.fontSize + 'px';

    const acc = ACCENTS[settings.accent] || ACCENTS.indigo;
    root.style.setProperty('--accent', acc.main);
    root.style.setProperty('--accent-hover', acc.hover);
    root.style.setProperty('--accent-dark', acc.dark);
    root.style.setProperty('--accent-light', acc.light);
    root.style.setProperty('--accent-rgb', acc.rgb);
    root.style.setProperty('--accent-soft', acc.soft);
    root.style.setProperty('--accent-glow', acc.glow);
    root.style.setProperty('--ai', acc.main);

    document.body.classList.toggle('compact-ui', Boolean(settings.compactUi));
    document.body.classList.toggle('pdf-solid-bg', !settings.pdfGrid);

    cm.setOption('tabSize', Number(settings.tabSize) || 2);
    cm.setOption('indentUnit', Number(settings.tabSize) || 2);
    cm.setOption('lineWrapping', Boolean(settings.lineWrapping));
    cm.setOption('lineNumbers', Boolean(settings.lineNumbers));
    window.__latexAutoPairs = Boolean(settings.autoPairs);

    updateActiveLine();
    applyAutoSave();
    cm.refresh();
  }

  // Keyboard shortcuts: Ctrl+/ (comment), Ctrl+G (go to line)
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key === '/') {
      e.preventDefault();
      toggleComment();
    } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'g') {
      e.preventDefault();
      promptGoToLine();
    }
  }, true);

  // =========================================================================
  // 2. GENERAL SETTINGS MODAL
  // =========================================================================
  const aiBtn = document.getElementById('toggleAiBtn');
  const genBtn = document.createElement('button');
  genBtn.id = 'genSettingsBtn';
  genBtn.className = 'icon-btn';
  genBtn.title = 'General Settings';
  genBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  aiBtn.parentNode.insertBefore(genBtn, aiBtn);

  const gModalBg = document.createElement('div');
  gModalBg.id = 'genSettingsModal';
  gModalBg.className = 'modal-bg';
  gModalBg.innerHTML = `
    <div class="modal gset-modal">
      <div class="gset-head">
        <h3>General Settings <span class="gset-ver-badge">v1.1.5</span></h3>
        <button id="gsetCloseBtn" class="icon-btn" title="Close">
          <svg class="ic ic-sm" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="gset-tabs">
        <button class="gset-tab active" data-pane="editor">Editor</button>
        <button class="gset-tab" data-pane="appearance">Appearance</button>
        <button class="gset-tab" data-pane="workflow">Workflow</button>
        <button class="gset-tab" data-pane="ai">AI Model</button>
      </div>
      <div class="gset-body">
        <div class="gset-pane active" data-pane="editor">
          <div class="gset-item">
            <div class="gset-label"><b>Coding Font Size</b><span>Adjust editor text size (also adjustable at bottom right)</span></div>
            <div class="gset-ctrl"><input id="setFontSize" type="range" min="9" max="22" step="1" /><span id="valFontSize" class="gset-val"></span></div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Line Spacing</b><span>Vertical spacing between lines of code</span></div>
            <div class="gset-ctrl"><input id="setLineHeight" type="range" min="1.2" max="2.0" step="0.05" /><span id="valLineHeight" class="gset-val"></span></div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Font Family</b><span>Monospace typeface for the code editor</span></div>
            <div class="gset-ctrl">
              <select id="setFontFamily">
                <option value="jetbrains">JetBrains Mono</option>
                <option value="fira">Fira Code</option>
                <option value="dejavu">DejaVu Sans Mono</option>
                <option value="system">System Mono</option>
              </select>
            </div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Indent / Tab Size</b><span>Spaces per indentation level</span></div>
            <div class="gset-ctrl"><select id="setTabSize"><option value="2">2 spaces</option><option value="4">4 spaces</option></select></div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Word Wrap</b><span>Wrap long lines to fit editor width</span></div>
            <div class="gset-ctrl"><input id="setLineWrapping" type="checkbox" /></div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Show Line Numbers</b><span>Display line gutter on the left</span></div>
            <div class="gset-ctrl"><input id="setLineNumbers" type="checkbox" /></div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Highlight Active Line</b><span>Subtle tint on the line you are editing</span></div>
            <div class="gset-ctrl"><input id="setActiveLine" type="checkbox" /></div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Auto-Close Pairs</b><span>Automatically pair {}, [], (), and $$ while typing</span></div>
            <div class="gset-ctrl"><input id="setAutoPairs" type="checkbox" /></div>
          </div>
        </div>

        <div class="gset-pane" data-pane="appearance">
          <div class="gset-item">
            <div class="gset-label"><b>Theme Mode</b><span>Switch between Dark and Light interface</span></div>
            <div class="gset-ctrl"><select id="setThemeMode"><option value="dark">Dark</option><option value="light">Light</option></select></div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Accent Color</b><span>Highlight color for buttons, tabs, and active items</span></div>
            <div class="gset-ctrl"><div id="accentSwatches" class="swatch-row"></div></div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Compact Top Bar</b><span>Slimmer toolbar for maximum writing space</span></div>
            <div class="gset-ctrl"><input id="setCompactUi" type="checkbox" /></div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>PDF Dot-Grid Backdrop</b><span>Subtle grid pattern behind preview pages</span></div>
            <div class="gset-ctrl"><input id="setPdfGrid" type="checkbox" /></div>
          </div>
        </div>

        <div class="gset-pane" data-pane="workflow">
          <div class="gset-item">
            <div class="gset-label"><b>Auto-Save Interval</b><span>Automatically save changes in the background</span></div>
            <div class="gset-ctrl">
              <select id="setAutoSave">
                <option value="0">Off</option>
                <option value="5">Every 5s</option>
                <option value="15">Every 15s</option>
                <option value="30">Every 30s</option>
              </select>
            </div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Ctrl+S Also Compiles</b><span>In addition to Ctrl+Enter, compile on Ctrl+S</span></div>
            <div class="gset-ctrl"><input id="setSaveCompiles" type="checkbox" /></div>
          </div>
          <div style="border-top:1px solid var(--border);margin-top:8px;padding-top:10px;display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:12px;font-weight:650;color:var(--text);">Project Storage &amp; Caches</div>
            <div id="gsetStorageStats" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;font-size:11.3px;color:var(--muted);">
              <div style="padding:7px 9px;border:1px solid var(--border);border-radius:8px;background:var(--bg);display:flex;justify-content:space-between;"><span>Build Aux</span><b id="stAuxSize" style="color:var(--text);">–</b></div>
              <div style="padding:7px 9px;border:1px solid var(--border);border-radius:8px;background:var(--bg);display:flex;justify-content:space-between;"><span>Draft BG Cache</span><b id="stDraftBgSize" style="color:var(--text);">–</b></div>
              <div style="padding:7px 9px;border:1px solid var(--border);border-radius:8px;background:var(--bg);display:flex;justify-content:space-between;"><span>TikZ Sandbox</span><b id="stTikzSize" style="color:var(--text);">–</b></div>
              <div style="padding:7px 9px;border:1px solid var(--border);border-radius:8px;background:var(--bg);display:flex;justify-content:space-between;"><span>Version History</span><b id="stHistSize" style="color:var(--text);">–</b></div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button id="gsetClearCachesBtn" type="button" class="ghost-btn" style="height:30px;font-size:11.8px;">Clear Build &amp; Draft Caches</button>
              <button id="gsetClearHistoryBtn" type="button" class="ghost-btn" style="height:30px;font-size:11.8px;color:var(--danger);">Clear History</button>
            </div>
            <span id="gsetStorageStatus" style="font-size:11.3px;color:var(--muted);min-height:14px;"></span>
          </div>
          <div style="border-top:1px solid var(--border);margin-top:8px;padding-top:10px;display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:12px;font-weight:650;color:var(--text);">Storage Protection &amp; Local Backup</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 10px;border:1px solid var(--border);border-radius:8px;background:var(--bg);">
              <span id="gsetPersistStatus" style="font-size:11.6px;font-weight:600;color:var(--muted);">Storage: Checking…</span>
              <button id="gsetBackupAllZipBtn" type="button" class="ghost-btn" style="height:28px;font-size:11.5px;">Backup All Projects (.zip)</button>
            </div>
            <div style="font-size:11.5px;color:var(--muted);line-height:1.45;">Save or restore all local projects, templates, snippets, and settings in a single <code>.json</code> file on your device so clearing browser cache never causes data loss.</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button id="gsetExportJsonBackupBtn" type="button" class="primary" style="height:32px;font-size:12px;">Export Full Backup (.json)</button>
              <button id="gsetImportJsonBackupBtn" type="button" class="ghost-btn" style="height:32px;font-size:12px;">Import Backup (.json)</button>
              <input id="gsetImportJsonBackupFile" type="file" accept=".json,application/json" hidden />
            </div>
            <span id="gsetJsonBackupStatus" style="font-size:11.5px;color:var(--muted);min-height:15px;"></span>
          </div>
        </div>

        <div class="gset-pane" data-pane="ai">
          <div class="gset-item">
            <div class="gset-label"><b>Gemini API Key</b><span>Stored locally in config.json (leave blank to keep current)</span></div>
            <div class="gset-ctrl"><input id="gsetApiKey" type="password" placeholder="AIza..." style="width:190px;height:32px;" /></div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Model</b><span>Choose a current Gemini model</span></div>
            <div class="gset-ctrl"><select id="gsetAiModelSelect" style="width:190px;height:32px;"></select></div>
          </div>
          <div class="gset-item">
            <div class="gset-label"><b>Custom Model ID</b><span>Recommended: gemini-helium</span></div>
            <div class="gset-ctrl"><input id="gsetAiModel" list="geminiModelPresets" placeholder="gemini-helium" style="width:190px;height:32px;" /></div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span id="gsetAiTestStatus" style="font-size:11.5px;color:var(--muted);flex:1;min-width:0;"></span>
            <button id="gsetTestAiBtn" type="button" class="ghost-btn">Test Key</button>
            <button id="gsetSaveAiBtn" class="primary">Save AI Config</button>
          </div>
        </div>
      </div>
      <div class="gset-foot">
        <button id="gsetResetBtn" class="ghost-btn">Reset Defaults</button>
        <button id="gsetDoneBtn" class="primary">Done</button>
      </div>
    </div>
  `;
  document.body.appendChild(gModalBg);

  const swatchBox = document.getElementById('accentSwatches');
  Object.entries(ACCENTS).forEach(([key, val]) => {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.dataset.accent = key;
    b.title = key;
    b.style.background = val.main;
    b.onclick = () => {
      settings.accent = key;
      saveSettings();
      syncSettingsUi();
      applySettings();
    };
    swatchBox.appendChild(b);
  });

  function syncSettingsUi() {
    document.getElementById('setFontSize').value = settings.fontSize;
    document.getElementById('valFontSize').textContent = settings.fontSize + 'px';
    document.getElementById('setLineHeight').value = settings.lineHeight;
    document.getElementById('valLineHeight').textContent = Number(settings.lineHeight).toFixed(2);
    document.getElementById('setFontFamily').value = settings.fontFamily;
    document.getElementById('setTabSize').value = String(settings.tabSize);
    document.getElementById('setLineWrapping').checked = Boolean(settings.lineWrapping);
    document.getElementById('setLineNumbers').checked = Boolean(settings.lineNumbers);
    document.getElementById('setActiveLine').checked = Boolean(settings.activeLine);
    document.getElementById('setAutoPairs').checked = Boolean(settings.autoPairs);
    document.getElementById('setCompactUi').checked = Boolean(settings.compactUi);
    document.getElementById('setPdfGrid').checked = Boolean(settings.pdfGrid);
    document.getElementById('setAutoSave').value = String(settings.autoSaveSec);
    document.getElementById('setSaveCompiles').checked = Boolean(settings.saveCompiles);
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    document.getElementById('setThemeMode').value = isLight ? 'light' : 'dark';
    swatchBox.querySelectorAll('.swatch').forEach(s => {
      s.classList.toggle('active', s.dataset.accent === settings.accent);
    });
  }

  gModalBg.querySelectorAll('.gset-tab').forEach(tab => {
    tab.onclick = () => {
      gModalBg.querySelectorAll('.gset-tab').forEach(t => t.classList.toggle('active', t === tab));
      gModalBg.querySelectorAll('.gset-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === tab.dataset.pane));
    };
  });

  const bind = (id, key, type) => {
    const el = document.getElementById(id);
    const ev = type === 'range' ? 'input' : 'change';
    el.addEventListener(ev, () => {
      if (type === 'bool') settings[key] = el.checked;
      else if (type === 'num' || type === 'range') settings[key] = Number(el.value);
      else settings[key] = el.value;
      saveSettings();
      syncSettingsUi();
      applySettings();
    });
  };
  bind('setFontSize', 'fontSize', 'range');
  bind('setLineHeight', 'lineHeight', 'range');
  bind('setFontFamily', 'fontFamily', 'str');
  bind('setTabSize', 'tabSize', 'num');
  bind('setLineWrapping', 'lineWrapping', 'bool');
  bind('setLineNumbers', 'lineNumbers', 'bool');
  bind('setActiveLine', 'activeLine', 'bool');
  bind('setAutoPairs', 'autoPairs', 'bool');
  bind('setCompactUi', 'compactUi', 'bool');
  bind('setPdfGrid', 'pdfGrid', 'bool');
  bind('setAutoSave', 'autoSaveSec', 'num');
  bind('setSaveCompiles', 'saveCompiles', 'bool');

  document.getElementById('setThemeMode').addEventListener('change', (e) => {
    const wantLight = e.target.value === 'light';
    if (typeof window.setStudioTheme === 'function') {
      window.setStudioTheme(wantLight ? 'light' : 'dark', e.target);
      return;
    }
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const toggle = document.getElementById('themeToggleBtn');
    if (wantLight !== isLight && toggle) toggle.click();
  });

  const gsetAiModelSelect = document.getElementById('gsetAiModelSelect');
  const gsetAiModelInput = document.getElementById('gsetAiModel');
  if (gsetAiModelSelect && gsetAiModelInput) {
    gsetAiModelSelect.addEventListener('change', () => {
      if (gsetAiModelSelect.value && gsetAiModelSelect.value !== '__custom__') {
        gsetAiModelInput.value = gsetAiModelSelect.value;
      } else if (gsetAiModelSelect.value === '__custom__') {
        gsetAiModelInput.focus();
      }
    });
    gsetAiModelInput.addEventListener('input', () => {
      const cat = typeof window.getAiModelsCatalog === 'function' ? window.getAiModelsCatalog().models : [];
      gsetAiModelSelect.value = cat.some(m => m.id === gsetAiModelInput.value.trim()) ? gsetAiModelInput.value.trim() : '__custom__';
      if (gsetAiModelSelect._lsSyncBtn) gsetAiModelSelect._lsSyncBtn();
    });
  }

  const fmtBytes = (b) => {
    const n = Number(b) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(2) + ' MB';
  };

  async function refreshStorageStats() {
    const stEl = document.getElementById('gsetStorageStatus');
    const proj = typeof currentProject !== 'undefined' ? currentProject : null;
    if (!proj) {
      ['stAuxSize', 'stDraftBgSize', 'stTikzSize', 'stHistSize'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '–';
      });
      if (stEl) stEl.textContent = 'Open a project to inspect storage usage.';
      return;
    }
    try {
      const r = await fetch(`/api/projects/${encodeURIComponent(proj)}/storage-stats`);
      if (!r.ok) return;
      const d = await r.json();
      document.getElementById('stAuxSize').textContent = fmtBytes(d.aux?.bytes);
      document.getElementById('stDraftBgSize').textContent = fmtBytes(d.draftBgCache?.bytes);
      document.getElementById('stTikzSize').textContent = fmtBytes(d.tikzSandbox?.bytes);
      document.getElementById('stHistSize').textContent = fmtBytes(d.totalHistoryBytes);
      if (stEl) stEl.textContent = '';
    } catch {}
  }

  document.getElementById('gsetClearCachesBtn').onclick = async () => {
    const proj = typeof currentProject !== 'undefined' ? currentProject : null;
    if (!proj) return;
    const stEl = document.getElementById('gsetStorageStatus');
    stEl.style.color = 'var(--muted)';
    stEl.textContent = 'Clearing build & draft caches...';
    try {
      const r = await fetch(`/api/projects/${encodeURIComponent(proj)}/clear-caches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aux: true, draftBg: true, tikz: true })
      });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Failed to clear caches');
      stEl.style.color = 'var(--success)';
      stEl.textContent = `Cleared ${d.removedFiles || 0} files (${fmtBytes(d.freedBytes)} freed).`;
      await refreshStorageStats();
    } catch (err) {
      stEl.style.color = 'var(--danger)';
      stEl.textContent = err.message;
    }
  };

  document.getElementById('gsetClearHistoryBtn').onclick = async () => {
    const proj = typeof currentProject !== 'undefined' ? currentProject : null;
    if (!proj) return;
    const ok = await window.lsConfirm(`Delete saved version history and collab history for "${proj}"? This cannot be undone.`);
    if (!ok) return;
    const stEl = document.getElementById('gsetStorageStatus');
    stEl.style.color = 'var(--muted)';
    stEl.textContent = 'Clearing history...';
    try {
      const r = await fetch(`/api/projects/${encodeURIComponent(proj)}/clear-caches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aux: false, draftBg: false, tikz: false, history: true, collabHistory: true })
      });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Failed to clear history');
      stEl.style.color = 'var(--success)';
      stEl.textContent = `Cleared ${d.removedFiles || 0} history files (${fmtBytes(d.freedBytes)} freed).`;
      await refreshStorageStats();
    } catch (err) {
      stEl.style.color = 'var(--danger)';
      stEl.textContent = err.message;
    }
  };

  // =========================================================================
  // LOCAL FULL BACKUP (EXPORT / IMPORT .JSON — PROJECTS + SETTINGS)
  // =========================================================================
  window.exportFullJsonBackup = async function exportFullJsonBackup(statusEl) {
    const outEl = statusEl || document.getElementById('gsetJsonBackupStatus');
    const setMsg = (msg, color) => {
      if (!outEl) return;
      outEl.style.color = color || 'var(--muted)';
      outEl.textContent = msg;
    };
    setMsg('Preparing full JSON backup...');
    try {
      const r = await fetch('/api/workspace/backup-json');
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Could not export backup.');

      const localStorageMap = {};
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k || k === 'latex_snip_collapsed') continue;
          localStorageMap[k] = localStorage.getItem(k);
        }
      } catch {}

      const payload = {
        format: 'lotusx-studio-backup-v1',
        app: 'LoTusX Studio',
        version: '1.1.5',
        exportedAt: new Date().toISOString(),
        projects: Array.isArray(d.projects) ? d.projects : [],
        templates: Array.isArray(d.templates) ? d.templates : [],
        snippets: Array.isArray(d.snippets) ? d.snippets : [],
        localStorage: localStorageMap
      };

      const jsonText = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonText], { type: 'application/json' });
      const stamp = new Date().toISOString().slice(0, 10);
      const fileName = `LoTusX_Studio_Backup_${stamp}.json`;

      if (window.AndroidBridge && typeof window.AndroidBridge.shareBase64File === 'function' && typeof window.lsShareExportBlob === 'function') {
        await window.lsShareExportBlob(blob, fileName, 'application/json');
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }

      const pCount = payload.projects.length;
      const sCount = Object.keys(localStorageMap).length;
      setMsg(`Exported ${pCount} project${pCount === 1 ? '' : 's'} & ${sCount} setting${sCount === 1 ? '' : 's'} to ${fileName}`, 'var(--success)');
      if (typeof setStatus === 'function') setStatus('Full JSON backup exported', 'ok');
      return { ok: true, fileName, payload };
    } catch (err) {
      setMsg(err.message || 'Export failed.', 'var(--danger)');
      return { ok: false, error: err.message };
    }
  };

  window.importFullJsonBackup = async function importFullJsonBackup(file, statusEl) {
    const outEl = statusEl || document.getElementById('gsetJsonBackupStatus');
    const setMsg = (msg, color) => {
      if (!outEl) return;
      outEl.style.color = color || 'var(--muted)';
      outEl.textContent = msg;
    };
    if (!file) return false;
    setMsg(`Reading ${file.name}...`);
    try {
      const raw = await file.text();
      let data;
      try { data = JSON.parse(raw); } catch {
        throw new Error('This file is not valid JSON.');
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error('Backup JSON must be an object.');
      }
      const hasProjectsArr = Array.isArray(data.projects);
      const hasTemplatesArr = Array.isArray(data.templates);
      const hasSnippetsArr = Array.isArray(data.snippets);
      if ((data.projects !== undefined && !hasProjectsArr) ||
          (data.templates !== undefined && !hasTemplatesArr) ||
          (data.snippets !== undefined && !hasSnippetsArr)) {
        throw new Error('Backup JSON contains invalid section types.');
      }
      const hasWorkspace = hasProjectsArr || hasTemplatesArr || hasSnippetsArr;
      const hasLs = Boolean(data.localStorage && typeof data.localStorage === 'object' && !Array.isArray(data.localStorage));
      if (data.format !== 'lotusx-studio-backup-v1' && !hasWorkspace && !hasLs) {
        throw new Error('Unrecognized LoTusX Studio backup format.');
      }
      if (hasProjectsArr) {
        for (const p of data.projects) {
          if (!p || typeof p !== 'object' || Array.isArray(p) || typeof p.name !== 'string' || !p.name.trim()) {
            throw new Error('Backup JSON contains an invalid project entry.');
          }
          if (p.files !== undefined && (!p.files || typeof p.files !== 'object' || Array.isArray(p.files))) {
            throw new Error(`Project "${p.name}" has an invalid files map.`);
          }
          for (const [rel, f] of Object.entries(p.files || {})) {
            if (f && typeof f === 'object' && f.encoding === 'base64') {
              const b64 = String(f.data || '');
              try { atob(b64); } catch {
                throw new Error(`Corrupted base64 data in "${p.name}/${rel}".`);
              }
            }
          }
        }
      }

      const pCnt = hasProjectsArr ? data.projects.length : 0;
      const tCnt = hasTemplatesArr ? data.templates.length : 0;
      const snCnt = hasSnippetsArr ? data.snippets.length : 0;
      const lsCnt = hasLs ? Object.keys(data.localStorage).length : 0;
      if (pCnt === 0 && tCnt === 0 && snCnt === 0 && lsCnt === 0) {
        throw new Error('Backup file is empty — nothing to restore.');
      }

      const summary = [
        `${pCnt} project${pCnt === 1 ? '' : 's'}`,
        `${tCnt} template${tCnt === 1 ? '' : 's'}`,
        `${snCnt} snippet${snCnt === 1 ? '' : 's'}`,
        `${lsCnt} setting${lsCnt === 1 ? '' : 's'}`
      ].join(', ');
      const okConfirm = await (window.lsConfirm
        ? window.lsConfirm(`Restore ${summary} from "${file.name}"? Matching projects and settings will be updated.`, { title: 'Import Full Backup?', okText: 'Restore' })
        : confirm(`Restore ${summary} from "${file.name}"?`));
      if (!okConfirm) {
        setMsg('Import cancelled.');
        return false;
      }

      setMsg('Restoring backup...');
      if (hasWorkspace) {
        const resObj = typeof window.lsFetchJson === 'function'
          ? await window.lsFetchJson('/api/workspace/restore-json', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                projects: data.projects,
                templates: data.templates,
                snippets: data.snippets
              })
            })
          : await fetch('/api/workspace/restore-json', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                projects: data.projects,
                templates: data.templates,
                snippets: data.snippets
              })
            }).then(async r => ({ ok: r.ok, data: await r.json().catch(() => ({})) }));
        if (!resObj.ok || !resObj.data || !resObj.data.ok) {
          throw new Error((resObj.data && resObj.data.error) || 'Could not restore workspace data.');
        }
      }

      if (hasLs) {
        for (const [k, v] of Object.entries(data.localStorage)) {
          if (!k || k === 'latex_snip_collapsed') continue;
          if (v === null || v === undefined) continue;
          try { localStorage.setItem(k, String(v)); } catch {}
        }
      }

      settings = loadSettings();
      syncSettingsUi();
      applySettings();
      if (hasLs && data.localStorage.latex_theme && typeof window.setStudioTheme === 'function') {
        const curLight = document.documentElement.getAttribute('data-theme') === 'light';
        const wantLight = data.localStorage.latex_theme === 'light';
        if (wantLight !== curLight) window.setStudioTheme(wantLight ? 'light' : 'dark');
      }
      window.dispatchEvent(new CustomEvent('ls-backup-restored'));
      if (typeof loadProjects === 'function') await loadProjects(typeof currentProject !== 'undefined' ? currentProject : undefined);
      if (typeof window.renderHomeDashboard === 'function') await window.renderHomeDashboard();
      if (window.LSBus && typeof window.LSBus.emit === 'function') window.LSBus.emit('workspace-imported');

      setMsg(`Restored ${summary}!`, 'var(--success)');
      if (typeof setStatus === 'function') setStatus('Full backup restored', 'ok');
      return true;
    } catch (err) {
      setMsg(err.message || 'Import failed.', 'var(--danger)');
      return false;
    }
  };

  const gsetExportJsonBtn = document.getElementById('gsetExportJsonBackupBtn');
  const gsetImportJsonBtn = document.getElementById('gsetImportJsonBackupBtn');
  const gsetImportJsonFile = document.getElementById('gsetImportJsonBackupFile');
  if (gsetExportJsonBtn) {
    gsetExportJsonBtn.onclick = () => window.exportFullJsonBackup(document.getElementById('gsetJsonBackupStatus'));
  }
  if (gsetImportJsonBtn && gsetImportJsonFile) {
    gsetImportJsonBtn.onclick = () => {
      gsetImportJsonFile.value = '';
      gsetImportJsonFile.click();
    };
    gsetImportJsonFile.onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      gsetImportJsonFile.value = '';
      if (f) await window.importFullJsonBackup(f, document.getElementById('gsetJsonBackupStatus'));
    };
  }

  document.getElementById('gsetTestAiBtn').onclick = async () => {
    const stEl = document.getElementById('gsetAiTestStatus');
    const btn = document.getElementById('gsetTestAiBtn');
    btn.disabled = true;
    stEl.style.color = 'var(--muted)';
    stEl.textContent = 'Testing...';
    try {
      const r = await fetch('/api/config/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: document.getElementById('gsetApiKey').value,
          model: document.getElementById('gsetAiModel').value
        })
      });
      const d = await r.json();
      if (r.ok && d.ok) {
        stEl.style.color = 'var(--success)';
        stEl.textContent = `OK: ${d.displayName || d.model}`;
      } else {
        stEl.style.color = 'var(--danger)';
        stEl.textContent = d.error || 'Test failed';
      }
    } catch (err) {
      stEl.style.color = 'var(--danger)';
      stEl.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  };

  document.getElementById('gsetSaveAiBtn').onclick = async () => {
    const modelVal = document.getElementById('gsetAiModel').value.trim() || 'gemini-helium';
    await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey: document.getElementById('gsetApiKey').value,
        model: modelVal
      })
    });
    document.getElementById('gsetApiKey').value = '';
    if (typeof window.setActiveAiModel === 'function') await window.setActiveAiModel(modelVal, false);
    if (typeof loadConfig === 'function') await loadConfig();
    setStatus('AI config saved', 'ok');
  };

  document.getElementById('gsetResetBtn').onclick = async () => {
    if (!(await window.lsConfirm('Reset all editor and appearance settings to defaults?'))) return;
    settings = { ...DEFAULTS };
    saveSettings();
    syncSettingsUi();
    applySettings();
    setStatus('Settings reset', 'ok');
  };

  function openGeneralSettings() {
    syncSettingsUi();
    const stAi = document.getElementById('gsetAiTestStatus');
    if (stAi) stAi.textContent = '';
    const applyModelCfg = (modelId) => {
      document.getElementById('gsetAiModel').value = modelId;
      if (typeof window.populateAiSelectElement === 'function') {
        window.populateAiSelectElement(document.getElementById('gsetAiModelSelect'), modelId);
      }
    };
    fetch('/api/config').then(r => r.json()).then(cfg => {
      applyModelCfg(cfg.model || 'gemini-helium');
    }).catch(() => {});
    if (typeof window.getAiModelsCatalog === 'function') {
      const cat = window.getAiModelsCatalog();
      if (cat && cat.currentModel) applyModelCfg(cat.currentModel);
    }
    const persistEl = document.getElementById('gsetPersistStatus');
    if (persistEl) {
      if (typeof window.__lsGetStorageStatus === 'function') {
        persistEl.textContent = 'Storage: Checking…';
        persistEl.style.color = 'var(--muted)';
        window.__lsGetStorageStatus().then((st) => {
          if (st && st.persisted) {
            persistEl.textContent = 'Storage: Persistent (Protected)';
            persistEl.style.color = '#10b981';
          } else {
            persistEl.textContent = 'Browser-Managed — Backup recommended';
            persistEl.style.color = '#f59e0b';
          }
        }).catch(() => {
          persistEl.textContent = 'Browser-Managed — Backup recommended';
          persistEl.style.color = '#f59e0b';
        });
      } else {
        persistEl.textContent = 'Local Device Storage (Protected)';
        persistEl.style.color = '#10b981';
      }
    }
    const zipBackupBtn = document.getElementById('gsetBackupAllZipBtn');
    if (zipBackupBtn && !zipBackupBtn.dataset.wired) {
      zipBackupBtn.dataset.wired = '1';
      zipBackupBtn.onclick = () => {
        if (typeof window.__lsWebDownload === 'function') {
          window.__lsWebDownload('/api/workspace/backup', 'LoTusX_Studio_Backup.zip');
        } else {
          window.location.href = '/api/workspace/backup';
        }
      };
    }
    refreshStorageStats();
    gModalBg.classList.add('open');
  }
  genBtn.onclick = openGeneralSettings;
  document.getElementById('gsetCloseBtn').onclick = () => gModalBg.classList.remove('open');
  document.getElementById('gsetDoneBtn').onclick = () => gModalBg.classList.remove('open');
  gModalBg.addEventListener('click', (e) => { if (e.target === gModalBg) gModalBg.classList.remove('open'); });

  // =========================================================================
  // 3. FULL-SCREEN HOME DASHBOARD (Hides Editor Top Bar Completely)
  // =========================================================================
  const homeEl = document.createElement('div');
  homeEl.id = 'homeOverlay';
  homeEl.className = 'home-overlay';
  homeEl.innerHTML = `
    <div class="home-topbar">
      <div class="home-brand">
        <span class="brand-mark" style="width:30px;height:30px;border-radius:8px;"><img src="./logo.svg?v=1.1.5" alt="LoTusX Studio" width="30" height="30" /></span>
        <div class="brand-stack">
          <span style="font-size:15px;font-weight:700;letter-spacing:-0.02em;color:var(--text);">LoTusX Studio</span>
          <span class="brand-by" style="font-size:10.5px;">by Lanzilotus</span>
        </div>
      </div>
      <div class="spacer"></div>
      <button id="homeRefreshBtn" class="icon-btn home-refresh-btn" title="Refresh projects &amp; previews" aria-label="Refresh projects and previews">
        <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
      </button>
      <button id="homeThemeBtn" class="icon-btn" title="Toggle Dark / Light mode">
        <svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
      </button>
      <button id="homeSettingsBtn" class="icon-btn" title="General Settings">
        <svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
      </button>
    </div>
    <div class="home-subbar">
      <div class="home-title-col">
        <h2>Your Projects</h2>
        <span id="homeSummarySub">Loading projects...</span>
      </div>
      <div class="home-controls">
        <input id="homeSearch" class="home-search" placeholder="Search projects..." />
        <select id="homeSort" style="height:32px;">
          <option value="opened">Recently opened</option>
          <option value="updated">Recently edited</option>
          <option value="name">Name A-Z</option>
        </select>
        <div class="view-toggle">
          <button id="viewGalleryBtn" title="Gallery View">
            <svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            <span>Gallery</span>
          </button>
          <button id="viewListBtn" title="List View">
            <svg class="ic ic-sm" viewBox="0 0 24 24"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>
            <span>List</span>
          </button>
        </div>
        <button id="homeNewProjBtn" class="primary" style="height:32px;">
          <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
          <span>New Project</span>
        </button>
      </div>
    </div>
    <div id="homeBody" class="home-body"></div>
  `;
  document.body.appendChild(homeEl);
  if (typeof window.syncThemeIcons === 'function') window.syncThemeIcons();

  const brandWrap = document.querySelector('.brand-wrap');
  brandWrap.title = 'Home — All Projects';

  // Accurate local + server open-time tracking
  const OPENED_KEY = 'latex_project_opened_v1';
  const loadLocalOpened = () => {
    try { const d = JSON.parse(localStorage.getItem(OPENED_KEY) || '{}'); return (d && typeof d === 'object') ? d : {}; } catch { return {}; }
  };
  const saveLocalOpened = (map) => {
    try { localStorage.setItem(OPENED_KEY, JSON.stringify(map)); } catch {}
  };
  let lastTouchKey = '';
  let lastTouchTs = 0;

  function recordProjectOpened(project, file = null, force = false) {
    if (!project || document.getElementById('guestScopePill')) return;
    const now = Date.now();
    const key = project + '|' + (file || '');
    if (!force && key === lastTouchKey && (now - lastTouchTs < 2000)) return;
    lastTouchKey = key;
    lastTouchTs = now;

    const map = loadLocalOpened();
    const prev = map[project] || {};
    map[project] = { ts: now, file: file || prev.file || null };
    saveLocalOpened(map);

    const hit = cachedProjects.find(x => x.name === project);
    if (hit) {
      hit.lastOpenedAt = now;
      if (file) hit.lastOpenedFile = file;
      hit.activityAt = Math.max(now, hit.updatedAt || 0);
    }

    fetch(`/api/projects/${encodeURIComponent(project)}/touch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file: file || null })
    }).catch(() => {});
  }
  window.recordProjectOpened = recordProjectOpened;

  if (window.LSBus) {
    window.LSBus.on('file-opened', ({ project, file }) => {
      if (homeEl.classList.contains('open')) return; // ignore background startup loads while Home is open
      if (project) recordProjectOpened(project, file, false);
    }, 15);
  }
  document.getElementById('projectSelect').addEventListener('change', (e) => {
    if (!homeEl.classList.contains('open') && e.target.value) {
      recordProjectOpened(e.target.value, null, true);
    }
  });

  let cachedProjects = [];
  window.__lsHomeReady = false;

  function relTime(ms) {
    if (!ms) return '';
    const now = Date.now();
    const diff = Math.max(0, now - ms);
    if (diff < 45000) return 'Just now';
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return Math.max(1, mins) + 'm ago';
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + 'h ago';
    const dNow = new Date(now);
    const dThen = new Date(ms);
    const yday = new Date(dNow.getFullYear(), dNow.getMonth(), dNow.getDate() - 1);
    if (dThen.getFullYear() === yday.getFullYear() && dThen.getMonth() === yday.getMonth() && dThen.getDate() === yday.getDate()) {
      return 'Yesterday';
    }
    const days = Math.floor(hrs / 24);
    if (days < 7) return days + 'd ago';
    const opts = { month: 'short', day: 'numeric' };
    if (dThen.getFullYear() !== dNow.getFullYear()) opts.year = 'numeric';
    return dThen.toLocaleDateString(undefined, opts);
  }

  function fullDate(ms) {
    if (!ms) return '';
    try { return new Date(ms).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
    catch { return ''; }
  }

  function formatTimeLabel(p, localOpened) {
    const loc = localOpened[p.name];
    const openedAt = Math.max(Number(p.lastOpenedAt) || 0, loc && Number(loc.ts) ? Number(loc.ts) : 0);
    const openedFile = (loc && loc.ts >= (Number(p.lastOpenedAt) || 0) && loc.file) ? loc.file : p.lastOpenedFile;
    if (openedAt > 0) {
      const tip = `Opened ${fullDate(openedAt)}${openedFile ? ' (' + openedFile + ')' : ''}${p.updatedAt ? ' · Edited ' + fullDate(p.updatedAt) : ''}`;
      return { prefix: 'Opened', ts: openedAt, text: 'Opened ' + relTime(openedAt), title: tip };
    }
    if (p.updatedAt > 0) {
      return { prefix: 'Edited', ts: p.updatedAt, text: 'Edited ' + relTime(p.updatedAt), title: 'Edited ' + fullDate(p.updatedAt) };
    }
    return { prefix: '', ts: 0, text: '', title: '' };
  }

  function refreshVisibleHomeTimes() {
    if (!homeEl.classList.contains('open')) return;
    homeEl.querySelectorAll('[data-home-ts]').forEach(el => {
      const ts = Number(el.dataset.homeTs) || 0;
      const prefix = el.dataset.homePrefix || '';
      const suffix = el.dataset.homeSuffix || '';
      if (ts > 0) {
        const bodyTxt = prefix ? `${prefix} ${relTime(ts)}` : relTime(ts);
        el.textContent = suffix ? `${suffix}${bodyTxt}` : bodyTxt;
      }
    });
  }
  setInterval(refreshVisibleHomeTimes, 30000);

  // Lazy, cached, concurrency-limited PDF thumbnail rendering (deferred while splash is active)
  const pdfThumbCache = new Map();
  const thumbQueue = [];
  let thumbInFlight = 0;
  let thumbObserver = null;
  let thumbPumpTimer = null;
  let thumbIdleId = null;
  const maxThumbConcurrency = (window.AndroidBridge || window.innerWidth <= 900) ? 2 : 3;
  const failedThumbKeys = new Set();
  let currentThumbGen = 0;
  let homeReadyTimer = null;
  let homeRefreshSeq = 0;
  let inFlightHomeRefresh = null;
  const THUMB_DB_NAME = 'lotusx_thumb_cache_v1';
  const THUMB_STORE = 'thumbs';
  const THUMB_MAX_ENTRIES = 60;
  let thumbDbPromise = null;
  let homeThumbsHydrated = false;
  let homeThumbsReadyEmitted = false;

  async function clearAllThumbCaches() {
    currentThumbGen++;
    pdfThumbCache.clear();
    failedThumbKeys.clear();
    thumbQueue.length = 0;
    try {
      const db = await openThumbDb();
      if (db) {
        await new Promise((resolve) => {
          try {
            const tx = db.transaction(THUMB_STORE, 'readwrite');
            tx.objectStore(THUMB_STORE).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          } catch { resolve(); }
        });
      }
    } catch {}
  }

  function emitHomeThumbsReady() {
    if (homeReadyTimer) { clearTimeout(homeReadyTimer); homeReadyTimer = null; }
    if (homeThumbsReadyEmitted) return;
    homeThumbsReadyEmitted = true;
    window.__lsHomeThumbsReady = true;
    window.__lsHomeReady = true;
    window.dispatchEvent(new CustomEvent('ls-home-thumbs-ready'));
    window.dispatchEvent(new CustomEvent('ls-home-ready'));
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.onHomeReady === 'function') {
        window.AndroidBridge.onHomeReady();
      }
    } catch (_) {}
  }

  function makeThumbKey(p) {
    if (!p || !p.pdfUrl) return '';
    return `${p.name || ''}::${p.pdfUrl}::${p.updatedAt || 0}`;
  }

  function openThumbDb() {
    if (thumbDbPromise) return thumbDbPromise;
    if (typeof indexedDB === 'undefined') {
      thumbDbPromise = Promise.resolve(null);
      return thumbDbPromise;
    }
    thumbDbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(THUMB_DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(THUMB_STORE)) {
            db.createObjectStore(THUMB_STORE, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return thumbDbPromise;
  }

  function isValidThumbDataUrl(dataUrl) {
    return typeof dataUrl === 'string' && dataUrl.startsWith('data:image/') && dataUrl.length > 500;
  }

  async function hydrateThumbCache() {
    if (homeThumbsHydrated) return;
    homeThumbsHydrated = true;
    try {
      const db = await openThumbDb();
      if (db) {
        await new Promise((resolve) => {
          try {
            const tx = db.transaction(THUMB_STORE, 'readwrite');
            const st = tx.objectStore(THUMB_STORE);
            const req = st.getAll();
            req.onsuccess = () => {
              const rows = Array.isArray(req.result) ? req.result : [];
              rows.sort((a, b) => (a.ts || 0) - (b.ts || 0));
              for (const row of rows.slice(-THUMB_MAX_ENTRIES)) {
                if (row && row.key && isValidThumbDataUrl(row.dataUrl)) {
                  pdfThumbCache.set(row.key, row.dataUrl);
                } else if (row && row.key) {
                  try { st.delete(row.key); } catch {}
                }
              }
              resolve();
            };
            req.onerror = () => resolve();
          } catch {
            resolve();
          }
        });
      }
    } catch {}
  }

  async function persistThumbEntry(key, projectName, dataUrl) {
    if (!key || !isValidThumbDataUrl(dataUrl)) return;
    try {
      const db = await openThumbDb();
      if (!db) return;
      const tx = db.transaction(THUMB_STORE, 'readwrite');
      const st = tx.objectStore(THUMB_STORE);
      const allReq = st.getAll();
      allReq.onsuccess = () => {
        const rows = Array.isArray(allReq.result) ? allReq.result : [];
        if (projectName) {
          for (const r of rows) {
            if (r.project === projectName && r.key !== key) {
              try { st.delete(r.key); } catch {}
            }
          }
        }
        try { st.put({ key, project: projectName || '', dataUrl, ts: Date.now() }); } catch {}
        if (rows.length >= THUMB_MAX_ENTRIES) {
          rows.sort((a, b) => (a.ts || 0) - (b.ts || 0));
          for (const old of rows.slice(0, rows.length - THUMB_MAX_ENTRIES + 1)) {
            try { st.delete(old.key); } catch {}
          }
        }
      };
    } catch {}
  }

  // Kick off cache hydration immediately on script load (during splash)
  hydrateThumbCache();

  function scheduleThumbPump(delayMs = 0) {
    if (!thumbQueue.length || thumbInFlight >= maxThumbConcurrency) return;
    if (thumbPumpTimer || thumbIdleId) return;

    const run = () => {
      thumbPumpTimer = null;
      thumbIdleId = null;
      pumpThumbQueue();
    };

    thumbPumpTimer = setTimeout(run, Math.max(0, delayMs));
  }

  function getDocTypeIconSvg(docType) {
    const t = String(docType || '').toLowerCase();
    if (t.includes('beamer') || t.includes('slide') || t.includes('presentation')) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>';
    }
    if (t.includes('book') || t.includes('thesis') || t.includes('report')) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>';
  }

  function createThumbSkeleton(isRow = false) {
    const skel = document.createElement('div');
    skel.className = 'proj-thumb-skeleton' + (isRow ? ' compact' : '');
    skel.setAttribute('aria-hidden', 'true');
    skel.innerHTML = `
      <div class="proj-skel-sheet">
        <div class="proj-skel-bar title"></div>
        <div class="proj-skel-bar full"></div>
        <div class="proj-skel-bar med"></div>
        <div class="proj-skel-bar full"></div>
        <div class="proj-skel-bar short"></div>
      </div>
    `;
    return skel;
  }

  function cleanTexPreviewText(raw) {
    return String(raw || '')
      .replace(/%[^\n]*/g, '')
      .replace(/\\(?:documentclass|usepackage|usetheme|usecolortheme|newcommand|renewcommand|setlength|pagestyle|input|include|bibliography|bibliographystyle)(?:\[[^\]]*\])?(?:\{[^}]*\})?/g, '')
      .replace(/\\(?:begin|end)\{[^}]*\}(?:\[[^\]]*\])?/g, '')
      .replace(/\\(?:textbf|textit|emph|underline|texttt|textsc|section\*?|subsection\*?|frametitle|title|author|date)\{([^}]*)\}/g, '$1')
      .replace(/\\[a-zA-Z@]+\*?(?:\[[^\]]*\])?/g, ' ')
      .replace(/[{}~]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function createEmptyPaperPreview(projectOrDocType, isRow = false) {
    const isObj = projectOrDocType && typeof projectOrDocType === 'object';
    const docType = String((isObj ? projectOrDocType.docType : projectOrDocType) || 'LaTeX');
    const isBeamer = /beamer|slide|presentation/i.test(docType);
    const title = isObj ? cleanTexPreviewText(projectOrDocType.title || projectOrDocType.name || '') : '';
    const snippet = isObj ? cleanTexPreviewText(projectOrDocType.snippet || '').slice(0, 140) : '';
    const wrap = document.createElement('div');
    wrap.className = 'proj-empty-paper' + (isRow ? ' compact' : '');
    const sheet = document.createElement('div');
    sheet.className = 'proj-paper-sheet' + (isBeamer ? ' is-beamer' : '') + (isRow ? '' : ' is-tex-card');
    if (isRow) {
      sheet.innerHTML = `<div class="proj-paper-icon">${getDocTypeIconSvg(docType)}</div>`;
    } else {
      const clsEl = document.createElement('div');
      clsEl.className = 'proj-paper-cls';
      clsEl.textContent = docType;
      sheet.appendChild(clsEl);
      if (title) {
        const tEl = document.createElement('div');
        tEl.className = 'proj-paper-title';
        tEl.textContent = title;
        sheet.appendChild(tEl);
      }
      if (snippet && snippet !== title) {
        const sEl = document.createElement('div');
        sEl.className = 'proj-paper-snippet';
        sEl.textContent = snippet;
        sheet.appendChild(sEl);
      } else if (!title) {
        const ic = document.createElement('div');
        ic.className = 'proj-paper-icon';
        ic.innerHTML = getDocTypeIconSvg(docType);
        sheet.appendChild(ic);
      }
      const lbl = document.createElement('div');
      lbl.className = 'proj-paper-label';
      lbl.textContent = 'Not compiled yet';
      sheet.appendChild(lbl);
    }
    wrap.appendChild(sheet);
    return wrap;
  }

  function cacheThumbDataUrl(cacheKey, projectName, dataUrl) {
    if (!cacheKey || !isValidThumbDataUrl(dataUrl)) return;
    if (pdfThumbCache.size >= THUMB_MAX_ENTRIES) {
      const firstKey = pdfThumbCache.keys().next().value;
      if (firstKey) pdfThumbCache.delete(firstKey);
    }
    pdfThumbCache.set(cacheKey, dataUrl);
    persistThumbEntry(cacheKey, projectName, dataUrl);
  }

  function attachEmptyFallback(slotEl, thumb, meta) {
    if (slotEl && slotEl.parentNode) slotEl.remove();
    if (thumb) {
      thumb.querySelectorAll('.proj-thumb-skeleton').forEach(el => el.remove());
      if (!thumb.querySelector('.proj-empty-paper')) {
        const badge = thumb.querySelector('.proj-badge');
        const emptyEl = createEmptyPaperPreview(meta.project || meta.docType || 'LaTeX', Boolean(meta.isRow));
        if (badge) thumb.insertBefore(emptyEl, badge);
        else thumb.appendChild(emptyEl);
      }
    }
  }

  function pumpThumbQueue() {
    while (thumbInFlight < maxThumbConcurrency && thumbQueue.length) {
      const task = thumbQueue.shift();
      if (!task.slot.isConnected || task.gen !== currentThumbGen) {
        if (typeof task.onDone === 'function') task.onDone();
        continue;
      }
      thumbInFlight++;
      renderPdfThumbNow(task.slot, task.url, task.targetWidth, { ...task.meta, gen: task.gen })
        .finally(() => {
          thumbInFlight--;
          if (typeof task.onDone === 'function') task.onDone();
          scheduleThumbPump(0);
        });
    }
  }

  async function renderPdfThumbNow(slotEl, url, targetWidth, meta = {}) {
    const thumb = meta.thumb || slotEl.parentNode;
    const cacheKey = meta.cacheKey || url;
    const projectName = meta.projectName || '';
    const gen = typeof meta.gen === 'number' ? meta.gen : currentThumbGen;
    const clearSkel = () => {
      if (thumb) thumb.querySelectorAll('.proj-thumb-skeleton').forEach(el => el.remove());
    };
    const mountImg = (dataUrl) => {
      const img = document.createElement('img');
      img.className = 'proj-thumb-img loaded';
      img.alt = '';
      img.decoding = 'async';
      img.onerror = () => {
        pdfThumbCache.delete(cacheKey);
        failedThumbKeys.add(cacheKey);
        img.remove();
        attachEmptyFallback(null, thumb, meta);
      };
      img.src = dataUrl;
      if (slotEl.parentNode) slotEl.replaceWith(img);
      else if (thumb && !thumb.querySelector('.proj-thumb-img')) {
        const badge = thumb.querySelector('.proj-badge');
        if (badge) thumb.insertBefore(img, badge);
        else thumb.appendChild(img);
      }
      clearSkel();
    };

    if (pdfThumbCache.has(cacheKey)) {
      const cachedUrl = pdfThumbCache.get(cacheKey);
      if (isValidThumbDataUrl(cachedUrl)) {
        mountImg(cachedUrl);
        return;
      }
      pdfThumbCache.delete(cacheKey);
    }
    if (failedThumbKeys.has(cacheKey) || typeof pdfjsLib === 'undefined') {
      attachEmptyFallback(slotEl, thumb, meta);
      return;
    }

    let loadingTask = null;
    let doc = null;
    let page = null;
    let offCanvas = null;
    try {
      loadingTask = pdfjsLib.getDocument(url);
      doc = await loadingTask.promise;
      if (gen !== currentThumbGen || !slotEl.isConnected) return;
      page = await doc.getPage(1);
      if (gen !== currentThumbGen || !slotEl.isConnected) return;
      const vp1 = page.getViewport({ scale: 1 });
      const scale = Math.min(1.4, Math.max(0.25, targetWidth / Math.max(1, vp1.width)));
      const vp = page.getViewport({ scale });
      offCanvas = document.createElement('canvas');
      offCanvas.width = Math.max(1, Math.floor(vp.width));
      offCanvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = offCanvas.getContext('2d', { alpha: false });
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, offCanvas.width, offCanvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      if (gen !== currentThumbGen || !slotEl.isConnected) return;
      const dataUrl = offCanvas.toDataURL('image/jpeg', 0.82);
      if (!isValidThumbDataUrl(dataUrl)) {
        failedThumbKeys.add(cacheKey);
        attachEmptyFallback(slotEl, thumb, meta);
        return;
      }
      cacheThumbDataUrl(cacheKey, projectName, dataUrl);
      mountImg(dataUrl);
    } catch {
      failedThumbKeys.add(cacheKey);
      if (gen === currentThumbGen) attachEmptyFallback(slotEl, thumb, meta);
    } finally {
      if (offCanvas) {
        try { offCanvas.width = 0; offCanvas.height = 0; } catch {}
        offCanvas = null;
      }
      try { page?.cleanup?.(); } catch {}
      try { doc?.destroy?.(); } catch {}
      try { loadingTask?.destroy?.(); } catch {}
    }
  }

  function queuePdfThumb(slotEl, url, targetWidth, meta = {}) {
    const cacheKey = meta.cacheKey || url;
    const gen = currentThumbGen;
    if (pdfThumbCache.has(cacheKey)) {
      renderPdfThumbNow(slotEl, url, targetWidth, { ...meta, gen });
      if (typeof meta.onDone === 'function') meta.onDone();
      return;
    }
    if (failedThumbKeys.has(cacheKey)) {
      attachEmptyFallback(slotEl, meta.thumb || slotEl.parentNode, meta);
      if (typeof meta.onDone === 'function') meta.onDone();
      return;
    }
    if (meta.eager) {
      thumbQueue.push({ slot: slotEl, url, targetWidth, meta, gen, onDone: meta.onDone });
      scheduleThumbPump(0);
      return;
    }
    slotEl._thumbMeta = { url, targetWidth, meta, gen };
    if (!thumbObserver && typeof IntersectionObserver === 'function') {
      thumbObserver = new IntersectionObserver((entries) => {
        for (const ent of entries) {
          if (!ent.isIntersecting) continue;
          const el = ent.target;
          thumbObserver.unobserve(el);
          const m = el._thumbMeta;
          if (!m || m.gen !== currentThumbGen) continue;
          thumbQueue.push({ slot: el, url: m.url, targetWidth: m.targetWidth, meta: m.meta, gen: m.gen, onDone: m.meta.onDone });
          scheduleThumbPump(0);
        }
      }, { root: document.getElementById('homeBody'), rootMargin: '240px' });
    }
    if (thumbObserver) thumbObserver.observe(slotEl);
    else {
      thumbQueue.push({ slot: slotEl, url, targetWidth, meta, gen, onDone: meta.onDone });
      scheduleThumbPump(0);
    }
  }

  function makeActionButtons(p) {
    const wrap = document.createElement('div');
    wrap.className = 'proj-actions';

    const ren = document.createElement('button');
    ren.title = 'Rename project';
    ren.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
    ren.onclick = async (e) => {
      e.stopPropagation();
      const nn = (await window.lsPrompt('Rename project:', p.name));
      if (nn === null || nn === undefined || !nn.trim() || nn.trim() === p.name) return;
      const check = window.lsValidateProjectName ? window.lsValidateProjectName(nn) : { ok: true, name: nn.trim() };
      if (!check.ok) return (await window.lsAlert(check.error, { title: 'Invalid Project Name' }));
      const res = await fetch(`/api/projects/${encodeURIComponent(p.name)}/rename`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newName: check.name })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) return (await window.lsAlert(data.error || 'Rename failed'));
      const loc = loadLocalOpened();
      if (loc[p.name]) { loc[data.name] = loc[p.name]; delete loc[p.name]; saveLocalOpened(loc); }
      await loadProjects(currentProject === p.name ? data.name : currentProject);
      await refreshHome();
    };

    const exp = document.createElement('button');
    exp.title = 'Export .zip';
    exp.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
    exp.onclick = (e) => {
      e.stopPropagation();
      window.__lsWebDownload(`/api/projects/${encodeURIComponent(p.name)}/export-zip`, `${p.name}.zip`);
    };

    const del = document.createElement('button');
    del.className = 'del';
    del.title = 'Delete project';
    del.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>';
    del.onclick = async (e) => {
      e.stopPropagation();
      if (!(await window.lsConfirm(`Delete entire project "${p.name}"? This cannot be undone.`))) return;
      const res = await fetch(`/api/projects/${encodeURIComponent(p.name)}`, { method: 'DELETE' });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        return (await window.lsAlert(d.error || 'Could not delete project.'));
      }
      const loc = loadLocalOpened();
      if (loc[p.name]) { delete loc[p.name]; saveLocalOpened(loc); }
      try { window.__lsClearLocalDraft?.(p.name); } catch {}
      try { window.__lsClearDocCache?.(p.name); } catch {}
      try {
        const rawTabs = JSON.parse(localStorage.getItem('latex_open_tabs_v1') || '{}');
        if (rawTabs && typeof rawTabs === 'object' && p.name in rawTabs) {
          delete rawTabs[p.name];
          localStorage.setItem('latex_open_tabs_v1', JSON.stringify(rawTabs));
        }
      } catch {}
      if (window.__lsLastHomeProject === p.name) window.__lsLastHomeProject = null;
      if (currentProject === p.name) {
        window.lsResetWorkspaceState?.('project-deleted', { clearEditor: true, clearProject: true });
      }
      await loadProjects();
      await refreshHome();
    };

    wrap.append(ren, exp, del);
    return wrap;
  }

  async function openProjectFromHome(name) {
    recordProjectOpened(name, null, true);
    closeHome();
    const sel = document.getElementById('projectSelect');
    const hasOpt = sel && [...sel.options].some(o => o.value === name);
    if (!currentProject || !hasOpt) {
      if (typeof loadProjects === 'function') await loadProjects(name);
      return;
    }
    if (name !== currentProject) {
      sel.value = name;
      if (sel._lsSyncBtn) sel._lsSyncBtn();
      sel.dispatchEvent(new Event('change'));
    }
  }

  function renderHomeItems() {
    const q = document.getElementById('homeSearch').value.trim().toLowerCase();
    const sort = ['opened', 'updated', 'name'].includes(settings.homeSort) ? settings.homeSort : 'opened';
    const view = settings.homeView || 'gallery';
    const localOpened = loadLocalOpened();

    document.getElementById('viewGalleryBtn').classList.toggle('active', view === 'gallery');
    document.getElementById('viewListBtn').classList.toggle('active', view === 'list');
    document.getElementById('homeSort').value = sort;

    let list = cachedProjects.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.title && p.title.toLowerCase().includes(q)) ||
      (p.docType && p.docType.toLowerCase().includes(q))
    );
    const getOpened = (p) => Math.max(Number(p.lastOpenedAt) || 0, (localOpened[p.name] && Number(localOpened[p.name].ts)) || 0);
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'updated') list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    else list.sort((a, b) => (Math.max(getOpened(b), b.updatedAt || 0)) - (Math.max(getOpened(a), a.updatedAt || 0)));

    document.getElementById('homeSummarySub').textContent =
      `${list.length} project${list.length === 1 ? '' : 's'} stored locally on this device`;

    const body = document.getElementById('homeBody');
    body.innerHTML = '';
    thumbQueue.length = 0;
    if (thumbObserver) thumbObserver.disconnect();

    if (!list.length) {
      body.innerHTML = '<div class="empty-state">No projects found. Tap <b>New Project</b> to create one.</div>';
      emitHomeThumbsReady();
      return;
    }

    const container = document.createElement('div');
    container.className = view === 'gallery' ? 'proj-grid' : 'proj-list';

    const FIRST_ROW_LIMIT = 6;
    const eagerTargets = list.slice(0, FIRST_ROW_LIMIT).filter(p => Boolean(p.pdfUrl));
    let pendingFirstRow = eagerTargets.length;
    if (homeReadyTimer) { clearTimeout(homeReadyTimer); homeReadyTimer = null; }
    const onFirstRowDone = () => {
      pendingFirstRow--;
      if (pendingFirstRow <= 0) emitHomeThumbsReady();
    };
    if (pendingFirstRow === 0) {
      emitHomeThumbsReady();
    } else if (!homeThumbsReadyEmitted) {
      homeReadyTimer = setTimeout(() => emitHomeThumbsReady(), 5000);
    }

    const pendingThumbJobs = [];

    list.forEach((p, idx) => {
      const tInfo = formatTimeLabel(p, localOpened);
      const cacheKey = makeThumbKey(p);
      const isEager = idx < FIRST_ROW_LIMIT && Boolean(p.pdfUrl);
      if (view === 'gallery') {
        const card = document.createElement('div');
        card.className = 'proj-card' + (p.name === currentProject ? ' current' : '');
        card.dataset.p18Enriched = '1';
        card.dataset.p18Badge = p.docType || 'LaTeX';
        card.dataset.p18Title = p.title || '';
        card.dataset.p18Root = p.rootFile || p.mainTex || '';
        card.onclick = () => openProjectFromHome(p.name);

        const thumb = document.createElement('div');
        thumb.className = 'proj-thumb';
        if (p.pdfUrl) {
          if (!pdfThumbCache.has(cacheKey) && !failedThumbKeys.has(cacheKey)) {
            thumb.appendChild(createThumbSkeleton(false));
          }
          const slot = document.createElement('div');
          slot.className = 'proj-thumb-slot';
          thumb.appendChild(slot);
          pendingThumbJobs.push({
            slot,
            url: p.pdfUrl,
            targetWidth: 340,
            meta: {
              thumb,
              cacheKey,
              projectName: p.name,
              docType: p.docType || 'LaTeX',
              project: p,
              isRow: false,
              eager: isEager,
              onDone: isEager ? onFirstRowDone : undefined
            }
          });
        } else {
          thumb.appendChild(createEmptyPaperPreview(p, false));
        }
        const badge = document.createElement('span');
        badge.className = 'proj-badge';
        badge.textContent = p.docType || 'LaTeX';
        thumb.appendChild(badge);

        const info = document.createElement('div');
        info.className = 'proj-card-info';
        const nameRow = document.createElement('div');
        nameRow.className = 'proj-name-row';
        const nm = document.createElement('div');
        nm.className = 'proj-name';
        nm.textContent = p.name;
        nameRow.append(nm, makeActionButtons(p));

        const sub = document.createElement('div');
        sub.className = 'proj-sub';
        sub.textContent = p.title || p.mainTex || 'No .tex file yet';

        const meta = document.createElement('div');
        meta.className = 'proj-meta-row';
        const cntSpan = document.createElement('span');
        cntSpan.textContent = `${p.fileCount} file${p.fileCount === 1 ? '' : 's'}`;
        const timeSpan = document.createElement('span');
        timeSpan.textContent = tInfo.text;
        timeSpan.title = tInfo.title;
        if (tInfo.ts) { timeSpan.dataset.homeTs = String(tInfo.ts); timeSpan.dataset.homePrefix = tInfo.prefix; }
        meta.append(cntSpan, timeSpan);

        info.append(nameRow, sub, meta);
        card.append(thumb, info);
        container.appendChild(card);
      } else {
        const row = document.createElement('div');
        row.className = 'proj-row' + (p.name === currentProject ? ' current' : '');
        row.dataset.p18Enriched = '1';
        row.dataset.p18Badge = p.docType || 'LaTeX';
        row.dataset.p18Title = p.title || '';
        row.dataset.p18Root = p.rootFile || p.mainTex || '';
        row.onclick = () => openProjectFromHome(p.name);

        const thumb = document.createElement('div');
        thumb.className = 'proj-row-thumb';
        if (p.pdfUrl) {
          if (!pdfThumbCache.has(cacheKey) && !failedThumbKeys.has(cacheKey)) {
            thumb.appendChild(createThumbSkeleton(true));
          }
          const slot = document.createElement('div');
          slot.className = 'proj-thumb-slot';
          thumb.appendChild(slot);
          pendingThumbJobs.push({
            slot,
            url: p.pdfUrl,
            targetWidth: 140,
            meta: {
              thumb,
              cacheKey,
              projectName: p.name,
              docType: p.docType || 'LaTeX',
              project: p,
              isRow: true,
              eager: isEager,
              onDone: isEager ? onFirstRowDone : undefined
            }
          });
        } else {
          thumb.appendChild(createEmptyPaperPreview(p, true));
        }

        const main = document.createElement('div');
        main.className = 'proj-row-main';
        const top = document.createElement('div');
        top.className = 'proj-row-top';
        const nm = document.createElement('div');
        nm.className = 'proj-name';
        nm.textContent = p.name;
        const pill = document.createElement('span');
        pill.className = 'proj-pill';
        pill.textContent = p.docType || 'LaTeX';
        top.append(nm, pill);

        const sub = document.createElement('div');
        sub.className = 'proj-sub';
        sub.textContent = p.title || p.mainTex || 'LaTeX Document';
        main.append(top, sub);

        const meta = document.createElement('div');
        meta.className = 'proj-row-meta';
        meta.title = tInfo.title;
        meta.textContent = `${p.fileCount} files · ${tInfo.text}`;
        if (tInfo.ts) {
          meta.dataset.homeTs = String(tInfo.ts);
          meta.dataset.homePrefix = tInfo.prefix;
          meta.dataset.homeSuffix = `${p.fileCount} files · `;
        }

        row.append(thumb, main, meta, makeActionButtons(p));
        container.appendChild(row);
      }
    });

    body.appendChild(container);
    for (const job of pendingThumbJobs) {
      queuePdfThumb(job.slot, job.url, job.targetWidth, job.meta);
    }
  }

  // Fallback loader if /api/projects-summary is ever unavailable
  async function loadSummaryFallback() {
    const names = await (await fetch('/api/projects')).json();
    return Promise.all(names.map(async (name) => {
      const files = await (await fetch(`/api/projects/${encodeURIComponent(name)}/files`)).json();
      const texFiles = files.filter(f => f.endsWith('.tex'));
      const mainTex = texFiles.includes('main.tex') ? 'main.tex' : (texFiles[0] || null);
      const pdfFiles = files.filter(f => f.toLowerCase().endsWith('.pdf'));
      // 3-tier PDF lookup: (1) mainTex matching pdf, (2) main.pdf / */main.pdf, (3) first available pdf
      const mainBase = mainTex ? mainTex.replace(/\.tex$/i, '') : '';
      const mainLeaf = mainBase.split('/').pop();
      const pdfRel =
        (mainBase && pdfFiles.find(f => f === `${mainBase}.pdf`)) ||
        (mainLeaf && pdfFiles.find(f => f.endsWith(`/${mainLeaf}.pdf`) || f === `${mainLeaf}.pdf`)) ||
        pdfFiles.find(f => f === 'main.pdf' || f.endsWith('/main.pdf')) ||
        pdfFiles[0] || null;
      let snippet = '', docType = 'LaTeX', title = '';
      if (mainTex) {
        const fd = await (await fetch(`/api/projects/${encodeURIComponent(name)}/file?name=${encodeURIComponent(mainTex)}`)).json();
        const raw = fd.content || '';
        const cm = raw.match(/\\documentclass(?:\[[^\]]*\])?\{([^}]+)\}/);
        if (cm) docType = cm[1].charAt(0).toUpperCase() + cm[1].slice(1);
        const tm = raw.match(/\\title(?:\[[^\]]*\])?\{([^}\n]+)\}/);
        if (tm) title = tm[1].trim();
        snippet = raw.split(/\r?\n/).filter(l => l.trim()).slice(0, 10).join('\n');
      }
      const pdfUrl = pdfRel ? `/files/${encodeURIComponent(name)}/${pdfRel.split('/').map(encodeURIComponent).join('/')}` : null;
      return { name, fileCount: files.length, updatedAt: 0, lastOpenedAt: null, lastOpenedFile: null, mainTex, docType, title, snippet, pdfUrl };
    }));
  }

  async function syncProjectSelectOptions(projects) {
    try {
      const sel = document.getElementById('projectSelect');
      if (!sel || !Array.isArray(projects)) return;
      const cur = sel.value;
      const names = projects.map(p => typeof p === 'string' ? p : p.name).filter(Boolean);
      const existing = [...sel.options].map(o => o.value);
      if (names.length === existing.length && names.every((n, i) => n === existing[i])) return;
      sel.innerHTML = '';
      names.forEach(n => {
        const opt = document.createElement('option');
        opt.value = n;
        opt.textContent = n;
        sel.appendChild(opt);
      });
      if (cur && names.includes(cur)) sel.value = cur;
      if (typeof sel._lsSyncBtn === 'function') sel._lsSyncBtn();
    } catch {}
  }

  async function refreshHome(opts = {}) {
    const force = Boolean(opts && opts.force);
    if (!force && inFlightHomeRefresh) return inFlightHomeRefresh;
    const seq = ++homeRefreshSeq;
    const task = (async () => {
      try {
        await hydrateThumbCache();
        const qs = force ? `?t=${Date.now()}` : '';
        const res = await fetch('/api/projects-summary' + qs, { cache: force ? 'no-store' : 'default' });
        const ct = res.headers.get('content-type') || '';
        let nextList;
        if (res.ok && ct.includes('application/json')) {
          nextList = await res.json();
        } else {
          nextList = await loadSummaryFallback();
        }
        if (seq !== homeRefreshSeq) return;
        cachedProjects = Array.isArray(nextList) ? nextList : [];
        renderHomeItems();
      } catch (err) {
        if (seq !== homeRefreshSeq) return;
        document.getElementById('homeBody').innerHTML = `<div class="empty-state">Failed to load projects: ${err.message}</div>`;
        emitHomeThumbsReady();
      } finally {
        if (seq === homeRefreshSeq) {
          inFlightHomeRefresh = null;
          if (!window.__lsHomeThumbsReady && !homeReadyTimer) {
            homeReadyTimer = setTimeout(() => emitHomeThumbsReady(), 5000);
          }
        }
      }
    })();
    inFlightHomeRefresh = task;
    return task;
  }
  window.renderHomeDashboard = refreshHome;

  let _openingHome = false;
  async function openHome() {
    if (_openingHome) return;
    _openingHome = true;
    try {
      const preConfirmed = Boolean(window.__lsHomeExitConfirmed);
      window.__lsHomeExitConfirmed = false;
      const dirty = typeof isDirty !== 'undefined' && Boolean(isDirty);
      if (!preConfirmed) {
        if (typeof window.lsConfirmHomeExit === 'function') {
          const res = await window.lsConfirmHomeExit(dirty);
          if (res === 'cancel') return;
          if (res === 'save' && typeof doManualSave === 'function') {
            await doManualSave();
          } else if (res === 'discard' && typeof isDirty !== 'undefined') {
            isDirty = false;
          }
        } else if (dirty && typeof window.confirmUnsavedChanges === 'function') {
          const ok = await window.confirmUnsavedChanges('returning to Home');
          if (!ok) return;
        } else if (dirty) {
          await doManualSave();
        }
      }
      if (typeof currentProject !== 'undefined' && currentProject) {
        window.__lsLastHomeProject = currentProject;
      }
      try {
        window.lsResetWorkspaceState?.('exit-home', { clearEditor: true, clearProject: true });
      } catch {}
      homeEl.classList.add('open');
      if (typeof window.syncThemeIcons === 'function') window.syncThemeIcons();
      await refreshHome();
    } finally {
      _openingHome = false;
    }
  }
  window.openHome = openHome;
  async function closeHome() {
    homeEl.classList.remove('open');
    if (typeof currentProject !== 'undefined' && !currentProject && window.__lsLastHomeProject && typeof loadProjects === 'function') {
      try {
        if (cachedProjects.some(p => p.name === window.__lsLastHomeProject)) {
          await loadProjects(window.__lsLastHomeProject);
        }
      } catch {}
    }
    cm.refresh();
  }

  brandWrap.onclick = openHome;
  const _hb = document.getElementById('homeBackBtn'); if (_hb) _hb.onclick = () => { closeHome(); };
  const _hRefBtn = document.getElementById('homeRefreshBtn');
  if (_hRefBtn) {
    let _refreshing = false;
    _hRefBtn.onclick = async () => {
      if (_refreshing) return;
      _refreshing = true;
      const start = Date.now();
      _hRefBtn.classList.add('spinning');
      _hRefBtn.disabled = true;
      try {
        await clearAllThumbCaches();
        try {
          const pr = await fetch(`/api/projects?t=${Date.now()}`, { cache: 'no-store' });
          if (pr.ok) {
            const pNames = await pr.json();
            await syncProjectSelectOptions(pNames);
          }
        } catch {}
        await refreshHome({ force: true });
        if (typeof window.__lsRefreshHomeEnrichment === 'function') {
          await window.__lsRefreshHomeEnrichment(true);
        }
      } finally {
        const wait = Math.max(0, 480 - (Date.now() - start));
        setTimeout(() => {
          _hRefBtn.classList.remove('spinning');
          _hRefBtn.disabled = false;
          _refreshing = false;
        }, wait);
      }
    };
  }
  document.getElementById('homeSettingsBtn').onclick = openGeneralSettings;
  document.getElementById('homeThemeBtn').onclick = (e) => {
    if (typeof window.toggleStudioTheme === 'function') window.toggleStudioTheme(e.currentTarget);
    else document.getElementById('themeToggleBtn')?.click();
  };
  document.getElementById('homeNewProjBtn').onclick = () => {
    document.getElementById('newProjectBtn').click();
  };
  document.getElementById('createProjBtn').addEventListener('click', () => {
    setTimeout(() => { if (homeEl.classList.contains('open')) closeHome(); }, 350);
  });
  document.getElementById('homeSearch').addEventListener('input', renderHomeItems);
  document.getElementById('homeSort').addEventListener('change', (e) => {
    settings.homeSort = e.target.value;
    saveSettings();
    renderHomeItems();
  });
  document.getElementById('viewGalleryBtn').onclick = () => {
    settings.homeView = 'gallery';
    saveSettings();
    renderHomeItems();
  };
  document.getElementById('viewListBtn').onclick = () => {
    settings.homeView = 'list';
    saveSettings();
    renderHomeItems();
  };

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (gModalBg.classList.contains('open')) gModalBg.classList.remove('open');
      // Home stays open until a project is picked
    }
  });

  applySettings();
  updateEditorStats();
})();
