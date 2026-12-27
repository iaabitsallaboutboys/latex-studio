(() => {
  const TABS_KEY = 'latex_open_tabs_v1';
  const SHOW_TABS_KEY = 'latex_show_tabs_v1';
  const SCROLL_END_KEY = 'latex_scroll_past_end_v1';

  let showTabsBar = localStorage.getItem(SHOW_TABS_KEY) !== '0';
  let scrollPastEnd = localStorage.getItem(SCROLL_END_KEY) !== '0';

  const loadAllTabs = () => {
    try { return JSON.parse(localStorage.getItem(TABS_KEY) || '{}'); } catch { return {}; }
  };
  const saveAllTabs = (map) => {
    try { localStorage.setItem(TABS_KEY, JSON.stringify(map)); } catch {}
  };
  const getProjectTabs = (proj) => {
    if (!proj) return [];
    const map = loadAllTabs();
    return Array.isArray(map[proj]) ? map[proj] : [];
  };
  const setProjectTabs = (proj, list) => {
    if (!proj) return;
    const map = loadAllTabs();
    map[proj] = list.length > 10 ? list.slice(-10) : list;
    saveAllTabs(map);
  };

  const style = document.createElement('style');
  style.textContent = `
    /* 1. Crisp Pin Icon on Pending Task Button */
    #edPendingBtn {
      width: 26px !important;
      padding: 0 !important;
      justify-content: center;
    }
    #edPendingBtn .pin-sr-text { display: none !important; }
    #edPendingBtn .pin-svg {
      transition: transform 0.18s ease, fill 0.18s ease, color 0.18s ease;
      transform: rotate(24deg);
    }
    #edPendingBtn.active .pin-svg {
      transform: rotate(0deg);
      fill: rgba(251, 191, 36, 0.34);
      stroke: #fbbf24;
    }
    [data-theme="light"] #edPendingBtn.active .pin-svg {
      fill: rgba(245, 158, 11, 0.25);
      stroke: #b45309;
    }

    /* 2. Comfortable Scroll-Past-End Bottom Padding */
    body.scroll-past-end .CodeMirror-lines {
      padding-bottom: 42vh !important;
    }
    body:not(.scroll-past-end) .CodeMirror-lines {
      padding-bottom: 24px !important;
    }

    /* 3. Clickable Active File Pill + Slim Open File Tabs Strip */
    .ed-file-pill {
      cursor: pointer;
      padding-right: 6px !important;
      transition: border-color 0.14s, background 0.14s;
    }
    .ed-file-pill:hover,
    .ed-file-pill.open {
      border-color: var(--accent) !important;
      background: var(--panel-3) !important;
    }
    .ed-file-chev {
      width: 11px !important;
      height: 11px !important;
      color: var(--muted);
      margin-left: 1px;
      flex-shrink: 0;
    }

    .ed-tabs-strip {
      height: 29px;
      background: var(--bg);
      border-bottom: 1px solid var(--border);
      display: none;
      align-items: stretch;
      gap: 2px;
      padding: 0 6px;
      overflow-x: auto;
      scrollbar-width: none;
      flex-shrink: 0;
      user-select: none;
    }
    .ed-tabs-strip::-webkit-scrollbar { display: none; }
    body.has-file-tabs .ed-tabs-strip { display: flex; }

    /* Keep floating editor popovers clear of the tab strip when visible */
    body.has-file-tabs .fr-bar { top: 72px !important; }
    body.has-file-tabs .outline-pop { top: 69px !important; }
    body.has-file-tabs .ed-fmt-pop { top: 68px !important; }

    .ed-tab {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 0 8px 0 9px;
      margin: 3px 0 0;
      border-radius: 6px 6px 0 0;
      border: 1px solid transparent;
      border-bottom: none;
      background: transparent;
      color: var(--muted);
      font-size: 11.5px;
      cursor: pointer;
      max-width: 155px;
      flex-shrink: 0;
      transition: background 0.12s, color 0.12s;
    }
    .ed-tab:hover { background: var(--panel); color: var(--text); }
    .ed-tab.active {
      background: var(--panel);
      border-color: var(--border);
      color: var(--text);
      font-weight: 550;
    }
    .ed-tab.active::after {
      content: "";
      position: absolute;
      left: 6px;
      right: 6px;
      top: -1px;
      height: 2px;
      border-radius: 99px;
      background: var(--accent-hover);
    }
    .ed-tab-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ed-tab-dirty {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--warn);
      display: none;
      flex-shrink: 0;
    }
    .ed-tab.dirty .ed-tab-dirty { display: inline-block; }
    .ed-tab-close {
      width: 16px;
      height: 16px;
      padding: 0;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: var(--faint);
      font-size: 11px;
      line-height: 1;
      opacity: 0.7;
      flex-shrink: 0;
    }
    .ed-tab-close:hover { background: rgba(248, 113, 113, 0.18); color: var(--danger); opacity: 1; }

    .ed-tab-more {
      width: 24px;
      height: 22px;
      padding: 0;
      margin: auto 0 auto 2px;
      border-radius: 5px;
      background: transparent;
      border: 1px solid transparent;
      color: var(--muted);
      flex-shrink: 0;
    }
    .ed-tab-more:hover { background: var(--panel-2); border-color: var(--border); color: var(--text); }

    /* Quick File Switcher Popover (Pill Click or Ctrl+P) */
    .qfile-pop {
      position: fixed;
      z-index: 84;
      width: 310px;
      max-width: 92vw;
      max-height: 360px;
      display: none;
      flex-direction: column;
      background: rgba(16, 20, 30, 0.97);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.62);
      overflow: hidden;
    }
    .qfile-pop.open { display: flex; }
    [data-theme="light"] .qfile-pop {
      background: rgba(255, 255, 255, 0.98);
      box-shadow: 0 14px 36px rgba(15, 23, 42, 0.18);
    }
    .qfile-search-wrap {
      padding: 7px 8px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .qfile-search-wrap input {
      flex: 1;
      height: 28px;
      padding: 0 8px;
      font-size: 12px;
      background: var(--bg);
    }
    .qfile-list {
      flex: 1;
      overflow-y: auto;
      padding: 5px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .qfile-sec {
      padding: 5px 8px 3px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--faint);
    }
    .qfile-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12.2px;
      color: var(--text);
    }
    .qfile-item.selected,
    .qfile-item:hover { background: var(--accent-soft); }
    .qfile-item.current { font-weight: 600; }
    .qfile-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .qfile-tag {
      font-size: 9.5px;
      padding: 1px 5px;
      border-radius: 99px;
      background: var(--panel-2);
      color: var(--muted);
      flex-shrink: 0;
    }
    .qfile-tag.root {
      background: rgba(52, 211, 153, 0.16);
      color: #6ee7b7;
      font-weight: 700;
    }
    [data-theme="light"] .qfile-tag.root { background: #d1fae5; color: #065f46; }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. UPGRADE PENDING BUTTON WITH CRISP PIN ICON
  // =========================================================================
  const pendingBtn = document.getElementById('edPendingBtn');
  if (pendingBtn) {
    const existingLabel = pendingBtn.querySelector('span:last-child')?.textContent || 'Pin Task';
    pendingBtn.innerHTML =
      '<svg class="ic ic-sm pin-svg" viewBox="0 0 24 24">' +
        '<path d="M12 17v5"/>' +
        '<path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>' +
      '</svg>' +
      `<span class="pin-sr-text">${existingLabel}</span>`;
  }

  // =========================================================================
  // 2. SCROLL-PAST-END & CURSOR BREATHING ROOM
  // =========================================================================
  function applyScrollPastEnd() {
    document.body.classList.toggle('scroll-past-end', scrollPastEnd);
    if (typeof cm !== 'undefined') {
      cm.setOption('cursorScrollMargin', scrollPastEnd ? 46 : 8);
      cm.refresh();
    }
  }
  applyScrollPastEnd();

  // =========================================================================
  // 3. SLIM OPEN FILE TABS + QUICK FILE SWITCHER (Pill Click & Ctrl+P)
  // =========================================================================
  const editorPane = document.getElementById('editorPane');
  const edActionBar = document.getElementById('edActionBar');
  const filePill = document.querySelector('#edActionBar .ed-file-pill');

  if (filePill) {
    filePill.title = 'Quick switch project files (Ctrl+P)';
    const chev = document.createElement('span');
    chev.innerHTML = '<svg class="ic ic-sm ed-file-chev" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>';
    filePill.appendChild(chev.firstChild);
  }

  // Insert slim Open File Tabs strip directly below #edActionBar
  const tabsStrip = document.createElement('div');
  tabsStrip.id = 'edTabsStrip';
  tabsStrip.className = 'ed-tabs-strip';
  if (editorPane && edActionBar) {
    editorPane.insertBefore(tabsStrip, edActionBar.nextSibling);
  }

  // Build Quick File Switcher Popover
  const qPop = document.createElement('div');
  qPop.id = 'quickFilePop';
  qPop.className = 'qfile-pop';
  qPop.innerHTML = `
    <div class="qfile-search-wrap">
      <svg class="ic ic-sm" style="color:var(--muted);" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <input id="qfileInput" placeholder="Jump to file... (Ctrl+P)" />
    </div>
    <div id="qfileList" class="qfile-list"></div>
  `;
  document.body.appendChild(qPop);

  const qInput = document.getElementById('qfileInput');
  const qList = document.getElementById('qfileList');
  let qItems = [];
  let qSelIdx = 0;

  function getAvailableFiles() {
    return [...document.querySelectorAll('#fileList .file-item')]
      .map(el => el.dataset.name)
      .filter(Boolean);
  }

  function isEditableTabFile(name) {
    return Boolean(name) && !isBinary(name);
  }

  function syncTabsVisibility() {
    document.body.classList.toggle('has-file-tabs', showTabsBar);
    if (typeof cm !== 'undefined') setTimeout(() => cm.refresh(), 20);
  }

  function registerOpenTab(name) {
    if (!currentProject || !isEditableTabFile(name)) return;
    let tabs = getProjectTabs(currentProject);
    const avail = getAvailableFiles();
    if (avail.length) tabs = tabs.filter(t => avail.includes(t));
    if (!tabs.includes(name)) tabs.push(name);
    setProjectTabs(currentProject, tabs);
    renderTabs();
  }

  function renderTabs() {
    if (!currentProject) { tabsStrip.innerHTML = ''; return; }
    let tabs = getProjectTabs(currentProject);
    const avail = getAvailableFiles();
    if (avail.length) {
      tabs = tabs.filter(t => avail.includes(t));
    }
    if (currentFile && isEditableTabFile(currentFile) && (!avail.length || avail.includes(currentFile)) && !tabs.includes(currentFile)) {
      tabs.push(currentFile);
    }
    setProjectTabs(currentProject, tabs);

    tabsStrip.innerHTML = '';
    tabs.forEach(name => {
      const shortName = name.split('/').pop();
      const tab = document.createElement('div');
      tab.className = 'ed-tab' + (name === currentFile ? ' active' : '') + (name === currentFile && isDirty ? ' dirty' : '');
      tab.dataset.name = name;
      tab.title = name;

      const iconHtml = typeof fileIconSvg === 'function' ? fileIconSvg(name) : '';
      tab.innerHTML = `${iconHtml}<span class="ed-tab-name"></span><span class="ed-tab-dirty"></span>`;
      tab.querySelector('.ed-tab-name').textContent = shortName;

      if (tabs.length > 1) {
        const close = document.createElement('button');
        close.className = 'ed-tab-close';
        close.title = 'Close tab';
        close.innerHTML = '&#10005;';
        close.onclick = async (e) => {
          e.stopPropagation();
          if (name === currentFile && typeof isDirty !== 'undefined' && isDirty && typeof window.confirmUnsavedChanges === 'function') {
            const ok = await window.confirmUnsavedChanges('closing this tab');
            if (!ok) return;
          }
          const curTabs = getProjectTabs(currentProject);
          const idx = curTabs.indexOf(name);
          const nextTabs = curTabs.filter(t => t !== name);
          setProjectTabs(currentProject, nextTabs);
          if (name === currentFile && nextTabs.length) {
            const fallback = nextTabs[Math.max(0, idx - 1)] || nextTabs[0];
            await openFile(fallback);
          } else {
            renderTabs();
          }
        };
        tab.appendChild(close);
      }

      tab.onclick = () => {
        if (name !== currentFile) openFile(name);
      };
      tabsStrip.appendChild(tab);
    });

    const addBtn = document.createElement('button');
    addBtn.className = 'ed-tab-more';
    addBtn.title = 'Create new file';
    addBtn.setAttribute('aria-label', 'Create new file');
    addBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
    addBtn.onclick = (e) => {
      e.stopPropagation();
      const newFileBtn = document.getElementById('newFileBtn');
      if (newFileBtn) newFileBtn.click();
      else openQuickSwitcher(addBtn);
    };
    tabsStrip.appendChild(addBtn);

    const activeTabEl = tabsStrip.querySelector('.ed-tab.active');
    if (activeTabEl) activeTabEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function updateActiveTabDirty() {
    tabsStrip.querySelectorAll('.ed-tab').forEach(el => {
      el.classList.toggle('dirty', el.dataset.name === currentFile && Boolean(isDirty));
    });
  }

  function renderQuickList() {
    const q = qInput.value.trim().toLowerCase();
    const avail = getAvailableFiles();
    const openTabs = getProjectTabs(currentProject).filter(t => avail.includes(t));
    const rootFile = document.getElementById('mainFileSelect')?.value || '';

    const match = (f) => !q || f.toLowerCase().includes(q);
    const recentList = openTabs.filter(match);
    const restList = avail.filter(f => !openTabs.includes(f) && match(f));

    qItems = [...recentList, ...restList];
    qSelIdx = Math.min(qSelIdx, Math.max(0, qItems.length - 1));
    qList.innerHTML = '';

    if (!qItems.length) {
      qList.innerHTML = '<div style="padding:14px;text-align:center;font-size:12px;color:var(--muted);">No matching files in this project.</div>';
      return;
    }

    let flatIdx = 0;
    const appendGroup = (title, arr) => {
      if (!arr.length) return;
      const h = document.createElement('div');
      h.className = 'qfile-sec';
      h.textContent = title;
      qList.appendChild(h);

      arr.forEach(name => {
        const idx = flatIdx++;
        const row = document.createElement('div');
        row.className = 'qfile-item' + (idx === qSelIdx ? ' selected' : '') + (name === currentFile ? ' current' : '');
        const ic = typeof fileIconSvg === 'function' ? fileIconSvg(name) : '';
        const tag = name === rootFile
          ? '<span class="qfile-tag root">ROOT</span>'
          : (name === currentFile ? '<span class="qfile-tag">Open</span>' : '');
        row.innerHTML = `${ic}<span class="qfile-name"></span>${tag}`;
        row.querySelector('.qfile-name').textContent = name;
        row.onclick = async () => {
          closeQuickSwitcher();
          await openFile(name);
        };
        qList.appendChild(row);
      });
    };

    appendGroup('Open Tabs', recentList);
    appendGroup('Project Files', restList);

    const selEl = qList.querySelector('.qfile-item.selected');
    if (selEl) selEl.scrollIntoView({ block: 'nearest' });
  }

  function openQuickSwitcher(anchorEl = filePill) {
    if (!currentProject) return;
    const r = (anchorEl || edActionBar).getBoundingClientRect();
    qPop.style.top = (r.bottom + 6) + 'px';
    qPop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 320)) + 'px';
    qInput.value = '';
    qSelIdx = 0;
    qPop.classList.add('open');
    if (filePill) filePill.classList.add('open');
    renderQuickList();
    qInput.focus();
  }

  function closeQuickSwitcher() {
    qPop.classList.remove('open');
    if (filePill) filePill.classList.remove('open');
  }

  if (filePill) {
    filePill.onclick = (e) => {
      e.stopPropagation();
      if (qPop.classList.contains('open')) closeQuickSwitcher();
      else openQuickSwitcher(filePill);
    };
  }

  qInput.addEventListener('input', () => { qSelIdx = 0; renderQuickList(); });
  qInput.addEventListener('keydown', async (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (qItems.length) { qSelIdx = (qSelIdx + 1) % qItems.length; renderQuickList(); }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (qItems.length) { qSelIdx = (qSelIdx - 1 + qItems.length) % qItems.length; renderQuickList(); }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = qItems[qSelIdx];
      if (target) { closeQuickSwitcher(); await openFile(target); }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeQuickSwitcher();
      cm.focus();
    }
  });

  document.addEventListener('click', (e) => {
    if (qPop.classList.contains('open') && !qPop.contains(e.target) && (!filePill || !filePill.contains(e.target))) {
      closeQuickSwitcher();
    }
  });

  // Subscribe via LSBus so tabs stay completely in sync
  if (window.LSBus) {
    const resetTabsUi = () => {
      closeQuickSwitcher();
      if (!currentProject) tabsStrip.innerHTML = '';
      else renderTabs();
    };
    window.LSBus.on('workspace-reset', resetTabsUi, 25);
    window.LSBus.on('project-switched', resetTabsUi, 25);
    window.LSBus.on('file-opened', ({ file }) => registerOpenTab(file), 30);
    window.LSBus.on('files-loaded', () => renderTabs(), 30);
    window.LSBus.on('file-saved', () => updateActiveTabDirty(), 30);
  }

  cm.on('change', updateActiveTabDirty);

  // Add Toggles to General Settings (Appearance -> Open File Tabs, Editor -> Scroll Past End)
  const appPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="appearance"]');
  if (appPane) {
    const row = document.createElement('div');
    row.className = 'gset-item';
    row.innerHTML = `
      <div class="gset-label"><b>Open File Tabs Strip</b><span>Show quick-switch tabs for recent files below the editor bar</span></div>
      <div class="gset-ctrl"><input id="setShowFileTabs" type="checkbox" /></div>
    `;
    appPane.appendChild(row);
    const chk = document.getElementById('setShowFileTabs');
    chk.checked = showTabsBar;
    chk.addEventListener('change', (e) => {
      showTabsBar = e.target.checked;
      localStorage.setItem(SHOW_TABS_KEY, showTabsBar ? '1' : '0');
      syncTabsVisibility();
    });
  }

  const edPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="editor"]');
  if (edPane) {
    const row = document.createElement('div');
    row.className = 'gset-item';
    row.innerHTML = `
      <div class="gset-label"><b>Scroll Past End</b><span>Add bottom breathing room so the last lines stay above the status bar</span></div>
      <div class="gset-ctrl"><input id="setScrollPastEnd" type="checkbox" /></div>
    `;
    edPane.appendChild(row);
    const chk = document.getElementById('setScrollPastEnd');
    chk.checked = scrollPastEnd;
    chk.addEventListener('change', (e) => {
      scrollPastEnd = e.target.checked;
      localStorage.setItem(SCROLL_END_KEY, scrollPastEnd ? '1' : '0');
      applyScrollPastEnd();
    });
  }

  // Global Shortcut: Ctrl+P -> Quick File Switcher
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'p') {
      if (document.getElementById('presentOverlay')?.classList.contains('open')) return;
      e.preventDefault();
      e.stopPropagation();
      if (qPop.classList.contains('open')) closeQuickSwitcher();
      else openQuickSwitcher(filePill);
    } else if (e.key === 'Escape' && qPop.classList.contains('open')) {
      e.preventDefault();
      closeQuickSwitcher();
      cm.focus();
    }
  }, true);

  syncTabsVisibility();

  // Populate initial tab once project & file boot
  let tries = 0;
  const bootTick = setInterval(() => {
    tries++;
    if (currentProject && currentFile) {
      clearInterval(bootTick);
      registerOpenTab(currentFile);
    } else if (tries > 60) {
      clearInterval(bootTick);
    }
  }, 100);
})();
