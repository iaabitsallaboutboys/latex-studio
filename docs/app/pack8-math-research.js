(() => {
  const PEEK_KEY = 'latex_ref_peek_v1';
  const NOT_META_KEY = 'latex_notation_meta_v1';
  let peekEnabled = localStorage.getItem(PEEK_KEY) !== '0';

  function loadProjNotMeta() {
    try {
      const all = JSON.parse(localStorage.getItem(NOT_META_KEY) || '{}');
      const cur = all[currentProject] || {};
      return {
        desc: cur.desc || {},
        custom: Array.isArray(cur.custom) ? cur.custom : [],
        hidden: Array.isArray(cur.hidden) ? cur.hidden : [],
        rename: cur.rename || {}
      };
    } catch { return { desc: {}, custom: [], hidden: [], rename: {} }; }
  }
  function saveProjNotMeta(meta) {
    if (!currentProject) return;
    try {
      const all = JSON.parse(localStorage.getItem(NOT_META_KEY) || '{}');
      all[currentProject] = meta;
      localStorage.setItem(NOT_META_KEY, JSON.stringify(all));
    } catch {}
  }

  let analysisCache = { project: null, data: null, fetchedAt: 0 };
  let activeTab = 'graph';
  let selectedNodeId = null;
  let graphFilter = 'all';
  let graphZoom = 1;
  let graphPanX = 24, graphPanY = 24;
  let lintFilter = 'all';
  let notationSub = 'symbols';
  let showLayoutMacros = false;
  let showHiddenNotations = false;
  let notationKindFilter = 'all';
  let glossaryStyle = 'tabular';
  const glossarySelected = new Set();

  const TYPE_COLORS = {
    definition:  { bg: 'rgba(14, 165, 233, 0.16)', border: '#38bdf8', text: '#7dd3fc', lightBg: '#e0f2fe', lightText: '#0369a1' },
    axiom:       { bg: 'rgba(20, 184, 166, 0.16)', border: '#2dd4bf', text: '#5eead4', lightBg: '#ccfbf1', lightText: '#0f766e' },
    lemma:       { bg: 'rgba(245, 158, 11, 0.16)', border: '#fbbf24', text: '#fde68a', lightBg: '#fef3c7', lightText: '#92400e' },
    proposition: { bg: 'rgba(var(--accent-rgb), 0.18)', border: 'var(--accent-hover)', text: '#ddd6fe', lightBg: 'var(--accent-light)', lightText: 'var(--accent-dark)' },
    theorem:     { bg: 'rgba(16, 185, 129, 0.18)', border: '#34d399', text: '#a7f3d0', lightBg: '#d1fae5', lightText: '#065f46' },
    corollary:   { bg: 'rgba(var(--accent-rgb), 0.2)',  border: 'var(--accent-hover)', text: 'var(--accent-light)', lightBg: 'var(--accent-light)', lightText: 'var(--accent-dark)' },
    conjecture:  { bg: 'rgba(244, 63, 94, 0.16)',  border: '#fb7185', text: '#fecdd3', lightBg: '#ffe4e6', lightText: '#9f1239' },
    claim:       { bg: 'rgba(251, 146, 60, 0.16)', border: '#fb923c', text: '#fed7aa', lightBg: '#ffedd5', lightText: '#9a3412' },
    other:       { bg: 'rgba(148, 163, 184, 0.14)', border: '#94a3b8', text: '#cbd5e1', lightBg: '#f1f5f9', lightText: '#334155' }
  };

  const style = document.createElement('style');
  style.textContent = `
    #edResearchBtn span { display: none; }
    @media (min-width: 1380px) { #edResearchBtn span { display: inline; } }

    .lint-stat-badge {
      display: none; align-items: center; gap: 4px; height: 20px; padding: 0 7px;
      border-radius: 99px; font-size: 11px; font-weight: 600; cursor: pointer;
      border: 1px solid rgba(251, 191, 36, 0.38); background: rgba(251, 191, 36, 0.12); color: #fcd34d;
    }
    .lint-stat-badge.show { display: inline-flex; }
    .lint-stat-badge.has-err { border-color: rgba(248, 113, 113, 0.45); background: rgba(248, 113, 113, 0.16); color: #fca5a5; }
    [data-theme="light"] .lint-stat-badge { background: #fef3c7; color: #92400e; }
    [data-theme="light"] .lint-stat-badge.has-err { background: #fee2e2; color: #991b1b; }

    .ref-peek-card {
      position: fixed; z-index: 48; width: min(460px, 90vw); max-height: 290px;
      display: none; flex-direction: column; background: rgba(16, 20, 30, 0.97);
      backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(var(--accent-rgb), 0.42); border-radius: 11px;
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.65); overflow: hidden; font-size: 12.5px; color: var(--text);
    }
    .ref-peek-card.open { display: flex; }
    [data-theme="light"] .ref-peek-card {
      background: rgba(255, 255, 255, 0.98); border-color: rgba(var(--accent-rgb), 0.34);
      box-shadow: 0 14px 36px rgba(15, 23, 42, 0.18);
    }
    .ref-peek-head { padding: 7px 10px; border-bottom: 1px solid var(--border); background: rgba(var(--accent-rgb), 0.08); display: flex; align-items: center; gap: 7px; font-size: 11.5px; }
    .ref-peek-kind { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; padding: 2px 6px; border-radius: 99px; background: var(--accent-soft); color: var(--accent-light); }
    [data-theme="light"] .ref-peek-kind { color: var(--accent); }
    .ref-peek-kind.missing { background: rgba(248, 113, 113, 0.22); color: #fca5a5; }
    [data-theme="light"] .ref-peek-kind.missing { color: #b91c1c; }
    .ref-peek-title { font-weight: 600; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ref-peek-loc { font-family: monospace; font-size: 10.5px; color: var(--muted); white-space: nowrap; }
    .ref-peek-body { padding: 10px 12px; overflow-y: auto; line-height: 1.55; color: var(--text); }
    .ref-peek-body .katex { font-size: clamp(0.88rem, 0.84rem + 0.25vw, 1.04rem) !important; }
    .ref-peek-body .katex-display { margin: 4px 0; overflow-x: auto; overflow-y: hidden; max-width: 100%; }
    .ref-peek-foot { padding: 6px 10px; border-top: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: var(--muted); background: rgba(255, 255, 255, 0.015); }
    .ref-peek-foot button { height: 24px; padding: 0 9px; font-size: 11.5px; }

    #mathSuiteModal { z-index: 72 !important; }
    .ms-modal {
      width: 1060px !important;
      max-width: calc(100vw - 16px) !important;
      height: 88dvh;
      max-height: calc(100dvh - 16px) !important;
      padding: 0 !important;
      gap: 0 !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
      box-sizing: border-box;
    }
    .ms-modal * { box-sizing: border-box; }
    .ms-head {
      padding: 9px 14px;
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 7px;
      flex-shrink: 0;
      min-width: 0;
    }
    .ms-head-top {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-width: 0;
    }
    .ms-head-top h3 {
      margin: 0;
      font-size: 14.5px;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ms-head-top .spacer { flex: 1 1 auto; min-width: 4px; }
    .ms-head-top button { flex-shrink: 0; }
    .ms-tabs {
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
    .ms-tabs::-webkit-scrollbar { display: none; }
    .ms-tab {
      height: 27px;
      padding: 0 11px;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: var(--muted);
      font-size: 12px;
      font-weight: 500;
      gap: 6px;
      flex-shrink: 0;
      white-space: nowrap;
    }
    .ms-tab.active { background: var(--accent-soft); color: var(--text); font-weight: 600; }
    .ms-tab-cnt { font-size: 10.5px; padding: 0 5px; border-radius: 99px; background: rgba(255, 255, 255, 0.08); font-variant-numeric: tabular-nums; }
    [data-theme="light"] .ms-tab-cnt { background: rgba(15, 23, 42, 0.08); }
    .ms-pane { flex: 1 1 auto; min-height: 0; display: none; flex-direction: column; overflow: hidden; }
    .ms-pane.active { display: flex; }
    .ms-toolbar { padding: 8px 14px; border-bottom: 1px solid var(--border); background: rgba(255, 255, 255, 0.015); display: flex; align-items: center; gap: 7px; flex-wrap: wrap; flex-shrink: 0; }
    @media (max-width: 720px) {
      .ms-head { padding: 8px 10px; gap: 6px; }
      .ms-toolbar {
        flex-wrap: nowrap;
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
        padding: 7px 10px;
      }
      .ms-toolbar::-webkit-scrollbar { display: none; }
      .ms-toolbar > * { flex-shrink: 0; }
    }
    .ms-pill { height: 26px; padding: 0 9px; border-radius: 99px; font-size: 11.5px; background: var(--panel-2); border: 1px solid var(--border); color: var(--muted); white-space: nowrap; flex-shrink: 0; }
    .ms-pill.active { background: var(--accent-soft); border-color: var(--accent); color: var(--text); }
    .ms-pill.warn { border-color: rgba(251, 191, 36, 0.45); color: #fcd34d; }
    .ms-pill.err { border-color: rgba(248, 113, 113, 0.45); color: #fca5a5; }
    [data-theme="light"] .ms-pill.warn { color: #b45309; }
    [data-theme="light"] .ms-pill.err { color: #b91c1c; }

    /* Dependency Graph */
    .dg-wrap { flex: 1; min-height: 0; display: flex; flex-direction: column; position: relative; overflow: hidden; }
    .dg-canvas-box { flex: 1; position: relative; overflow: hidden; background-color: var(--bg); background-image: radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px); background-size: 22px 22px; cursor: grab; touch-action: none; }
    [data-theme="light"] .dg-canvas-box { background-image: radial-gradient(rgba(15, 23, 42, 0.1) 1px, transparent 1px); }
    .dg-canvas-box.grabbing { cursor: grabbing; }
    .dg-svg { width: 100%; height: 100%; display: block; }
    .dg-node { cursor: pointer; }
    .dg-node:hover rect.dg-box { filter: brightness(1.15); }
    .dg-zoom-bar { position: absolute; right: 12px; bottom: 12px; display: inline-flex; gap: 4px; padding: 4px 6px; border-radius: 99px; background: rgba(16, 19, 28, 0.86); border: 1px solid var(--border-strong); backdrop-filter: blur(10px); }
    [data-theme="light"] .dg-zoom-bar { background: rgba(255, 255, 255, 0.9); }
    .dg-zoom-bar button { height: 24px; padding: 0 8px; border: none; background: transparent; border-radius: 99px; font-size: 11.5px; }
    .dg-inspector { max-height: 185px; border-top: 1px solid var(--border-strong); background: var(--panel); padding: 10px 14px; display: none; flex-direction: column; gap: 7px; overflow-y: auto; flex-shrink: 0; }
    .dg-inspector.open { display: flex; }
    .dg-insp-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .dg-insp-body { font-size: 12.5px; line-height: 1.5; color: var(--text); }
    .dg-insp-links { display: flex; flex-wrap: wrap; gap: 5px; font-size: 11.5px; align-items: center; }
    .dg-link-chip { height: 22px; padding: 0 7px; border-radius: 99px; font-size: 11px; background: var(--panel-2); border: 1px solid var(--border); color: var(--text); }
    .dg-link-chip:hover { border-color: var(--accent); background: var(--accent-soft); }

    /* Notation & Macros Table */
    .not-subbar {
      padding: 6px 14px; border-bottom: 1px solid var(--border); display: flex; align-items: center;
      gap: 7px; flex-wrap: wrap; font-size: 11.5px; color: var(--muted); background: var(--bg); flex-shrink: 0;
    }
    .not-scroll { flex: 1; overflow-y: auto; padding: 10px 14px; display: flex; flex-direction: column; gap: 8px; }
    .not-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .not-table th {
      text-align: left; padding: 7px 8px; color: var(--muted); font-size: 10.5px;
      text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid var(--border);
      position: sticky; top: 0; background: var(--panel); z-index: 2;
    }
    .not-table td { padding: 6px 8px; border-bottom: 1px solid var(--border); vertical-align: middle; }
    .not-table tr:hover td { background: rgba(255, 255, 255, 0.025); }
    [data-theme="light"] .not-table tr:hover td { background: rgba(15, 23, 42, 0.03); }
    .not-code { font-family: monospace; color: #4ade80; font-weight: 600; font-size: 11.8px; }
    [data-theme="light"] .not-code { color: #15803d; }
    .not-variants { display: block; font-size: 10px; font-family: monospace; color: var(--faint); margin-top: 2px; max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .not-def { font-family: monospace; font-size: 11.2px; color: var(--muted); max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .not-kind-tag {
      font-size: 10px; padding: 1px 6px; border-radius: 99px;
      background: var(--panel-2); border: 1px solid var(--border); color: var(--muted); white-space: nowrap;
    }
    .not-kind-tag.def { background: rgba(14, 165, 233, 0.16); border-color: rgba(56, 189, 248, 0.45); color: #7dd3fc; font-weight: 600; }
    [data-theme="light"] .not-kind-tag.def { background: #e0f2fe; color: #0369a1; }
    .not-desc-in {
      width: 100%; min-width: 130px; height: 26px; padding: 0 7px; font-size: 11.8px;
      background: transparent; border: 1px solid transparent; border-radius: 6px; color: var(--text);
    }
    .not-desc-in:hover { border-color: var(--border); background: var(--bg); }
    .not-desc-in:focus { border-color: var(--accent); background: var(--bg); }
    .not-row-acts { display: inline-flex; align-items: center; gap: 4px; }
    .not-act-btn {
      width: 24px; height: 24px; padding: 0; border-radius: 6px;
      background: transparent; border: 1px solid transparent; color: var(--muted);
    }
    .not-act-btn:hover { background: var(--panel-2); border-color: var(--border); color: var(--text); }
    .not-act-btn.del:hover { background: rgba(248, 113, 113, 0.16); border-color: rgba(248, 113, 113, 0.4); color: var(--danger); }

    .glossary-drawer {
      border-top: 1px solid var(--border-strong); background: var(--panel);
      padding: 10px 14px; display: none; flex-direction: column; gap: 8px; flex-shrink: 0;
    }
    .glossary-drawer.open { display: flex; }
    .glossary-drawer textarea { height: 140px; font-family: monospace; font-size: 11.5px; background: var(--bg); resize: vertical; }

    /* Linter */
    .lint-scroll { flex: 1; overflow-y: auto; padding: 12px 14px; display: flex; flex-direction: column; gap: 7px; }
    .lint-card { padding: 9px 11px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg); display: flex; align-items: center; gap: 10px; }
    .lint-sev { font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 2px 7px; border-radius: 99px; flex-shrink: 0; }
    .lint-sev.error { background: rgba(248, 113, 113, 0.2); color: #fca5a5; }
    .lint-sev.warning { background: rgba(251, 191, 36, 0.18); color: #fde68a; }
    .lint-sev.info { background: rgba(56, 189, 248, 0.18); color: #7dd3fc; }
    [data-theme="light"] .lint-sev.error { background: #fee2e2; color: #991b1b; }
    [data-theme="light"] .lint-sev.warning { background: #fef3c7; color: #92400e; }
    [data-theme="light"] .lint-sev.info { background: #e0f2fe; color: #0369a1; }
    .lint-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    .lint-msg { font-size: 12.5px; color: var(--text); font-weight: 500; }
    .lint-sub { font-size: 11px; font-family: monospace; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .lint-actions { display: inline-flex; gap: 5px; flex-shrink: 0; }
    .lint-actions button { height: 26px; padding: 0 9px; font-size: 11.5px; }
  `;
  document.head.appendChild(style);

  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  function getProjectKatexMacros() {
    const out = {};
    const list = analysisCache.data?.notation?.macros || [];
    for (const m of list) {
      if (m.category === 'math' && m.args === 0 && m.def && !m.def.includes('#')) out[m.name] = m.def;
    }
    return out;
  }

  function renderLatexRichHtml(text, isPureMath = false) {
    const src = String(text || '').trim();
    if (!src) return '';
    const macros = getProjectKatexMacros();
    const renderMath = (expr, displayMode) => {
      if (typeof katex === 'undefined') return `<code>${esc(expr)}</code>`;
      try { return katex.renderToString(expr.trim(), { displayMode, throwOnError: false, strict: false, macros }); }
      catch { return `<code>${esc(expr)}</code>`; }
    };
    if (isPureMath) return renderMath(src, true);

    const parts = [];
    const re = /(\\\[[\s\S]*?\\\]|\$\$[\s\S]*?\$\$|\\\([\s\S]*?\\\)|\$[^$\n]+?\$)/g;
    let last = 0, m;
    while ((m = re.exec(src))) {
      if (m.index > last) parts.push({ math: false, text: src.slice(last, m.index) });
      const tok = m[0];
      const disp = tok.startsWith('\\[') || tok.startsWith('$$');
      const inner = tok.startsWith('\\[') || tok.startsWith('\\(') || tok.startsWith('$$')
        ? tok.slice(2, -2) : tok.slice(1, -1);
      parts.push({ math: true, disp, text: inner });
      last = m.index + tok.length;
    }
    if (last < src.length) parts.push({ math: false, text: src.slice(last) });

    return parts.map(p => {
      if (p.math) return renderMath(p.text, p.disp);
      return esc(p.text)
        .replace(/\\leavevmode\s*/g, '')
        .replace(/\{\\rm\s+([^}]*)\}/g, '$1')
        .replace(/\\(?:rm|bf|it)\b\s*/g, '')
        .replace(/\\cite\[([^\]]+)\]\{([^}]+)\}/g, '<b>[$2, $1]</b>')
        .replace(/\\cite\{([^}]+)\}/g, '<b>[$1]</b>')
        .replace(/\\textbf\{([^}]+)\}/g, '<b>$1</b>')
        .replace(/\\(?:emph|textit)\{([^}]+)\}/g, '<i>$1</i>')
        .replace(/\\texttt\{([^}]+)\}/g, '<code>$1</code>')
        .replace(/\n{2,}/g, '<br><br>')
        .replace(/\n/g, ' ');
    }).join('');
  }

  async function jumpToFileLine(file, line, ch = 0, len = 0) {
    const clean = String(file || '').replace(/^\.\//, '');
    if (clean && clean !== currentFile) await openFile(clean);
    const ln = Math.min(cm.lineCount() - 1, Math.max(0, (parseInt(line, 10) || 1) - 1));
    if (len > 0) cm.setSelection({ line: ln, ch }, { line: ln, ch: ch + len });
    else cm.setCursor({ line: ln, ch });
    cm.scrollIntoView({ line: ln, ch }, 130);
    cm.focus();
    const h = cm.getLineHandle(ln);
    if (h) {
      cm.addLineClass(h, 'background', 'cm-synctex-jump');
      setTimeout(() => cm.removeLineClass(h, 'background', 'cm-synctex-jump'), 1100);
    }
  }

  async function fetchAnalysis(force = false) {
    if (!currentProject) return null;
    if (!force && analysisCache.project === currentProject && analysisCache.data && Date.now() - analysisCache.fetchedAt < 8000) {
      return analysisCache.data;
    }
    try {
      if (force && typeof isDirty !== 'undefined' && isDirty && currentFile && !isBinary(currentFile)) {
        await saveCurrentFile();
      }
      const mainFile = document.getElementById('mainFileSelect')?.value || 'main.tex';
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/math-analyze?mainFile=${encodeURIComponent(mainFile)}`);
      if (!res.ok) return null;
      const data = await res.json();
      analysisCache = { project: currentProject, data, fetchedAt: Date.now() };
      updateLintBadge();
      return data;
    } catch { return null; }
  }

  const edOutlineBtn = document.getElementById('edOutlineBtn');
  if (edOutlineBtn) {
    const resBtn = document.createElement('button');
    resBtn.id = 'edResearchBtn';
    resBtn.className = 'ed-btn';
    resBtn.title = 'Math Research Suite: Proof Graph, Notation & Linter (Ctrl+Shift+M)';
    resBtn.innerHTML =
      '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M9 3h6"/><path d="M10 3v6.2L4.6 18.2A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.7-2.8L14 9.2V3"/><path d="M7.2 15.5h9.6"/></svg>' +
      '<span>Research</span>';
    resBtn.onclick = () => openMathSuite(activeTab);
    edOutlineBtn.parentNode.insertBefore(resBtn, edOutlineBtn);
  }

  const edStatus = document.getElementById('edStatusBar');
  const lintBadge = document.createElement('button');
  lintBadge.id = 'mathLintStatBadge';
  lintBadge.className = 'lint-stat-badge';
  lintBadge.title = 'Open Offline Math-Paper Linter';
  lintBadge.onclick = () => openMathSuite('lint');
  if (edStatus) {
    const mathBtn = document.getElementById('mathPreviewToggleBtn');
    edStatus.insertBefore(lintBadge, mathBtn || edStatus.lastChild);
  }

  function updateLintBadge() { if (window.__PACK24_SMART_LINT__) return; 
    const items = analysisCache.data?.lint || [];
    const errs = items.filter(x => x.severity === 'error').length;
    const warns = items.filter(x => x.severity === 'warning').length;
    if (errs + warns === 0) { lintBadge.className = 'lint-stat-badge'; return; }
    lintBadge.className = 'lint-stat-badge show' + (errs ? ' has-err' : '');
    lintBadge.textContent = errs ? `Lint: ${errs} err${warns ? ' · ' + warns + ' warn' : ''}` : `Lint: ${warns} warn`;
  }

  const edSettingsPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="editor"]');
  if (edSettingsPane) {
    const row = document.createElement('div');
    row.className = 'gset-item';
    row.innerHTML = `
      <div class="gset-label"><b>Ref &amp; Cite Cursor Peek</b><span>Preview theorems, equations &amp; citations when cursor enters \\ref / \\cite</span></div>
      <div class="gset-ctrl"><input id="setRefPeek" type="checkbox" /></div>
    `;
    edSettingsPane.appendChild(row);
    const chk = document.getElementById('setRefPeek');
    chk.checked = peekEnabled;
    chk.addEventListener('change', (e) => {
      peekEnabled = e.target.checked;
      localStorage.setItem(PEEK_KEY, peekEnabled ? '1' : '0');
      if (!peekEnabled) hidePeek();
    });
  }

  const peekCard = document.createElement('div');
  peekCard.id = 'refPeekCard';
  peekCard.className = 'ref-peek-card';
  peekCard.innerHTML = `
    <div class="ref-peek-head">
      <span id="peekKind" class="ref-peek-kind">Ref</span>
      <span id="peekTitle" class="ref-peek-title"></span>
      <span id="peekLoc" class="ref-peek-loc"></span>
    </div>
    <div id="peekBody" class="ref-peek-body"></div>
    <div id="peekFoot" class="ref-peek-foot">
      <span id="peekKeyLabel" style="font-family:monospace;"></span>
      <button id="peekJumpBtn" class="primary">Jump to Definition &rarr;</button>
    </div>
  `;
  document.body.appendChild(peekCard);

  let peekTarget = null, peekTimer = null, peekHovering = false;
  peekCard.addEventListener('mouseenter', () => { peekHovering = true; });
  peekCard.addEventListener('mouseleave', () => { peekHovering = false; });
  function hidePeek() { peekCard.classList.remove('open'); peekTarget = null; }

  document.getElementById('peekJumpBtn').onclick = async () => {
    if (!peekTarget) return;
    const { file, line } = peekTarget;
    hidePeek();
    await jumpToFileLine(file, line);
  };

  function detectRefOrCiteAtCursor() {
    const cur = cm.getCursor();
    const line = cm.getLine(cur.line) || '';
    const ch = cur.ch;
    const patterns = [
      { kind: 'ref', re: /\\(?:eq|auto|page|c|C|name|v)?ref\{([^}]+)\}/g },
      { kind: 'cite', re: /\\(?:[a-z]*cite[a-z]*|nocite)\*?(?:\[[^\]]*\]){0,2}\{([^}]+)\}/g }
    ];
    for (const { kind, re } of patterns) {
      let m;
      while ((m = re.exec(line))) {
        if (ch >= m.index && ch <= m.index + m[0].length) {
          const braceOpen = line.indexOf('{', m.index);
          const rel = ch - (braceOpen + 1);
          const parts = m[1].split(',');
          let acc = 0, chosen = parts[0].trim();
          for (const part of parts) {
            if (rel <= acc + part.length) { chosen = part.trim(); break; }
            acc += part.length + 1;
          }
          if (chosen) return { kind, key: chosen };
        }
      }
    }
    return null;
  }

  async function updateCursorPeek() {
    if (!peekEnabled || !currentFile || !currentFile.endsWith('.tex')) return hidePeek();
    if (document.querySelector('.ac-popup.open, .bib-popup.open')) return hidePeek();
    const hit = detectRefOrCiteAtCursor();
    if (!hit) return hidePeek();
    const data = await fetchAnalysis(false);
    if (!data) return hidePeek();

    const kindEl = document.getElementById('peekKind');
    const titleEl = document.getElementById('peekTitle');
    const locEl = document.getElementById('peekLoc');
    const bodyEl = document.getElementById('peekBody');
    const keyEl = document.getElementById('peekKeyLabel');
    const jumpBtn = document.getElementById('peekJumpBtn');
    keyEl.textContent = hit.key;

    if (hit.kind === 'ref') {
      const info = data.labels[hit.key];
      if (!info) {
        kindEl.className = 'ref-peek-kind missing'; kindEl.textContent = 'Missing Ref';
        titleEl.textContent = hit.key; locEl.textContent = '';
        bodyEl.innerHTML = `<span style="color:var(--danger);">No <code>\\label{${esc(hit.key)}}</code> found in this project.</span>`;
        jumpBtn.style.display = 'none'; peekTarget = null;
      } else {
        kindEl.className = 'ref-peek-kind'; kindEl.textContent = info.kind || 'Label';
        titleEl.textContent = info.title || info.label;
        locEl.textContent = `${info.file.split('/').pop()}:${info.line}`;
        bodyEl.innerHTML = renderLatexRichHtml(info.snippet || info.title, Boolean(info.isMath));
        jumpBtn.style.display = 'inline-flex'; peekTarget = { file: info.file, line: info.line };
      }
    } else {
      const bib = data.bibs[hit.key];
      if (!bib) {
        kindEl.className = 'ref-peek-kind missing'; kindEl.textContent = 'Missing Cite';
        titleEl.textContent = hit.key; locEl.textContent = '';
        bodyEl.innerHTML = `<span style="color:var(--danger);">No BibTeX entry <code>${esc(hit.key)}</code> found.</span>`;
        jumpBtn.style.display = 'none'; peekTarget = null;
      } else {
        kindEl.className = 'ref-peek-kind'; kindEl.textContent = bib.type || 'Citation';
        titleEl.textContent = bib.title || bib.key; locEl.textContent = bib.year || bib.file;
        bodyEl.innerHTML = `<div style="font-weight:600;margin-bottom:4px;">${esc(bib.title || bib.key)}</div><div style="color:var(--muted);font-size:12px;">${esc(bib.author || 'Unknown author')}</div>${bib.venue || bib.year ? `<div style="color:var(--faint);font-size:11.5px;margin-top:3px;">${esc([bib.venue, bib.year].filter(Boolean).join(' · '))}</div>` : ''}`;
        jumpBtn.style.display = 'inline-flex'; peekTarget = { file: bib.file, line: 1 };
      }
    }

    const mp = document.getElementById('mathPreviewPop');
    if (mp) mp.classList.remove('open');
    const coords = cm.cursorCoords(true, 'window');
    peekCard.classList.add('open');
    const pw = peekCard.offsetWidth || 420, ph = peekCard.offsetHeight || 150;
    peekCard.style.left = Math.max(10, Math.min(coords.left, window.innerWidth - pw - 12)) + 'px';
    peekCard.style.top = (coords.bottom + ph + 16 > window.innerHeight ? Math.max(54, coords.top - ph - 10) : coords.bottom + 10) + 'px';
  }

  cm.on('cursorActivity', () => { clearTimeout(peekTimer); peekTimer = setTimeout(updateCursorPeek, 160); });
  cm.on('scroll', hidePeek);
  cm.on('blur', () => setTimeout(() => { if (!peekHovering) hidePeek(); }, 200));

  const resetMathResearchState = () => {
    analysisCache = { project: null, data: null, fetchedAt: 0 };
    glossarySelected.clear();
    showHiddenNotations = false;
    hidePeek();
    document.getElementById('glossaryDrawer')?.classList.remove('open');
    document.getElementById('mathSuiteModal')?.classList.remove('open');
  };
  if (window.LSBus) {
    window.LSBus.on('workspace-reset', resetMathResearchState, 20);
    window.LSBus.on('project-switched', resetMathResearchState, 20);
    window.LSBus.on('file-saved', () => { fetchAnalysis(true); }, 30);
  }
  document.getElementById('projectSelect').addEventListener('change', () => {
    resetMathResearchState();
    setTimeout(() => fetchAnalysis(true), 350);
  });
  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(() => fetchAnalysis(true), 75);
  } else {
    setTimeout(() => fetchAnalysis(true), 900);
  }

  // Unified Math Research Suite Modal
  const modalBg = document.createElement('div');
  modalBg.id = 'mathSuiteModal';
  modalBg.className = 'modal-bg';
  modalBg.innerHTML = `
    <div class="modal ms-modal">
      <div class="ms-head">
        <div class="ms-head-top">
          <svg class="ic" style="color:var(--accent-hover);flex-shrink:0;" viewBox="0 0 24 24"><path d="M9 3h6"/><path d="M10 3v6.2L4.6 18.2A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.7-2.8L14 9.2V3"/><path d="M7.2 15.5h9.6"/></svg>
          <h3>Math Research Tools</h3>
          <div class="spacer"></div>
          <button id="msRescanBtn" class="ghost-btn" style="height:28px;">Rescan</button>
          <button id="msCloseBtn" class="icon-btn" title="Close (Esc)">&#10005;</button>
        </div>
        <div class="ms-tabs">
          <button class="ms-tab active" data-tab="graph"><span>Dependency Graph</span><span id="msCntGraph" class="ms-tab-cnt">0</span></button>
          <button class="ms-tab" data-tab="notation"><span>Notation &amp; Macros</span><span id="msCntNot" class="ms-tab-cnt">0</span></button>
          <button class="ms-tab" data-tab="lint"><span>Math Linter</span><span id="msCntLint" class="ms-tab-cnt">0</span></button>
        </div>
      </div>

      <!-- TAB 1: DEPENDENCY GRAPH -->
      <div class="ms-pane active" data-pane="graph">
        <div class="ms-toolbar">
          <button class="ms-pill active" data-gf="all">All Results</button>
          <button class="ms-pill" data-gf="core">Thm / Lem / Prop / Cor</button>
          <button class="ms-pill warn" data-gf="unused" id="dgUnusedPill">Unused Lemmas (0)</button>
          <button class="ms-pill" data-gf="noproof" id="dgNoProofPill">Missing Proof (0)</button>
          <span id="dgCycleWarn" style="display:none;font-size:11.5px;font-weight:600;"></span>
          <div class="spacer"></div>
          <span style="font-size:11px;color:var(--muted);">Drag to pan · Tap node to inspect · Double-tap to jump</span>
        </div>
        <div class="dg-wrap">
          <div id="dgCanvasBox" class="dg-canvas-box">
            <svg id="dgSvg" class="dg-svg"></svg>
            <div class="dg-zoom-bar">
              <button id="dgZoomOut">−</button>
              <button id="dgZoomFit">Fit</button>
              <button id="dgZoomIn">+</button>
            </div>
          </div>
          <div id="dgInspector" class="dg-inspector"></div>
        </div>
      </div>

      <!-- TAB 2: NOTATION & MACROS -->
      <div class="ms-pane" data-pane="notation">
        <div class="ms-toolbar">
          <input id="notSearchInput" placeholder="Filter notations or macros..." style="width:190px;height:28px;font-size:12px;" />
          <button class="ms-pill active" data-ns="symbols" id="nsSymBtn">Notations</button>
          <button class="ms-pill" data-ns="macros" id="nsMacrosBtn">Math Macros</button>
          <button class="ms-pill warn" data-ns="conflicts" id="nsConfBtn">Conflicts</button>
          <button class="ms-pill err" data-ns="undefined" id="nsUndefBtn">Undefined</button>
          <div class="spacer"></div>
          <button id="notGenGlossaryBtn" class="primary" style="height:28px;">Generate List of Symbols</button>
        </div>
        <div id="notSubbar" class="not-subbar"></div>
        <div id="notScroll" class="not-scroll"></div>
        <div id="glossaryDrawer" class="glossary-drawer">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="display:inline-flex;align-items:center;gap:8px;">
              <b style="font-size:12.5px;">Generated List of Symbols (LaTeX)</b>
              <select id="glStyleSelect" style="height:25px;font-size:11.5px;padding:0 6px;">
                <option value="tabular">tabular (single page)</option>
                <option value="longtable">longtable (multi-page thesis)</option>
              </select>
            </div>
            <div style="display:flex;gap:6px;">
              <button id="glCopyBtn" class="ghost-btn" style="height:26px;">Copy</button>
              <button id="glInsertBtn" class="primary" style="height:26px;">Insert at Cursor</button>
              <button id="glCloseBtn" class="icon-btn" style="width:24px;height:24px;">&#10005;</button>
            </div>
          </div>
          <textarea id="glossaryCode"></textarea>
        </div>
      </div>

      <!-- TAB 3: OFFLINE MATH LINTER -->
      <div class="ms-pane" data-pane="lint">
        <div class="ms-toolbar">
          <button class="ms-pill active" data-lf="all">All Issues</button>
          <button class="ms-pill err" data-lf="refs">Broken Refs &amp; Cites</button>
          <button class="ms-pill warn" data-lf="math">Math Typesetting</button>
          <button class="ms-pill" data-lf="prose">Prose &amp; Typos</button>
          <div class="spacer"></div>
          <button id="lintFixSafeBtn" class="primary" style="height:28px;">Fix Safe Issues in Open File</button>
        </div>
        <div id="lintScroll" class="lint-scroll"></div>
      </div>
    </div>
  `;
  document.body.appendChild(modalBg);

  function setSuiteTab(tab) {
    activeTab = tab;
    modalBg.querySelectorAll('.ms-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    modalBg.querySelectorAll('.ms-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === tab));
    if (tab === 'graph') renderDependencyGraph();
    else if (tab === 'notation') renderNotationTab();
    else if (tab === 'lint') renderLintTab();
  }
  modalBg.querySelectorAll('.ms-tab').forEach(b => { b.onclick = () => setSuiteTab(b.dataset.tab); });

  async function openMathSuite(tab = 'graph') {
    if (!currentProject) return;
    hidePeek();
    modalBg.classList.add('open');
    await fetchAnalysis(true);
    updateSuiteCounts();
    setSuiteTab(tab);
  }

  function updateSuiteCounts() {
    const d = analysisCache.data;
    if (!d) return;
    const meta = loadProjNotMeta();
    const hiddenSet = new Set(meta.hidden || []);
    const activeSyms = d.notation.symbols.filter(s => !hiddenSet.has(s.expr)).length;
    const mathMacCount = d.notation.macros.filter(m => m.category === 'math').length;
    const customCount = (meta.custom || []).length;
    document.getElementById('msCntGraph').textContent = d.graph.nodes.length;
    document.getElementById('msCntNot').textContent = activeSyms + customCount + mathMacCount;
    document.getElementById('msCntLint').textContent = d.lint.length;
  }

  document.getElementById('msCloseBtn').onclick = () => modalBg.classList.remove('open');
  modalBg.addEventListener('click', (e) => { if (e.target === modalBg) modalBg.classList.remove('open'); });
  document.getElementById('msRescanBtn').onclick = async () => {
    await fetchAnalysis(true);
    updateSuiteCounts();
    setSuiteTab(activeTab);
    setStatus('Rescanned thesis', 'ok');
  };

  // =========================================================================
  // TAB 1: DEPENDENCY GRAPH
  // =========================================================================
  const dgSvg = document.getElementById('dgSvg');
  const dgBox = document.getElementById('dgCanvasBox');
  const dgInsp = document.getElementById('dgInspector');

  function applyGraphTransform() {
    const g = dgSvg.querySelector('#dgViewport');
    if (g) g.setAttribute('transform', `translate(${graphPanX}, ${graphPanY}) scale(${graphZoom})`);
  }

  let dgDrag = null;
  dgBox.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.dg-node') || e.target.closest('.dg-zoom-bar')) return;
    dgDrag = { x: e.clientX, y: e.clientY, px: graphPanX, py: graphPanY };
    dgBox.classList.add('grabbing');
    dgBox.setPointerCapture(e.pointerId);
  });
  dgBox.addEventListener('pointermove', (e) => {
    if (!dgDrag) return;
    graphPanX = dgDrag.px + (e.clientX - dgDrag.x);
    graphPanY = dgDrag.py + (e.clientY - dgDrag.y);
    applyGraphTransform();
  });
  dgBox.addEventListener('pointerup', () => { dgDrag = null; dgBox.classList.remove('grabbing'); });
  dgBox.addEventListener('wheel', (e) => {
    e.preventDefault();
    graphZoom = Math.max(0.35, Math.min(2.2, graphZoom * (e.deltaY < 0 ? 1.12 : 0.89)));
    applyGraphTransform();
  }, { passive: false });

  document.getElementById('dgZoomIn').onclick = () => { graphZoom = Math.min(2.2, graphZoom * 1.2); applyGraphTransform(); };
  document.getElementById('dgZoomOut').onclick = () => { graphZoom = Math.max(0.35, graphZoom / 1.2); applyGraphTransform(); };

  function fitGraph(boundsW, boundsH) {
    const bw = dgBox.clientWidth || 800, bh = dgBox.clientHeight || 400;
    if (!boundsW || !boundsH) return;
    graphZoom = Math.min(1.05, Math.max(0.4, Math.min((bw - 40) / boundsW, (bh - 40) / boundsH)));
    graphPanX = Math.max(16, (bw - boundsW * graphZoom) / 2);
    graphPanY = Math.max(16, (bh - boundsH * graphZoom) / 2);
    applyGraphTransform();
  }

  let lastGraphBounds = { w: 800, h: 400 };
  document.getElementById('dgZoomFit').onclick = () => fitGraph(lastGraphBounds.w, lastGraphBounds.h);

  modalBg.querySelectorAll('[data-gf]').forEach(btn => {
    btn.onclick = () => {
      graphFilter = btn.dataset.gf;
      modalBg.querySelectorAll('[data-gf]').forEach(x => x.classList.toggle('active', x === btn));
      renderDependencyGraph();
    };
  });

  function showNodeInspector(node) {
    if (!node || !analysisCache.data) { dgInsp.classList.remove('open'); return; }
    selectedNodeId = node.id;
    const { nodes, edges, cycleNodes, unusedLemmas } = analysisCache.data.graph;
    const byId = new Map(nodes.map(n => [n.id, n]));
    const uses = edges.filter(e => e.to === node.id).map(e => byId.get(e.from)).filter(Boolean);
    const usedBy = edges.filter(e => e.from === node.id).map(e => byId.get(e.to)).filter(Boolean);

    const flags = [];
    if (cycleNodes.includes(node.id)) flags.push('<span style="color:var(--danger);font-weight:600;">⚠ In Cycle</span>');
    if (unusedLemmas.includes(node.id)) flags.push('<span style="color:var(--warn);font-weight:600;">Unused Lemma</span>');
    if (['theorem', 'lemma', 'proposition', 'corollary'].includes(node.type) && !node.hasProof) {
      flags.push(node.isCited
        ? '<span style="color:var(--muted);">Cited from literature</span>'
        : '<span style="color:var(--muted);">No \\begin{proof} found</span>');
    }

    dgInsp.innerHTML = `
      <div class="dg-insp-head">
        <span class="ref-peek-kind">${esc(node.displayType)} ${node.num}</span>
        <b>${esc(node.title || node.label || '(unlabeled)')}</b>
        <span style="font-family:monospace;font-size:11px;color:var(--muted);">${esc(node.file)}:${node.line}</span>
        ${flags.join(' · ')}
        <div class="spacer"></div>
        <button id="dgJumpBtn" class="primary" style="height:26px;">Jump to Code &rarr;</button>
      </div>
      <div class="dg-insp-body">${renderLatexRichHtml(node.snippet.slice(0, 420), false)}</div>
      <div class="dg-insp-links">
        <span style="color:var(--muted);">Uses (${uses.length}):</span>
        ${uses.length ? uses.map(u => `<button class="dg-link-chip" data-nid="${esc(u.id)}">${esc(u.displayType)} ${u.num}${u.title ? ': ' + esc(u.title.slice(0, 22)) : ''}</button>`).join('') : '<span style="color:var(--faint);">None</span>'}
        <span style="margin-left:10px;color:var(--muted);">Used by (${usedBy.length}):</span>
        ${usedBy.length ? usedBy.map(u => `<button class="dg-link-chip" data-nid="${esc(u.id)}">${esc(u.displayType)} ${u.num}${u.title ? ': ' + esc(u.title.slice(0, 22)) : ''}</button>`).join('') : '<span style="color:var(--faint);">None</span>'}
      </div>
    `;
    dgInsp.classList.add('open');
    document.getElementById('dgJumpBtn').onclick = async () => { modalBg.classList.remove('open'); await jumpToFileLine(node.file, node.line); };
    dgInsp.querySelectorAll('.dg-link-chip').forEach(ch => {
      ch.onclick = () => { const target = byId.get(ch.dataset.nid); if (target) { showNodeInspector(target); renderDependencyGraph(false); } };
    });
  }

  function renderDependencyGraph(autoFit = true) {
    const gData = analysisCache.data?.graph;
    if (!gData) return;

    const cycleSet = new Set(gData.cycleNodes || []);
    const cycleEdgeSet = new Set(gData.cycleEdges || []);
    const unusedSet = new Set(gData.unusedLemmas || []);
    const noProofCount = gData.nodes.filter(n => ['theorem', 'lemma', 'proposition', 'corollary'].includes(n.type) && !n.hasProof && !n.isCited).length;

    document.getElementById('dgUnusedPill').textContent = `Unused Lemmas (${unusedSet.size})`;
    document.getElementById('dgNoProofPill').textContent = `Missing Proof (${noProofCount})`;
    const cw = document.getElementById('dgCycleWarn');
    if (cycleSet.size) {
      cw.textContent = '⚠ Circular dependency detected!';
      cw.style.color = 'var(--danger)';
      cw.style.display = 'inline';
    } else if ((gData.edges || []).length === 0) {
      cw.textContent = 'Tip: Add \\label{...} & \\ref{...} in proofs to connect cards with arrows';
      cw.style.color = 'var(--muted)';
      cw.style.display = 'inline';
    } else {
      cw.style.display = 'none';
    }

    let visNodes = gData.nodes;
    if (graphFilter === 'core') visNodes = visNodes.filter(n => ['theorem', 'lemma', 'proposition', 'corollary', 'claim'].includes(n.type));
    else if (graphFilter === 'unused') visNodes = visNodes.filter(n => unusedSet.has(n.id));
    else if (graphFilter === 'noproof') visNodes = visNodes.filter(n => ['theorem', 'lemma', 'proposition', 'corollary'].includes(n.type) && !n.hasProof && !n.isCited);

    if (!visNodes.length) {
      dgSvg.innerHTML = `<text x="50%" y="50%" text-anchor="middle" fill="#8b95ad" font-size="13" font-family="sans-serif">No theorem, lemma, or definition blocks match this filter.</text>`;
      dgInsp.classList.remove('open');
      return;
    }

    const visIds = new Set(visNodes.map(n => n.id));
    const visEdges = gData.edges.filter(e => visIds.has(e.from) && visIds.has(e.to));
    const parents = new Map(visNodes.map(n => [n.id, []]));
    for (const e of visEdges) if (!cycleEdgeSet.has(`${e.from}=>${e.to}`)) parents.get(e.to).push(e.from);
    const rank = new Map(), visiting = new Set();
    function getRank(id) {
      if (rank.has(id)) return rank.get(id);
      if (visiting.has(id)) return 0;
      visiting.add(id);
      let r = 0;
      for (const p of parents.get(id) || []) r = Math.max(r, getRank(p) + 1);
      visiting.delete(id); rank.set(id, r);
      return r;
    }
    for (const n of visNodes) getRank(n.id);

    const byRank = new Map();
    for (const n of visNodes) {
      const r = rank.get(n.id) || 0;
      if (!byRank.has(r)) byRank.set(r, []);
      byRank.get(r).push(n);
    }
    const sortedRanks = [...byRank.keys()].sort((a, b) => a - b);

    const NODE_W = 192, NODE_H = 62, GAP_X = 28, GAP_Y = 66, MAX_PER_ROW = 5;
    const pos = new Map();
    let curY = 24, maxW = 0;
    for (const r of sortedRanks) {
      const rowNodes = byRank.get(r);
      for (let start = 0; start < rowNodes.length; start += MAX_PER_ROW) {
        const chunk = rowNodes.slice(start, start + MAX_PER_ROW);
        const rowW = chunk.length * NODE_W + (chunk.length - 1) * GAP_X;
        maxW = Math.max(maxW, rowW);
        chunk.forEach((n, idx) => pos.set(n.id, { x: 24 + idx * (NODE_W + GAP_X), y: curY }));
        curY += NODE_H + (start + MAX_PER_ROW < rowNodes.length ? 22 : GAP_Y);
      }
    }

    const rowsByY = new Map();
    for (const [id, p] of pos.entries()) {
      if (!rowsByY.has(p.y)) rowsByY.set(p.y, []);
      rowsByY.get(p.y).push(id);
    }
    for (const ids of rowsByY.values()) {
      const dx = Math.max(0, (maxW - (ids.length * NODE_W + (ids.length - 1) * GAP_X)) / 2);
      for (const id of ids) pos.get(id).x += dx;
    }

    lastGraphBounds = { w: maxW + 48, h: curY + 24 };
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const ns = 'http://www.w3.org/2000/svg';
    dgSvg.innerHTML = `
      <defs>
        <marker id="dgArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${isLight ? '#64748b' : 'var(--accent-hover)'}" />
        </marker>
        <marker id="dgArrowRed" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#f87171" />
        </marker>
      </defs>
      <g id="dgViewport"></g>
    `;
    const vp = dgSvg.querySelector('#dgViewport');

    for (const e of visEdges) {
      const a = pos.get(e.from), b = pos.get(e.to);
      if (!a || !b) continue;
      const isCyc = cycleEdgeSet.has(`${e.from}=>${e.to}`);
      const isHi = selectedNodeId && (e.from === selectedNodeId || e.to === selectedNodeId);
      const x1 = a.x + NODE_W / 2, y1 = a.y + NODE_H, x2 = b.x + NODE_W / 2, y2 = b.y, midY = (y1 + y2) / 2;
      const d = y2 >= y1
        ? `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2 - 2}`
        : `M ${a.x + NODE_W} ${a.y + NODE_H / 2} C ${a.x + NODE_W + 70} ${a.y}, ${b.x + NODE_W + 70} ${b.y + NODE_H}, ${b.x + NODE_W + 2} ${b.y + NODE_H / 2}`;
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', d); p.setAttribute('fill', 'none');
      p.setAttribute('stroke', isCyc ? '#f87171' : (isHi ? 'var(--accent-hover)' : (isLight ? '#94a3b8' : 'rgba(var(--accent-rgb), 0.52)')));
      p.setAttribute('stroke-width', isCyc || isHi ? '2.4' : '1.6');
      if (isCyc || e.kind === 'statement') p.setAttribute('stroke-dasharray', isCyc ? '6,4' : '3,3');
      p.setAttribute('marker-end', isCyc ? 'url(#dgArrowRed)' : 'url(#dgArrow)');
      vp.appendChild(p);
    }

    for (const n of visNodes) {
      const p = pos.get(n.id);
      const col = TYPE_COLORS[n.type] || TYPE_COLORS.other;
      const isCyc = cycleSet.has(n.id), isUnused = unusedSet.has(n.id), isSel = n.id === selectedNodeId;
      const g = document.createElementNS(ns, 'g');
      g.setAttribute('class', 'dg-node');
      g.setAttribute('transform', `translate(${p.x}, ${p.y})`);

      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('class', 'dg-box'); rect.setAttribute('width', NODE_W); rect.setAttribute('height', NODE_H); rect.setAttribute('rx', '10');
      rect.setAttribute('fill', isLight ? col.lightBg : col.bg);
      rect.setAttribute('stroke', isCyc ? '#ef4444' : (isSel ? '#ffffff' : col.border));
      rect.setAttribute('stroke-width', isSel || isCyc ? '2.5' : '1.4');
      if (isUnused && !isCyc) rect.setAttribute('stroke-dasharray', '5,3');
      g.appendChild(rect);

      const headerTxt = document.createElementNS(ns, 'text');
      headerTxt.setAttribute('x', '10'); headerTxt.setAttribute('y', '20'); headerTxt.setAttribute('font-size', '11');
      headerTxt.setAttribute('font-weight', '700'); headerTxt.setAttribute('font-family', 'sans-serif');
      headerTxt.setAttribute('fill', isLight ? col.lightText : col.text);
      headerTxt.textContent = (`${n.displayType} ${n.num}` + (n.hasProof ? ' ✓' : '')).slice(0, 26);
      g.appendChild(headerTxt);

      const subTxt = document.createElementNS(ns, 'text');
      subTxt.setAttribute('x', '10'); subTxt.setAttribute('y', '38'); subTxt.setAttribute('font-size', '11.5');
      subTxt.setAttribute('font-family', 'sans-serif'); subTxt.setAttribute('fill', isLight ? '#0f172a' : 'var(--accent-light)');
      const cleanPreview = String(n.title || n.label || n.snippet || '')
        .replace(/\\leavevmode|\\begin\{[^}]+\}|\\end\{[^}]+\}|\\item\b/g, ' ')
        .replace(/\\cite(?:\[[^\]]*\])?\{([^}]+)\}/g, '[$1]')
        .replace(/\\(?:emph|textbf|textit|texttt|mathrm|mathscr|mathbb|mathcal)\{([^}]+)\}/g, '$1')
        .replace(/\{\\rm\s*([^}]*)\}/g, '$1')
        .replace(/\\rm\b|\$/g, '')
        .replace(/\s+/g, ' ').trim();
      subTxt.textContent = cleanPreview.length > 27 ? cleanPreview.slice(0, 26) + '…' : cleanPreview;
      g.appendChild(subTxt);

      const fileTxt = document.createElementNS(ns, 'text');
      fileTxt.setAttribute('x', '10'); fileTxt.setAttribute('y', '53'); fileTxt.setAttribute('font-size', '9.5');
      fileTxt.setAttribute('font-family', 'monospace'); fileTxt.setAttribute('fill', isLight ? '#475569' : '#94a3b8');
      fileTxt.textContent = ((isUnused ? 'Unused · ' : '') + `${n.file.split('/').pop()}:${n.line}`).slice(0, 26);
      g.appendChild(fileTxt);

      g.addEventListener('click', (e) => { e.stopPropagation(); showNodeInspector(n); renderDependencyGraph(false); });
      g.addEventListener('dblclick', async (e) => { e.stopPropagation(); modalBg.classList.remove('open'); await jumpToFileLine(n.file, n.line); });
      vp.appendChild(g);
    }

    if (autoFit) fitGraph(lastGraphBounds.w, lastGraphBounds.h);
    else applyGraphTransform();
  }

  // =========================================================================
  // TAB 2: NOTATION & MACROS (With Delete ✕, Edit/Generalize ✎ & Hidden Restore)
  // =========================================================================
  modalBg.querySelectorAll('[data-ns]').forEach(b => {
    b.onclick = () => {
      notationSub = b.dataset.ns;
      showHiddenNotations = false;
      modalBg.querySelectorAll('[data-ns]').forEach(x => x.classList.toggle('active', x === b));
      renderNotationTab();
    };
  });
  document.getElementById('notSearchInput').addEventListener('input', renderNotationTab);

  function renderNotationTab() {
    const not = analysisCache.data?.notation;
    const box = document.getElementById('notScroll');
    const subbar = document.getElementById('notSubbar');
    if (!not) return;

    const meta = loadProjNotMeta();
    const hiddenSet = new Set(meta.hidden || []);
    const mathMacros = not.macros.filter(m => m.category === 'math');
    const layoutMacros = not.macros.filter(m => m.category === 'layout');

    const activeDetected = not.symbols.filter(s => !hiddenSet.has(s.expr));
    const hiddenDetected = not.symbols.filter(s => hiddenSet.has(s.expr));
    const allActiveNotations = [
      ...(meta.custom || []).map(c => ({ expr: c.expr, kind: 'Custom', count: 0, file: '', line: 0, inDef: false, hint: c.desc || '', variants: [], isCustom: true })),
      ...activeDetected
    ];

    document.getElementById('nsSymBtn').textContent = `Notations (${allActiveNotations.length})`;
    document.getElementById('nsMacrosBtn').textContent = `Math Macros (${mathMacros.length})`;
    document.getElementById('nsConfBtn').textContent = `Conflicts (${not.conflicts.length})`;
    document.getElementById('nsUndefBtn').textContent = `Undefined (${not.undefinedMacros.length})`;

    const q = document.getElementById('notSearchInput').value.trim().toLowerCase();
    const kMacros = getProjectKatexMacros();
    const safeKatex = (expr) => {
      if (typeof katex === 'undefined') return '';
      try { return katex.renderToString(expr, { throwOnError: false, strict: false, macros: kMacros }); }
      catch { return `<code class="not-code">${esc(expr)}</code>`; }
    };

    if (notationSub === 'symbols') {
      subbar.style.display = 'flex';
      if (showHiddenNotations) {
        subbar.innerHTML = `
          <span>Showing <b>${hiddenDetected.length}</b> deleted/hidden notation${hiddenDetected.length === 1 ? '' : 's'} for this project.</span>
          <div class="spacer"></div>
          ${hiddenDetected.length ? '<button id="restoreAllHiddenBtn" class="ghost-btn" style="height:25px;font-size:11.5px;">Restore All</button>' : ''}
          <button id="backToActiveNotBtn" class="primary" style="height:25px;font-size:11.5px;">Back to Active</button>
        `;
        document.getElementById('backToActiveNotBtn').onclick = () => { showHiddenNotations = false; renderNotationTab(); };
        const ra = document.getElementById('restoreAllHiddenBtn');
        if (ra) ra.onclick = () => {
          const m = loadProjNotMeta();
          m.hidden = [];
          saveProjNotMeta(m);
          showHiddenNotations = false;
          updateSuiteCounts();
          renderNotationTab();
        };

        if (!hiddenDetected.length) {
          box.innerHTML = '<div style="padding:24px;text-align:center;color:var(--muted);">No hidden notations.</div>';
          return;
        }
        const rows = hiddenDetected.map(s => `<tr>
          <td style="min-width:74px;">${safeKatex(s.expr)}</td>
          <td class="not-code">${esc(s.expr)}</td>
          <td><span class="not-kind-tag">${esc(s.kind)}</span></td>
          <td style="color:var(--muted);">${s.count} uses</td>
          <td style="text-align:right;"><button class="primary restore-one-not" data-expr="${esc(s.expr)}" style="height:24px;font-size:11px;">Restore</button></td>
        </tr>`).join('');
        box.innerHTML = `<table class="not-table">
          <thead><tr><th>Rendered</th><th>LaTeX</th><th>Kind</th><th>Uses</th><th></th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`;
        box.querySelectorAll('.restore-one-not').forEach(btn => {
          btn.onclick = () => {
            const m = loadProjNotMeta();
            m.hidden = m.hidden.filter(x => x !== btn.dataset.expr);
            saveProjNotMeta(m);
            updateSuiteCounts();
            renderNotationTab();
          };
        });
        return;
      }

      subbar.innerHTML = `
        <select id="notKindFilter" style="height:26px;font-size:11.5px;padding:0 7px;">
          <option value="all">All Kinds</option>
          <option value="Structure">Structures (e.g. L_k(1,n))</option>
          <option value="Set / Space">Sets &amp; Spaces (\\mathbb, \\mathscr)</option>
          <option value="Symbol">Sub/Superscript Symbols</option>
          <option value="Operator">Operators &amp; Relations</option>
          <option value="Greek">Greek Sets (\\Gamma, ...)</option>
          <option value="Custom">Custom Added</option>
        </select>
        <input id="customNotExpr" placeholder="+ Add LaTeX (e.g. L_k(1,n))" style="width:175px;height:26px;font-size:11.5px;font-family:monospace;" />
        <input id="customNotDesc" placeholder="Description" style="width:140px;height:26px;font-size:11.5px;" />
        <button id="addCustomNotBtn" class="ghost-btn" style="height:26px;font-size:11.5px;">+ Add</button>
        <div class="spacer"></div>
        ${hiddenDetected.length ? `<button id="viewHiddenNotBtn" class="ghost-btn" style="height:24px;font-size:11px;">Hidden (${hiddenDetected.length})</button>` : ''}
        <button id="notSelAllBtn" class="ghost-btn" style="height:24px;font-size:11px;">Select Visible</button>
        <button id="notClearSelBtn" class="ghost-btn" style="height:24px;font-size:11px;">Clear</button>
      `;
      const kf = document.getElementById('notKindFilter');
      kf.value = notationKindFilter;
      kf.onchange = () => { notationKindFilter = kf.value; renderNotationTab(); };

      const vh = document.getElementById('viewHiddenNotBtn');
      if (vh) vh.onclick = () => { showHiddenNotations = true; renderNotationTab(); };

      document.getElementById('addCustomNotBtn').onclick = () => {
        const expr = document.getElementById('customNotExpr').value.trim().replace(/^\$+|\$+$/g, '');
        const desc = document.getElementById('customNotDesc').value.trim();
        if (!expr) return;
        const m = loadProjNotMeta();
        m.custom = m.custom.filter(c => c.expr !== expr);
        m.custom.unshift({ expr, desc });
        if (desc) m.desc[expr] = desc;
        saveProjNotMeta(m);
        glossarySelected.add('S:' + expr);
        updateSuiteCounts();
        renderNotationTab();
      };

      const list = allActiveNotations.filter(s => {
        if (notationKindFilter !== 'all' && s.kind !== notationKindFilter) return false;
        if (!q) return true;
        const disp = meta.rename[s.expr] || s.expr;
        const desc = meta.desc[disp] || meta.desc[s.expr] || s.hint || '';
        return disp.toLowerCase().includes(q) || s.expr.toLowerCase().includes(q) || s.kind.toLowerCase().includes(q) || desc.toLowerCase().includes(q);
      });

      document.getElementById('notSelAllBtn').onclick = () => { list.forEach(s => glossarySelected.add('S:' + s.expr)); renderNotationTab(); };
      document.getElementById('notClearSelBtn').onclick = () => { glossarySelected.clear(); renderNotationTab(); };

      if (!list.length) {
        box.innerHTML = '<div style="padding:24px;text-align:center;color:var(--muted);">No mathematical notations match this filter. Use <b>+ Add</b> above to add custom entries.</div>';
        return;
      }

      const rows = list.map(s => {
        const key = 'S:' + s.expr;
        const dispExpr = meta.rename[s.expr] || s.expr;
        const checked = glossarySelected.has(key) ? 'checked' : '';
        const savedDesc = meta.desc[dispExpr] !== undefined ? meta.desc[dispExpr] : (meta.desc[s.expr] !== undefined ? meta.desc[s.expr] : (s.hint || ''));
        const varNote = (s.variants && s.variants.length)
          ? `<span class="not-variants" title="Auto-merged: ${esc(s.variants.join(', '))}">merged: ${esc(s.variants.slice(0, 4).join(', '))}${s.variants.length > 4 ? '…' : ''}</span>`
          : '';
        const locHtml = s.isCustom
          ? '<span style="font-size:11px;color:var(--faint);">Custom</span>'
          : `<button class="ghost-btn not-jump" data-file="${esc(s.file)}" data-line="${s.line}" style="height:23px;font-size:11px;">${esc(s.file.split('/').pop())}:${s.line}</button>`;

        return `<tr>
          <td style="width:26px;"><input type="checkbox" class="gl-chk" data-key="${esc(key)}" ${checked} /></td>
          <td style="min-width:74px;">${safeKatex(dispExpr)}</td>
          <td><span class="not-code">${esc(dispExpr)}</span>${varNote}</td>
          <td><span class="not-kind-tag ${s.inDef ? 'def' : ''}">${s.inDef ? 'Def · ' : ''}${esc(s.kind)}</span></td>
          <td><input class="not-desc-in" data-expr="${esc(dispExpr)}" value="${esc(savedDesc)}" placeholder="Add description for glossary..." /></td>
          <td style="font-variant-numeric:tabular-nums;color:var(--muted);">${s.isCustom ? '—' : s.count}</td>
          <td>${locHtml}</td>
          <td>
            <div class="not-row-acts">
              <button class="not-act-btn edit-not-btn" data-orig="${esc(s.expr)}" data-disp="${esc(dispExpr)}" data-custom="${s.isCustom ? '1' : '0'}" title="Edit / Generalize notation">&#9998;</button>
              <button class="not-act-btn del del-not-btn" data-orig="${esc(s.expr)}" data-custom="${s.isCustom ? '1' : '0'}" title="Delete / Hide notation">&#10005;</button>
            </div>
          </td>
        </tr>`;
      }).join('');
      box.innerHTML = `<table class="not-table">
        <thead><tr><th></th><th>Rendered</th><th>LaTeX</th><th>Kind</th><th>Description (Editable)</th><th>Uses</th><th>First Seen</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;

      box.querySelectorAll('.not-desc-in').forEach(inp => {
        inp.addEventListener('change', () => {
          const m = loadProjNotMeta();
          m.desc[inp.dataset.expr] = inp.value.trim();
          saveProjNotMeta(m);
        });
      });

      box.querySelectorAll('.edit-not-btn').forEach(btn => {
        btn.onclick = async () => {
          const orig = btn.dataset.orig;
          const curDisp = btn.dataset.disp;
          const isCust = btn.dataset.custom === '1';
          const next = (await window.lsPrompt('Edit or generalize LaTeX notation (without $ signs):', curDisp));
          if (next === null) return;
          const clean = next.trim().replace(/^\$+|\$+$/g, '');
          if (!clean) return;
          const m = loadProjNotMeta();
          if (isCust) {
            const c = m.custom.find(x => x.expr === orig);
            if (c) c.expr = clean;
            if (m.desc[orig] && !m.desc[clean]) m.desc[clean] = m.desc[orig];
            if (glossarySelected.has('S:' + orig)) {
              glossarySelected.delete('S:' + orig);
              glossarySelected.add('S:' + clean);
            }
          } else {
            if (clean === orig) delete m.rename[orig];
            else m.rename[orig] = clean;
            if (m.desc[curDisp] && !m.desc[clean]) m.desc[clean] = m.desc[curDisp];
          }
          saveProjNotMeta(m);
          renderNotationTab();
        };
      });

      box.querySelectorAll('.del-not-btn').forEach(btn => {
        btn.onclick = () => {
          const orig = btn.dataset.orig;
          const isCust = btn.dataset.custom === '1';
          const m = loadProjNotMeta();
          if (isCust) {
            m.custom = m.custom.filter(c => c.expr !== orig);
          } else if (!m.hidden.includes(orig)) {
            m.hidden.push(orig);
          }
          saveProjNotMeta(m);
          glossarySelected.delete('S:' + orig);
          updateSuiteCounts();
          renderNotationTab();
        };
      });
    } else if (notationSub === 'macros') {
      subbar.style.display = 'flex';
      subbar.innerHTML = `
        <span>Showing only mathematical macros by default (title-page metadata &amp; environment wrappers filtered out).</span>
        <div class="spacer"></div>
        <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;color:var(--text);">
          <input id="toggleLayoutMacrosChk" type="checkbox" ${showLayoutMacros ? 'checked' : ''} style="accent-color:var(--accent);" />
          Show doc/layout macros (${layoutMacros.length})
        </label>
      `;
      document.getElementById('toggleLayoutMacrosChk').onchange = (e) => { showLayoutMacros = e.target.checked; renderNotationTab(); };

      const sourceList = showLayoutMacros ? not.macros : mathMacros;
      const list = sourceList.filter(m => !q || m.name.toLowerCase().includes(q) || m.def.toLowerCase().includes(q));
      if (!list.length) {
        box.innerHTML = `<div style="padding:24px;text-align:center;color:var(--muted);">No math macros found. ${layoutMacros.length ? `(${layoutMacros.length} document/layout macros hidden — check the box above to view them.)` : ''}</div>`;
        return;
      }

      const rows = list.map(m => {
        const key = 'M:' + m.name;
        const checked = glossarySelected.has(key) ? 'checked' : '';
        let previewHtml = '';
        if (m.category === 'layout') previewHtml = `<span class="not-kind-tag">Doc / Layout</span>`;
        else if (m.args === 0) previewHtml = safeKatex(m.def);
        else previewHtml = safeKatex(m.def.replace(/#\d/g, '\\cdot'));
        return `<tr>
          <td style="width:26px;">${m.category === 'math' ? `<input type="checkbox" class="gl-chk" data-key="${esc(key)}" ${checked} />` : ''}</td>
          <td class="not-code">${esc(m.name)}${m.args ? `[${m.args}]` : ''}</td>
          <td>${previewHtml}</td>
          <td class="not-def" title="${esc(m.def)}">${esc(m.def)}</td>
          <td style="font-variant-numeric:tabular-nums;">${m.count}</td>
          <td><button class="ghost-btn not-jump" data-file="${esc(m.file)}" data-line="${m.line}" style="height:23px;font-size:11px;">${esc(m.file.split('/').pop())}:${m.line}</button></td>
        </tr>`;
      }).join('');
      box.innerHTML = `<table class="not-table">
        <thead><tr><th></th><th>Macro</th><th>Preview</th><th>Definition</th><th>Uses</th><th>Defined At</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
    } else if (notationSub === 'conflicts') {
      subbar.style.display = 'none';
      if (!not.conflicts.length) {
        box.innerHTML = '<div style="padding:24px;text-align:center;color:var(--success);">No macro conflicts or duplicate definitions detected!</div>';
        return;
      }
      box.innerHTML = not.conflicts.map(c => `
        <div class="lint-card">
          <span class="lint-sev warning">Conflict</span>
          <div class="lint-info">
            <div class="lint-msg">${esc(c.message)}</div>
            <div class="lint-sub">${esc(c.file)}:${c.line}</div>
          </div>
          <button class="ghost-btn not-jump" data-file="${esc(c.file)}" data-line="${c.line}" style="height:26px;">Jump</button>
        </div>
      `).join('');
    } else {
      subbar.style.display = 'none';
      const list = not.undefinedMacros.filter(u => !q || u.name.toLowerCase().includes(q));
      if (!list.length) {
        box.innerHTML = '<div style="padding:24px;text-align:center;color:var(--success);">All scanned commands are standard or locally defined!</div>';
        return;
      }
      box.innerHTML = list.map(u => `
        <div class="lint-card">
          <span class="lint-sev error">Check</span>
          <div class="lint-info">
            <div class="lint-msg"><code class="not-code">${esc(u.name)}</code> — not defined locally (check package or typo)</div>
            <div class="lint-sub">Used ${u.count} time${u.count === 1 ? '' : 's'} · first seen at ${esc(u.file)}:${u.line}</div>
          </div>
          <button class="ghost-btn not-jump" data-file="${esc(u.file)}" data-line="${u.line}" style="height:26px;">Jump</button>
        </div>
      `).join('');
    }

    box.querySelectorAll('.gl-chk').forEach(chk => {
      chk.addEventListener('change', () => {
        if (chk.checked) glossarySelected.add(chk.dataset.key);
        else glossarySelected.delete(chk.dataset.key);
      });
    });
    box.querySelectorAll('.not-jump').forEach(btn => {
      btn.onclick = async () => { modalBg.classList.remove('open'); await jumpToFileLine(btn.dataset.file, btn.dataset.line); };
    });
  }

  function buildGlossaryLatex() {
    const not = analysisCache.data?.notation;
    if (!not) return '';
    const meta = loadProjNotMeta();
    const hiddenSet = new Set(meta.hidden || []);
    const hintMap = new Map();
    for (const s of not.symbols) if (s.hint) hintMap.set(s.expr, s.hint);

    const seen = new Set();
    const entries = [];
    const pushEntry = (origKey) => {
      if (hiddenSet.has(origKey)) return;
      const disp = meta.rename[origKey] || origKey;
      if (seen.has(disp)) return;
      seen.add(disp);
      const d = meta.desc[disp] || meta.desc[origKey] || hintMap.get(origKey) || `Description of $${disp}$`;
      entries.push({ expr: disp, desc: d });
    };

    if (glossarySelected.size > 0) {
      for (const key of glossarySelected) pushEntry(key.slice(2));
    } else {
      (meta.custom || []).forEach(c => pushEntry(c.expr));
      not.symbols
        .filter(s => !hiddenSet.has(s.expr) && (s.inDef || s.kind === 'Structure' || s.kind === 'Set / Space'))
        .slice(0, 14)
        .forEach(s => pushEntry(s.expr));
      not.macros
        .filter(m => m.category === 'math' && m.args === 0 && m.count > 0)
        .slice(0, 6)
        .forEach(m => pushEntry(m.name));
    }

    const rowLines = entries.length
      ? entries.map(e => `  $${e.expr}$ & ${e.desc} \\\\`).join('\n')
      : '  $\\mathbb{Z}$ & Set of integers \\\\';

    if (glossaryStyle === 'longtable') {
      return [
        '% Requires \\usepackage{longtable, booktabs}',
        '\\chapter*{LIST OF SYMBOLS AND NOTATION}',
        '\\begin{longtable}{@{}lp{0.74\\textwidth}@{}}',
        '  \\toprule',
        '  \\textbf{Symbol} & \\textbf{Description} \\\\',
        '  \\midrule',
        '  \\endfirsthead',
        '  \\toprule',
        '  \\textbf{Symbol} & \\textbf{Description} \\\\',
        '  \\midrule',
        '  \\endhead',
        '  \\bottomrule',
        '  \\endfoot',
        rowLines,
        '\\end{longtable}'
      ].join('\n');
    }

    return [
      '% Requires \\usepackage{booktabs}',
      '\\section*{List of Symbols and Notation}',
      '\\begin{center}',
      '\\begin{tabular}{@{}lp{0.72\\textwidth}@{}}',
      '  \\toprule',
      '  \\textbf{Symbol} & \\textbf{Description} \\\\',
      '  \\midrule',
      rowLines,
      '  \\bottomrule',
      '\\end{tabular}',
      '\\end{center}'
    ].join('\n');
  }

  document.getElementById('notGenGlossaryBtn').onclick = () => {
    document.getElementById('glossaryCode').value = buildGlossaryLatex();
    document.getElementById('glossaryDrawer').classList.add('open');
  };
  document.getElementById('glStyleSelect').onchange = (e) => {
    glossaryStyle = e.target.value;
    document.getElementById('glossaryCode').value = buildGlossaryLatex();
  };
  document.getElementById('glCloseBtn').onclick = () => document.getElementById('glossaryDrawer').classList.remove('open');
  document.getElementById('glCopyBtn').onclick = () => {
    navigator.clipboard?.writeText(document.getElementById('glossaryCode').value);
    setStatus('Copied List of Symbols', 'ok');
  };
  document.getElementById('glInsertBtn').onclick = async () => {
    if (!currentFile || isBinary(currentFile)) return (await window.lsAlert('Open a .tex file first.'));
    cm.replaceSelection(document.getElementById('glossaryCode').value + '\n');
    modalBg.classList.remove('open');
    cm.focus();
    setStatus('Inserted List of Symbols', 'ok');
  };

  // =========================================================================
  // TAB 3: OFFLINE MATH LINTER
  // =========================================================================
  modalBg.querySelectorAll('[data-lf]').forEach(b => {
    b.onclick = () => {
      lintFilter = b.dataset.lf;
      modalBg.querySelectorAll('[data-lf]').forEach(x => x.classList.toggle('active', x === b));
      renderLintTab();
    };
  });

  async function applySingleLintFix(item) {
    if (!item || !item.fix) return;
    if (item.file !== currentFile) await openFile(item.file);
    const ln = item.line - 1;
    const lineText = cm.getLine(ln) || '';
    if (lineText.slice(item.ch, item.ch + item.len) === item.fix.find) {
      cm.replaceRange(item.fix.replace, { line: ln, ch: item.ch }, { line: ln, ch: item.ch + item.len }, '+lintfix');
    } else {
      const idx = lineText.indexOf(item.fix.find);
      if (idx === -1) return setStatus('Line already changed', '');
      cm.replaceRange(item.fix.replace, { line: ln, ch: idx }, { line: ln, ch: idx + item.fix.find.length }, '+lintfix');
    }
    await saveCurrentFile();
    await fetchAnalysis(true);
    updateSuiteCounts();
    renderLintTab();
    setStatus(`Fixed ${item.fix.find} → ${item.fix.replace}`, 'ok');
  }

  document.getElementById('lintFixSafeBtn').onclick = async () => {
    if (!currentFile || isBinary(currentFile)) return;
    const fixable = (analysisCache.data?.lint || [])
      .filter(it => it.file === currentFile && it.fix && ['bare-func', 'raw-ellipsis', 'repeated-word'].includes(it.code))
      .sort((a, b) => b.line - a.line || b.ch - a.ch);
    if (!fixable.length) return setStatus('No auto-fixable issues in ' + currentFile, '');

    let fixed = 0;
    cm.operation(() => {
      for (const it of fixable) {
        const ln = it.line - 1;
        const lineText = cm.getLine(ln) || '';
        if (lineText.slice(it.ch, it.ch + it.len) === it.fix.find) {
          cm.replaceRange(it.fix.replace, { line: ln, ch: it.ch }, { line: ln, ch: it.ch + it.len }, '+lintfix');
          fixed++;
        }
      }
    });
    await saveCurrentFile();
    await fetchAnalysis(true);
    updateSuiteCounts();
    renderLintTab();
    setStatus(`Auto-fixed ${fixed} issue${fixed === 1 ? '' : 's'} in ${currentFile}`, 'ok');
  };

  function renderLintTab() { if (window.__PACK24_SMART_LINT__) return; 
    const all = analysisCache.data?.lint || [];
    const list = lintFilter === 'all' ? all : all.filter(it => it.category === lintFilter);
    const box = document.getElementById('lintScroll');
    box.innerHTML = '';
    if (!list.length) {
      box.innerHTML = '<div style="padding:32px;text-align:center;color:var(--success);font-size:13px;">Clean pass! No math typesetting or reference issues in this category.</div>';
      return;
    }
    list.forEach(it => {
      const card = document.createElement('div');
      card.className = 'lint-card';
      card.innerHTML = `
        <span class="lint-sev ${it.severity}">${it.severity}</span>
        <div class="lint-info">
          <div class="lint-msg">${esc(it.message)}</div>
          <div class="lint-sub">${esc(it.file)}:${it.line} — ${esc(it.excerpt || '')}</div>
        </div>
        <div class="lint-actions">
          ${it.fix ? `<button class="primary lint-fix-btn" title="Replace with ${esc(it.fix.replace)}">Fix</button>` : ''}
          <button class="ghost-btn lint-jump-btn">Jump</button>
        </div>
      `;
      card.querySelector('.lint-jump-btn').onclick = async () => { modalBg.classList.remove('open'); await jumpToFileLine(it.file, it.line, it.ch, it.len); };
      const fx = card.querySelector('.lint-fix-btn');
      if (fx) fx.onclick = () => applySingleLintFix(it);
      box.appendChild(card);
    });
  }

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
      e.preventDefault();
      openMathSuite(activeTab);
    } else if (e.key === 'Escape') {
      if (modalBg.classList.contains('open')) modalBg.classList.remove('open');
      else hidePeek();
    }
  }, true);
})();
