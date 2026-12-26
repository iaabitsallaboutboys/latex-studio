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
      background: linear-gradient(135deg, rgba(139, 92, 246, 0.14), rgba(99, 102, 241, 0.14));
      border-color: rgba(124, 58, 237, 0.34);
      color: #5b21b6;
    }
    [data-theme="light"] button.ai-btn:hover {
      background: linear-gradient(135deg, rgba(139, 92, 246, 0.22), rgba(99, 102, 241, 0.22));
      border-color: rgba(124, 58, 237, 0.5);
      color: #4c1d95;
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
      color: #4338ca;
      border-color: rgba(79, 70, 229, 0.32);
      background: rgba(79, 70, 229, 0.08);
    }

    /* Sidebar & Explorer in Light Mode */
    [data-theme="light"] .sidebar-hotzone::after { background: rgba(15, 23, 42, 0.22); }
    [data-theme="light"] aside.files-side.collapsed.peek {
      box-shadow: 14px 0 36px rgba(15, 23, 42, 0.18);
    }
    [data-theme="light"] .file-item:hover { background: rgba(15, 23, 42, 0.05); }
    [data-theme="light"] .file-item.active { background: rgba(79, 70, 229, 0.1); color: #312e81; }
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
    [data-theme="light"] .CodeMirror-selected { background: rgba(79, 70, 229, 0.16) !important; }
    [data-theme="light"] .CodeMirror-focused .CodeMirror-selected { background: rgba(79, 70, 229, 0.22) !important; }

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

    /* AI Drawer, Logs & Modals in Light Mode */
    [data-theme="light"] aside.ai-side {
      background: rgba(255, 255, 255, 0.97);
      box-shadow: 0 20px 48px rgba(15, 23, 42, 0.18);
    }
    [data-theme="light"] .ai-chips button.chip-primary {
      background: #fef2f2;
      border-color: #fca5a5;
      color: #b91c1c;
    }
    [data-theme="light"] .ai-chips button:hover {
      background: rgba(139, 92, 246, 0.12);
      color: #4c1d95;
    }
    [data-theme="light"] .msg.user {
      background: rgba(79, 70, 229, 0.1);
      border-color: rgba(79, 70, 229, 0.25);
      color: #1e1b4b;
    }
    [data-theme="light"] .msg.model { background: #f8fafc; color: #0f172a; }
    [data-theme="light"] .msg.error { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
    [data-theme="light"] .code-card { background: #f8fafc; }
    [data-theme="light"] .code-card-head { background: #f1f5f9; }
    [data-theme="light"] .code-card pre { color: #0f172a; }
    [data-theme="light"] .log-drawer { background: #f8fafc; }
    [data-theme="light"] .log-body { color: #1e293b; }
    [data-theme="light"] .modal-bg { background: rgba(15, 23, 42, 0.35); }
    [data-theme="light"] .modal {
      background: #ffffff;
      box-shadow: 0 22px 52px rgba(15, 23, 42, 0.2);
    }
    [data-theme="light"] .modal h3 { color: #0f172a; }
    [data-theme="light"] .modal code { background: #f1f5f9; color: #4338ca; }

    /* Snippets, Autocomplete & Find/Replace in Light Mode */
    [data-theme="light"] body #toggleSnippetsBtn.snip-active { color: #4338ca; }
    [data-theme="light"] body .snippet-tab.active { color: #312e81; }
    [data-theme="light"] body .snippet-items { background: #f8fafc; }
    [data-theme="light"] body .snippet-chip { background: #ffffff; color: #1e293b; }
    [data-theme="light"] body .snippet-chip:hover { background: #eef2ff; color: #312e81; }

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
      background: rgba(79, 70, 229, 0.14);
      border-color: #4f46e5;
      color: #312e81;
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

  // 2. Global Ctrl+Enter (Compile) and Ctrl+S (Quick Save)
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      if (document.activeElement && document.activeElement.id === 'aiPrompt') return;
      e.preventDefault();
      e.stopPropagation();
      if (compileBtn && !compileBtn.disabled) saveAndCompile();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      e.stopPropagation();
      saveCurrentFile().then(() => setStatus('Saved', 'ok'));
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

  function applyTheme(theme) {
    const isLight = theme === 'light';
    if (isLight) document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    themeBtn.innerHTML = isLight ? MOON_SVG : SUN_SVG;
    themeBtn.title = isLight ? 'Switch to Dark mode' : 'Switch to Light mode';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isLight ? '#f8fafc' : '#0d0f15');
    localStorage.setItem('latex_theme', isLight ? 'light' : 'dark');
    if (typeof cm !== 'undefined') cm.refresh();
  }

  themeBtn.onclick = () => {
    const cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    applyTheme(cur === 'light' ? 'dark' : 'light');
  };

  applyTheme(localStorage.getItem('latex_theme') || 'dark');
})();
