(() => {
  const style = document.createElement('style');
  style.textContent = `
    /* =====================================================================
       1. MAIN PANEL AESTHETIC POLISH (Soft Canvas + Framed Studio Cards)
       ===================================================================== */
    :root {
      --ls-ease: cubic-bezier(0.22, 1, 0.36, 1);
      --ls-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    header {
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
    }

    /* Subtle elevated framing around main workspace panes */
    main, #workspace, .workspace {
      background: var(--bg);
    }
    [data-theme="light"] main,
    [data-theme="light"] #workspace,
    [data-theme="light"] .workspace {
      background: #eef1f7;
    }

    #editorPane, .editor-pane,
    #pdfPane, .pdf-pane {
      border-radius: 10px;
      margin: 5px;
      border: 1px solid var(--border);
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.14);
      overflow: hidden;
      transition: box-shadow 0.22s var(--ls-ease), border-color 0.22s var(--ls-ease);
    }
    [data-theme="light"] #editorPane,
    [data-theme="light"] .editor-pane,
    [data-theme="light"] #pdfPane,
    [data-theme="light"] .pdf-pane {
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.055);
      border-color: rgba(15, 23, 42, 0.09);
    }
    #editorPane:focus-within, .editor-pane:focus-within {
      border-color: rgba(var(--accent-rgb), 0.34);
    }

    /* Illuminated center grip pill on the split resizer */
    #resizer, .resizer {
      position: relative;
      background: transparent !important;
      width: 10px !important;
      margin: 0 -2px;
      z-index: 5;
    }
    #resizer::after, .resizer::after {
      content: "";
      position: absolute;
      top: 50%;
      left: 50%;
      width: 4px;
      height: 36px;
      transform: translate(-50%, -50%);
      border-radius: 99px;
      background: var(--border-strong);
      opacity: 0.6;
      transition: height 0.2s var(--ls-spring), width 0.2s var(--ls-spring), background-color 0.18s ease, opacity 0.18s ease;
    }
    #resizer:hover::after, .resizer:hover::after,
    #resizer.dragging::after, .resizer.dragging::after {
      height: 54px;
      width: 5px;
      background: var(--accent);
      opacity: 1;
      box-shadow: 0 0 12px rgba(var(--accent-rgb), 0.45);
    }

    /* Gliding active indicator bar under Open File Tabs */
    #edTabsStrip, .ed-tabs-strip {
      position: relative !important;
    }
    .ls-tab-glider {
      position: absolute;
      bottom: 0;
      height: 2.5px;
      border-radius: 99px;
      background: var(--accent);
      pointer-events: none;
      z-index: 4;
      transition: left 0.24s var(--ls-spring), width 0.24s var(--ls-spring), opacity 0.16s ease;
    }
    body.smooth-motion .ed-tab.active::after {
      opacity: 0 !important;
    }

    /* Subtle compiling pulse on Compile button (GPU-composited) */
    @keyframes lsCompilePulse {
      0%, 100% { opacity: 0.72; transform: scale3d(1, 1, 1); }
      50%      { opacity: 1; transform: scale3d(1.015, 1.015, 1); }
    }
    body.smooth-motion #compileBtn:disabled {
      animation: lsCompilePulse 1.15s ease-in-out infinite;
      will-change: opacity, transform;
    }

    /* Gentle fade-in for newly rendered PDF pages */
    @keyframes lsPdfPageIn {
      from { opacity: 0.4; transform: translateY(4px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    body.smooth-motion #pdfContainer canvas,
    body.smooth-motion .pdf-page-wrap {
      animation: lsPdfPageIn 0.22s var(--ls-ease) both;
    }

    /* Floating PDF pill glass sheen */
    .pdf-floating-bar {
      backdrop-filter: blur(14px) !important;
      -webkit-backdrop-filter: blur(14px) !important;
      transition: transform 0.2s var(--ls-spring), box-shadow 0.2s var(--ls-ease) !important;
    }
    body.smooth-motion .pdf-floating-bar:hover {
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.18) !important;
    }

    /* =====================================================================
       2. UNIVERSAL CUSTOM ANIMATED DROPDOWNS (Zero Stock Android Popups!)
       ===================================================================== */
    select.ls-native-hidden {
      position: absolute !important;
      width: 1px !important;
      height: 1px !important;
      margin: 0 !important;
      padding: 0 !important;
      opacity: 0 !important;
      pointer-events: none !important;
      overflow: hidden !important;
      clip: rect(0 0 0 0) !important;
      border: 0 !important;
    }

    .ls-sel-btn {
      display: inline-flex !important;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      height: 30px;
      padding: 0 9px 0 10px !important;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--panel-2);
      color: var(--text);
      font-family: inherit;
      font-size: 12.2px;
      font-weight: 500;
      cursor: pointer;
      min-width: 68px;
      max-width: 100%;
      box-sizing: border-box;
      flex-shrink: 0;
      transition: border-color 0.16s var(--ls-ease), background-color 0.16s var(--ls-ease), box-shadow 0.16s var(--ls-ease), transform 0.14s var(--ls-spring);
    }
    [data-theme="light"] .ls-sel-btn {
      background: #ffffff;
      border-color: rgba(15, 23, 42, 0.13);
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }
    .ls-sel-btn:hover {
      border-color: var(--border-strong);
      background: var(--panel-3, var(--panel-2));
    }
    [data-theme="light"] .ls-sel-btn:hover {
      background: #f8fafc;
      border-color: rgba(var(--accent-rgb), 0.4);
    }
    .ls-sel-btn.open {
      border-color: var(--accent) !important;
      box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.16);
    }
    .ls-sel-btn:disabled {
      opacity: 0.48;
      cursor: not-allowed;
    }
    .ls-sel-lbl {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      text-align: left;
      flex: 1;
      min-width: 0;
    }
    .ls-sel-chev {
      width: 12px !important;
      height: 12px !important;
      flex-shrink: 0;
      color: var(--muted);
      transition: transform 0.22s var(--ls-spring), color 0.16s ease;
    }
    .ls-sel-btn.open .ls-sel-chev {
      transform: rotate(180deg);
      color: var(--accent);
    }

    /* Header select sizing (matches existing compact pill proportions) */
    header .ls-sel-btn {
      height: 30px;
      font-size: 12.2px;
      max-width: 150px;
    }
    header .ls-sel-btn[data-for="projectSelect"] {
      max-width: 190px;
    }
    header .ls-sel-btn[data-for="mainFileSelect"] {
      max-width: 118px;
    }
    @media (max-width: 1400px) {
      header .ls-sel-btn[data-for="projectSelect"],
      .ls-sel-btn.ls-proj-split {
        max-width: 132px;
      }
      header .ls-sel-btn[data-for="mainFileSelect"] {
        max-width: 96px;
      }
    }

    /* Split Projects Pill: click name to rename inline, click arrow to switch projects */
    .ls-sel-btn.ls-proj-split {
      padding: 0 !important;
      gap: 0;
      overflow: hidden;
      min-width: 86px;
      max-width: 190px;
    }
    .ls-proj-name-btn {
      flex: 1;
      min-width: 0 !important;
      height: 100%;
      padding: 0 6px 0 10px !important;
      border: none !important;
      border-radius: 0 !important;
      background: transparent !important;
      color: var(--text);
      font-family: inherit;
      font-size: 12.2px;
      font-weight: 500;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      cursor: text;
      box-shadow: none !important;
      transition: background-color 0.14s ease, color 0.14s ease;
    }
    .ls-proj-name-btn:hover {
      background: rgba(var(--accent-rgb), 0.1) !important;
      color: var(--text);
    }
    .ls-proj-edit-ic {
      width: 11px !important;
      height: 11px !important;
      flex-shrink: 0;
      color: var(--muted);
      opacity: 0;
      transition: opacity 0.15s ease, transform 0.15s var(--ls-spring);
    }
    .ls-proj-name-btn:hover .ls-proj-edit-ic,
    .ls-proj-name-btn:focus-visible .ls-proj-edit-ic {
      opacity: 0.78;
    }
    .ls-proj-split-sep {
      width: 1px;
      height: 14px;
      background: var(--border);
      flex-shrink: 0;
    }
    .ls-proj-arrow-btn {
      width: 26px !important;
      min-width: 26px !important;
      height: 100%;
      padding: 0 !important;
      border: none !important;
      border-radius: 0 !important;
      background: transparent !important;
      color: var(--muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      cursor: pointer;
      box-shadow: none !important;
      transition: background-color 0.14s ease, color 0.14s ease;
    }
    .ls-proj-arrow-btn:hover {
      background: rgba(var(--accent-rgb), 0.14) !important;
      color: var(--text);
    }
    .ls-proj-rename-input {
      flex: 1;
      min-width: 84px;
      width: 140px;
      height: 100%;
      padding: 0 8px;
      border: none !important;
      border-radius: 0 !important;
      outline: none !important;
      box-shadow: none !important;
      background: var(--bg);
      color: var(--text);
      font-family: inherit;
      font-size: 12.2px;
      font-weight: 500;
    }
    .ls-sel-btn.ls-proj-split.renaming {
      border-color: var(--accent) !important;
      box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.18);
    }

    /* Compact sizing inside toolbars & modals */
    .tz-bar .ls-sel-btn,
    .tz-prop-row .ls-sel-btn {
      height: 27px;
      font-size: 11.5px;
      padding: 0 7px 0 8px !important;
    }
    .tz-prop-row .ls-sel-btn,
    .sh-row .ls-sel-btn,
    #docxEditableOpts .ls-sel-btn,
    #genSettingsModal .gset-ctrl .ls-sel-btn {
      width: 100%;
      flex: 1;
    }
    #genSettingsModal .gset-ctrl .ls-sel-btn {
      min-width: 132px;
      height: 30px;
    }

    /* Floating Glass Portal Menu (Mounted on body — never clipped!) */
    @keyframes lsDropDownIn {
      from { opacity: 0; transform: translateY(-6px) scale(0.96); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes lsDropUpIn {
      from { opacity: 0; transform: translateY(6px) scale(0.96); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    .ls-sel-menu {
      position: fixed;
      z-index: 140;
      min-width: 148px;
      max-width: min(320px, 92vw);
      max-height: min(290px, 52vh);
      overflow-y: auto;
      padding: 5px;
      border-radius: 11px;
      background: rgba(16, 20, 30, 0.96);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--border-strong);
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.56);
      display: none;
      flex-direction: column;
      gap: 2px;
      scrollbar-width: thin;
    }
    [data-theme="light"] .ls-sel-menu {
      background: rgba(255, 255, 255, 0.97);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 14px 38px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.06);
    }
    .ls-sel-menu.open {
      display: flex;
      transform-origin: top center;
      animation: lsDropDownIn 0.18s var(--ls-spring) both;
    }
    .ls-sel-menu.open.flip-up {
      transform-origin: bottom center;
      animation: lsDropUpIn 0.18s var(--ls-spring) both;
    }

    .ls-sel-opt {
      width: 100%;
      padding: 7px 9px;
      border: none;
      border-radius: 7px;
      background: transparent;
      color: var(--text);
      font-family: inherit;
      font-size: 12.2px;
      font-weight: 450;
      display: flex;
      align-items: center;
      gap: 8px;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.13s ease, transform 0.14s var(--ls-spring), color 0.13s ease;
    }
    .ls-sel-opt:hover,
    .ls-sel-opt.kb-focus,
    .ls-sel-opt:focus-visible {
      background: var(--accent-soft);
      transform: translateX(2px);
      outline: none;
    }
    .ls-sel-opt:active {
      transform: scale(0.98);
    }
    .ls-sel-opt.selected {
      background: var(--accent-soft);
      color: var(--accent-hover);
      font-weight: 600;
    }
    [data-theme="light"] .ls-sel-opt.selected {
      color: var(--accent);
    }
    .ls-sel-opt.disabled {
      opacity: 0.42;
      pointer-events: none;
    }
    .ls-sel-opt-txt {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ls-sel-chk {
      width: 13px !important;
      height: 13px !important;
      flex-shrink: 0;
      opacity: 0;
      color: var(--accent);
      transition: opacity 0.15s ease, transform 0.2s var(--ls-spring);
      transform: scale(0.7);
    }
    .ls-sel-opt.selected .ls-sel-chk {
      opacity: 1;
      transform: scale(1);
    }
    .ls-sel-grp-lbl {
      padding: 5px 9px 2px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--faint);
      user-select: none;
    }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. UNIVERSAL CUSTOM <select> UPGRADER (Replaces ALL Stock Android Pickers)
  // =========================================================================
  const portalMenu = document.createElement('div');
  portalMenu.id = 'lsCustomSelectMenu';
  portalMenu.className = 'ls-sel-menu';
  portalMenu.setAttribute('role', 'listbox');
  document.body.appendChild(portalMenu);

  let activeSelect = null;
  let activeTrigger = null;

  function closeSelectMenu() {
    portalMenu.classList.remove('open', 'flip-up');
    if (activeTrigger) activeTrigger.classList.remove('open');
    activeSelect = null;
    activeTrigger = null;
  }

  function openSelectMenu(sel, trigger) {
    if (sel.disabled) return;
    if (activeSelect === sel && portalMenu.classList.contains('open')) {
      closeSelectMenu();
      return;
    }
    closeSelectMenu();
    activeSelect = sel;
    activeTrigger = trigger;
    trigger.classList.add('open');

    portalMenu.innerHTML = '';

    const appendOptionEl = (opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ls-sel-opt' + (opt.selected ? ' selected' : '') + (opt.disabled ? ' disabled' : '');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', opt.selected ? 'true' : 'false');
      btn.innerHTML =
        `<span class="ls-sel-opt-txt"></span>` +
        `<svg class="ic ls-sel-chk" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>`;
      btn.querySelector('.ls-sel-opt-txt').textContent = opt.textContent || opt.label || '';
      btn.onclick = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (opt.disabled) return;
        const prevVal = sel.value;
        if (sel.id === 'projectSelect' && opt.value !== prevVal && typeof isDirty !== 'undefined' && isDirty && typeof window.confirmUnsavedChanges === 'function') {
          closeSelectMenu();
          const ok = await window.confirmUnsavedChanges(`switching to "${opt.value}"`);
          if (!ok) return;
        }
        sel.value = opt.value;
        if (sel._lsSyncBtn) sel._lsSyncBtn();
        closeSelectMenu();
        // Fire both input & change so every pack handler reacts normally
        if (sel.value !== prevVal || opt.value === '') {
          sel.dispatchEvent(new Event('input', { bubbles: true }));
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        } else {
          // Even if re-selecting a preset/action option, still trigger change if it's non-empty
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        // Sync again after handler runs (handles self-resetting "Presets..." selects!)
        requestAnimationFrame(() => { if (sel._lsSyncBtn) sel._lsSyncBtn(); });
      };
      portalMenu.appendChild(btn);
    };

    for (const child of sel.children) {
      if (child.tagName === 'OPTGROUP') {
        const gl = document.createElement('div');
        gl.className = 'ls-sel-grp-lbl';
        gl.textContent = child.label || '';
        portalMenu.appendChild(gl);
        for (const o of child.children) if (o.tagName === 'OPTION') appendOptionEl(o);
      } else if (child.tagName === 'OPTION') {
        appendOptionEl(child);
      }
    }

    const r = trigger.getBoundingClientRect();
    portalMenu.style.minWidth = Math.max(138, Math.round(r.width)) + 'px';
    portalMenu.classList.remove('flip-up');
    portalMenu.classList.add('open');

    const mw = portalMenu.offsetWidth || 180;
    const mh = portalMenu.offsetHeight || 160;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - mw - 10));
    const spaceBelow = window.innerHeight - r.bottom - 10;
    const spaceAbove = r.top - 10;

    if (spaceBelow < mh && spaceAbove > spaceBelow) {
      portalMenu.classList.add('flip-up');
      portalMenu.style.top = Math.max(8, r.top - mh - 6) + 'px';
    } else {
      portalMenu.style.top = Math.min(window.innerHeight - mh - 8, r.bottom + 6) + 'px';
    }
    portalMenu.style.left = left + 'px';

    const selItem = portalMenu.querySelector('.ls-sel-opt.selected');
    if (selItem) selItem.scrollIntoView({ block: 'nearest' });
  }

  // Patch HTMLSelectElement.prototype.value & selectedIndex so programmatic updates sync automatically
  const valDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  if (valDesc && valDesc.set && !HTMLSelectElement.prototype._lsGlassPatched) {
    HTMLSelectElement.prototype._lsGlassPatched = true;
    Object.defineProperty(HTMLSelectElement.prototype, 'value', {
      get() { return valDesc.get.call(this); },
      set(v) {
        valDesc.set.call(this, v);
        if (this._lsSyncBtn) this._lsSyncBtn();
      },
      configurable: true
    });
    const idxDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
    if (idxDesc && idxDesc.set) {
      Object.defineProperty(HTMLSelectElement.prototype, 'selectedIndex', {
        get() { return idxDesc.get.call(this); },
        set(v) {
          idxDesc.set.call(this, v);
          if (this._lsSyncBtn) this._lsSyncBtn();
        },
        configurable: true
      });
    }
  }

  function migrateRenamedProjectStorage(oldName, newName) {
    const moveObjKey = (key) => {
      try {
        const obj = JSON.parse(localStorage.getItem(key) || '{}');
        if (obj && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, oldName)) {
          obj[newName] = obj[oldName];
          delete obj[oldName];
          localStorage.setItem(key, JSON.stringify(obj));
        }
      } catch {}
    };
    moveObjKey('latex_project_opened_v1');
    moveObjKey('latex_open_tabs_v1');
    try {
      const pins = JSON.parse(localStorage.getItem('latex_pinned_projects_v1') || '[]');
      if (Array.isArray(pins) && pins.includes(oldName)) {
        const next = [...new Set(pins.map(x => x === oldName ? newName : x))];
        localStorage.setItem('latex_pinned_projects_v1', JSON.stringify(next));
      }
    } catch {}
    ['latex_last_opened_v1', 'latex_pending_task_v1'].forEach((key) => {
      try {
        const rec = JSON.parse(localStorage.getItem(key) || 'null');
        if (rec && rec.project === oldName) {
          rec.project = newName;
          localStorage.setItem(key, JSON.stringify(rec));
        }
      } catch {}
    });
  }

  function upgradeSelectElement(sel) {
    if (!sel || sel.tagName !== 'SELECT' || sel.dataset.lsSelectUpgraded === '1' || sel.multiple) return;
    if (!sel.parentNode) return;
    sel.dataset.lsSelectUpgraded = '1';

    if (sel.id === 'projectSelect') {
      const wrap = document.createElement('div');
      wrap.className = 'ls-sel-btn ls-proj-split';
      wrap.dataset.for = sel.id;
      wrap.innerHTML =
        '<button type="button" class="ls-proj-name-btn" title="Click to rename project">' +
          '<span class="ls-sel-lbl"></span>' +
          '<svg class="ic ls-proj-edit-ic" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>' +
        '</button>' +
        '<span class="ls-proj-split-sep"></span>' +
        '<button type="button" class="ls-proj-arrow-btn" title="Switch project" aria-label="Switch project">' +
          '<svg class="ic ls-sel-chev" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>' +
        '</button>';

      const nameBtn = wrap.querySelector('.ls-proj-name-btn');
      const arrowBtn = wrap.querySelector('.ls-proj-arrow-btn');
      const lblEl = wrap.querySelector('.ls-sel-lbl');
      let renameInput = null;
      let commitBusy = false;

      const syncTrigger = () => {
        const opt = sel.options[sel.selectedIndex] || sel.options[0];
        const txt = opt ? (opt.textContent || opt.label || '') : '';
        lblEl.textContent = txt || 'Select...';
        nameBtn.title = document.getElementById('guestScopePill') ? txt : `Rename "${txt}"`;
        nameBtn.disabled = Boolean(sel.disabled);
        arrowBtn.disabled = Boolean(sel.disabled);
        const hidden = sel.style.display === 'none' || sel.hidden;
        wrap.style.display = hidden ? 'none' : '';
      };

      const exitRename = () => {
        if (renameInput) {
          renameInput.remove();
          renameInput = null;
        }
        nameBtn.style.display = '';
        wrap.classList.remove('renaming');
      };

      let cancelRenameFn = null;
      const enterRename = () => {
        if (renameInput || sel.disabled || document.getElementById('guestScopePill')) return;
        const oldName = sel.value;
        if (!oldName) return;
        closeSelectMenu();
        renameInput = document.createElement('input');
        renameInput.type = 'text';
        renameInput.className = 'ls-proj-rename-input';
        renameInput.value = oldName;
        renameInput.setAttribute('aria-label', 'Rename project');
        nameBtn.style.display = 'none';
        wrap.classList.add('renaming');
        wrap.insertBefore(renameInput, wrap.firstChild);
        renameInput.focus();
        renameInput.select();

        let done = false;
        const finishRename = async (save) => {
          if (done || commitBusy) return;
          done = true;
          cancelRenameFn = null;
          const nextRaw = renameInput ? renameInput.value.trim() : '';
          exitRename();
          if (!save || !nextRaw || nextRaw === oldName) return;
          const nameCheck = window.lsValidateProjectName ? window.lsValidateProjectName(nextRaw) : { ok: true, name: nextRaw };
          if (!nameCheck.ok) {
            if (window.lsAlert) await window.lsAlert(nameCheck.error, { title: 'Invalid Project Name' });
            return;
          }
          commitBusy = true;
          try {
            if (typeof isDirty !== 'undefined' && isDirty && typeof saveCurrentFile === 'function') {
              await saveCurrentFile();
              window.setDirtyIndicator?.(false);
            }
            const prevFile = typeof currentFile !== 'undefined' ? currentFile : null;
            const res = await fetch(`/api/projects/${encodeURIComponent(oldName)}/rename`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ newName: nextRaw })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data.error) {
              throw new Error(data.error || 'Rename failed');
            }
            const finalName = data.name || nextRaw;
            migrateRenamedProjectStorage(oldName, finalName);
            if (typeof loadProjects === 'function') {
              await loadProjects(finalName);
              if (prevFile && typeof currentFile !== 'undefined' && currentFile !== prevFile && typeof openFile === 'function') {
                try { await openFile(prevFile); } catch {}
              }
            }
            if (typeof setStatus === 'function') setStatus(`Renamed to ${finalName}`, 'ok');
          } catch (err) {
            if (window.lsAlert) await window.lsAlert(err.message || 'Rename failed');
          } finally {
            commitBusy = false;
            syncTrigger();
          }
        };
        cancelRenameFn = () => finishRename(false);

        renameInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            finishRename(true);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            finishRename(false);
          }
        });
        renameInput.addEventListener('blur', () => finishRename(true));
      };

      sel._lsSyncBtn = syncTrigger;
      sel._lsTrigger = wrap;

      sel.classList.add('ls-native-hidden');
      sel.parentNode.insertBefore(wrap, sel.nextSibling);
      syncTrigger();

      nameBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        enterRename();
      });
      arrowBtn.addEventListener('mousedown', () => {
        if (cancelRenameFn) cancelRenameFn();
      });
      arrowBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (cancelRenameFn) cancelRenameFn();
        exitRename();
        openSelectMenu(sel, wrap);
      });

      sel.addEventListener('change', syncTrigger);
      new MutationObserver(syncTrigger).observe(sel, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['disabled', 'style', 'hidden', 'title']
      });
      return;
    }

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'ls-sel-btn';
    if (sel.id) trigger.dataset.for = sel.id;
    trigger.innerHTML =
      '<span class="ls-sel-lbl"></span>' +
      '<svg class="ic ls-sel-chev" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>';

    const lblEl = trigger.querySelector('.ls-sel-lbl');

    const syncTrigger = () => {
      const opt = sel.options[sel.selectedIndex] || sel.options[0];
      const txt = opt ? (opt.textContent || opt.label || '') : '';
      lblEl.textContent = txt || 'Select...';
      trigger.title = sel.title || txt;
      trigger.disabled = Boolean(sel.disabled);
      // Mirror explicit hiding (e.g. Guest Scoped Lockdown setting projectSelect.style.display = 'none')
      const hidden = sel.style.display === 'none' || sel.hidden;
      trigger.style.display = hidden ? 'none' : '';
    };

    sel._lsSyncBtn = syncTrigger;
    sel._lsTrigger = trigger;

    sel.classList.add('ls-native-hidden');
    sel.parentNode.insertBefore(trigger, sel.nextSibling);
    syncTrigger();

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openSelectMenu(sel, trigger);
    });

    sel.addEventListener('change', syncTrigger);

    // Watch option additions/removals & attribute changes on the underlying <select>
    new MutationObserver(syncTrigger).observe(sel, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'style', 'hidden', 'title']
    });
  }

  function scanAndUpgradeSelects(root = document) {
    if (!root) return;
    if (root.tagName === 'SELECT') { upgradeSelectElement(root); return; }
    if (typeof root.querySelectorAll === 'function') {
      root.querySelectorAll('select:not([data-ls-select-upgraded="1"])').forEach(upgradeSelectElement);
    }
  }

  // Close portal menu on outside click, Escape, scroll outside menu, blur, or resize
  document.addEventListener('click', (e) => {
    if (!portalMenu.classList.contains('open')) return;
    if (!portalMenu.contains(e.target) && (!activeTrigger || !activeTrigger.contains(e.target))) {
      closeSelectMenu();
    }
  });
  window.addEventListener('resize', closeSelectMenu);
  window.addEventListener('scroll', (e) => {
    if (!portalMenu.classList.contains('open')) return;
    if (e.target === portalMenu || (e.target && e.target.nodeType === 1 && portalMenu.contains(e.target))) return;
    closeSelectMenu();
  }, true);
  window.addEventListener('blur', () => {
    if (portalMenu.classList.contains('open')) closeSelectMenu();
  });
  portalMenu.addEventListener('mousemove', (e) => {
    const opt = e.target.closest?.('.ls-sel-opt:not(.disabled)');
    if (!opt) return;
    portalMenu.querySelectorAll('.ls-sel-opt.kb-focus').forEach(el => el.classList.remove('kb-focus'));
  });
  window.addEventListener('keydown', (e) => {
    if (!portalMenu.classList.contains('open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      const prevTrigger = activeTrigger;
      closeSelectMenu();
      prevTrigger?.focus?.();
      return;
    }
    const opts = [...portalMenu.querySelectorAll('.ls-sel-opt:not(.disabled)')];
    if (!opts.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      let idx = opts.findIndex(o => o.classList.contains('kb-focus') || o === document.activeElement);
      if (idx === -1) idx = opts.findIndex(o => o.classList.contains('selected'));
      if (idx === -1) idx = e.key === 'ArrowDown' ? -1 : 0;
      const nextIdx = e.key === 'ArrowDown'
        ? (idx + 1) % opts.length
        : (idx - 1 + opts.length) % opts.length;
      opts.forEach(o => o.classList.remove('kb-focus'));
      const target = opts[nextIdx];
      target.classList.add('kb-focus');
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      const target = opts.find(o => o.classList.contains('kb-focus') || o === document.activeElement)
        || opts.find(o => o.classList.contains('selected'));
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        target.click();
      }
    }
  }, true);

  // Auto-upgrade dynamically injected <select> elements in any modal or inspector
  new MutationObserver((mutations) => {
    for (const mut of mutations) {
      for (const node of mut.addedNodes) {
        if (node.nodeType === 1) scanAndUpgradeSelects(node);
      }
    }
  }).observe(document.body, { childList: true, subtree: true });

  // =========================================================================
  // 2. SMOOTH GLIDING WORKSPACE LAYOUTS & PANEL TRANSITIONS (Zero-Distortion)
  // =========================================================================
  function getWorkspacePanes() {
    const selectors = [
      '#sidebar',
      '#editorPane, .editor-pane',
      '#pdfPane, .pdf-pane',
      '#aiSidebar, .ai-side, #aiDrawer, .ai-drawer',
      '#logDrawer, #logsPanel, #logPanel, .logs-panel, #consolePanel',
      '#snippetBar, #snippetsBar, .snippet-bar, .snippets-bar'
    ];
    const found = [];
    const seen = new Set();
    for (const s of selectors) {
      const el = document.querySelector(s);
      if (el && !seen.has(el)) { seen.add(el); found.push(el); }
    }
    return found;
  }

  const isPaneVisible = (el) => {
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  };

  let layoutAnimPending = false;
  function captureAndGlideWorkspace() {
    if (!document.body.classList.contains('smooth-motion') || layoutAnimPending) return;
    layoutAnimPending = true;

    const panes = getWorkspacePanes();
    const before = new Map();
    for (const el of panes) {
      before.set(el, { visible: isPaneVisible(el), rect: el.getBoundingClientRect() });
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        layoutAnimPending = false;
        let touchedEditor = false;
        const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';

        for (const el of panes) {
          const b = before.get(el);
          const nowVis = isPaneVisible(el);
          if (!nowVis) continue;
          const after = el.getBoundingClientRect();

          // Case A: Panel just appeared (hidden -> visible) — smooth glide in!
          if (!b.visible && nowVis) {
            const isTopBarPanel = el.id.toLowerCase().includes('snippet') || el.className.includes('snippet');
            const isBottomPanel = el.id.toLowerCase().includes('log') || el.id.toLowerCase().includes('console');
            const isLeftPanel = el.id === 'sidebar' || el.id === 'editorPane' || el.classList.contains('editor-pane');
            let fromTransform = 'translateX(26px)';
            if (isTopBarPanel) fromTransform = 'translateY(-12px)';
            else if (isBottomPanel) fromTransform = 'translateY(18px)';
            else if (isLeftPanel) fromTransform = 'translateX(-24px)';

            el.animate(
              [
                { opacity: 0, transform: fromTransform },
                { opacity: 1, transform: 'translate(0, 0)' }
              ],
              { duration: 250, easing }
            );
            if (el.id === 'editorPane' || el.classList.contains('editor-pane')) touchedEditor = true;
            continue;
          }

          // Case B: Panel stayed visible and changed width or height (e.g. Split <-> Editor Only / PDF Only)
          const dw = Math.abs(after.width - b.rect.width);
          const dh = Math.abs(after.height - b.rect.height);
          const isMainPane = el.id === 'editorPane' || el.classList.contains('editor-pane') || el.id === 'pdfPane' || el.classList.contains('pdf-pane');

          if (isMainPane && (dw >= 24 || dh >= 24)) {
            const animFrames = dw >= dh
              ? [
                  { flexBasis: Math.round(b.rect.width) + 'px', width: Math.round(b.rect.width) + 'px', opacity: 0.92 },
                  { flexBasis: Math.round(after.width) + 'px', width: Math.round(after.width) + 'px', opacity: 1 }
                ]
              : [
                  { flexBasis: Math.round(b.rect.height) + 'px', height: Math.round(b.rect.height) + 'px', opacity: 0.92 },
                  { flexBasis: Math.round(after.height) + 'px', height: Math.round(after.height) + 'px', opacity: 1 }
                ];

            const anim = el.animate(animFrames, { duration: 270, easing });
            if (el.id === 'editorPane' || el.classList.contains('editor-pane')) {
              touchedEditor = true;
              anim.onfinish = () => { if (typeof cm !== 'undefined') cm.refresh(); };
            }
          }
        }

        if (touchedEditor && typeof cm !== 'undefined') {
          setTimeout(() => cm.refresh(), 290);
        }
      });
    });
  }

  // Trigger smooth workspace glide whenever layout/sidebar/logs/snippets/AI controls are clicked
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    const isLayoutTrigger = Boolean(
      t.closest('#layoutPopover button, #layoutMenu button, .layout-opt, [data-layout]') ||
      t.closest('#toggleSideBtn, #toggleSidebarBtn, #toggleAiBtn, #toggleLogsBtn, #logsBtn, #toggleSnippetsBtn, #snippetsBtn, #layoutBtn, #layoutToggleBtn, #portraitModeBtn') ||
      t.closest('.erg-ed-moved')
    );
    if (isLayoutTrigger) captureAndGlideWorkspace();
  }, true);

  // =========================================================================
  // 3. GLIDING ACTIVE-TAB INDICATOR BAR IN OPEN FILE TABS STRIP
  // =========================================================================
  function wireTabGlider() {
    const strip = document.getElementById('edTabsStrip') || document.querySelector('.ed-tabs-strip');
    if (!strip || strip.querySelector('.ls-tab-glider')) return;

    const glider = document.createElement('div');
    glider.className = 'ls-tab-glider';
    glider.style.opacity = '0';
    strip.appendChild(glider);

    const syncGlider = () => {
      const act = strip.querySelector('.ed-tab.active');
      if (!act) { glider.style.opacity = '0'; return; }
      glider.style.opacity = '1';
      glider.style.left = (act.offsetLeft + 6) + 'px';
      glider.style.width = Math.max(16, act.offsetWidth - 12) + 'px';
    };

    new MutationObserver(() => requestAnimationFrame(syncGlider)).observe(strip, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class']
    });
    window.addEventListener('resize', syncGlider);
    requestAnimationFrame(syncGlider);
  }

  // Initialize cleanly after all earlier packs mount
  const runPack17Init = () => {
    scanAndUpgradeSelects(document);
    wireTabGlider();
  };
  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(runPack17Init, 55);
  } else {
    setTimeout(runPack17Init, 180);
  }
})();
