(() => {
  const PENDING_KEY = 'latex_pending_task_v1';
  const STARTUP_KEY = 'latex_startup_mode_v1'; // 'smart' | 'home' | 'last'
  const LAST_KEY = 'latex_last_opened_v1';
  const SESSION_KEY = 'latex_session_active_v1';

  const getPending = () => {
    try { return JSON.parse(localStorage.getItem(PENDING_KEY) || 'null'); } catch { return null; }
  };
  const setPending = (obj) => {
    if (!obj) localStorage.removeItem(PENDING_KEY);
    else localStorage.setItem(PENDING_KEY, JSON.stringify(obj));
    syncPendingUi();
  };
  const getStartupMode = () => localStorage.getItem(STARTUP_KEY) || 'smart';
  const setStartupMode = (m) => localStorage.setItem(STARTUP_KEY, m);
  const getLastOpened = () => {
    try { return JSON.parse(localStorage.getItem(LAST_KEY) || 'null'); } catch { return null; }
  };
  const setLastOpened = (project, file) => {
    if (project) localStorage.setItem(LAST_KEY, JSON.stringify({ project, file: file || null, ts: Date.now() }));
  };

  const style = document.createElement('style');
  style.textContent = `
    /* Pending Task Pin Button in Editor Bar */
    .ed-btn.pending-btn {
      border-color: var(--border);
      background: transparent;
      color: var(--muted);
      padding: 0 8px;
    }
    .ed-btn.pending-btn.active {
      background: rgba(251, 191, 36, 0.16);
      border-color: rgba(251, 191, 36, 0.52);
      color: #fde68a;
    }
    [data-theme="light"] .ed-btn.pending-btn.active {
      background: #fef3c7;
      border-color: #f59e0b;
      color: #92400e;
    }
    .pending-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--faint);
    }
    .ed-btn.pending-btn.active .pending-dot {
      background: #fbbf24;
      box-shadow: 0 0 7px #fbbf24;
    }

    /* Resume Pending Banner on Home Dashboard */
    .home-pending-banner {
      margin: 0 0 16px;
      padding: 11px 14px;
      border-radius: 10px;
      background: linear-gradient(90deg, rgba(251, 191, 36, 0.13), rgba(99, 102, 241, 0.08));
      border: 1px solid rgba(251, 191, 36, 0.36);
      display: none;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .home-pending-banner.show { display: flex; }
    [data-theme="light"] .home-pending-banner {
      background: linear-gradient(90deg, #fffbeb, #eef2ff);
      border-color: #f59e0b;
    }
    .home-pending-text { flex: 1; min-width: 180px; font-size: 12.5px; color: var(--text); }
    .home-pending-text small { display: block; color: var(--muted); font-size: 11.5px; margin-top: 2px; }

    /* Pending Pill Badge on Project Cards/Rows */
    .card-pending-tag {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 10px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 99px;
      background: rgba(251, 191, 36, 0.22);
      border: 1px solid rgba(251, 191, 36, 0.45);
      color: #fde68a;
      margin-left: 6px;
      flex-shrink: 0;
    }
    [data-theme="light"] .card-pending-tag {
      background: #fef3c7;
      color: #92400e;
    }

    /* Upgraded 3-Tab Create Project Modal */
    #createStudioModal { z-index: 70 !important; }
    .cstudio-modal {
      width: 580px !important;
      max-width: 94vw !important;
      max-height: 88dvh;
      padding: 0 !important;
      gap: 0 !important;
      overflow: hidden;
    }
    .cstudio-head {
      padding: 14px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .cstudio-tabs {
      display: flex;
      gap: 5px;
      padding: 8px 16px;
      border-bottom: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.015);
      overflow-x: auto;
    }
    .cstudio-tab {
      height: 30px;
      padding: 0 12px;
      border-radius: 7px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--muted);
      font-size: 12.5px;
    }
    .cstudio-tab.active {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--text);
    }
    .cstudio-body {
      flex: 1;
      overflow-y: auto;
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .cstudio-pane { display: none; flex-direction: column; gap: 12px; }
    .cstudio-pane.active { display: flex; }

    .tpl-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
      gap: 9px;
    }
    .tpl-card {
      padding: 11px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--bg);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 4px;
      transition: border-color 0.14s, background 0.14s;
    }
    .tpl-card:hover { border-color: var(--border-strong); background: var(--panel-2); }
    .tpl-card.active {
      border-color: var(--accent);
      background: var(--accent-soft);
      box-shadow: 0 0 0 1px var(--accent);
    }
    .tpl-card b { font-size: 12.5px; color: var(--text); }
    .tpl-card span { font-size: 11px; color: var(--muted); line-height: 1.35; }

    .dropzone {
      border: 2px dashed var(--border-strong);
      border-radius: 12px;
      padding: 26px 18px;
      text-align: center;
      cursor: pointer;
      background: var(--bg);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      transition: border-color 0.15s, background 0.15s;
    }
    .dropzone:hover, .dropzone.dragover {
      border-color: var(--accent);
      background: var(--accent-soft);
    }
    .dropzone b { font-size: 13.5px; color: var(--text); }
    .dropzone span { font-size: 12px; color: var(--muted); max-width: 380px; line-height: 1.45; }
    .dropzone-picked {
      font-size: 12px;
      font-family: monospace;
      color: var(--success);
      padding: 4px 10px;
      border-radius: 99px;
      background: rgba(52, 211, 153, 0.12);
      border: 1px solid rgba(52, 211, 153, 0.3);
      display: none;
    }
    .dropzone-picked.show { display: inline-block; }

    .cstudio-foot {
      padding: 12px 18px;
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .cstudio-msg { font-size: 12px; color: var(--muted); }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. PENDING TASK CONTROLS + GENERAL SETTINGS STARTUP OPTION
  // =========================================================================
  const edSaveBtn = document.getElementById('edSaveBtn');
  const pendingBtn = document.createElement('button');
  pendingBtn.id = 'edPendingBtn';
  pendingBtn.className = 'ed-btn pending-btn';
  pendingBtn.title = 'Pin as pending task (auto-resumes this project when reopening the app)';
  pendingBtn.innerHTML = '<span class="pending-dot"></span><span>Pending</span>';
  if (edSaveBtn && edSaveBtn.parentNode) {
    edSaveBtn.parentNode.insertBefore(pendingBtn, edSaveBtn.nextSibling);
  }

  // Add Startup Behavior setting to General Settings -> Workflow
  const wfPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="workflow"]');
  if (wfPane) {
    const row = document.createElement('div');
    row.className = 'gset-item';
    row.innerHTML = `
      <div class="gset-label"><b>Startup Screen</b><span>Choose what opens when launching LoTusX Studio newly</span></div>
      <div class="gset-ctrl">
        <select id="setStartupMode">
          <option value="smart">Home Menu on fresh open (Default)</option>
          <option value="home">Always open Home Menu</option>
          <option value="last">Always resume last project</option>
        </select>
      </div>
    `;
    wfPane.insertBefore(row, wfPane.firstChild);
    const sel = document.getElementById('setStartupMode');
    sel.value = getStartupMode();
    sel.addEventListener('change', (e) => setStartupMode(e.target.value));
  }

  // Pending banner inside Home Dashboard
  const homeBody = document.getElementById('homeBody');
  const pendingBanner = document.createElement('div');
  pendingBanner.id = 'homePendingBanner';
  pendingBanner.className = 'home-pending-banner';
  pendingBanner.innerHTML = `
    <div id="homePendingText" class="home-pending-text"></div>
    <button id="homeClearPendingBtn" class="ghost-btn" style="height:28px;">Mark Done</button>
    <button id="homeResumePendingBtn" class="primary" style="height:28px;">Resume Task</button>
  `;
  if (homeBody && homeBody.parentNode) {
    homeBody.parentNode.insertBefore(pendingBanner, homeBody);
    pendingBanner.style.margin = '14px 22px 0';
  }

  function syncPendingUi() {
    const p = getPending();
    const isThisPending = Boolean(p && currentProject && p.project === currentProject);
    pendingBtn.classList.toggle('active', isThisPending);
    pendingBtn.querySelector('span:last-child').textContent = isThisPending ? 'Pending' : 'Pin Task';

    if (p && p.project) {
      pendingBanner.classList.add('show');
      const reasonText = p.manual
        ? 'Pinned as an active pending task'
        : (p.reason === 'error' ? 'Unresolved compile error' : 'Unfinished draft');
      document.getElementById('homePendingText').innerHTML =
        `<b>Pending Task: ${p.project}</b>${p.file ? ' <span style="opacity:.75">(' + p.file + ')</span>' : ''}<small>${reasonText} — app will auto-resume here on next launch.</small>`;
    } else {
      pendingBanner.classList.remove('show');
    }
  }

  pendingBtn.onclick = () => {
    if (!currentProject) return;
    const p = getPending();
    if (p && p.project === currentProject) {
      setPending(null);
      setStatus('Task marked done (opens Home next)', 'ok');
    } else {
      setPending({
        project: currentProject,
        file: currentFile,
        manual: true,
        reason: 'pinned',
        updatedAt: Date.now()
      });
      setStatus('Pinned as pending task', 'ok');
    }
  };

  document.getElementById('homeClearPendingBtn').onclick = () => {
    setPending(null);
    decorateHomeCards();
  };
  document.getElementById('homeResumePendingBtn').onclick = async () => {
    const p = getPending();
    if (!p || !p.project) return;
    await openSpecificProjectAndFile(p.project, p.file);
  };

  // Track edits, saves, compiles, and project switches for automatic pending detection
  cm.on('change', (_, chg) => {
    if (chg.origin === 'setValue' || !currentProject) return;
    const p = getPending();
    if (!p || !p.manual || p.project === currentProject) {
      setPending({
        project: currentProject,
        file: currentFile,
        manual: Boolean(p && p.manual && p.project === currentProject),
        reason: 'unsaved',
        updatedAt: Date.now()
      });
    }
  });

  // Watch status pill for compile results & saves
  const statusPill = document.getElementById('statusPill');
  if (statusPill) {
    new MutationObserver(() => {
      if (!currentProject) return;
      const cls = statusPill.className;
      const p = getPending();
      if (cls.includes('err')) {
        setPending({
          project: currentProject,
          file: currentFile,
          manual: Boolean(p && p.manual && p.project === currentProject),
          reason: 'error',
          updatedAt: Date.now()
        });
      } else if (cls.includes('ok') && !isDirty && p && p.project === currentProject && !p.manual) {
        // Clean save/compile clears auto-pending unless explicitly pinned
        setPending(null);
      }
    }).observe(statusPill, { attributes: true, attributeFilter: ['class'] });
  }

  // Track last opened project/file
  if (window.LSBus) {
    window.LSBus.on('file-opened', () => {
      if (currentProject) {
        const homeOpen = document.getElementById('homeOverlay')?.classList.contains('open');
        if (!homeOpen) {
          setLastOpened(currentProject, currentFile);
        }
        const p = getPending();
        if (p && p.project === currentProject && currentFile && !isBinary(currentFile)) {
          p.file = currentFile;
          setPending(p);
        }
        syncPendingUi();
      }
    }, 20);
  }

  document.getElementById('projectSelect').addEventListener('change', () => {
    setTimeout(() => {
      if (currentProject) setLastOpened(currentProject, currentFile);
      syncPendingUi();
    }, 150);
  });

  // Returning to Home via logo clears non-pinned auto-pending if everything is saved
  const brandWrap = document.querySelector('.brand-wrap');
  if (brandWrap) {
    brandWrap.addEventListener('click', () => {
      setTimeout(() => {
        const homeEl = document.getElementById('homeOverlay');
        const p = getPending();
        if (homeEl?.classList.contains('open') && !isDirty && p && !p.manual && p.reason === 'unsaved') {
          setPending(null);
        }
        syncPendingUi();
        decorateHomeCards();
      }, 180);
    }, true);
  }

  // Decorate Home Dashboard cards with Pending badge + Duplicate button
  function decorateHomeCards() {
    const p = getPending();
    if (!homeBody) return;
    homeBody.querySelectorAll('.proj-card, .proj-row').forEach(el => {
      const nameEl = el.querySelector('.proj-name');
      if (!nameEl) return;
      const projName = nameEl.textContent.trim();

      // Pending tag
      const oldTag = el.querySelector('.card-pending-tag');
      if (oldTag) oldTag.remove();
      if (p && p.project === projName) {
        const tag = document.createElement('span');
        tag.className = 'card-pending-tag';
        tag.textContent = 'Pending';
        nameEl.parentNode.insertBefore(tag, nameEl.nextSibling);
      }

      // Duplicate button inside .proj-actions
      const actions = el.querySelector('.proj-actions');
      if (actions && !actions.querySelector('.dup-proj-btn')) {
        const dup = document.createElement('button');
        dup.className = 'dup-proj-btn';
        dup.title = 'Duplicate project';
        dup.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
        dup.onclick = async (e) => {
          e.stopPropagation();
          const newName = (await window.lsPrompt(`Duplicate "${projName}" as:`, `${projName}_Copy`));
          if (!newName || !newName.trim()) return;
          const res = await fetch(`/api/projects/${encodeURIComponent(projName)}/duplicate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ newName: newName.trim() })
          });
          const data = await res.json();
          if (!res.ok || data.error) return (await window.lsAlert(data.error || 'Duplicate failed'));
          await loadProjects(currentProject);
          if (typeof window.renderHomeDashboard === 'function') await window.renderHomeDashboard();
          setStatus(`Duplicated as ${data.name}`, 'ok');
        };
        actions.insertBefore(dup, actions.firstChild);
      }
    });
  }

  if (homeBody) {
    new MutationObserver(() => decorateHomeCards()).observe(homeBody, { childList: true });
  }

  // Helper to close Home & open a specific project + file
  async function openSpecificProjectAndFile(projectName, fileName) {
    const homeEl = document.getElementById('homeOverlay');
    if (homeEl) homeEl.classList.remove('open');
    await loadProjects(projectName);
    if (fileName && fileName !== currentFile) {
      try { await openFile(fileName); } catch {}
    }
    const mainSel = document.getElementById('mainFileSelect');
    if (fileName && mainSel && [...mainSel.options].some(o => o.value === fileName)) {
      mainSel.value = fileName;
    }
    window.recordProjectOpened?.(projectName, fileName || currentFile, true);
    setLastOpened(currentProject, currentFile);
    syncPendingUi();
    cm.refresh();
  }

  // =========================================================================
  // 2. UPGRADED 3-TAB CREATE PROJECT MODAL (Templates | Prism .zip | Files)
  // =========================================================================
  const homeNewProjBtn = document.getElementById('homeNewProjBtn');
  if (homeNewProjBtn && homeNewProjBtn.parentNode) {
    const homeImportZipBtn = document.createElement('button');
    homeImportZipBtn.id = 'homeImportZipProjBtn';
    homeImportZipBtn.className = 'ghost-btn';
    homeImportZipBtn.style.height = '32px';
    homeImportZipBtn.title = 'Import a Prism or Overleaf .zip as a new project';
    homeImportZipBtn.innerHTML =
      '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/></svg>' +
      '<span>Import .zip</span>';
    homeImportZipBtn.onclick = () => openCreateStudio('zip');
    homeNewProjBtn.parentNode.insertBefore(homeImportZipBtn, homeNewProjBtn);
  }

  const createModal = document.createElement('div');
  createModal.id = 'createStudioModal';
  createModal.className = 'modal-bg';
  createModal.innerHTML = `
    <div class="modal cstudio-modal">
      <div class="cstudio-head">
        <h3>Create Project</h3>
        <button id="cstudioCloseBtn" class="icon-btn" title="Close">&#10005;</button>
      </div>
      <div class="cstudio-tabs">
        <button class="cstudio-tab active" data-tab="template">Templates</button>
        <button class="cstudio-tab" data-tab="zip">Import .zip (Prism / Overleaf)</button>
        <button class="cstudio-tab" data-tab="files">Upload Files (.tex / Images)</button>
      </div>
      <div class="cstudio-body">
        <div class="cstudio-pane active" data-tab="template">
          <input id="csTplName" placeholder="Project name (e.g. Algebra_Slides)" />
          <div id="csTplGrid" class="tpl-grid">
            <div class="tpl-card active" data-tpl="beamer">
              <b>Beamer 16:9</b>
              <span>Widescreen presentation with TikZ, math &amp; theorem blocks</span>
            </div>
            <div class="tpl-card" data-tpl="math_paper">
              <b>Math Paper / Thesis</b>
              <span>Article with amsthm environments, tikz-cd &amp; references.bib</span>
            </div>
            <div class="tpl-card" data-tpl="worksheet">
              <b>Problem Set / Exam</b>
              <span>Numbered problems with header, name &amp; score line</span>
            </div>
            <div class="tpl-card" data-tpl="report">
              <b>Formal Report</b>
              <span>Multi-chapter report with title page &amp; table of contents</span>
            </div>
            <div class="tpl-card" data-tpl="blank">
              <b>Blank Document</b>
              <span>Minimal clean LaTeX starter</span>
            </div>
          </div>
        </div>

        <div class="cstudio-pane" data-tab="zip">
          <input id="csZipName" placeholder="Project name (auto-filled from .zip filename)" />
          <div id="csZipDrop" class="dropzone">
            <svg class="ic" style="width:26px;height:26px;color:var(--accent-hover);" viewBox="0 0 24 24"><path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/></svg>
            <b>Tap to pick a Prism or Overleaf .zip archive</b>
            <span>Unpacks all .tex, .bib, .sty, images, and subfolders into a fresh project and automatically detects the main .tex file.</span>
            <span id="csZipPicked" class="dropzone-picked"></span>
            <input id="csZipInput" type="file" accept=".zip,application/zip" hidden />
          </div>
        </div>

        <div class="cstudio-pane" data-tab="files">
          <input id="csFilesName" placeholder="Project name (auto-filled from first file)" />
          <div id="csFilesDrop" class="dropzone">
            <svg class="ic" style="width:26px;height:26px;color:var(--accent-hover);" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <b>Tap to pick .tex, .bib, or image files</b>
            <span>Select one or multiple files from your tablet storage to create a new project right away.</span>
            <span id="csFilesPicked" class="dropzone-picked"></span>
            <input id="csFilesInput" type="file" multiple hidden />
          </div>
        </div>
      </div>
      <div class="cstudio-foot">
        <span id="csStatusMsg" class="cstudio-msg"></span>
        <div style="display:flex;gap:8px;">
          <button id="csCancelBtn" class="ghost-btn">Cancel</button>
          <button id="csSubmitBtn" class="primary">Create Project</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(createModal);

  let csTab = 'template';
  let csTpl = 'beamer';
  let pickedZipFile = null;
  let pickedMultiFiles = [];

  function setCreateTab(tab) {
    csTab = tab;
    createModal.querySelectorAll('.cstudio-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    createModal.querySelectorAll('.cstudio-pane').forEach(p => p.classList.toggle('active', p.dataset.tab === tab));
    document.getElementById('csSubmitBtn').textContent =
      tab === 'zip' ? 'Import & Open' : (tab === 'files' ? 'Upload & Open' : 'Create Project');
    document.getElementById('csStatusMsg').textContent = '';
  }

  function openCreateStudio(initialTab = 'template') {
    document.getElementById('csTplName').value = '';
    document.getElementById('csZipName').value = '';
    document.getElementById('csFilesName').value = '';
    pickedZipFile = null;
    pickedMultiFiles = [];
    document.getElementById('csZipPicked').classList.remove('show');
    document.getElementById('csFilesPicked').classList.remove('show');
    document.getElementById('csZipInput').value = '';
    document.getElementById('csFilesInput').value = '';
    setCreateTab(initialTab);
    createModal.classList.add('open');
    if (initialTab === 'template') document.getElementById('csTplName').focus();
  }

  createModal.querySelectorAll('.cstudio-tab').forEach(t => {
    t.onclick = () => setCreateTab(t.dataset.tab);
  });
  createModal.querySelectorAll('.tpl-card').forEach(c => {
    c.onclick = () => {
      csTpl = c.dataset.tpl;
      createModal.querySelectorAll('.tpl-card').forEach(x => x.classList.toggle('active', x === c));
    };
  });

  // Zip dropzone & picker
  const zipDrop = document.getElementById('csZipDrop');
  const zipIn = document.getElementById('csZipInput');
  function handleZipPicked(file) {
    if (!file) return;
    pickedZipFile = file;
    const badge = document.getElementById('csZipPicked');
    badge.textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    badge.classList.add('show');
    const nameIn = document.getElementById('csZipName');
    if (!nameIn.value.trim()) nameIn.value = file.name.replace(/\.zip$/i, '');
  }
  zipDrop.onclick = () => zipIn.click();
  zipIn.onchange = (e) => handleZipPicked(e.target.files[0]);
  zipDrop.addEventListener('dragover', (e) => { e.preventDefault(); zipDrop.classList.add('dragover'); });
  zipDrop.addEventListener('dragleave', () => zipDrop.classList.remove('dragover'));
  zipDrop.addEventListener('drop', (e) => {
    e.preventDefault();
    zipDrop.classList.remove('dragover');
    if (e.dataTransfer.files[0]) handleZipPicked(e.dataTransfer.files[0]);
  });

  // Multi-file dropzone & picker
  const filesDrop = document.getElementById('csFilesDrop');
  const filesIn = document.getElementById('csFilesInput');
  function handleFilesPicked(fileList) {
    pickedMultiFiles = [...fileList];
    if (!pickedMultiFiles.length) return;
    const badge = document.getElementById('csFilesPicked');
    badge.textContent = `${pickedMultiFiles.length} file${pickedMultiFiles.length === 1 ? '' : 's'} selected (${pickedMultiFiles[0].name}${pickedMultiFiles.length > 1 ? ', ...' : ''})`;
    badge.classList.add('show');
    const nameIn = document.getElementById('csFilesName');
    if (!nameIn.value.trim()) nameIn.value = pickedMultiFiles[0].name.replace(/\.[^.]+$/, '');
  }
  filesDrop.onclick = () => filesIn.click();
  filesIn.onchange = (e) => handleFilesPicked(e.target.files);
  filesDrop.addEventListener('dragover', (e) => { e.preventDefault(); filesDrop.classList.add('dragover'); });
  filesDrop.addEventListener('dragleave', () => filesDrop.classList.remove('dragover'));
  filesDrop.addEventListener('drop', (e) => {
    e.preventDefault();
    filesDrop.classList.remove('dragover');
    if (e.dataTransfer.files.length) handleFilesPicked(e.dataTransfer.files);
  });

  document.getElementById('cstudioCloseBtn').onclick = () => createModal.classList.remove('open');
  document.getElementById('csCancelBtn').onclick = () => createModal.classList.remove('open');
  createModal.addEventListener('click', (e) => { if (e.target === createModal) createModal.classList.remove('open'); });

  document.getElementById('csSubmitBtn').onclick = async () => {
    const btn = document.getElementById('csSubmitBtn');
    const msg = document.getElementById('csStatusMsg');
    btn.disabled = true;
    msg.style.color = 'var(--muted)';
    try {
      let data = null;
      if (csTab === 'template') {
        const name = document.getElementById('csTplName').value.trim();
        if (!name) { msg.textContent = 'Enter a project name first.'; msg.style.color = 'var(--warn)'; return; }
        msg.textContent = 'Creating project...';
        const res = await fetch('/api/projects/create-rich', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, template: csTpl })
        });
        data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || 'Creation failed');
      } else if (csTab === 'zip') {
        if (!pickedZipFile) { msg.textContent = 'Select a .zip file first.'; msg.style.color = 'var(--warn)'; return; }
        msg.textContent = 'Extracting archive...';
        const fd = new FormData();
        fd.append('zip', pickedZipFile);
        fd.append('name', document.getElementById('csZipName').value.trim());
        const res = await fetch('/api/projects/create-from-zip', { method: 'POST', body: fd });
        data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || 'Import failed');
      } else {
        if (!pickedMultiFiles.length) { msg.textContent = 'Select at least one file.'; msg.style.color = 'var(--warn)'; return; }
        msg.textContent = 'Uploading files...';
        const fd = new FormData();
        fd.append('name', document.getElementById('csFilesName').value.trim());
        pickedMultiFiles.forEach(f => fd.append('files', f));
        const res = await fetch('/api/projects/create-from-files', { method: 'POST', body: fd });
        data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || 'Upload failed');
      }

      createModal.classList.remove('open');
      await openSpecificProjectAndFile(data.name, data.mainFile);
      setStatus(
        csTab === 'zip' ? `Imported ${data.name} (${data.count} files)` : `Opened ${data.name}`,
        'ok'
      );
    } catch (err) {
      msg.textContent = err.message;
      msg.style.color = 'var(--danger)';
    } finally {
      btn.disabled = false;
    }
  };

  // Redirect existing "+ New" buttons (top bar & Home) to the new 3-tab Create Studio
  ['newProjectBtn', 'homeNewProjBtn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        const homeOpen = document.getElementById('homeOverlay')?.classList.contains('open');
        if (!homeOpen && typeof isDirty !== 'undefined' && isDirty && typeof window.confirmUnsavedChanges === 'function') {
          const ok = await window.confirmUnsavedChanges('creating a new project');
          if (!ok) return;
        }
        openCreateStudio('template');
      }, true);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && createModal.classList.contains('open')) {
      createModal.classList.remove('open');
    }
  });

  // =========================================================================
  // 3. SMART STARTUP ROUTING (Home First on Fresh Launch, Else Resume Pending)
  // =========================================================================
  const _urlParams = new URLSearchParams(window.location.search);
  const urlFresh = _urlParams.get('fresh') === '1';
  if (urlFresh) {
    try {
      _urlParams.delete('fresh');
      const cleanQs = _urlParams.toString();
      window.history.replaceState(null, '', window.location.pathname + (cleanQs ? '?' + cleanQs : '') + window.location.hash);
    } catch {}
  }

  const isFreshLaunch = urlFresh || !sessionStorage.getItem(SESSION_KEY);
  sessionStorage.setItem(SESSION_KEY, '1');

  async function waitForProjectSelect(maxMs = 4000) {
    const sel = document.getElementById('projectSelect');
    const start = Date.now();
    while (Date.now() - start < maxMs) {
      if (sel && sel.options.length > 0) return [...sel.options].map(o => o.value);
      await new Promise(r => setTimeout(r, 60));
    }
    return [];
  }

  async function runStartup() {
    const mode = getStartupMode();
    const pending = getPending();
    const last = getLastOpened();

    // Fresh app open ALWAYS lands on the Home Menu (unless user explicitly chose "Always resume last project").
    // If the app was NOT fully closed (same live session), stay in ongoing work.
    const shouldShowHome =
      mode === 'home' ||
      (mode === 'smart' && isFreshLaunch);

    if (shouldShowHome) {
      const homeEl = document.getElementById('homeOverlay');
      if (homeEl) homeEl.classList.add('open');
      if (typeof window.renderHomeDashboard === 'function') {
        window.renderHomeDashboard().then(() => { syncPendingUi(); decorateHomeCards(); }).catch(() => {});
      } else if (brandWrap) {
        brandWrap.click();
      }
      syncPendingUi();
      return;
    }

    // Ongoing session (not fully closed) or user chose 'last': resume active project seamlessly
    const target = (pending && pending.project) ? pending : last;
    if (target && target.project) {
      const available = await waitForProjectSelect();
      if (available.includes(target.project)) {
        await openSpecificProjectAndFile(target.project, target.file);
        return;
      } else if (pending && pending.project === target.project) {
        setPending(null);
      }
    }
    syncPendingUi();
  }

  runStartup();
})();
