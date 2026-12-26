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

  const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtBytes = (b) => {
    const n = Number(b) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  };
  const safeFetchJson = async (url, opts) => {
    if (typeof window.lsFetchJson === 'function') return window.lsFetchJson(url, opts);
    const res = await fetch(url, opts);
    const raw = await res.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch {
      const stripped = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
      return { res, ok: false, data: { ok: false, error: stripped || `Server returned HTTP ${res.status}` } };
    }
    return { res, ok: res.ok && !data.error, data };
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

    /* Upgraded Create & Smart Import Modal */
    #createStudioModal { z-index: 70 !important; }
    .cstudio-modal {
      width: 620px !important;
      max-width: 95vw !important;
      max-height: 90dvh;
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
      border-radius: 13px;
      padding: 22px 18px;
      text-align: center;
      cursor: pointer;
      background: var(--bg);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 7px;
      transition: border-color 0.15s, background 0.15s, transform 0.15s;
    }
    .dropzone.compact { padding: 12px 14px; flex-direction: row; text-align: left; justify-content: space-between; }
    .dropzone:hover, .dropzone.dragover {
      border-color: var(--accent);
      background: var(--accent-soft);
    }
    .dropzone b { font-size: 13.2px; color: var(--text); }
    .dropzone span { font-size: 11.8px; color: var(--muted); max-width: 430px; line-height: 1.45; }
    .dropzone-picked {
      font-size: 11.5px;
      font-family: monospace;
      color: var(--success);
      padding: 3px 10px;
      border-radius: 99px;
      background: rgba(52, 211, 153, 0.12);
      border: 1px solid rgba(52, 211, 153, 0.3);
      display: none;
    }
    .dropzone-picked.show { display: inline-block; }

    /* Smart ZIP Scanner Preview */
    .zscan-box {
      display: none;
      flex-direction: column;
      gap: 10px;
      padding: 12px 13px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--bg);
    }
    .zscan-box.show { display: flex; }
    .zscan-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .zscan-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 9px;
      border-radius: 99px;
      font-size: 11px;
      font-weight: 650;
      background: var(--accent-soft);
      border: 1px solid rgba(99, 102, 241, 0.35);
      color: var(--text);
    }
    .zscan-badge.backup {
      background: rgba(16, 185, 129, 0.14);
      border-color: rgba(16, 185, 129, 0.38);
      color: #6ee7b7;
    }
    [data-theme="light"] .zscan-badge.backup {
      background: #d1fae5;
      color: #065f46;
    }
    .zscan-toolbar {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .zscan-list {
      display: flex;
      flex-direction: column;
      gap: 5px;
      max-height: 215px;
      overflow-y: auto;
      padding-right: 2px;
    }
    .zscan-item {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 8px 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--panel);
      cursor: pointer;
      transition: border-color 0.13s, background 0.13s;
    }
    .zscan-item:hover { border-color: var(--border-strong); background: var(--panel-2); }
    .zscan-item.selected { border-color: rgba(99, 102, 241, 0.45); background: var(--accent-soft); }
    .zscan-item-meta {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .zscan-item-meta b {
      font-size: 12.5px;
      color: var(--text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .zscan-item-meta span {
      font-size: 11px;
      color: var(--muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .zscan-pill {
      font-size: 10px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 99px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--muted);
      flex-shrink: 0;
    }
    .zscan-pill.warn {
      background: rgba(251, 191, 36, 0.16);
      border-color: rgba(251, 191, 36, 0.42);
      color: #fde68a;
    }
    [data-theme="light"] .zscan-pill.warn { background: #fef3c7; color: #92400e; }
    .zscan-extras {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      padding-top: 6px;
      border-top: 1px solid var(--border);
      font-size: 11.8px;
      color: var(--text);
    }
    .zscan-extras label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
    }
    .zscan-opts {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      padding-top: 6px;
      border-top: 1px solid var(--border);
      font-size: 11.5px;
      color: var(--muted);
    }
    .zscan-dest-toggle {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .zscan-dest-btn {
      flex: 1;
      min-width: 170px;
      padding: 8px 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--panel);
      color: var(--muted);
      font-size: 11.8px;
      text-align: left;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 2px;
      height: auto;
    }
    .zscan-dest-btn b { color: var(--text); font-size: 12px; }
    .zscan-dest-btn.active {
      border-color: var(--accent);
      background: var(--accent-soft);
      color: var(--text);
    }

    .cstudio-foot {
      padding: 12px 18px;
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .cstudio-msg { font-size: 12px; color: var(--muted); flex: 1; min-width: 0; }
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
        `<b>Pending Task: ${esc(p.project)}</b>${p.file ? ' <span style="opacity:.75">(' + esc(p.file) + ')</span>' : ''}<small>${esc(reasonText)} — app will auto-resume here on next launch.</small>`;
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
          const { ok, data } = await safeFetchJson(`/api/projects/${encodeURIComponent(projName)}/duplicate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ newName: newName.trim() })
          });
          if (!ok) return (await window.lsAlert(data.error || 'Duplicate failed'));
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
  // 2. UPGRADED CREATE & SMART IMPORT MODAL (Templates | Smart .zip/Backup | Files)
  // =========================================================================
  const homeNewProjBtn = document.getElementById('homeNewProjBtn');
  if (homeNewProjBtn && homeNewProjBtn.parentNode) {
    const homeImportZipBtn = document.createElement('button');
    homeImportZipBtn.id = 'homeImportZipProjBtn';
    homeImportZipBtn.className = 'ghost-btn';
    homeImportZipBtn.style.height = '32px';
    homeImportZipBtn.title = 'Import any .zip — single project, multi-project archive, or full Backup';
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
        <h3 id="cstudioModalTitle">Create or Import Project</h3>
        <button id="cstudioCloseBtn" class="icon-btn" title="Close">&#10005;</button>
      </div>
      <div class="cstudio-tabs">
        <button class="cstudio-tab active" data-tab="template">Templates</button>
        <button class="cstudio-tab" data-tab="zip">Import .zip / Backup</button>
        <button class="cstudio-tab" data-tab="files">Upload Files</button>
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
          <div id="csZipDrop" class="dropzone">
            <svg class="ic" style="width:26px;height:26px;color:var(--accent-hover);flex-shrink:0;" viewBox="0 0 24 24"><path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/></svg>
            <div style="display:flex;flex-direction:column;gap:4px;align-items:center;">
              <b id="csZipDropTitle">Tap or drop ANY .zip file here</b>
              <span id="csZipDropSub">Works with Overleaf/Prism exports, multi-project folders, and full LoTusX Studio Backups. Automatically scans contents so you can import all or pick specific projects!</span>
            </div>
            <span id="csZipPicked" class="dropzone-picked"></span>
            <input id="csZipInput" type="file" accept=".zip,application/zip,application/x-zip-compressed" hidden />
          </div>

          <div id="csZipScanBox" class="zscan-box">
            <div class="zscan-head">
              <span id="csZipKindBadge" class="zscan-badge">Archive</span>
              <span id="csZipMetaTxt" style="font-size:11.5px;color:var(--muted);"></span>
            </div>

            <div id="csZipSingleDest" class="zscan-dest-toggle" style="display:none;">
              <button type="button" id="csZipDestNew" class="zscan-dest-btn active">
                <b>Create New Project</b>
                <span>Keeps your current project untouched</span>
              </button>
              <button type="button" id="csZipDestMerge" class="zscan-dest-btn">
                <b>Merge into Current Project</b>
                <span id="csZipDestMergeSub">Adds files into active project (auto safety backup)</span>
              </button>
            </div>

            <div id="csZipSingleNameWrap" style="display:none;flex-direction:column;gap:4px;">
              <label style="font-size:11.5px;color:var(--muted);">Project Name</label>
              <input id="csZipName" placeholder="Project name (auto-filled from archive)" />
            </div>

            <div id="csZipMultiControls" style="display:none;flex-direction:column;gap:8px;">
              <div class="zscan-toolbar">
                <input id="csZipFilterIn" placeholder="Filter projects in archive..." style="flex:1;min-width:140px;height:28px;font-size:12px;" />
                <button type="button" id="csZipSelAllBtn" class="ghost-btn" style="height:26px;font-size:11px;padding:0 9px;">Select All</button>
                <button type="button" id="csZipSelNoneBtn" class="ghost-btn" style="height:26px;font-size:11px;padding:0 9px;">None</button>
              </div>
              <div id="csZipProjList" class="zscan-list"></div>
            </div>

            <div id="csZipExtras" class="zscan-extras" style="display:none;"></div>

            <div id="csZipCollisionRow" class="zscan-opts">
              <span>If a project with the same name already exists:</span>
              <select id="csZipCollisionSel" style="height:27px;font-size:11.5px;">
                <option value="rename">Keep both (Rename safely — Recommended)</option>
                <option value="skip">Skip existing projects</option>
                <option value="overwrite">Replace existing (saves safety snapshot)</option>
              </select>
            </div>
          </div>
        </div>

        <div class="cstudio-pane" data-tab="files">
          <input id="csFilesName" placeholder="Project name (auto-filled from first file)" />
          <div id="csFilesDrop" class="dropzone">
            <svg class="ic" style="width:26px;height:26px;color:var(--accent-hover);" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <b>Tap to pick .tex, .bib, .sty, or image files</b>
            <span>Select one or multiple files to create a new project right away. (Picking a .zip file automatically switches to Smart .zip Import!)</span>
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
  let pickedMultiFiles = [];

  // Smart ZIP scan state
  let activeZipScan = null; // server scan payload
  let zipSelectedIds = new Set();
  let zipIntoProject = ''; // optional active project when triggered from sidebar Import .zip
  let zipDestMode = 'new'; // 'new' | 'merge'
  let zipScanning = false;

  async function cancelActiveZipSession() {
    if (!activeZipScan || !activeZipScan.token) return;
    const tok = activeZipScan.token;
    activeZipScan = null;
    zipSelectedIds.clear();
    try {
      await fetch('/api/import/cancel-zip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tok })
      });
    } catch {}
  }

  function resetZipUi() {
    document.getElementById('csZipPicked').classList.remove('show');
    document.getElementById('csZipPicked').textContent = '';
    document.getElementById('csZipScanBox').classList.remove('show');
    document.getElementById('csZipDrop').classList.remove('compact');
    document.getElementById('csZipDropTitle').textContent = 'Tap or drop ANY .zip file here';
    document.getElementById('csZipDropSub').style.display = '';
    document.getElementById('csZipName').value = '';
    document.getElementById('csZipFilterIn').value = '';
    document.getElementById('csZipInput').value = '';
    zipDestMode = 'new';
  }

  function updateZipSubmitButton() {
    const btn = document.getElementById('csSubmitBtn');
    if (csTab !== 'zip') return;
    if (zipScanning) {
      btn.textContent = 'Scanning...';
      btn.disabled = true;
      return;
    }
    btn.disabled = false;
    if (!activeZipScan) {
      btn.textContent = 'Choose .zip to Import';
      return;
    }
    const total = activeZipScan.projects.length;
    const selCount = zipSelectedIds.size;
    if (total === 1 && activeZipScan.kind === 'single-project') {
      btn.textContent = (zipIntoProject && zipDestMode === 'merge')
        ? `Merge into ${zipIntoProject}`
        : 'Import & Open Project';
      return;
    }
    const extrasSelected = Boolean(
      document.getElementById('csZipIncTpl')?.checked ||
      document.getElementById('csZipIncSnip')?.checked ||
      document.getElementById('csZipIncHist')?.checked
    );
    if (selCount === 0 && !extrasSelected) {
      btn.textContent = 'Select at least 1 item';
      btn.disabled = true;
    } else if (selCount === total && total > 1) {
      btn.textContent = `Import All (${total} Projects)`;
    } else if (selCount > 0) {
      btn.textContent = `Import ${selCount} Selected Project${selCount === 1 ? '' : 's'}`;
    } else {
      btn.textContent = 'Restore Selected Extras';
    }
  }

  function renderZipProjectChecklist() {
    if (!activeZipScan) return;
    const listEl = document.getElementById('csZipProjList');
    const q = (document.getElementById('csZipFilterIn').value || '').trim().toLowerCase();
    const filtered = activeZipScan.projects.filter(p => !q || p.name.toLowerCase().includes(q) || (p.mainTex || '').toLowerCase().includes(q));
    listEl.innerHTML = '';

    if (!filtered.length) {
      listEl.innerHTML = '<div style="padding:14px;text-align:center;font-size:12px;color:var(--muted);">No projects match that filter.</div>';
      updateZipSubmitButton();
      return;
    }

    filtered.forEach(p => {
      const checked = zipSelectedIds.has(p.id);
      const row = document.createElement('label');
      row.className = 'zscan-item' + (checked ? ' selected' : '');
      row.innerHTML = `
        <input type="checkbox" ${checked ? 'checked' : ''} style="accent-color:var(--accent);flex-shrink:0;" />
        <div class="zscan-item-meta">
          <b title="${esc(p.name)}">${esc(p.name)}</b>
          <span>${p.fileCount} file${p.fileCount === 1 ? '' : 's'} · ${fmtBytes(p.totalBytes)}${p.mainTex ? ' · ' + esc(p.mainTex.split('/').pop()) : ''}</span>
        </div>
        ${p.hasHistory ? '<span class="zscan-pill" title="Includes version history snapshots">History</span>' : ''}
        ${p.existsLocally ? '<span class="zscan-pill warn" title="A project with this name already exists">Exists</span>' : ''}
      `;
      row.querySelector('input').onchange = (e) => {
        if (e.target.checked) zipSelectedIds.add(p.id);
        else zipSelectedIds.delete(p.id);
        row.classList.toggle('selected', e.target.checked);
        updateZipSubmitButton();
      };
      listEl.appendChild(row);
    });
    updateZipSubmitButton();
  }

  function renderZipScanResult(scan) {
    const scanBox = document.getElementById('csZipScanBox');
    const drop = document.getElementById('csZipDrop');
    const badge = document.getElementById('csZipKindBadge');
    const metaTxt = document.getElementById('csZipMetaTxt');
    const singleDest = document.getElementById('csZipSingleDest');
    const singleNameWrap = document.getElementById('csZipSingleNameWrap');
    const multiControls = document.getElementById('csZipMultiControls');
    const extrasEl = document.getElementById('csZipExtras');
    const colRow = document.getElementById('csZipCollisionRow');
    const msg = document.getElementById('csStatusMsg');

    drop.classList.add('compact');
    document.getElementById('csZipDropTitle').textContent = 'Change .zip file';
    document.getElementById('csZipDropSub').style.display = 'none';

    const projCount = (scan.projects || []).length;
    const isBackup = scan.kind === 'workspace-backup';
    const isSingle = scan.kind === 'single-project' && projCount === 1;

    badge.className = 'zscan-badge' + (isBackup ? ' backup' : '');
    badge.textContent = isBackup
      ? 'Workspace Backup'
      : (isSingle ? 'Single LaTeX Project' : `Multi-Project Archive (${projCount})`);

    const datePart = scan.manifest && scan.manifest.createdAt
      ? ` · Backed up ${new Date(scan.manifest.createdAt).toLocaleDateString()}`
      : '';
    const junkPart = scan.skippedJunkCount > 0 ? ` · ${scan.skippedJunkCount} build junk skipped` : '';
    metaTxt.textContent = `${fmtBytes(scan.archiveBytes)}${datePart}${junkPart}`;

    zipSelectedIds = new Set((scan.projects || []).map(p => p.id));

    if (isSingle) {
      const p = scan.projects[0];
      document.getElementById('csZipName').value = p.name;
      multiControls.style.display = 'none';
      if (zipIntoProject) {
        singleDest.style.display = 'flex';
        document.getElementById('csZipDestMergeSub').textContent = `Adds ${p.fileCount} file(s) into "${zipIntoProject}" (with auto safety backup)`;
        zipDestMode = 'merge';
        document.getElementById('csZipDestNew').classList.remove('active');
        document.getElementById('csZipDestMerge').classList.add('active');
        singleNameWrap.style.display = 'none';
        colRow.style.display = 'none';
      } else {
        singleDest.style.display = 'none';
        singleNameWrap.style.display = 'flex';
        colRow.style.display = p.existsLocally ? 'flex' : 'none';
      }
      msg.style.color = 'var(--success)';
      msg.textContent = `Ready: ${p.fileCount} files${p.mainTex ? ' · main file: ' + p.mainTex : ''}`;
    } else {
      singleDest.style.display = 'none';
      singleNameWrap.style.display = 'none';
      multiControls.style.display = 'flex';
      document.getElementById('csZipFilterIn').style.display = projCount > 4 ? '' : 'none';
      colRow.style.display = 'flex';
      renderZipProjectChecklist();
      msg.style.color = 'var(--success)';
      msg.textContent = zipIntoProject
        ? `Detected ${projCount} projects (${isBackup ? 'Workspace Backup' : 'Multi-Project ZIP'}) — select which projects to import.`
        : `Found ${projCount} project${projCount === 1 ? '' : 's'} — import all or uncheck any you don't need.`;
    }

    // Extras (for Workspace Backups)
    const ex = scan.extras || {};
    const extraChecks = [];
    if (ex.templatesCount > 0) {
      extraChecks.push(`<label><input id="csZipIncTpl" type="checkbox" checked style="accent-color:var(--accent);" /> Smart Templates (${ex.templatesCount})</label>`);
    }
    if (ex.snippetsCount > 0) {
      extraChecks.push(`<label><input id="csZipIncSnip" type="checkbox" checked style="accent-color:var(--accent);" /> Custom Snippets (${ex.snippetsCount})</label>`);
    }
    if (ex.historyProjectCount > 0) {
      extraChecks.push(`<label><input id="csZipIncHist" type="checkbox" checked style="accent-color:var(--accent);" /> Version History (${ex.historyProjectCount} proj)</label>`);
    }
    if (extraChecks.length) {
      extrasEl.innerHTML = extraChecks.join('');
      extrasEl.style.display = 'flex';
      extrasEl.querySelectorAll('input').forEach(chk => chk.addEventListener('change', updateZipSubmitButton));
    } else {
      extrasEl.innerHTML = '';
      extrasEl.style.display = 'none';
    }

    scanBox.classList.add('show');
    updateZipSubmitButton();
  }

  async function scanPickedZipFile(file) {
    if (!file) return;
    await cancelActiveZipSession();
    const msg = document.getElementById('csStatusMsg');
    const pickedBadge = document.getElementById('csZipPicked');
    pickedBadge.textContent = `${file.name} (${fmtBytes(file.size)})`;
    pickedBadge.classList.add('show');

    zipScanning = true;
    updateZipSubmitButton();
    msg.style.color = 'var(--muted)';
    msg.textContent = 'Scanning archive contents...';

    try {
      const fd = new FormData();
      fd.append('zip', file);
      const { ok, data } = await safeFetchJson('/api/import/scan-zip', { method: 'POST', body: fd });
      if (!ok) throw new Error(data.error || 'Could not inspect this .zip file.');
      activeZipScan = data;
      zipScanning = false;
      renderZipScanResult(data);
    } catch (err) {
      zipScanning = false;
      activeZipScan = null;
      document.getElementById('csZipScanBox').classList.remove('show');
      msg.style.color = 'var(--danger)';
      msg.textContent = err.message || 'Could not read .zip file.';
      updateZipSubmitButton();
    }
  }

  function setCreateTab(tab) {
    csTab = tab;
    createModal.querySelectorAll('.cstudio-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    createModal.querySelectorAll('.cstudio-pane').forEach(p => p.classList.toggle('active', p.dataset.tab === tab));
    const btn = document.getElementById('csSubmitBtn');
    btn.disabled = false;
    if (tab === 'zip') {
      updateZipSubmitButton();
    } else {
      btn.textContent = tab === 'files' ? 'Upload & Open' : 'Create Project';
    }
    document.getElementById('csStatusMsg').textContent = '';
  }

  async function closeCreateStudio() {
    createModal.classList.remove('open');
    await cancelActiveZipSession();
    resetZipUi();
    zipIntoProject = '';
  }

  function openCreateStudio(initialTab = 'template', opts = {}) {
    cancelActiveZipSession();
    resetZipUi();
    zipIntoProject = opts.intoProject || '';
    document.getElementById('cstudioModalTitle').textContent = opts.title || 'Create or Import Project';
    document.getElementById('csTplName').value = '';
    document.getElementById('csFilesName').value = '';
    pickedMultiFiles = [];
    document.getElementById('csFilesPicked').classList.remove('show');
    document.getElementById('csFilesInput').value = '';
    setCreateTab(initialTab);
    createModal.classList.add('open');
    if (window.LSBus) window.LSBus.emit('create-studio-opened', { tab: initialTab });
    if (initialTab === 'template') document.getElementById('csTplName').focus();
    if (opts.file) {
      scanPickedZipFile(opts.file);
    }
  }

  // Expose globally so Sidebar Import .zip and Backup tools can invoke the unified smart importer!
  window.lsOpenSmartZipImport = (file, opts = {}) => {
    openCreateStudio('zip', {
      file: file || null,
      intoProject: opts.intoProject || '',
      title: opts.title || 'Import .zip / Backup Archive'
    });
  };

  createModal.querySelectorAll('.cstudio-tab').forEach(t => {
    t.onclick = () => setCreateTab(t.dataset.tab);
  });
  createModal.querySelectorAll('.tpl-card').forEach(c => {
    c.onclick = () => {
      csTpl = c.dataset.tpl;
      createModal.querySelectorAll('.tpl-card').forEach(x => x.classList.toggle('active', x === c));
    };
  });

  // Single-project destination toggle (New project vs Merge into current project)
  document.getElementById('csZipDestNew').onclick = () => {
    zipDestMode = 'new';
    document.getElementById('csZipDestNew').classList.add('active');
    document.getElementById('csZipDestMerge').classList.remove('active');
    document.getElementById('csZipSingleNameWrap').style.display = 'flex';
    document.getElementById('csZipCollisionRow').style.display = activeZipScan?.projects?.[0]?.existsLocally ? 'flex' : 'none';
    updateZipSubmitButton();
  };
  document.getElementById('csZipDestMerge').onclick = () => {
    zipDestMode = 'merge';
    document.getElementById('csZipDestMerge').classList.add('active');
    document.getElementById('csZipDestNew').classList.remove('active');
    document.getElementById('csZipSingleNameWrap').style.display = 'none';
    document.getElementById('csZipCollisionRow').style.display = 'none';
    updateZipSubmitButton();
  };

  document.getElementById('csZipFilterIn').addEventListener('input', renderZipProjectChecklist);
  document.getElementById('csZipSelAllBtn').onclick = () => {
    if (!activeZipScan) return;
    zipSelectedIds = new Set(activeZipScan.projects.map(p => p.id));
    renderZipProjectChecklist();
  };
  document.getElementById('csZipSelNoneBtn').onclick = () => {
    zipSelectedIds.clear();
    renderZipProjectChecklist();
  };

  // Zip dropzone & picker
  const zipDrop = document.getElementById('csZipDrop');
  const zipIn = document.getElementById('csZipInput');
  zipDrop.onclick = () => { zipIn.value = ''; zipIn.click(); };
  zipIn.onchange = (e) => { if (e.target.files[0]) scanPickedZipFile(e.target.files[0]); };
  zipDrop.addEventListener('dragover', (e) => { e.preventDefault(); zipDrop.classList.add('dragover'); });
  zipDrop.addEventListener('dragleave', () => zipDrop.classList.remove('dragover'));
  zipDrop.addEventListener('drop', (e) => {
    e.preventDefault();
    zipDrop.classList.remove('dragover');
    if (e.dataTransfer.files[0]) scanPickedZipFile(e.dataTransfer.files[0]);
  });

  // Multi-file dropzone & picker (smartly hands off .zip files to Smart .zip Import!)
  const filesDrop = document.getElementById('csFilesDrop');
  const filesIn = document.getElementById('csFilesInput');
  function handleFilesPicked(fileList) {
    const arr = [...fileList];
    if (!arr.length) return;
    if (arr.length === 1 && /\.zip$/i.test(arr[0].name || '')) {
      setCreateTab('zip');
      scanPickedZipFile(arr[0]);
      return;
    }
    pickedMultiFiles = arr;
    const badge = document.getElementById('csFilesPicked');
    badge.textContent = `${pickedMultiFiles.length} file${pickedMultiFiles.length === 1 ? '' : 's'} selected (${pickedMultiFiles[0].name}${pickedMultiFiles.length > 1 ? ', ...' : ''})`;
    badge.classList.add('show');
    const nameIn = document.getElementById('csFilesName');
    if (!nameIn.value.trim()) nameIn.value = pickedMultiFiles[0].name.replace(/\.[^.]+$/, '');
  }
  filesDrop.onclick = () => { filesIn.value = ''; filesIn.click(); };
  filesIn.onchange = (e) => handleFilesPicked(e.target.files);
  filesDrop.addEventListener('dragover', (e) => { e.preventDefault(); filesDrop.classList.add('dragover'); });
  filesDrop.addEventListener('dragleave', () => filesDrop.classList.remove('dragover'));
  filesDrop.addEventListener('drop', (e) => {
    e.preventDefault();
    filesDrop.classList.remove('dragover');
    if (e.dataTransfer.files.length) handleFilesPicked(e.dataTransfer.files);
  });

  document.getElementById('cstudioCloseBtn').onclick = closeCreateStudio;
  document.getElementById('csCancelBtn').onclick = closeCreateStudio;
  createModal.addEventListener('click', (e) => { if (e.target === createModal) closeCreateStudio(); });

  document.getElementById('csSubmitBtn').onclick = async () => {
    const btn = document.getElementById('csSubmitBtn');
    const msg = document.getElementById('csStatusMsg');
    btn.disabled = true;
    msg.style.color = 'var(--muted)';
    try {
      if (csTab === 'template') {
        const name = document.getElementById('csTplName').value.trim();
        if (!name) { msg.textContent = 'Enter a project name first.'; msg.style.color = 'var(--warn)'; return; }
        msg.textContent = 'Creating project...';
        const { ok, data } = await safeFetchJson('/api/projects/create-rich', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, template: csTpl })
        });
        if (!ok) throw new Error(data.error || 'Creation failed');
        createModal.classList.remove('open');
        await openSpecificProjectAndFile(data.name, data.mainFile);
        setStatus(`Opened ${data.name}`, 'ok');
        return;
      }

      if (csTab === 'zip') {
        if (!activeZipScan) {
          zipIn.value = '';
          zipIn.click();
          return;
        }
        const isSingle = activeZipScan.kind === 'single-project' && activeZipScan.projects.length === 1;
        const selectedProjects = isSingle
          ? [{ id: activeZipScan.projects[0].id, targetName: document.getElementById('csZipName').value.trim() || activeZipScan.projects[0].name }]
          : [...zipSelectedIds];

        const includeTemplates = Boolean(document.getElementById('csZipIncTpl')?.checked);
        const includeSnippets = Boolean(document.getElementById('csZipIncSnip')?.checked);
        const includeHistory = Boolean(document.getElementById('csZipIncHist')?.checked);
        if (!selectedProjects.length && !includeTemplates && !includeSnippets && !includeHistory) {
          msg.textContent = 'Select at least one project or backup item to import.';
          msg.style.color = 'var(--warn)';
          return;
        }

        msg.textContent = 'Importing selected items...';
        const payload = {
          token: activeZipScan.token,
          selectedProjects,
          selectAll: false,
          collisionMode: document.getElementById('csZipCollisionSel').value || 'rename',
          intoProject: (isSingle && zipIntoProject && zipDestMode === 'merge') ? zipIntoProject : '',
          includeTemplates,
          includeSnippets,
          includeHistory
        };

        const { ok, data } = await safeFetchJson('/api/import/commit-zip', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!ok) throw new Error(data.error || 'Import failed');

        activeZipScan = null;
        zipSelectedIds.clear();
        const mergedTarget = zipIntoProject && zipDestMode === 'merge' ? zipIntoProject : '';
        zipIntoProject = '';
        createModal.classList.remove('open');
        resetZipUi();

        const imported = Array.isArray(data.imported) ? data.imported : [];
        const skipped = Array.isArray(data.skipped) ? data.skipped : [];
        if (window.LSBus) window.LSBus.emit('workspace-imported', data);

        if (mergedTarget && imported.length === 1) {
          await loadFiles();
          setStatus(`Imported ${data.totalFiles} file(s) into ${mergedTarget}`, 'ok');
        } else if (imported.length === 1 && !data.templatesRestored && !data.snippetsMerged) {
          await openSpecificProjectAndFile(imported[0].name, imported[0].mainTex);
          setStatus(`Imported ${imported[0].name} (${imported[0].fileCount} files)`, 'ok');
        } else {
          await loadProjects(currentProject || (imported[0] && imported[0].name));
          if (typeof window.renderHomeDashboard === 'function') await window.renderHomeDashboard();
          const parts = [];
          if (imported.length) parts.push(`${imported.length} project${imported.length === 1 ? '' : 's'}`);
          if (data.templatesRestored) parts.push(`${data.templatesRestored} template${data.templatesRestored === 1 ? '' : 's'}`);
          if (data.snippetsMerged) parts.push(`${data.snippetsMerged} snippet${data.snippetsMerged === 1 ? '' : 's'}`);
          if (data.historyRestored) parts.push(`history`);
          const skipStr = skipped.length ? ` (${skipped.length} skipped)` : '';
          setStatus(`Imported ${parts.join(', ') || 'archive'}${skipStr}`, 'ok');
        }
        return;
      }

      // Upload individual files tab
      if (!pickedMultiFiles.length) { msg.textContent = 'Select at least one file.'; msg.style.color = 'var(--warn)'; return; }
      msg.textContent = 'Uploading files...';
      const fd = new FormData();
      fd.append('name', document.getElementById('csFilesName').value.trim());
      pickedMultiFiles.forEach(f => fd.append('files', f));
      const { ok, data } = await safeFetchJson('/api/projects/create-from-files', { method: 'POST', body: fd });
      if (!ok) throw new Error(data.error || 'Upload failed');

      createModal.classList.remove('open');
      await openSpecificProjectAndFile(data.name, data.mainFile);
      setStatus(`Opened ${data.name}`, 'ok');
    } catch (err) {
      msg.textContent = err.message || 'Operation failed.';
      msg.style.color = 'var(--danger)';
    } finally {
      btn.disabled = false;
      if (csTab === 'zip') updateZipSubmitButton();
    }
  };

  // Redirect existing "+ New" buttons (top bar & Home) to the Create Studio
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
      closeCreateStudio();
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
