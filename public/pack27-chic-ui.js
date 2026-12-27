(() => {
  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  const style = document.createElement('style');
  style.id = 'pack27ChicStyles';
  style.textContent = `
    /* =====================================================================
       PACK 27: CHIC SELECTIONS, FROSTED MENUS & EDITOR CONTEXT MENU
       ===================================================================== */
    :root {
      --chic-ease: cubic-bezier(0.22, 1, 0.36, 1);
      --chic-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
      --chic-menu-bg: rgba(18, 22, 34, 0.88);
      --chic-menu-border: rgba(255, 255, 255, 0.14);
      --chic-menu-shadow: 0 22px 52px rgba(0, 0, 0, 0.56), 0 0 0 1px rgba(var(--accent-rgb), 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      --chic-hover-bg: linear-gradient(135deg, rgba(var(--accent-rgb), 0.2), rgba(236, 72, 153, 0.12));
      --chic-sel-bg: rgba(var(--accent-rgb), 0.34);
      --chic-sel-fg: #f8fafc;
      --chic-cm-sel: rgba(var(--accent-rgb), 0.28);
      --chic-cm-sel-unfocused: rgba(var(--accent-rgb), 0.15);
    }
    [data-theme="light"] {
      --chic-menu-bg: rgba(255, 255, 255, 0.88);
      --chic-menu-border: rgba(var(--accent-rgb), 0.14);
      --chic-menu-shadow: 0 18px 44px rgba(15, 23, 42, 0.14), 0 2px 8px rgba(var(--accent-rgb), 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9);
      --chic-hover-bg: linear-gradient(135deg, rgba(var(--accent-rgb), 0.12), rgba(236, 72, 153, 0.08));
      --chic-sel-bg: rgba(var(--accent-rgb), 0.22);
      --chic-sel-fg: var(--accent-dark);
      --chic-cm-sel: rgba(var(--accent-rgb), 0.2);
      --chic-cm-sel-unfocused: rgba(var(--accent-rgb), 0.11);
    }

    /* 1. Luminous Soft-Accent Text Selection */
    ::selection {
      background: var(--chic-sel-bg);
      color: var(--chic-sel-fg);
    }
    ::-moz-selection {
      background: var(--chic-sel-bg);
      color: var(--chic-sel-fg);
    }
    .CodeMirror-selected {
      background: var(--chic-cm-sel-unfocused) !important;
      border-radius: 3px;
    }
    .CodeMirror-focused .CodeMirror-selected {
      background: var(--chic-cm-sel) !important;
    }
    .CodeMirror-line::selection,
    .CodeMirror-line > span::selection,
    .CodeMirror-line > span > span::selection {
      background: var(--chic-cm-sel) !important;
    }
    .CodeMirror-activeline-background {
      border-radius: 4px;
    }

    @keyframes lsChicUnfurl {
      0%   { opacity: 0; transform: translateY(-6px) scale(0.95); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes lsChicUnfurlUp {
      0%   { opacity: 0; transform: translateY(6px) scale(0.95); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* 2. Cohesive Frosted-Glass Styling Across All Menus & Popovers */
    #p13FileMenu,
    #p18CardMenu,
    #lsCustomSelectMenu,
    .erg-menu,
    #diagPop,
    #smartLintPop,
    #turboPop,
    #lsStatusPop,
    .qfile-pop,
    .outline-pop,
    #aiModelPop,
    #lsEditorContextMenu {
      border-radius: 14px !important;
      background: var(--chic-menu-bg) !important;
      border: 1px solid var(--chic-menu-border) !important;
      box-shadow: var(--chic-menu-shadow) !important;
      backdrop-filter: blur(20px) saturate(160%) !important;
      -webkit-backdrop-filter: blur(20px) saturate(160%) !important;
    }

    #p13FileMenu.open,
    #p18CardMenu.open,
    .erg-menu.open,
    #diagPop.open,
    #smartLintPop.open,
    #turboPop.open,
    #lsStatusPop.open,
    .qfile-pop.open,
    .outline-pop.open,
    #aiModelPop.open {
      animation: lsChicUnfurl 0.19s var(--chic-spring) both;
    }

    /* Soft pill hover & press feel inside existing menus */
    #p13FileMenu button,
    #p18CardMenu .p18-mi,
    #lsCustomSelectMenu .ls-sel-opt,
    .erg-menu .erg-menu-item,
    .qfile-pop button,
    .outline-pop button {
      border-radius: 9px !important;
      transition: background 0.15s var(--chic-ease), color 0.14s ease, transform 0.14s var(--chic-spring) !important;
    }
    #p13FileMenu button:not(.danger):hover,
    #p18CardMenu .p18-mi:not(.danger):hover,
    #lsCustomSelectMenu .ls-sel-opt:hover,
    #lsCustomSelectMenu .ls-sel-opt.kb-focus,
    .erg-menu .erg-menu-item:hover {
      background: var(--chic-hover-bg) !important;
    }
    #p13FileMenu button.danger:hover,
    #p18CardMenu .p18-mi.danger:hover {
      background: linear-gradient(135deg, rgba(239, 68, 68, 0.18), rgba(244, 63, 94, 0.12)) !important;
    }

    /* 3. Rounded Pill Explorer Items & Folder Headers */
    .file-item,
    .ft-folder-head {
      border-radius: 9px !important;
      margin: 1px 6px !important;
      transition: background 0.16s var(--chic-ease), color 0.14s ease, transform 0.16s var(--chic-spring), box-shadow 0.16s var(--chic-ease) !important;
    }
    .file-item:hover,
    .ft-folder-head:hover {
      background: var(--chic-hover-bg) !important;
      transform: translateX(2px);
    }
    .file-item.active {
      background: linear-gradient(135deg, rgba(var(--accent-rgb), 0.22), rgba(var(--accent-rgb), 0.14)) !important;
      box-shadow: inset 0 0 0 1px rgba(var(--accent-rgb), 0.34), 0 3px 10px rgba(var(--accent-rgb), 0.14) !important;
      color: var(--text) !important;
    }
    [data-theme="light"] .file-item.active {
      background: linear-gradient(135deg, rgba(var(--accent-rgb), 0.14), rgba(236, 72, 153, 0.08)) !important;
      box-shadow: inset 0 0 0 1px rgba(var(--accent-rgb), 0.28), 0 2px 8px rgba(var(--accent-rgb), 0.1) !important;
      color: var(--accent-dark) !important;
    }

    /* 4. Chic Rounded Inputs & Focus Rings (preserves custom pill switches) */
    input[type="text"],
    input[type="search"],
    input[type="password"],
    input[type="number"],
    input:not([type]),
    textarea:not(.ai-input) {
      border-radius: 10px;
      transition: border-color 0.16s var(--chic-ease), box-shadow 0.16s var(--chic-ease), background-color 0.16s ease;
    }
    input[type="text"]:focus,
    input[type="search"]:focus,
    input[type="password"]:focus,
    input[type="number"]:focus,
    input:not([type]):focus,
    textarea:not(.ai-input):focus {
      outline: none;
      border-color: var(--accent) !important;
      box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.16) !important;
    }
    .CodeMirror textarea {
      border-radius: 0 !important;
      box-shadow: none !important;
      border: 0 !important;
    }
    input[type="checkbox"]:not(.tb-chk-raw) {
      accent-color: var(--accent);
      border-radius: 5px;
    }

    /* 5. Floating Chic Editor Context Menu (#lsEditorContextMenu) */
    #lsEditorContextMenu {
      position: fixed;
      z-index: 220;
      width: 248px;
      max-width: calc(100vw - 16px);
      padding: 6px;
      display: none;
      flex-direction: column;
      gap: 2px;
      color: var(--text);
      font-family: inherit;
      user-select: none;
      transform-origin: top left;
    }
    #lsEditorContextMenu.open {
      display: flex;
      animation: lsChicUnfurl 0.18s var(--chic-spring) both;
    }
    #lsEditorContextMenu.open.flip-up {
      transform-origin: bottom left;
      animation: lsChicUnfurlUp 0.18s var(--chic-spring) both;
    }

    .ls-ctx-fmt-bar {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 4px;
      padding: 3px 3px 6px;
      margin-bottom: 2px;
      border-bottom: 1px solid var(--border);
    }
    .ls-ctx-fmt-btn {
      height: 30px;
      padding: 0;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.04);
      color: var(--text);
      font-size: 12.2px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.14s ease, border-color 0.14s ease, transform 0.14s var(--chic-spring), color 0.14s ease;
    }
    [data-theme="light"] .ls-ctx-fmt-btn {
      background: rgba(15, 23, 42, 0.03);
      border-color: rgba(15, 23, 42, 0.09);
    }
    .ls-ctx-fmt-btn:hover:not(:disabled) {
      background: var(--chic-hover-bg);
      border-color: rgba(var(--accent-rgb), 0.42);
      color: var(--accent-hover);
      transform: translateY(-1px);
    }
    [data-theme="light"] .ls-ctx-fmt-btn:hover:not(:disabled) {
      color: var(--accent-dark);
    }
    .ls-ctx-fmt-btn:active:not(:disabled) {
      transform: scale(0.92);
    }
    .ls-ctx-fmt-btn:disabled {
      opacity: 0.36;
      cursor: not-allowed;
    }

    .ls-ctx-item {
      width: 100%;
      padding: 7px 10px;
      border: none;
      border-radius: 9px;
      background: transparent;
      color: var(--text);
      font-family: inherit;
      font-size: 12.2px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 9px;
      text-align: left;
      cursor: pointer;
      transition: background 0.14s var(--chic-ease), transform 0.14s var(--chic-spring), color 0.14s ease;
    }
    .ls-ctx-item svg {
      width: 14px;
      height: 14px;
      flex-shrink: 0;
      opacity: 0.8;
    }
    .ls-ctx-item .ls-ctx-lbl {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ls-ctx-item .ls-ctx-kbd {
      font-size: 10.2px;
      color: var(--faint, var(--muted));
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      opacity: 0.8;
    }
    .ls-ctx-item:hover:not(:disabled) {
      background: var(--chic-hover-bg);
      transform: translateX(2px);
    }
    .ls-ctx-item:active:not(:disabled) {
      transform: translateX(1px) scale(0.98);
    }
    .ls-ctx-item.ai-accent {
      color: var(--accent-light);
    }
    [data-theme="light"] .ls-ctx-item.ai-accent {
      color: var(--accent-dark);
    }
    .ls-ctx-item.ai-accent svg {
      color: var(--accent-hover);
      opacity: 1;
    }
    [data-theme="light"] .ls-ctx-item.ai-accent svg {
      color: var(--accent);
    }
    .ls-ctx-item:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .ls-ctx-div {
      height: 1px;
      background: var(--border);
      margin: 4px 8px;
    }
  `;
  document.head.appendChild(style);

  // Floating Editor Context Menu on document.body
  const ctxMenu = document.createElement('div');
  ctxMenu.id = 'lsEditorContextMenu';
  ctxMenu.setAttribute('role', 'menu');
  document.body.appendChild(ctxMenu);

  function closeCtxMenu() {
    ctxMenu.classList.remove('open', 'flip-up');
  }

  function showHint(msg, kind = '') {
    if (typeof window.setStatus === 'function') window.setStatus(msg, kind);
    else if (typeof setStatus === 'function') setStatus(msg, kind);
  }

  function wrapSelection(editor, left, right) {
    if (!editor || editor.isReadOnly?.()) return;
    const sel = editor.getSelection();
    if (sel) {
      editor.replaceSelection(left + sel + right, 'around');
    } else {
      const from = editor.getCursor();
      editor.replaceRange(left + right, from);
      const parts = left.split('\n');
      const ch = parts.length === 1 ? from.ch + parts[0].length : parts[parts.length - 1].length;
      editor.setCursor({ line: from.line + parts.length - 1, ch });
    }
    editor.focus();
  }

  function toggleCommentInEditor(editor) {
    if (!editor || editor.isReadOnly?.()) return;
    const from = editor.getCursor('from').line;
    const to = editor.getCursor('to').line;
    const lines = [];
    for (let i = from; i <= to; i++) lines.push(editor.getLine(i));
    const nonEmpty = lines.filter(l => l.trim().length > 0);
    const allCommented = nonEmpty.length > 0 && nonEmpty.every(l => /^\s*%/.test(l));
    editor.operation(() => {
      for (let i = from; i <= to; i++) {
        const line = editor.getLine(i);
        if (allCommented) {
          editor.replaceRange(line.replace(/^(\s*)%\s?/, '$1'), { line: i, ch: 0 }, { line: i, ch: line.length });
        } else {
          editor.replaceRange('% ' + line, { line: i, ch: 0 }, { line: i, ch: line.length });
        }
      }
    });
    editor.focus();
  }

  function openFindReplace(editor) {
    const frBar = document.getElementById('frBar');
    if (frBar && !frBar.classList.contains('open')) {
      const btn = document.getElementById('findToolbarBtn');
      if (btn) { btn.click(); return; }
    }
    const target = editor?.getWrapperElement?.() || document;
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true }));
    if (frBar) {
      frBar.classList.add('open');
      document.getElementById('frFindInput')?.focus();
    }
  }

  async function writeClipboardText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }

  function buildAndOpenCtxMenu(editor, x, y) {
    const isRO = Boolean(editor.isReadOnly?.() || editor.getOption?.('readOnly'));
    const hasSel = editor.somethingSelected();
    const selText = hasSel ? editor.getSelection() : '';
    const lineNum = editor.getCursor().line;
    const lineText = editor.getLine(lineNum) || '';
    const snippet = (hasSel ? selText : lineText).trim().slice(0, 1800);

    const fmtBar = [
      { html: '<b>B</b>', title: 'Bold (\\textbf{})', run: () => wrapSelection(editor, '\\textbf{', '}') },
      { html: '<i>I</i>', title: 'Italic (\\emph{})', run: () => wrapSelection(editor, '\\emph{', '}') },
      { html: '<span style="font-family:serif;font-style:italic;">$x$</span>', title: 'Inline math ($...$)', run: () => wrapSelection(editor, '$', '$') },
      { html: '<span style="font-family:monospace;font-size:11px;">Tt</span>', title: 'Monospace (\\texttt{})', run: () => wrapSelection(editor, '\\texttt{', '}') },
      { html: '<span style="font-family:monospace;">%</span>', title: 'Toggle comment', run: () => toggleCommentInEditor(editor) }
    ];

    const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

    const editItems = [
      {
        label: 'Cut',
        kbd: 'Ctrl+X',
        icon: icon('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>'),
        disabled: isRO || !hasSel,
        run: async () => {
          const txt = editor.getSelection();
          if (!txt) return;
          let copied = false;
          try { copied = Boolean(await writeClipboardText(txt)); } catch { copied = false; }
          if (!copied) {
            editor.focus();
            showHint('Press Ctrl+X to cut (clipboard blocked)', '');
            return;
          }
          editor.replaceSelection('', 'around');
          editor.focus();
          showHint('Cut selection', 'ok');
        }
      },
      {
        label: 'Copy',
        kbd: 'Ctrl+C',
        icon: icon('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
        disabled: !hasSel,
        run: async () => {
          try {
            await writeClipboardText(editor.getSelection());
            showHint('Copied to clipboard', 'ok');
          } catch {
            showHint('Press Ctrl+C to copy', '');
          }
          editor.focus();
        }
      },
      {
        label: 'Paste',
        kbd: 'Ctrl+V',
        icon: icon('<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>'),
        disabled: isRO,
        run: async () => {
          try {
            if (!navigator.clipboard?.readText) throw new Error('Clipboard API unavailable');
            const text = await navigator.clipboard.readText();
            if (text) editor.replaceSelection(text, 'end');
            editor.focus();
          } catch {
            editor.focus();
            showHint('Press Ctrl+V to paste (clipboard blocked)', '');
          }
        }
      },
      {
        label: 'Select All',
        kbd: 'Ctrl+A',
        icon: icon('<path d="M4 9V5a1 1 0 0 1 1-1h4"/><path d="M15 4h4a1 1 0 0 1 1 1v4"/><path d="M20 15v4a1 1 0 0 1-1 1h-4"/><path d="M9 20H5a1 1 0 0 1-1-1v-4"/><rect x="8" y="8" width="8" height="8" rx="1"/>'),
        run: () => {
          editor.execCommand('selectAll');
          editor.focus();
        }
      }
    ];

    const aiItems = [
      {
        label: hasSel ? 'Ask AI about Selection' : 'Ask AI about Line',
        cls: 'ai-accent',
        icon: icon('<path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/>'),
        disabled: !snippet || typeof window.askAiWithPrompt !== 'function',
        run: () => {
          const scope = hasSel ? 'selected LaTeX snippet' : `line ${lineNum + 1}`;
          window.askAiWithPrompt(`Explain and check this ${scope} in my document:\n\n\`\`\`latex\n${snippet}\n\`\`\``, true);
        }
      },
      {
        label: 'Polish / Improve LaTeX',
        cls: 'ai-accent',
        icon: icon('<path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="M3 21l9-9"/><path d="M12.2 6.2 11 5"/>'),
        disabled: !snippet || typeof window.askAiWithPrompt !== 'function',
        run: () => {
          const scope = hasSel ? 'selected LaTeX' : `line ${lineNum + 1}`;
          window.askAiWithPrompt(`Polish and improve the formatting, clarity, and LaTeX idioms for this ${scope}. Return the improved snippet and briefly note what changed:\n\n\`\`\`latex\n${snippet}\n\`\`\``, false);
        }
      }
    ];

    const navItems = [
      {
        label: 'Sync Cursor to PDF',
        icon: icon('<circle cx="12" cy="12" r="9"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/>'),
        disabled: typeof window.forwardSyncPdf !== 'function',
        run: () => { window.forwardSyncPdf?.(); }
      },
      {
        label: 'Find & Replace',
        kbd: 'Ctrl+F',
        icon: icon('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>'),
        run: () => openFindReplace(editor)
      }
    ];

    ctxMenu.innerHTML = '';

    const barEl = document.createElement('div');
    barEl.className = 'ls-ctx-fmt-bar';
    for (const f of fmtBar) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ls-ctx-fmt-btn';
      btn.title = f.title;
      btn.innerHTML = f.html;
      btn.disabled = isRO;
      btn.onclick = (e) => {
        e.stopPropagation();
        closeCtxMenu();
        f.run();
      };
      barEl.appendChild(btn);
    }
    ctxMenu.appendChild(barEl);

    const addSection = (list) => {
      for (const it of list) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'menuitem');
        btn.className = 'ls-ctx-item' + (it.cls ? ' ' + it.cls : '');
        btn.disabled = Boolean(it.disabled);
        btn.innerHTML = `${it.icon}<span class="ls-ctx-lbl">${esc(it.label)}</span>${it.kbd ? `<span class="ls-ctx-kbd">${esc(it.kbd)}</span>` : ''}`;
        btn.onclick = (e) => {
          e.stopPropagation();
          closeCtxMenu();
          if (!it.disabled) it.run();
        };
        ctxMenu.appendChild(btn);
      }
    };
    const addDiv = () => {
      const d = document.createElement('div');
      d.className = 'ls-ctx-div';
      ctxMenu.appendChild(d);
    };

    addSection(editItems);
    addDiv();
    addSection(aiItems);
    addDiv();
    addSection(navItems);

    ctxMenu.classList.remove('open', 'flip-up');
    void ctxMenu.offsetWidth;
    ctxMenu.classList.add('open');

    const mw = ctxMenu.offsetWidth || 248;
    const mh = ctxMenu.offsetHeight || 290;
    const left = Math.max(8, Math.min(x, window.innerWidth - mw - 10));
    const spaceBelow = window.innerHeight - y - 10;
    const spaceAbove = y - 10;
    if (spaceBelow < mh && spaceAbove > spaceBelow) {
      ctxMenu.classList.add('flip-up');
      ctxMenu.style.top = Math.max(8, y - mh) + 'px';
    } else {
      ctxMenu.style.top = Math.min(window.innerHeight - mh - 8, Math.max(8, y)) + 'px';
    }
    ctxMenu.style.left = left + 'px';
  }

  document.addEventListener('click', (e) => {
    if (ctxMenu.classList.contains('open') && !ctxMenu.contains(e.target)) closeCtxMenu();
  });
  window.addEventListener('resize', closeCtxMenu);
  window.addEventListener('blur', closeCtxMenu);
  window.addEventListener('scroll', () => {
    if (ctxMenu.classList.contains('open')) closeCtxMenu();
  }, true);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ctxMenu.classList.contains('open')) {
      e.stopPropagation();
      closeCtxMenu();
    }
  }, true);

  function wireEditorContextMenu() {
    if (typeof cm === 'undefined' || !cm || typeof cm.getWrapperElement !== 'function') return;
    const wrap = cm.getWrapperElement();
    if (!wrap || wrap.dataset.lsCtxWired === '1') return;
    wrap.dataset.lsCtxWired = '1';

    wrap.addEventListener('contextmenu', (e) => {
      if (e.shiftKey) return; // Hold Shift + right-click for browser's native menu
      // Preserve native mobile touch long-press selection handles on touch screens
      if (e.pointerType === 'touch') return;
      e.preventDefault();
      e.stopPropagation();
      if (!cm.somethingSelected() && typeof cm.coordsChar === 'function') {
        try {
          const pos = cm.coordsChar({ left: e.clientX, top: e.clientY });
          if (pos && typeof pos.line === 'number') cm.setCursor(pos);
        } catch {}
      }
      buildAndOpenCtxMenu(cm, e.clientX, e.clientY);
    });
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(wireEditorContextMenu, 65);
  } else {
    setTimeout(wireEditorContextMenu, 220);
  }
})();
