(() => {
  const style = document.createElement('style');
  style.textContent = `
    /* Prism-Inspired Dark Mode Syntax Palette (Bright Green Commands) */
    .cm-s-default .cm-tag { color: #4ade80 !important; font-weight: 500; }
    .cm-s-default .cm-keyword { color: #34d399 !important; font-weight: 500; }
    .cm-s-default .cm-atom { color: #60a5fa !important; }
    .cm-s-default .cm-bracket { color: #fbbf24 !important; }
    .cm-s-default .cm-variable { color: #e6edf7 !important; }
    .cm-s-default .cm-variable-2 { color: #c4b5fd !important; }
    .cm-s-default .cm-variable-3,
    .cm-s-default .cm-type { color: #38bdf8 !important; }
    .cm-s-default .cm-number { color: #fb923c !important; }
    .cm-s-default .cm-string,
    .cm-s-default .cm-string-2 { color: #f472b6 !important; }
    .cm-s-default .cm-comment { color: #64748b !important; font-style: italic; }
    .cm-s-default .cm-def,
    .cm-s-default .cm-builtin { color: #4ade80 !important; }
    .cm-s-default .cm-operator,
    .cm-s-default .cm-meta { color: #5eead4 !important; }
    .cm-s-default .cm-qualifier,
    .cm-s-default .cm-property,
    .cm-s-default .cm-attribute { color: #93c5fd !important; }
    .CodeMirror-cursor { border-left: 2px solid #4ade80 !important; }

    /* Light Theme Variables */
    :root[data-theme="light"] {
      --bg: #ffffff;
      --panel: #f8fafc;
      --panel-2: #f1f5f9;
      --panel-3: #e2e8f0;
      --border: rgba(15, 23, 42, 0.1);
      --border-strong: rgba(15, 23, 42, 0.18);
      --text: #0f172a;
      --muted: #475569;
      --faint: #94a3b8;
      --accent: #4f46e5;
      --accent-hover: #4338ca;
      --accent-soft: rgba(79, 70, 229, 0.1);
      --success: #059669;
      --danger: #dc2626;
      --warn: #d97706;
    }

    [data-theme="light"] ::-webkit-scrollbar-thumb { background: rgba(15, 23, 42, 0.16); }
    [data-theme="light"] ::-webkit-scrollbar-thumb:hover { background: rgba(15, 23, 42, 0.28); }

    [data-theme="light"] .brand { color: #0f172a; }
    [data-theme="light"] .seg-group select:hover { background: rgba(15, 23, 42, 0.05); }
    [data-theme="light"] .seg-group select option { background: #ffffff; color: #0f172a; }

    [data-theme="light"] button.ai-btn {
      background: linear-gradient(135deg, rgba(var(--accent-rgb), 0.14), rgba(var(--accent-rgb), 0.14));
      border-color: rgba(var(--accent-rgb), 0.34);
      color: var(--accent-dark);
    }
    [data-theme="light"] button.ai-btn:hover {
      background: linear-gradient(135deg, rgba(var(--accent-rgb), 0.22), rgba(var(--accent-rgb), 0.22));
      border-color: rgba(var(--accent-rgb), 0.5);
      color: var(--accent-dark);
    }

    [data-theme="light"] .status-pill { background: rgba(15, 23, 42, 0.03); }
    [data-theme="light"] .status-pill.ok {
      color: #047857;
      border-color: rgba(16, 185, 129, 0.32);
      background: rgba(16, 185, 129, 0.1);
    }
    [data-theme="light"] .status-pill.err {
      color: #b91c1c;
      border-color: rgba(239, 68, 68, 0.32);
      background: rgba(239, 68, 68, 0.08);
    }
    [data-theme="light"] .status-pill.busy {
      color: var(--accent-dark);
      border-color: rgba(var(--accent-rgb), 0.32);
      background: rgba(var(--accent-rgb), 0.08);
    }

    /* Sidebar & Explorer in Light Mode */
    [data-theme="light"] .sidebar-hotzone::after { background: rgba(15, 23, 42, 0.22); }
    [data-theme="light"] aside.files-side.collapsed.peek {
      box-shadow: 14px 0 36px rgba(15, 23, 42, 0.18);
    }
    [data-theme="light"] .file-item:hover { background: rgba(15, 23, 42, 0.05); }
    [data-theme="light"] .file-item.active { background: rgba(var(--accent-rgb), 0.1); color: var(--accent-dark); }
    [data-theme="light"] .fi-tex { color: #2563eb; }
    [data-theme="light"] .fi-pdf { color: #e11d48; }
    [data-theme="light"] .fi-bib { color: #d97706; }
    [data-theme="light"] .fi-img { color: #059669; }
    [data-theme="light"] .fi-sty { color: #7c3aed; }

    /* Light Mode Editor & Prism Syntax Colors */
    [data-theme="light"] .CodeMirror { background: #ffffff; color: #1e293b; }
    [data-theme="light"] .CodeMirror-gutters {
      background: #f8fafc;
      border-right: 1px solid rgba(15, 23, 42, 0.08);
    }
    [data-theme="light"] .CodeMirror-linenumber { color: #94a3b8; }
    [data-theme="light"] .CodeMirror-cursor { border-left: 2px solid #15803d !important; }
    [data-theme="light"] .CodeMirror-selected { background: rgba(var(--accent-rgb), 0.16) !important; }
    [data-theme="light"] .CodeMirror-focused .CodeMirror-selected { background: rgba(var(--accent-rgb), 0.22) !important; }

    [data-theme="light"] .cm-s-default .cm-tag { color: #15803d !important; font-weight: 500; }
    [data-theme="light"] .cm-s-default .cm-keyword { color: #0d9488 !important; font-weight: 500; }
    [data-theme="light"] .cm-s-default .cm-atom { color: #1d4ed8 !important; }
    [data-theme="light"] .cm-s-default .cm-bracket { color: #b45309 !important; }
    [data-theme="light"] .cm-s-default .cm-variable { color: #1e293b !important; }
    [data-theme="light"] .cm-s-default .cm-variable-2 { color: #6d28d9 !important; }
    [data-theme="light"] .cm-s-default .cm-variable-3,
    [data-theme="light"] .cm-s-default .cm-type { color: #0369a1 !important; }
    [data-theme="light"] .cm-s-default .cm-number { color: #c2410c !important; }
    [data-theme="light"] .cm-s-default .cm-string,
    [data-theme="light"] .cm-s-default .cm-string-2 { color: #be185d !important; }
    [data-theme="light"] .cm-s-default .cm-comment { color: #64748b !important; font-style: italic; }
    [data-theme="light"] .cm-s-default .cm-def,
    [data-theme="light"] .cm-s-default .cm-builtin { color: #15803d !important; }
    [data-theme="light"] .cm-s-default .cm-operator,
    [data-theme="light"] .cm-s-default .cm-meta { color: #0f766e !important; }
    [data-theme="light"] .cm-s-default .cm-qualifier,
    [data-theme="light"] .cm-s-default .cm-property,
    [data-theme="light"] .cm-s-default .cm-attribute { color: #2563eb !important; }

    [data-theme="light"] .image-preview {
      background: radial-gradient(rgba(15, 23, 42, 0.12) 1px, transparent 1px), #eef2f7;
      background-size: 20px 20px;
    }

    /* Resizer & PDF Canvas in Light Mode */
    [data-theme="light"] .resizer { background: #f1f5f9; }
    [data-theme="light"] .resizer::after { background: rgba(15, 23, 42, 0.22); }
    [data-theme="light"] .pdf-pane {
      background-color: #e8edf5;
      background-image: radial-gradient(rgba(15, 23, 42, 0.13) 1px, transparent 1px);
    }
    [data-theme="light"] .pdf-container canvas {
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.14), 0 0 0 1px rgba(15, 23, 42, 0.08);
    }
    [data-theme="light"] .empty-icon { background: rgba(15, 23, 42, 0.04); }
    [data-theme="light"] .pdf-floating-bar {
      background: rgba(255, 255, 255, 0.88);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.14);
      color: #0f172a;
    }
    [data-theme="light"] .pdf-floating-bar button { color: #1e293b; }
    [data-theme="light"] .pdf-floating-bar button:hover { background: rgba(15, 23, 42, 0.08); }
    [data-theme="light"] .pill-sep { background: rgba(15, 23, 42, 0.15); }

    /* Animated Light / Dark Mode Transition (View Transitions API + smooth fallback) */
    ::view-transition-old(root),
    ::view-transition-new(root) {
      animation: none;
      mix-blend-mode: normal;
    }
    ::view-transition-new(root) {
      z-index: 9999;
      will-change: clip-path;
      transform: translateZ(0);
    }
    ::view-transition-old(root) {
      z-index: 1;
      transform: translateZ(0);
    }
    /* Freeze child transitions while the GPU circle wipe runs so Chrome never re-rasterizes mid-wipe */
    html.ls-theme-vt,
    html.ls-theme-vt *,
    html.ls-theme-vt *::before,
    html.ls-theme-vt *::after {
      transition: none !important;
    }

    html.theme-animating,
    html.theme-animating body,
    html.theme-animating header,
    html.theme-animating aside,
    html.theme-animating .ed-bar,
    html.theme-animating .ed-status,
    html.theme-animating .CodeMirror,
    html.theme-animating .CodeMirror-gutters,
    html.theme-animating .pdf-pane,
    html.theme-animating .home-overlay,
    html.theme-animating .home-topbar,
    html.theme-animating .home-subbar,
    html.theme-animating .proj-card,
    html.theme-animating .proj-row,
    html.theme-animating .modal,
    html.theme-animating .log-drawer {
      transition: background-color 0.34s cubic-bezier(0.22, 1, 0.36, 1),
                  color 0.28s cubic-bezier(0.22, 1, 0.36, 1),
                  border-color 0.32s cubic-bezier(0.22, 1, 0.36, 1) !important;
    }
    @keyframes lsThemeIconSpin {
      0%   { transform: rotate(-110deg) scale(0.55); opacity: 0.2; }
      65%  { transform: rotate(16deg) scale(1.12); opacity: 1; }
      100% { transform: rotate(0deg) scale(1); opacity: 1; }
    }
    .theme-icon-spin svg {
      animation: lsThemeIconSpin 0.42s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }

    /* Modernized AI Drawer, Model Popover, Logs & Modals in Light Mode */
    [data-theme="light"] aside.ai-side {
      background: rgba(255, 255, 255, 0.94);
      border-color: rgba(var(--accent-rgb), 0.24);
      box-shadow: 0 22px 54px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.9);
    }
    [data-theme="light"] .ai-model-bar { background: rgba(var(--accent-rgb), 0.03); }
    [data-theme="light"] #aiModelPickerBtn,
    [data-theme="light"] #aiModelRefreshBtn {
      background: #ffffff;
      border-color: rgba(15, 23, 42, 0.12);
      color: #1e293b;
    }
    [data-theme="light"] .ai-tier-pill {
      background: rgba(var(--accent-rgb), 0.1);
      border-color: rgba(var(--accent-rgb), 0.24);
      color: #6d28d9;
    }
    [data-theme="light"] .ai-tier-pill.free {
      background: rgba(5, 150, 105, 0.1);
      border-color: rgba(5, 150, 105, 0.28);
      color: #047857;
    }
    [data-theme="light"] .ai-tier-pill.paid {
      background: rgba(217, 119, 6, 0.11);
      border-color: rgba(217, 119, 6, 0.3);
      color: #b45309;
    }
    [data-theme="light"] #aiModelPop {
      background: rgba(255, 255, 255, 0.97);
      border-color: rgba(var(--accent-rgb), 0.22);
      box-shadow: 0 18px 46px rgba(15, 23, 42, 0.18);
    }
    [data-theme="light"] .amp-item:hover { background: rgba(var(--accent-rgb), 0.08); }
    [data-theme="light"] .amp-item.active { background: rgba(var(--accent-rgb), 0.12); border-color: rgba(var(--accent-rgb), 0.32); }
    [data-theme="light"] .ai-welcome {
      background: linear-gradient(155deg, rgba(var(--accent-rgb), 0.09), rgba(var(--accent-rgb), 0.04) 60%, rgba(236, 72, 153, 0.06));
      border-color: rgba(var(--accent-rgb), 0.18);
    }
    [data-theme="light"] .ai-chips button.chip-primary,
    [data-theme="light"] .ai-welcome-chips button.chip-primary {
      background: #fff1f2;
      border-color: #fda4af;
      color: #be123c;
    }
    [data-theme="light"] .ai-chips button:hover,
    [data-theme="light"] .ai-welcome-chips button:hover {
      background: rgba(var(--accent-rgb), 0.12);
      color: var(--accent-dark);
    }
    [data-theme="light"] .msg.user {
      background: linear-gradient(135deg, var(--accent), var(--accent));
      border-color: transparent;
      color: #ffffff;
      box-shadow: 0 6px 16px rgba(var(--accent-rgb), 0.24);
    }
    [data-theme="light"] .msg.model { background: #f8fafc; color: #0f172a; border-color: rgba(15, 23, 42, 0.08); }
    [data-theme="light"] .msg.error { background: #fff1f2; border-color: #fecdd3; color: #be123c; }
    [data-theme="light"] .msg-meta-badge,
    [data-theme="light"] .msg code.ai-inline { background: rgba(var(--accent-rgb), 0.1); color: #6d28d9; }
    [data-theme="light"] .ai-ctx-pill { background: #f1f5f9; border-color: rgba(15, 23, 42, 0.1); color: #334155; }
    [data-theme="light"] .ai-ctx-pill.sel { background: #fdf2f8; border-color: #f9a8d4; color: #be185d; }
    [data-theme="light"] .ai-composer { background: #ffffff; border-color: rgba(15, 23, 42, 0.14); }
    [data-theme="light"] .code-card { background: #f8fafc; border-color: rgba(15, 23, 42, 0.1); }
    [data-theme="light"] .code-card-head { background: #f1f5f9; }
    [data-theme="light"] .code-card-lang { color: #6d28d9; }
    [data-theme="light"] .code-card pre { color: #0f172a; }
    [data-theme="light"] .log-drawer { background: #f8fafc; }
    [data-theme="light"] .log-body { color: #1e293b; }
    [data-theme="light"] .modal-bg { background: rgba(15, 23, 42, 0.35); }
    [data-theme="light"] .modal {
      background: #ffffff;
      box-shadow: 0 22px 52px rgba(15, 23, 42, 0.2);
    }
    [data-theme="light"] .modal h3 { color: #0f172a; }
    [data-theme="light"] .modal code { background: #f1f5f9; color: var(--accent-dark); }

    /* Snippets, Autocomplete & Find/Replace in Light Mode */
    [data-theme="light"] body #toggleSnippetsBtn.snip-active { color: var(--accent-dark); }
    [data-theme="light"] body .snippet-tab.active { color: var(--accent-dark); }
    [data-theme="light"] body .snippet-items { background: #f8fafc; }
    [data-theme="light"] body .snippet-chip { background: #ffffff; color: #1e293b; }
    [data-theme="light"] body .snippet-chip:hover { background: var(--accent-light); color: var(--accent-dark); }

    [data-theme="light"] body .ac-popup {
      background: rgba(255, 255, 255, 0.97);
      box-shadow: 0 14px 36px rgba(15, 23, 42, 0.16);
    }
    [data-theme="light"] body .ac-item { color: #0f172a; }
    [data-theme="light"] body .ac-hint { background: rgba(15, 23, 42, 0.06); color: #475569; }

    [data-theme="light"] .fr-bar {
      background: rgba(255, 255, 255, 0.97);
      border-color: rgba(15, 23, 42, 0.14);
      box-shadow: 0 14px 36px rgba(15, 23, 42, 0.16);
    }
    [data-theme="light"] .fr-input {
      background: #f8fafc;
      border-color: rgba(15, 23, 42, 0.14);
      color: #0f172a;
    }
    [data-theme="light"] .fr-count { color: #475569; }
    [data-theme="light"] .fr-btn {
      background: #f1f5f9;
      border-color: rgba(15, 23, 42, 0.12);
      color: #1e293b;
    }
    [data-theme="light"] .fr-btn:hover { background: #e2e8f0; color: #0f172a; }
    [data-theme="light"] .fr-btn.active {
      background: rgba(var(--accent-rgb), 0.14);
      border-color: var(--accent);
      color: var(--accent-dark);
    }
    [data-theme="light"] .fr-btn.danger {
      color: #dc2626;
      border-color: rgba(220, 38, 38, 0.28);
    }
    [data-theme="light"] .fr-btn.danger:hover { background: #fee2e2; color: #991b1b; }
    [data-theme="light"] .fr-match { background: rgba(250, 204, 21, 0.42); }
    [data-theme="light"] .fr-match-active {
      background: rgba(245, 158, 11, 0.58);
      outline: 1px solid #d97706;
    }
  `;
  document.head.appendChild(style);

  // 1. Update compile button tooltip & empty-state hint to Ctrl+Enter
  const compileBtn = document.getElementById('compileBtn');
  if (compileBtn) compileBtn.title = 'Compile / Export PDF (Ctrl+Enter)';
  const emptyEl = document.querySelector('#pdfContainer .empty-state');
  if (emptyEl && emptyEl.innerHTML.includes('Ctrl+S')) {
    emptyEl.innerHTML = emptyEl.innerHTML.replace('Ctrl+S', 'Ctrl+Enter');
  }

  // 2. Global Ctrl+Enter (Compile) and Ctrl+S (Unified Quick Save / Save+Compile)
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key === 'Enter') {
      if (document.activeElement && document.activeElement.id === 'aiPrompt') return;
      e.preventDefault();
      e.stopPropagation();
      if (compileBtn && !compileBtn.disabled) saveAndCompile();
    } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      e.stopPropagation();
      if (typeof window.lsHandleSaveShortcut === 'function') {
        window.lsHandleSaveShortcut();
      } else {
        saveCurrentFile().then((ok) => {
          if (ok !== false) setStatus('Saved', 'ok');
        });
      }
    }
  }, true);

  // 3. Dark / Light Theme Toggle Button
  const SUN_SVG = '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const MOON_SVG = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  const aiBtn = document.getElementById('toggleAiBtn');
  const themeBtn = document.createElement('button');
  themeBtn.id = 'themeToggleBtn';
  themeBtn.className = 'icon-btn';
  aiBtn.parentNode.insertBefore(themeBtn, aiBtn);

  function syncThemeIcons(isLight, spin = false) {
    const svg = isLight ? MOON_SVG : SUN_SVG;
    const ttl = isLight ? 'Switch to Dark mode' : 'Switch to Light mode';
    for (const btn of [themeBtn, document.getElementById('homeThemeBtn')]) {
      if (!btn) continue;
      btn.innerHTML = svg;
      btn.title = ttl;
      if (spin) {
        btn.classList.remove('theme-icon-spin');
        void btn.offsetWidth;
        btn.classList.add('theme-icon-spin');
      }
    }
    const sel = document.getElementById('setThemeMode');
    if (sel) {
      sel.value = isLight ? 'light' : 'dark';
      if (sel._lsSyncBtn) sel._lsSyncBtn();
    }
  }

  function triggerThemeIconSpin() {
    for (const btn of [themeBtn, document.getElementById('homeThemeBtn')]) {
      if (!btn) continue;
      btn.classList.remove('theme-icon-spin');
      requestAnimationFrame(() => btn.classList.add('theme-icon-spin'));
    }
  }

  function applyThemeDom(theme, spin = false, deferRefresh = false) {
    const isLight = theme === 'light';
    if (isLight) document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    syncThemeIcons(isLight, false);
    if (spin) triggerThemeIconSpin();
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isLight ? '#f8fafc' : '#0d0f15');
    localStorage.setItem('latex_theme', isLight ? 'light' : 'dark');
    if (!deferRefresh && typeof cm !== 'undefined') cm.refresh();
  }

  function resolveOrigin(source) {
    if (source && typeof source.clientX === 'number' && typeof source.clientY === 'number' && (source.clientX || source.clientY)) {
      return { x: source.clientX, y: source.clientY };
    }
    const el = (source && source.currentTarget && typeof source.currentTarget.getBoundingClientRect === 'function')
      ? source.currentTarget
      : ((source && typeof source.getBoundingClientRect === 'function') ? source : themeBtn);
    if (el && typeof el.getBoundingClientRect === 'function') {
      const r = el.getBoundingClientRect();
      if (r.width > 0 || r.height > 0) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    return { x: window.innerWidth - 40, y: 26 };
  }

  let themeAnimTimer = null;
  let activeVt = null;
  window.setStudioTheme = function(theme, sourceElOrPoint = null) {
    const target = theme === 'light' ? 'light' : 'dark';
    const cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    if (target === cur) {
      syncThemeIcons(target === 'light', false);
      return;
    }
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motionOk = !reduced && localStorage.getItem('latex_smooth_motion_v1') !== '0';
    if (!motionOk) {
      applyThemeDom(target, false, false);
      return;
    }

    if (typeof document.startViewTransition === 'function') {
      if (activeVt && typeof activeVt.skipTransition === 'function') {
        try { activeVt.skipTransition(); } catch {}
      }
      const orig = resolveOrigin(sourceElOrPoint);
      const x = Math.round(orig.x);
      const y = Math.round(orig.y);
      const maxR = Math.ceil(Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      ));

      try {
        document.documentElement.classList.add('ls-theme-vt');
        const vt = document.startViewTransition(() => {
          applyThemeDom(target, false, true);
        });
        activeVt = vt;

        vt.ready.then(() => {
          document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxR}px at ${x}px ${y}px)`] },
            { duration: 380, easing: 'cubic-bezier(0.25, 1, 0.5, 1)', pseudoElement: '::view-transition-new(root)' }
          );
        }).catch(() => {});

        vt.finished.finally(() => {
          if (activeVt === vt) activeVt = null;
          document.documentElement.classList.remove('ls-theme-vt');
          requestAnimationFrame(() => {
            triggerThemeIconSpin();
            if (typeof cm !== 'undefined') cm.refresh();
          });
        });
        return;
      } catch {
        document.documentElement.classList.remove('ls-theme-vt');
      }
    }

    document.documentElement.classList.add('theme-animating');
    applyThemeDom(target, true, false);
    clearTimeout(themeAnimTimer);
    themeAnimTimer = setTimeout(() => {
      document.documentElement.classList.remove('theme-animating');
    }, 360);
  };

  window.toggleStudioTheme = function(sourceElOrEvent = null) {
    const cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    window.setStudioTheme(cur === 'light' ? 'dark' : 'light', sourceElOrEvent);
  };
  window.syncThemeIcons = () => syncThemeIcons(document.documentElement.getAttribute('data-theme') === 'light', false);

  themeBtn.onclick = (e) => window.toggleStudioTheme(e.currentTarget || themeBtn);

  applyThemeDom(localStorage.getItem('latex_theme') || 'dark', false);
})();
