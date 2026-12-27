/**
 * LoTusX Studio by Lanzilotus — Offline Browser PWA Controller
 * Always launches on the Home Menu; persists projects, files, settings,
 * PDFs, and TeX Live packages privately on-device via IndexedDB.
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  function escHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function fmtBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function fmtRelativeTime(ts) {
    if (!ts) return 'Just now';
    const diff = Math.max(0, Date.now() - ts);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return mins + 'm ago';
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + 'h ago';
    const days = Math.floor(hrs / 24);
    if (days < 7) return days + 'd ago';
    try {
      return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch (_) {
      return days + 'd ago';
    }
  }

  function badgeClass(badge) {
    const k = String(badge || '').toLowerCase();
    if (k === 'article') return 'badge-article';
    if (k === 'beamer') return 'badge-beamer';
    if (k === 'math') return 'badge-math';
    if (k === 'report') return 'badge-report';
    return 'badge-latex';
  }

  function isIOSBrowserNotStandalone() {
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    return isIOS && !standalone;
  }

  /* ==================== APP STATE ==================== */

  const state = {
    settings: Object.assign({}, window.LotusDB.DEFAULT_SETTINGS),
    projects: [],
    homeFilter: 'All',
    homeSearch: '',
    homeSort: 'opened',
    selectedTemplateId: 'article',

    activeProject: null,
    activeFiles: {},
    activeFilePath: '',
    isDirty: false,
    mobileTab: 'code',
    isCompiling: false,
    lastCompileResult: null,
    assetObjectUrl: null,
    findMatches: [],
    findIndex: -1
  };

  let cm = null;
  let compiler = null;
  let pdfViewer = null;
  let autoSaveTimer = null;
  let suppressEditorChange = false;
  let contextMenuProjectId = null;

  /* ==================== TOASTS ==================== */

  function toast(msg, kind) {
    const stack = $('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast-item' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      el.style.transition = 'opacity 0.2s, transform 0.2s';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  /* ==================== THEME & SETTINGS APPLICATION ==================== */

  function applySettingsToUi() {
    const s = state.settings;
    const theme = s.theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.setProperty('--editor-font-size', (Number(s.fontSize) || 14) + 'px');

    if (cm) {
      cm.setOption('lineWrapping', s.lineWrapping !== false);
      cm.setOption('lineNumbers', s.lineNumbers !== false);
      cm.refresh();
    }
    if (compiler) {
      compiler.setEndpoint(s.texliveEndpoint || window.LotusDB.DEFAULT_SETTINGS.texliveEndpoint);
      compiler.setOfflineOnly(!!s.offlineOnly);
    }
    if (pdfViewer) {
      pdfViewer.setPreferredMode(s.pdfMode || 'auto');
    }
    updateHomeNetStatus();
  }

  async function updateHomeNetStatus() {
    const pill = $('homeNetPill');
    const txt = $('homeNetText');
    if (!pill || !txt) return;
    const stats = await window.LotusDB.getTexCacheStats();
    const online = navigator.onLine !== false;
    pill.className = 'status-pill';
    if (!online) {
      pill.classList.add(stats.fileCount > 0 ? 'warn' : 'err');
      txt.textContent = stats.fileCount > 0
        ? `Offline · ${stats.fileCount} cached`
        : 'Offline · No TeX cache';
    } else if (state.settings.offlineOnly) {
      pill.classList.add('warn');
      txt.textContent = `Offline Mode · ${stats.fileCount} cached`;
    } else if (stats.fileCount > 0) {
      pill.classList.add('ok');
      txt.textContent = `Offline-ready · ${stats.fileCount} TeX files`;
    } else {
      txt.textContent = 'Online · WASM Ready';
    }

    const storageEl = $('homeStorageSummary');
    if (storageEl) {
      const est = await window.LotusDB.getStorageEstimate();
      const usedText = est.usage > 0 ? ` · ${fmtBytes(est.usage)} on device` : '';
      storageEl.textContent = `Private on-device IndexedDB (${state.projects.length} project${state.projects.length === 1 ? '' : 's'}${usedText})`;
    }
  }

  /* ==================== HOME MENU RENDERING ==================== */

  function renderStarterShelf() {
    const shelf = $('starterShelf');
    if (!shelf) return;
    const featured = ['article', 'beamer', 'math_notes']
      .map((id) => window.LotusTemplates.getTemplateById(id));

    shelf.innerHTML = featured.map((tpl) => `
      <button class="starter-tile" type="button" data-quick-tpl="${escHtml(tpl.id)}">
        <div class="starter-tile-top">
          <span class="starter-tile-name">${escHtml(tpl.name)}</span>
          <span class="type-badge ${badgeClass(tpl.badge)}">${escHtml(tpl.badge)}</span>
        </div>
        <span class="starter-tile-desc">${escHtml(tpl.tagline)}</span>
      </button>
    `).join('');

    shelf.querySelectorAll('[data-quick-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openNewProjectModal(btn.dataset.quickTpl);
      });
    });
  }

  function renderHomeFilters() {
    const host = $('homeFilterChips');
    if (!host) return;
    const all = state.projects;
    const counts = {
      All: all.length,
      Pinned: all.filter((p) => p.pinned).length,
      Article: all.filter((p) => p.badge === 'Article').length,
      Beamer: all.filter((p) => p.badge === 'Beamer').length,
      Math: all.filter((p) => p.badge === 'Math').length
    };
    const chips = ['All', 'Pinned', 'Article', 'Beamer', 'Math'].filter(
      (name) => name === 'All' || counts[name] > 0
    );
    if (!chips.includes(state.homeFilter)) state.homeFilter = 'All';

    host.innerHTML = chips.map((name) => `
      <button class="chip-btn${state.homeFilter === name ? ' active' : ''}" type="button" data-filter="${escHtml(name)}">
        <span>${escHtml(name)}</span>
        <span class="chip-count">${counts[name]}</span>
      </button>
    `).join('');

    host.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.homeFilter = btn.dataset.filter;
        renderHomeFilters();
        renderProjectsGrid();
      });
    });
  }

  function renderProjectsGrid() {
    const grid = $('projectsGrid');
    if (!grid) return;
    const q = state.homeSearch.trim().toLowerCase();

    let list = state.projects.filter((p) => {
      if (state.homeFilter === 'Pinned' && !p.pinned) return false;
      if (state.homeFilter !== 'All' && state.homeFilter !== 'Pinned' && p.badge !== state.homeFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.docTitle || ''} ${p.badge || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      if (state.homeSort === 'name') return a.name.localeCompare(b.name);
      if (state.homeSort === 'updated') return (b.updatedAt || 0) - (a.updatedAt || 0);
      return (b.openedAt || b.updatedAt || 0) - (a.openedAt || a.updatedAt || 0);
    });

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="home-empty-card" style="grid-column:1 / -1;">
          <strong>${state.projects.length === 0 ? 'No projects yet' : 'No matching projects'}</strong>
          <p>${state.projects.length === 0
            ? 'Start with Article, Beamer, or Math Notes above, or import a .zip project.'
            : 'Try clearing your search or switching the category filter.'}</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = list.map((p) => `
      <article class="proj-card" data-proj-id="${escHtml(p.id)}" tabindex="0">
        <div class="proj-card-head">
          <div class="proj-card-badges">
            <span class="type-badge ${badgeClass(p.badge)}">${escHtml(p.badge || 'LaTeX')}</span>
            ${p.pinned ? `<span class="pin-indicator" title="Pinned">★</span>` : ''}
          </div>
          <button class="proj-more-btn" type="button" data-more-id="${escHtml(p.id)}" aria-label="Project options" title="More actions">
            <svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.5" fill="currentColor" stroke="none"/></svg>
          </button>
        </div>
        <div class="proj-card-title">${escHtml(p.name)}</div>
        <div class="proj-card-doc">${escHtml(p.docTitle || p.rootFile || 'main.tex')}</div>
        <div class="proj-card-meta">
          <span>${p.fileCount || 1} file${(p.fileCount || 1) === 1 ? '' : 's'} · ${escHtml(p.rootFile || 'main.tex')}</span>
          <span>${escHtml(fmtRelativeTime(p.updatedAt))}</span>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('.proj-card').forEach((card) => {
      const id = card.dataset.projId;
      card.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-more-id]')) return;
        openProject(id);
      });
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          openProject(id);
        }
      });
    });

    grid.querySelectorAll('[data-more-id]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openProjectContextMenu(btn.dataset.moreId, btn);
      });
    });
  }

  async function refreshHome() {
    state.projects = await window.LotusDB.listProjects();
    renderHomeFilters();
    renderProjectsGrid();
    updateHomeNetStatus();
  }

  async function showHome() {
    await flushSaveActiveFile();
    closeFilesDrawer();
    closeOutlinePopover();
    closeContextMenu();
    if (pdfViewer) await pdfViewer.clear();
    revokeAssetUrl();
    state.activeProject = null;
    state.activeFiles = {};
    state.activeFilePath = '';
    state.isDirty = false;
    $('workspaceView').classList.add('hidden');
    $('homeView').classList.remove('hidden');
    await refreshHome();
  }

  /* ==================== PROJECT CONTEXT MENU ==================== */

  function closeContextMenu() {
    const menu = $('projContextMenu');
    if (menu) menu.classList.add('hidden');
    contextMenuProjectId = null;
  }

  function openProjectContextMenu(projectId, anchorBtn) {
    const proj = state.projects.find((p) => p.id === projectId);
    const menu = $('projContextMenu');
    if (!proj || !menu) return;

    if (contextMenuProjectId === projectId && !menu.classList.contains('hidden')) {
      closeContextMenu();
      return;
    }

    contextMenuProjectId = projectId;
    menu.innerHTML = `
      <button class="context-item" type="button" data-act="open">Open Project</button>
      <button class="context-item" type="button" data-act="pin">${proj.pinned ? 'Unpin from Top' : 'Pin to Top'}</button>
      <button class="context-item" type="button" data-act="rename">Rename…</button>
      <button class="context-item" type="button" data-act="duplicate">Duplicate</button>
      <button class="context-item" type="button" data-act="export">Export .zip</button>
      <div class="context-sep"></div>
      <button class="context-item danger" type="button" data-act="delete">Delete Project</button>
    `;

    menu.classList.remove('hidden');
    const rect = anchorBtn.getBoundingClientRect();
    const mw = menu.offsetWidth || 190;
    const mh = menu.offsetHeight || 220;
    const left = Math.max(10, Math.min(rect.right - mw, window.innerWidth - mw - 10));
    const top = Math.max(10, Math.min(rect.bottom + 6, window.innerHeight - mh - 10));
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';

    menu.querySelectorAll('[data-act]').forEach((item) => {
      item.addEventListener('click', async () => {
        const act = item.dataset.act;
        closeContextMenu();
        if (act === 'open') {
          openProject(projectId);
        } else if (act === 'pin') {
          await window.LotusDB.updateProject(projectId, { pinned: !proj.pinned });
          await refreshHome();
        } else if (act === 'rename') {
          const nextName = window.prompt('Rename project:', proj.name);
          if (nextName && nextName.trim()) {
            await window.LotusDB.updateProject(projectId, { name: nextName.trim(), updatedAt: Date.now() });
            await refreshHome();
            toast('Project renamed.', 'ok');
          }
        } else if (act === 'duplicate') {
          await window.LotusDB.duplicateProject(projectId);
          await refreshHome();
          toast('Project duplicated.', 'ok');
        } else if (act === 'export') {
          await exportProjectAsZip(projectId);
        } else if (act === 'delete') {
          if (window.confirm(`Delete "${proj.name}" permanently from this device?`)) {
            await window.LotusDB.deleteProject(projectId);
            await refreshHome();
            toast('Project deleted.', 'ok');
          }
        }
      });
    });
  }

  /* ==================== NEW PROJECT MODAL ==================== */

  function renderTemplatePicker() {
    const grid = $('tplPickerGrid');
    if (!grid) return;
    grid.innerHTML = window.LotusTemplates.STARTER_TEMPLATES.map((tpl) => `
      <button class="tpl-option${state.selectedTemplateId === tpl.id ? ' active' : ''}" type="button" data-tpl-id="${escHtml(tpl.id)}">
        <span class="tpl-option-title">${escHtml(tpl.name)}</span>
        <span class="tpl-option-desc">${escHtml(tpl.tagline)}</span>
      </button>
    `).join('');

    grid.querySelectorAll('[data-tpl-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedTemplateId = btn.dataset.tplId;
        const tpl = window.LotusTemplates.getTemplateById(state.selectedTemplateId);
        const inp = $('newProjectNameInput');
        if (inp && (!inp.value.trim() || window.LotusTemplates.STARTER_TEMPLATES.some((t) => t.defaultProjectName === inp.value.trim()))) {
          inp.value = tpl.defaultProjectName;
        }
        renderTemplatePicker();
      });
    });
  }

  function openNewProjectModal(preselectId) {
    state.selectedTemplateId = preselectId || 'article';
    const tpl = window.LotusTemplates.getTemplateById(state.selectedTemplateId);
    const inp = $('newProjectNameInput');
    if (inp) inp.value = tpl.defaultProjectName;
    renderTemplatePicker();
    $('newProjectModal').classList.remove('hidden');
    setTimeout(() => { if (inp) { inp.focus(); inp.select(); } }, 50);
  }

  async function confirmCreateNewProject() {
    const tpl = window.LotusTemplates.getTemplateById(state.selectedTemplateId);
    const rawName = ($('newProjectNameInput').value || '').trim() || tpl.defaultProjectName;
    const proj = await window.LotusDB.createProject({
      name: rawName,
      files: tpl.files,
      rootFile: tpl.rootFile,
      templateId: tpl.id
    });
    $('newProjectModal').classList.add('hidden');
    toast(`Created "${proj.name}"`, 'ok');
    await openProject(proj.id);
  }

  /* ==================== ZIP IMPORT & EXPORT ==================== */

  async function handleZipImportFile(file) {
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const extracted = await window.LotusZip.extractZipBuffer(buf);
      const fallbackName = file.name.replace(/\.zip$/i, '') || 'Imported Project';
      const proj = await window.LotusDB.createProject({
        name: extracted.suggestedName || fallbackName,
        files: extracted.files,
        templateId: 'imported'
      });
      await refreshHome();
      toast(`Imported "${proj.name}" (${extracted.fileCount} files)`, 'ok');
      await openProject(proj.id);
    } catch (err) {
      toast('ZIP import failed: ' + (err && err.message ? err.message : String(err)), 'err');
    }
  }

  async function exportProjectAsZip(projectId) {
    try {
      const proj = await window.LotusDB.getProject(projectId);
      if (!proj) return;
      const files = await window.LotusDB.getProjectFiles(projectId);
      const blob = await window.LotusZip.createZipBlob(files, proj.name);
      const safeName = proj.name.replace(/[^\w.\- ()]/g, '_').trim() || 'lotusx_project';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = safeName + '.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      toast(`Exported ${safeName}.zip`, 'ok');
    } catch (err) {
      toast('ZIP export failed: ' + (err && err.message ? err.message : String(err)), 'err');
    }
  }

  /* ==================== WORKSPACE & EDITOR ==================== */

  function initEditorIfNeeded() {
    if (cm || !window.CodeMirror) return;
    const host = $('cmHost');
    cm = window.CodeMirror(host, {
      value: '',
      mode: 'stex',
      lineNumbers: state.settings.lineNumbers !== false,
      lineWrapping: state.settings.lineWrapping !== false,
      matchBrackets: true,
      foldGutter: true,
      gutters: ['CodeMirror-linenumbers', 'CodeMirror-foldgutter'],
      indentUnit: 2,
      tabSize: 2,
      indentWithTabs: false,
      extraKeys: {
        'Ctrl-S': () => { flushSaveActiveFile(true); },
        'Cmd-S': () => { flushSaveActiveFile(true); },
        'Ctrl-Enter': () => { compileActiveProject(); },
        'Cmd-Enter': () => { compileActiveProject(); },
        'Ctrl-F': () => { openFindBar(); },
        'Cmd-F': () => { openFindBar(); },
        'Tab': (instance) => {
          if (instance.somethingSelected()) instance.indentSelection('add');
          else instance.replaceSelection('  ', 'end');
        }
      }
    });

    // Lightweight auto-pair for braces, brackets, parens, and inline math $
    const PAIRS = { '{': '}', '[': ']', '(': ')', '$': '$' };
    cm.on('keypress', (instance, ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const ch = ev.key;
      if (!Object.prototype.hasOwnProperty.call(PAIRS, ch)) return;
      const cur = instance.getCursor();
      const line = instance.getLine(cur.line) || '';
      const prev = cur.ch > 0 ? line[cur.ch - 1] : '';
      if (prev === '\\') return; // Don't auto-pair escaped \{ or \$
      if (ch === '$' && line[cur.ch] === '$') {
        ev.preventDefault();
        instance.setCursor({ line: cur.line, ch: cur.ch + 1 });
        return;
      }
      if (!instance.somethingSelected()) {
        ev.preventDefault();
        instance.replaceRange(ch + PAIRS[ch], cur);
        instance.setCursor({ line: cur.line, ch: cur.ch + 1 });
      }
    });

    cm.on('change', () => {
      if (suppressEditorChange || !state.activeProject || !state.activeFilePath) return;
      const entry = state.activeFiles[state.activeFilePath];
      if (!entry || entry.isBinary) return;
      entry.text = cm.getValue();
      setDirty(true);
      clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(() => { flushSaveActiveFile(false); }, 650);
    });

    cm.on('cursorActivity', () => {
      const c = cm.getCursor();
      const stat = $('edCursorStat');
      if (stat) stat.textContent = `Ln ${c.line + 1}, Col ${c.ch + 1}`;
    });
  }

  function setDirty(dirty) {
    state.isDirty = !!dirty;
    const dot = $('wsDirtyDot');
    if (dot) dot.classList.toggle('dirty', state.isDirty);
  }

  async function flushSaveActiveFile(showToast) {
    clearTimeout(autoSaveTimer);
    if (!state.activeProject || !state.activeFilePath) return;
    const entry = state.activeFiles[state.activeFilePath];
    if (!entry || entry.isBinary) return;
    if (!state.isDirty && !showToast) return;

    const text = cm ? cm.getValue() : entry.text;
    entry.text = text;
    await window.LotusDB.saveFile(state.activeProject.id, state.activeFilePath, text, false);
    setDirty(false);
    if (showToast) toast('Saved to device.', 'ok');
  }

  function revokeAssetUrl() {
    if (state.assetObjectUrl) {
      try { URL.revokeObjectURL(state.assetObjectUrl); } catch (_) {}
      state.assetObjectUrl = null;
    }
  }

  function renderFileList() {
    const listEl = $('fileList');
    const rootSel = $('wsRootSelect');
    if (!listEl || !state.activeProject) return;

    const paths = Object.keys(state.activeFiles).sort();
    const texPaths = paths.filter((p) => /\.tex$/i.test(p));
    const rootOptsHtml = (texPaths.length ? texPaths : paths).map((p) => (
      `<option value="${escHtml(p)}"${p === state.activeProject.rootFile ? ' selected' : ''}>${escHtml(p)}</option>`
    )).join('');

    if (rootSel) rootSel.innerHTML = rootOptsHtml;
    const sbRootSel = $('sidebarRootSelect');
    if (sbRootSel) sbRootSel.innerHTML = rootOptsHtml;

    listEl.innerHTML = paths.map((p) => {
      const active = p === state.activeFilePath;
      const isRoot = p === state.activeProject.rootFile;
      return `
        <div class="file-row${active ? ' active' : ''}" data-file-path="${escHtml(p)}">
          <span class="file-row-name" title="${escHtml(p)}">${escHtml(p)}</span>
          ${isRoot ? '<span class="file-root-tag">root</span>' : ''}
          ${paths.length > 1 ? `<button class="file-row-del" type="button" data-del-path="${escHtml(p)}" title="Delete file" aria-label="Delete ${escHtml(p)}">&times;</button>` : ''}
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.file-row').forEach((row) => {
      row.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-del-path]')) return;
        selectWorkspaceFile(row.dataset.filePath);
        if (window.innerWidth <= 820) closeFilesDrawer();
      });
    });

    listEl.querySelectorAll('[data-del-path]').forEach((btn) => {
      btn.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        const target = btn.dataset.delPath;
        if (!window.confirm(`Delete "${target}" from this project?`)) return;
        await window.LotusDB.deleteFile(state.activeProject.id, target);
        delete state.activeFiles[target];
        state.activeProject = await window.LotusDB.getProject(state.activeProject.id);
        if (state.activeFilePath === target) {
          const next = Object.keys(state.activeFiles).sort()[0] || '';
          await selectWorkspaceFile(next);
        }
        renderFileList();
        toast(`Deleted ${target}`, 'ok');
      });
    });
  }

  async function selectWorkspaceFile(filePath) {
    if (state.activeFilePath && state.activeFilePath !== filePath) {
      await flushSaveActiveFile(false);
    }
    const entry = state.activeFiles[filePath];
    if (!entry) return;

    state.activeFilePath = filePath;
    $('edActiveFileName').textContent = filePath;
    closeFindBar();
    closeOutlinePopover();
    revokeAssetUrl();

    const cmHost = $('cmHost');
    const symBar = $('texSymbolBar');
    const assetPane = $('assetPreviewPane');

    if (entry.isBinary) {
      cmHost.classList.add('hidden');
      symBar.classList.add('hidden');
      assetPane.classList.remove('hidden');

      if (window.LotusTemplates.isImageFilePath(filePath) && entry.binary) {
        const ext = window.LotusTemplates.getFileExtension(filePath);
        const mime = ext === 'svg' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
        const url = URL.createObjectURL(new Blob([entry.binary], { type: mime }));
        state.assetObjectUrl = url;
        assetPane.innerHTML = `
          <img src="${url}" alt="${escHtml(filePath)}" />
          <div style="font-size:12.5px;color:var(--muted);">${escHtml(filePath)} · ${fmtBytes(entry.size)}</div>
        `;
      } else {
        assetPane.innerHTML = `
          <div class="type-badge badge-latex">${escHtml(window.LotusTemplates.getFileExtension(filePath).toUpperCase() || 'BIN')}</div>
          <strong style="color:var(--text-strong);">${escHtml(filePath)}</strong>
          <span style="font-size:12.5px;color:var(--muted);">${fmtBytes(entry.size)} · Included automatically when compiling</span>
        `;
      }
    } else {
      assetPane.classList.add('hidden');
      cmHost.classList.remove('hidden');
      symBar.classList.remove('hidden');
      initEditorIfNeeded();
      suppressEditorChange = true;
      cm.setValue(entry.text || '');
      cm.clearHistory();
      cm.setCursor({ line: 0, ch: 0 });
      cm.refresh();
      suppressEditorChange = false;
    }

    setDirty(false);
    renderFileList();
  }

  async function openProject(projectId) {
    const proj = await window.LotusDB.getProject(projectId);
    if (!proj) {
      toast('Project not found.', 'err');
      return;
    }
    await window.LotusDB.updateProject(projectId, { openedAt: Date.now() });
    state.activeProject = await window.LotusDB.getProject(projectId);
    state.activeFiles = await window.LotusDB.getProjectFiles(projectId);
    state.lastCompileResult = null;

    $('wsProjectTitle').textContent = state.activeProject.name;
    $('homeView').classList.add('hidden');
    $('workspaceView').classList.remove('hidden');
    setMobileTab('code');
    setCompileStatus('idle', 'Ready');
    updateLogBadge(0, 0);
    $('mobPdfReadyDot').classList.remove('show');
    $('rawLogPre').textContent = 'No compilation run yet.';
    $('logsDiagList').innerHTML = '';
    $('logsOfflineAlert').classList.add('hidden');

    // Desktop starts with sidebar visible if screen is wide enough; iPhone keeps drawer closed
    if (window.innerWidth >= 1120) {
      $('filesSidebar').classList.remove('collapsed');
      $('filesBackdrop').classList.remove('show');
    } else {
      closeFilesDrawer();
    }

    const startFile = state.activeProject.rootFile && state.activeFiles[state.activeProject.rootFile]
      ? state.activeProject.rootFile
      : Object.keys(state.activeFiles).sort()[0];
    await selectWorkspaceFile(startFile);

    // Load previously compiled PDF from IndexedDB if available (instant offline preview!)
    const cachedPdf = await window.LotusDB.getProjectPdf(projectId);
    if (cachedPdf && cachedPdf.pdf && cachedPdf.pdf.byteLength > 0) {
      try {
        await pdfViewer.loadPdf(cachedPdf.pdf, false);
        $('mobPdfReadyDot').classList.add('show');
        if (cachedPdf.log) {
          $('rawLogPre').textContent = cachedPdf.log;
        }
      } catch (_) {
        await pdfViewer.clear();
      }
    } else {
      await pdfViewer.clear();
    }

    if (cm) setTimeout(() => cm.refresh(), 40);
  }

  /* ==================== MOBILE SWITCHER & FILES DRAWER ==================== */

  function setMobileTab(tab) {
    state.mobileTab = tab === 'pdf' ? 'pdf' : 'code';
    const stage = $('wsStage');
    if (stage) stage.dataset.mobileTab = state.mobileTab;
    $('mobTabCode').classList.toggle('active', state.mobileTab === 'code');
    $('mobTabCode').setAttribute('aria-selected', state.mobileTab === 'code' ? 'true' : 'false');
    $('mobTabPdf').classList.toggle('active', state.mobileTab === 'pdf');
    $('mobTabPdf').setAttribute('aria-selected', state.mobileTab === 'pdf' ? 'true' : 'false');

    if (state.mobileTab === 'code' && cm) {
      setTimeout(() => cm.refresh(), 30);
    } else if (state.mobileTab === 'pdf' && pdfViewer) {
      setTimeout(() => pdfViewer.refreshLayout(), 30);
    }
  }

  function toggleFilesDrawer() {
    const sb = $('filesSidebar');
    const isCollapsed = sb.classList.contains('collapsed');
    if (isCollapsed) {
      sb.classList.remove('collapsed');
      if (window.innerWidth <= 820) $('filesBackdrop').classList.add('show');
    } else {
      closeFilesDrawer();
    }
  }

  function closeFilesDrawer() {
    $('filesSidebar').classList.add('collapsed');
    $('filesBackdrop').classList.remove('show');
  }

  /* ==================== FIND BAR & OUTLINE ==================== */

  function openFindBar() {
    if (!cm || $('cmHost').classList.contains('hidden')) return;
    $('findBar').classList.remove('hidden');
    const inp = $('findInput');
    inp.focus();
    inp.select();
    runFindQuery();
  }

  function closeFindBar() {
    $('findBar').classList.add('hidden');
    state.findMatches = [];
    state.findIndex = -1;
    $('findCount').textContent = '';
  }

  function runFindQuery() {
    if (!cm) return;
    const q = ($('findInput').value || '').toLowerCase();
    state.findMatches = [];
    state.findIndex = -1;
    if (!q) {
      $('findCount').textContent = '';
      return;
    }
    const lines = cm.getValue().split('\n');
    for (let i = 0; i < lines.length; i++) {
      const low = lines[i].toLowerCase();
      let idx = 0;
      while ((idx = low.indexOf(q, idx)) !== -1) {
        state.findMatches.push({ line: i, ch: idx, len: q.length });
        idx += q.length;
      }
    }
    if (state.findMatches.length > 0) {
      jumpToFindMatch(0);
    } else {
      $('findCount').textContent = '0 / 0';
    }
  }

  function jumpToFindMatch(index) {
    if (!cm || state.findMatches.length === 0) return;
    const n = state.findMatches.length;
    state.findIndex = ((index % n) + n) % n;
    const m = state.findMatches[state.findIndex];
    cm.setSelection({ line: m.line, ch: m.ch }, { line: m.line, ch: m.ch + m.len });
    cm.scrollIntoView({ line: m.line, ch: m.ch }, 90);
    $('findCount').textContent = `${state.findIndex + 1} / ${n}`;
  }

  function closeOutlinePopover() {
    $('outlinePopover').classList.add('hidden');
  }

  function toggleOutlinePopover() {
    const pop = $('outlinePopover');
    if (!pop.classList.contains('hidden')) {
      closeOutlinePopover();
      return;
    }
    const src = cm ? cm.getValue() : '';
    const items = window.LotusTemplates.extractOutline(src);
    if (items.length === 0) {
      pop.innerHTML = `<div style="padding:10px;font-size:12.5px;color:var(--muted);">No sections or Beamer frames detected in this file.</div>`;
    } else {
      pop.innerHTML = items.map((it) => `
        <button class="outline-item lvl-${it.level}" type="button" data-goto-line="${it.line}">
          ${escHtml(it.title)}
        </button>
      `).join('');
      pop.querySelectorAll('[data-goto-line]').forEach((btn) => {
        btn.addEventListener('click', () => {
          jumpEditorToLine(Number(btn.dataset.gotoLine));
          closeOutlinePopover();
        });
      });
    }
    pop.classList.remove('hidden');
  }

  function jumpEditorToLine(lineNum) {
    if (!cm || !lineNum) return;
    const ln = Math.max(0, Math.min(lineNum - 1, cm.lineCount() - 1));
    if (window.innerWidth <= 820) setMobileTab('code');
    cm.focus();
    cm.setCursor({ line: ln, ch: 0 });
    cm.scrollIntoView({ line: ln, ch: 0 }, 120);
  }

  /* ==================== COMPILATION ==================== */

  function setCompileStatus(kind, label) {
    const pill = $('wsStatusPill');
    const txt = $('wsStatusText');
    if (!pill || !txt) return;
    pill.className = 'status-pill' + (kind && kind !== 'idle' ? ' ' + kind : '');
    txt.textContent = label;
  }

  function updateLogBadge(errCount, warnCount) {
    const badge = $('wsLogBadge');
    if (!badge) return;
    if (errCount > 0) {
      badge.textContent = String(errCount);
      badge.className = 'log-badge';
    } else if (warnCount > 0) {
      badge.textContent = String(warnCount);
      badge.className = 'log-badge warn';
    } else {
      badge.className = 'log-badge hidden';
    }
  }

  function updateCompileProgress(info) {
    const bar = $('compileProgressBar');
    if (!bar) return;
    if (!info) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    const pct = Math.max(0, Math.min(100, Number(info.percent) || 0));
    $('cpLabel').textContent = info.label || 'Compiling…';
    $('cpPercent').textContent = pct + '%';
    $('cpFill').style.width = pct + '%';
    $('cpDetail').textContent = info.detail || '';
  }

  function renderLogsModal(result) {
    const diagList = $('logsDiagList');
    const offlineAlert = $('logsOfflineAlert');
    const rawPre = $('rawLogPre');
    if (!result) return;

    rawPre.textContent = result.log || '(empty compiler log)';
    if (result.offlineHelp) {
      offlineAlert.textContent = result.offlineHelp;
      offlineAlert.classList.remove('hidden');
    } else {
      offlineAlert.classList.add('hidden');
    }

    const items = [];
    for (const e of result.errors || []) {
      items.push({ kind: 'err', line: e.line, message: e.message });
    }
    for (const w of (result.warnings || []).slice(0, 25)) {
      items.push({ kind: 'warn', line: w.line, message: w.message });
    }

    if (items.length === 0) {
      diagList.innerHTML = result.ok
        ? `<div style="font-size:12.5px;color:var(--success);font-weight:600;">Clean build — zero LaTeX errors (${(result.durationMs / 1000).toFixed(1)}s, ${result.passes} pass${result.passes === 1 ? '' : 'es'}).</div>`
        : `<div style="font-size:12.5px;color:var(--danger);">Compilation exited with status ${result.status}. Inspect the raw pdfTeX log below for details.</div>`;
      return;
    }

    diagList.innerHTML = items.map((it) => `
      <button class="diag-item ${it.kind}" type="button" ${it.line ? `data-diag-line="${it.line}"` : ''}>
        ${it.line ? `<span class="diag-line-tag">L${it.line}</span>` : `<span class="diag-line-tag">${it.kind === 'err' ? 'ERR' : 'WARN'}</span>`}
        <span>${escHtml(it.message)}</span>
      </button>
    `).join('');

    diagList.querySelectorAll('[data-diag-line]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('logsModal').classList.add('hidden');
        jumpEditorToLine(Number(btn.dataset.diagLine));
      });
    });
  }

  async function compileActiveProject() {
    if (!state.activeProject || state.isCompiling) return;
    await flushSaveActiveFile(false);

    state.isCompiling = true;
    $('wsCompileBtnDesktop').disabled = true;
    $('wsCompileBtnMobile').disabled = true;
    setCompileStatus('busy', 'Compiling…');

    // On iPhone, switch to PDF pane so the user sees live first-load download progress & result
    if (window.innerWidth <= 820) {
      setMobileTab('pdf');
    }

    try {
      const result = await compiler.compile({
        filesMap: state.activeFiles,
        mainFile: state.activeProject.rootFile || 'main.tex',
        autoRerun: state.settings.autoRerun !== false,
        onProgress: (info) => updateCompileProgress(info)
      });

      state.lastCompileResult = result;
      renderLogsModal(result);
      updateLogBadge(result.errors.length, result.warnings.length);

      if (result.ok && result.pdf) {
        await window.LotusDB.saveProjectPdf(state.activeProject.id, result.pdf, result.log);
        await pdfViewer.loadPdf(result.pdf, true);
        $('mobPdfReadyDot').classList.add('show');
        const sec = (result.durationMs / 1000).toFixed(1);
        setCompileStatus('ok', `Built · ${sec}s`);
        if (result.newlyCached > 0) {
          toast(`Compiled in ${sec}s · Cached ${result.newlyCached} TeX files offline`, 'ok');
        } else {
          toast(`Compiled in ${sec}s`, 'ok');
        }
      } else {
        setCompileStatus('err', result.offlineHelp ? 'Offline Miss' : 'Compile Error');
        if (result.offlineHelp) {
          toast(result.offlineHelp, 'err');
        } else {
          toast('Compilation failed — tap Logs to inspect errors.', 'err');
        }
        $('logsModal').classList.remove('hidden');
      }
    } catch (err) {
      setCompileStatus('err', 'Engine Error');
      toast('Compiler error: ' + (err && err.message ? err.message : String(err)), 'err');
    } finally {
      state.isCompiling = false;
      $('wsCompileBtnDesktop').disabled = false;
      $('wsCompileBtnMobile').disabled = false;
      setTimeout(() => updateCompileProgress(null), 900);
      updateHomeNetStatus();
    }
  }

  /* ==================== SETTINGS MODAL ==================== */

  const FULLSCREEN_KEY = 'ls_fullscreen_mode_v1';

  function getFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function canUseBrowserFullscreen() {
    const el = document.documentElement;
    if (!el) return false;
    if (typeof el.requestFullscreen === 'function' && document.fullscreenEnabled !== false) return true;
    if (typeof el.webkitRequestFullscreen === 'function' && document.webkitFullscreenEnabled !== false) return true;
    return false;
  }

  function isStandaloneDisplayMode() {
    return Boolean(
      window.navigator.standalone === true ||
      (window.matchMedia && (
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches
      ))
    );
  }

  function syncFullscreenUi() {
    const chk = $('setFullscreenCheck');
    const desc = $('setFullscreenDesc');
    const canFs = canUseBrowserFullscreen();
    const standalone = isStandaloneDisplayMode();
    if (chk) {
      chk.checked = canFs ? Boolean(getFullscreenElement()) : standalone;
    }
    if (desc) {
      if (canFs) desc.textContent = 'Expand studio to fill the entire screen (Esc to exit)';
      else if (standalone) desc.textContent = 'Edge-to-edge full-screen active via Home Screen app';
      else desc.textContent = 'On iOS, tap Share \u2192 Add to Home Screen for full-screen mode';
    }
  }

  async function toggleFullscreenFromUser(enabled) {
    const chk = $('setFullscreenCheck');
    if (canUseBrowserFullscreen()) {
      const el = document.documentElement;
      try {
        if (enabled) {
          if (!getFullscreenElement()) {
            if (typeof el.requestFullscreen === 'function') {
              try {
                await el.requestFullscreen({ navigationUI: 'hide' });
              } catch {
                await el.requestFullscreen();
              }
            } else if (typeof el.webkitRequestFullscreen === 'function') {
              el.webkitRequestFullscreen();
            }
          }
        } else if (getFullscreenElement()) {
          if (typeof document.exitFullscreen === 'function') await document.exitFullscreen();
          else if (typeof document.webkitExitFullscreen === 'function') document.webkitExitFullscreen();
        }
        try { localStorage.setItem(FULLSCREEN_KEY, enabled ? '1' : '0'); } catch {}
        syncFullscreenUi();
        setTimeout(() => {
          if (cm) cm.refresh();
          if (pdfViewer) pdfViewer.refreshLayout();
        }, 80);
        toast(enabled ? 'Full-Screen Mode ON' : 'Full-Screen Mode OFF', 'ok');
      } catch {
        syncFullscreenUi();
        toast('Full-screen request blocked by browser', 'err');
      }
      return;
    }

    if (isStandaloneDisplayMode()) {
      if (chk) chk.checked = true;
      toast('Edge-to-edge full-screen is active in Home Screen mode', 'ok');
    } else {
      if (chk) chk.checked = false;
      toast('On iOS, tap Share \u2192 Add to Home Screen for full-screen mode');
    }
  }

  async function openSettingsModal() {
    const s = state.settings;
    $('setThemeSelect').value = s.theme || 'dark';
    $('setFontSizeSelect').value = String(s.fontSize || 14);
    $('setPdfModeSelect').value = s.pdfMode || 'auto';
    $('setAutoRerunCheck').checked = s.autoRerun !== false;
    $('setOfflineOnlyCheck').checked = !!s.offlineOnly;
    $('setEndpointInput').value = s.texliveEndpoint || window.LotusDB.DEFAULT_SETTINGS.texliveEndpoint;
    syncFullscreenUi();
    $('prewarmStatusText').classList.add('hidden');
    await refreshSettingsCacheStats();
    $('settingsModal').classList.remove('hidden');
  }

  async function refreshSettingsCacheStats() {
    const stats = await window.LotusDB.getTexCacheStats();
    const el = $('setCacheStatsText');
    if (el) {
      el.textContent = stats.fileCount > 0
        ? `${stats.fileCount} TeX Live files cached locally (${fmtBytes(stats.totalBytes)}) — available offline`
        : 'No TeX Live packages cached yet. Compile any document or tap "Cache Starter Pack Offline".';
    }
  }

  /* ==================== DESKTOP SPLIT RESIZER ==================== */

  function initSplitResizer() {
    const resizer = $('splitResizer');
    const pdfPane = $('pdfPane');
    const stage = $('wsStage');
    if (!resizer || !pdfPane || !stage) return;

    let dragging = false;
    resizer.addEventListener('pointerdown', (ev) => {
      if (window.innerWidth <= 820) return;
      dragging = true;
      resizer.classList.add('dragging');
      resizer.setPointerCapture(ev.pointerId);
    });

    resizer.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      const rect = stage.getBoundingClientRect();
      const rightPx = Math.max(260, Math.min(rect.right - ev.clientX, rect.width - 280));
      const pct = (rightPx / rect.width) * 100;
      pdfPane.style.flexBasis = pct.toFixed(2) + '%';
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      resizer.classList.remove('dragging');
      if (cm) cm.refresh();
      if (pdfViewer) pdfViewer.refreshLayout();
    };
    resizer.addEventListener('pointerup', endDrag);
    resizer.addEventListener('pointercancel', endDrag);
  }

  /* ==================== SERVICE WORKER REGISTRATION ==================== */

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((err) => {
        console.warn('Service worker registration skipped:', err);
      });
    });
  }

  /* ==================== EVENT WIRING & BOOT ==================== */

  function wireEvents() {
    // Home Menu actions
    $('homeThemeBtn').addEventListener('click', async () => {
      const next = state.settings.theme === 'light' ? 'dark' : 'light';
      state.settings = await window.LotusDB.saveSettings({ theme: next });
      applySettingsToUi();
    });
    $('homeSettingsBtn').addEventListener('click', openSettingsModal);
    $('wsSettingsBtn').addEventListener('click', openSettingsModal);
    $('homeNewProjectBtn').addEventListener('click', () => openNewProjectModal('article'));
    $('confirmNewProjectBtn').addEventListener('click', confirmCreateNewProject);
    $('newProjectNameInput').addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') confirmCreateNewProject();
    });

    // ZIP import button + drag-and-drop onto Home
    $('homeImportZipBtn').addEventListener('click', () => {
      const inp = $('zipImportInput');
      inp.value = '';
      inp.click();
    });
    $('zipImportInput').addEventListener('change', (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (f) handleZipImportFile(f);
    });
    const homeView = $('homeView');
    homeView.addEventListener('dragover', (ev) => { ev.preventDefault(); });
    homeView.addEventListener('drop', (ev) => {
      ev.preventDefault();
      const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (f && /\.zip$/i.test(f.name)) handleZipImportFile(f);
    });

    // Home search & sort
    $('homeSearchInput').addEventListener('input', (ev) => {
      state.homeSearch = ev.target.value || '';
      renderProjectsGrid();
    });
    $('homeSortSelect').addEventListener('change', (ev) => {
      state.homeSort = ev.target.value || 'opened';
      renderProjectsGrid();
    });

    // Dismiss iOS Safari hint
    $('dismissIosHintBtn').addEventListener('click', async () => {
      $('iosInstallHint').classList.add('hidden');
      state.settings = await window.LotusDB.saveSettings({ dismissedIosHint: true });
    });

    // Workspace header actions
    $('wsHomeBtn').addEventListener('click', showHome);
    $('wsFilesBtn').addEventListener('click', toggleFilesDrawer);
    $('closeFilesBtn').addEventListener('click', closeFilesDrawer);
    $('filesBackdrop').addEventListener('click', closeFilesDrawer);

    const onRootChange = async (ev) => {
      if (!state.activeProject) return;
      const rootFile = ev.target.value;
      state.activeProject = await window.LotusDB.updateProject(state.activeProject.id, { rootFile });
      renderFileList();
      toast(`Root file set to ${rootFile}`, 'ok');
    };
    $('wsRootSelect').addEventListener('change', onRootChange);
    $('sidebarRootSelect').addEventListener('change', onRootChange);

    $('wsCompileBtnDesktop').addEventListener('click', compileActiveProject);
    $('wsCompileBtnMobile').addEventListener('click', compileActiveProject);
    $('pdfEmptyCompileBtn').addEventListener('click', compileActiveProject);

    $('wsLogsBtn').addEventListener('click', () => {
      $('logsModal').classList.remove('hidden');
    });
    $('copyLogBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('rawLogPre').textContent || '');
        toast('Log copied to clipboard.', 'ok');
      } catch (_) {
        toast('Unable to copy log automatically.', 'err');
      }
    });

    $('wsExportZipBtn').addEventListener('click', async () => {
      if (!state.activeProject) return;
      await flushSaveActiveFile(false);
      await exportProjectAsZip(state.activeProject.id);
    });

    // Project files sidebar: New File & Add Asset
    $('newFileBtn').addEventListener('click', async () => {
      if (!state.activeProject) return;
      const name = window.prompt('New file path (e.g. chapters/intro.tex or references.bib):', 'section.tex');
      if (!name || !name.trim()) return;
      const clean = window.LotusDB.normalizePath(name);
      if (!clean) return;
      if (state.activeFiles[clean]) {
        toast('A file with that path already exists.', 'err');
        return;
      }
      const saved = await window.LotusDB.saveFile(state.activeProject.id, clean, '', false);
      state.activeFiles[clean] = saved;
      state.activeProject = await window.LotusDB.getProject(state.activeProject.id);
      await selectWorkspaceFile(clean);
      toast(`Created ${clean}`, 'ok');
    });

    $('uploadAssetBtn').addEventListener('click', () => {
      const inp = $('assetUploadInput');
      inp.value = '';
      inp.click();
    });
    $('assetUploadInput').addEventListener('change', async (ev) => {
      if (!state.activeProject) return;
      const list = Array.from(ev.target.files || []);
      for (const file of list) {
        const clean = window.LotusDB.normalizePath(file.name);
        if (!clean) continue;
        const isText = window.LotusTemplates.isTextFilePath(clean);
        if (isText) {
          const text = await file.text();
          state.activeFiles[clean] = await window.LotusDB.saveFile(state.activeProject.id, clean, text, false);
        } else {
          const bytes = new Uint8Array(await file.arrayBuffer());
          state.activeFiles[clean] = await window.LotusDB.saveFile(state.activeProject.id, clean, bytes, true);
        }
      }
      state.activeProject = await window.LotusDB.getProject(state.activeProject.id);
      renderFileList();
      if (list.length > 0) toast(`Added ${list.length} file${list.length === 1 ? '' : 's'} to project.`, 'ok');
    });

    // Editor subbar controls
    $('edSaveBtn').addEventListener('click', () => flushSaveActiveFile(true));
    $('edUndoBtn').addEventListener('click', () => { if (cm) { cm.undo(); cm.focus(); } });
    $('edRedoBtn').addEventListener('click', () => { if (cm) { cm.redo(); cm.focus(); } });
    $('edFindBtn').addEventListener('click', openFindBar);
    $('edOutlineBtn').addEventListener('click', toggleOutlinePopover);

    // Find bar controls
    $('findInput').addEventListener('input', runFindQuery);
    $('findInput').addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') jumpToFindMatch(state.findIndex + (ev.shiftKey ? -1 : 1));
      if (ev.key === 'Escape') closeFindBar();
    });
    $('findPrevBtn').addEventListener('click', () => jumpToFindMatch(state.findIndex - 1));
    $('findNextBtn').addEventListener('click', () => jumpToFindMatch(state.findIndex + 1));
    $('findCloseBtn').addEventListener('click', closeFindBar);

    // Quick LaTeX symbol insertion bar
    $('texSymbolBar').addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-insert]');
      if (!btn || !cm) return;
      const snippet = btn.dataset.insert;
      const back = Number(btn.dataset.back || 0);
      cm.focus();
      const doc = cm.getDoc();
      const cur = doc.getCursor();
      doc.replaceRange(snippet, cur);
      const after = doc.getCursor();
      if (back > 0) {
        const idx = doc.indexFromPos(after);
        doc.setCursor(doc.posFromIndex(Math.max(0, idx - back)));
      }
    });

    // Mobile bottom Code | PDF switcher
    $('mobTabCode').addEventListener('click', () => setMobileTab('code'));
    $('mobTabPdf').addEventListener('click', () => setMobileTab('pdf'));

    // PDF floating toolbar
    $('pdfPrevBtn').addEventListener('click', () => pdfViewer.prevPage());
    $('pdfNextBtn').addEventListener('click', () => pdfViewer.nextPage());
    $('pdfZoomOutBtn').addEventListener('click', () => pdfViewer.zoomOut());
    $('pdfZoomInBtn').addEventListener('click', () => pdfViewer.zoomIn());
    $('pdfFitBtn').addEventListener('click', () => pdfViewer.fitWidth());
    $('pdfModeBtn').addEventListener('click', () => pdfViewer.toggleMode());
    $('pdfDownloadBtn').addEventListener('click', async () => {
      const base = state.activeProject ? state.activeProject.name : 'document';
      const ok = await pdfViewer.downloadOrShare(base + '.pdf');
      if (ok) toast('PDF ready.', 'ok');
    });

    // Settings modal buttons
    $('saveSettingsBtn').addEventListener('click', async () => {
      const endpoint = ($('setEndpointInput').value || '').trim() || window.LotusDB.DEFAULT_SETTINGS.texliveEndpoint;
      state.settings = await window.LotusDB.saveSettings({
        theme: $('setThemeSelect').value,
        fontSize: Number($('setFontSizeSelect').value) || 14,
        pdfMode: $('setPdfModeSelect').value,
        autoRerun: $('setAutoRerunCheck').checked,
        offlineOnly: $('setOfflineOnlyCheck').checked,
        texliveEndpoint: endpoint
      });
      applySettingsToUi();
      $('settingsModal').classList.add('hidden');
      toast('Settings saved on device.', 'ok');
    });

    const fsCheck = $('setFullscreenCheck');
    if (fsCheck) {
      fsCheck.addEventListener('change', (ev) => {
        toggleFullscreenFromUser(Boolean(ev.target.checked));
      });
    }
    const onFsChange = () => {
      syncFullscreenUi();
      setTimeout(() => {
        if (cm) cm.refresh();
        if (pdfViewer) pdfViewer.refreshLayout();
      }, 80);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);

    $('prewarmStarterBtn').addEventListener('click', async () => {
      const btn = $('prewarmStarterBtn');
      const statusEl = $('prewarmStatusText');
      if (state.isCompiling) {
        toast('Wait for the current compile to finish first.', 'err');
        return;
      }
      if (navigator.onLine === false) {
        toast('Connect to the internet once to cache starter TeX Live packages.', 'err');
        return;
      }
      btn.disabled = true;
      statusEl.classList.remove('hidden');
      statusEl.textContent = 'Warming up WebAssembly TeX engine…';
      try {
        const added = await compiler.prewarmStarterTemplates((step) => {
          statusEl.textContent = `[${step.index}/${step.total}] Caching ${step.name}: ${step.detail || 'compiling…'}`;
        });
        await refreshSettingsCacheStats();
        await updateHomeNetStatus();
        statusEl.textContent = `Done! Cached ${added} new TeX files. Article, Beamer & Math Notes now work 100% offline.`;
        toast('Offline starter pack cached!', 'ok');
      } catch (err) {
        statusEl.textContent = 'Error: ' + (err && err.message ? err.message : String(err));
        toast('Caching starter pack failed.', 'err');
      } finally {
        btn.disabled = false;
      }
    });

    $('resetEngineMemBtn').addEventListener('click', () => {
      compiler.terminate();
      toast('WebAssembly worker terminated — RAM freed.', 'ok');
    });

    $('clearTexCacheBtn').addEventListener('click', async () => {
      if (!window.confirm('Clear cached TeX Live packages? You will need internet once to re-fetch them.')) return;
      await compiler.clearTexCache();
      await refreshSettingsCacheStats();
      await updateHomeNetStatus();
      toast('TeX Live offline cache cleared.', 'ok');
    });

    // Modal close buttons & backdrop clicks
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.closeModal;
        if (id) $(id).classList.add('hidden');
      });
    });
    document.querySelectorAll('.modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (ev) => {
        if (ev.target === bg) bg.classList.add('hidden');
      });
    });

    // Global dismissal for context menu / outline popover & Escape key
    document.addEventListener('click', (ev) => {
      if (!ev.target.closest('#projContextMenu') && !ev.target.closest('[data-more-id]')) {
        closeContextMenu();
      }
      if (!ev.target.closest('#outlinePopover') && !ev.target.closest('#edOutlineBtn')) {
        closeOutlinePopover();
      }
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        closeContextMenu();
        closeOutlinePopover();
        closeFindBar();
        document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      }
    });

    // Online / offline status reactivity
    window.addEventListener('online', () => { updateHomeNetStatus(); toast('Back online.', 'ok'); });
    window.addEventListener('offline', () => { updateHomeNetStatus(); toast('Offline mode — cached projects & TeX files remain available.'); });

    // Free heavy worker RAM gracefully if tab is backgrounded while idle on iOS
    window.addEventListener('pagehide', () => {
      flushSaveActiveFile(false);
    });
  }

  async function boot() {
    registerServiceWorker();

    // Ask browser to keep IndexedDB persistent (best-effort on Safari/Chrome)
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }

    state.settings = await window.LotusDB.getSettings();
    compiler = new window.LotusCompiler();
    pdfViewer = new window.LotusPdfViewer({
      container: $('pdfScrollArea'),
      emptyStateEl: $('pdfEmptyState'),
      onStateChange: (info) => {
        const bar = $('pdfFloatingBar');
        if (!bar) return;
        bar.classList.toggle('hidden', !info.hasPdf);
        $('pdfPageStat').textContent = `${info.currentPage} / ${info.numPages || 1}`;
        $('pdfPrevBtn').disabled = info.currentPage <= 1;
        $('pdfNextBtn').disabled = info.currentPage >= info.numPages;
        $('pdfZoomLabel').textContent = Math.round((info.zoom || 1) * 100) + '%';
        $('pdfModeBtn').textContent = info.mode === 'single' ? 'Single' : 'Scroll';
      }
    });

    applySettingsToUi();
    renderStarterShelf();
    wireEvents();
    initSplitResizer();

    if (isIOSBrowserNotStandalone() && !state.settings.dismissedIosHint) {
      $('iosInstallHint').classList.remove('hidden');
    }

    await window.LotusDB.ensureSeeded();
    // Always open on Home Menu on launch
    await showHome();
  }

  document.addEventListener('DOMContentLoaded', () => {
    boot().catch((err) => {
      console.error('LoTusX Studio boot failed:', err);
      toast('Failed to initialize local storage: ' + (err && err.message ? err.message : String(err)), 'err');
    });
  });
})();
