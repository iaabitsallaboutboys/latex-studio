(() => {
  const COLLAPSE_KEY = 'latex_folder_collapse_v1';
  const loadCollapse = () => { try { return JSON.parse(localStorage.getItem(COLLAPSE_KEY) || '{}'); } catch { return {}; } };
  const saveCollapse = (m) => { try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify(m)); } catch {} };

  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  const style = document.createElement('style');
  style.textContent = `
    /* =====================================================================
       1. COLLAPSIBLE FOLDER TREE IN EXPLORER
       ===================================================================== */
    .ft-folder { display: flex; flex-direction: column; }
    .ft-folder-head {
      display: flex; align-items: center; gap: 5px;
      height: 27px; padding: 0 6px; border-radius: 6px;
      cursor: pointer; font-size: 12px; color: var(--muted);
      user-select: none; transition: background 0.12s, color 0.12s;
    }
    .ft-folder-head:hover { background: var(--panel-2); color: var(--text); }
    .ft-chev {
      width: 12px; height: 12px; flex-shrink: 0;
      transition: transform 0.14s ease;
      color: var(--faint);
    }
    .ft-folder.collapsed > .ft-folder-head .ft-chev { transform: rotate(-90deg); }
    .ft-folder-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 550; }
    .ft-folder-acts { display: none; align-items: center; gap: 2px; }
    .ft-folder-head:hover .ft-folder-acts { display: inline-flex; }
    .ft-mini-btn {
      width: 19px; height: 19px; padding: 0; border: none; border-radius: 4px;
      background: transparent; color: var(--muted); font-size: 11px; flex-shrink: 0;
    }
    .ft-mini-btn:hover { background: var(--panel-3); color: var(--text); }
    .ft-mini-btn.del:hover { background: rgba(248, 113, 113, 0.18); color: var(--danger); }

    .ft-folder-body {
      display: flex; flex-direction: column; gap: 1px;
      margin-left: 11px; padding-left: 7px;
      border-left: 1px solid var(--border);
    }
    .ft-folder.collapsed > .ft-folder-body { display: none; }
    .CodeMirror.p13-drop-active {
      outline: 2px dashed var(--accent);
      outline-offset: -4px;
      background: rgba(var(--accent-rgb), 0.06);
    }

    #fileList .file-item .ft-item-acts {
      display: none; align-items: center; gap: 1px; margin-left: auto; flex-shrink: 0;
    }
    #fileList .file-item:hover .ft-item-acts,
    #fileList .file-item.active .ft-item-acts { display: inline-flex; }
    #fileList .file-item .file-del { display: none !important; }

    .ft-more-btn {
      width: 24px;
      height: 24px;
      padding: 0;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      color: var(--muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-left: auto;
      opacity: 0.4;
      cursor: pointer;
      transition: opacity 0.14s ease, background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }
    .file-root-badge + .ft-more-btn { margin-left: 2px; }
    #fileList .file-item:hover .ft-more-btn,
    #fileList .file-item.active .ft-more-btn,
    .ft-more-btn.open { opacity: 1; }
    .ft-more-btn:hover,
    .ft-more-btn.open {
      background: var(--panel-3);
      border-color: var(--border-strong);
      color: var(--text);
    }
    @media (hover: none) {
      .ft-more-btn { opacity: 0.78; }
      .ft-folder-acts { display: inline-flex; opacity: 0.72; }
    }

    #p13FileMenu {
      position: fixed;
      z-index: 175;
      min-width: 214px;
      max-width: min(280px, 92vw);
      padding: 5px;
      border-radius: 11px;
      background: rgba(16, 20, 30, 0.97);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--border-strong);
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.58);
      display: none;
      flex-direction: column;
      gap: 2px;
      color: var(--text);
    }
    [data-theme="light"] #p13FileMenu {
      background: rgba(255, 255, 255, 0.98);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 14px 38px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.05);
    }
    #p13FileMenu.open {
      display: flex;
      animation: lsMenuUnfurl 0.15s cubic-bezier(0.34,1.56,0.64,1) both;
    }
    .p13-fm-hdr {
      padding: 6px 9px 7px;
      margin-bottom: 2px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
    }
    .p13-fm-hdr-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
    .p13-fm-hdr-txt b {
      font-size: 12px;
      font-weight: 650;
      color: var(--text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .p13-fm-hdr-txt span {
      font-size: 10.2px;
      color: var(--muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .p13-fm-item {
      width: 100%;
      height: auto;
      padding: 7px 10px;
      border: none;
      border-radius: 7px;
      background: transparent;
      color: var(--text);
      font-family: inherit;
      font-size: 12.2px;
      font-weight: 500;
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 9px;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.12s ease, color 0.12s ease;
    }
    .p13-fm-item:hover:not(:disabled) { background: var(--accent-soft); }
    .p13-fm-item .ic { color: var(--muted); flex-shrink: 0; }
    .p13-fm-item:hover:not(:disabled) .ic { color: var(--accent-hover); }
    .p13-fm-item.active-root {
      color: #6ee7b7;
      background: rgba(52, 211, 153, 0.1);
      cursor: default;
      opacity: 0.95;
    }
    .p13-fm-item.active-root .ic { color: #34d399; }
    [data-theme="light"] .p13-fm-item.active-root {
      color: #065f46;
      background: #d1fae5;
    }
    [data-theme="light"] .p13-fm-item.active-root .ic { color: #059669; }
    .p13-fm-item.danger { color: #f87171; }
    .p13-fm-item.danger .ic { color: #f87171; }
    .p13-fm-item.danger:hover { background: rgba(248, 113, 113, 0.14); }
    [data-theme="light"] .p13-fm-item.danger { color: #dc2626; }
    [data-theme="light"] .p13-fm-item.danger .ic { color: #dc2626; }
    .p13-fm-div { height: 1px; background: var(--border); margin: 3px 6px; }

    /* =====================================================================
       2. CUSTOM SNIPPET MANAGER MODAL & QUICK BAR INTEGRATION
       ===================================================================== */
    #snippetMgrModal, #smartTplModal, #backupModal { z-index: 78 !important; }
    .p13-modal {
      width: 680px !important; max-width: 95vw !important; max-height: 87dvh;
      padding: 0 !important; gap: 0 !important; overflow: hidden;
    }
    .p13-head {
      padding: 12px 16px; border-bottom: 1px solid var(--border);
      display: flex; align-items: center; gap: 8px; flex-shrink: 0;
    }
    .p13-body {
      flex: 1; overflow-y: auto; padding: 14px 16px;
      display: flex; flex-direction: column; gap: 12px;
    }
    .p13-foot {
      padding: 10px 16px; border-top: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-shrink: 0;
    }

    .snip-form {
      padding: 11px 12px; border-radius: 10px;
      border: 1px solid var(--border); background: var(--bg);
      display: flex; flex-direction: column; gap: 8px;
    }
    .snip-form textarea {
      height: 88px; resize: vertical;
      font-family: "JetBrains Mono", Menlo, Consolas, monospace;
      font-size: 11.8px; background: var(--panel);
    }
    .snip-list { display: flex; flex-direction: column; gap: 7px; }
    .snip-card {
      padding: 9px 11px; border-radius: 9px;
      border: 1px solid var(--border); background: var(--bg);
      display: flex; align-items: flex-start; gap: 10px;
    }
    .snip-card-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
    .snip-card-top { display: flex; align-items: center; gap: 7px; }
    .snip-cat {
      font-size: 10px; padding: 1px 6px; border-radius: 99px;
      background: var(--accent-soft); color: var(--accent-light); font-weight: 600;
    }
    [data-theme="light"] .snip-cat { color: var(--accent); }
    .snip-code-prev {
      font-family: monospace; font-size: 11.2px; color: var(--muted);
      white-space: pre-wrap; max-height: 48px; overflow: hidden;
    }
    .custom-snip-chip {
      border-color: rgba(var(--accent-rgb), 0.36) !important;
    }
    .snip-mgr-pill {
      background: var(--accent-soft) !important;
      border-color: var(--accent) !important;
      color: var(--text) !important;
      font-weight: 600;
    }

    /* =====================================================================
       3. SMART REUSABLE TEMPLATES & MY TEMPLATES TAB
       ===================================================================== */
    .stpl-banner {
      padding: 10px 12px; border-radius: 9px; font-size: 12px; line-height: 1.45;
      border: 1px solid rgba(52, 211, 153, 0.42); background: rgba(52, 211, 153, 0.1);
      color: #a7f3d0; display: flex; align-items: center; gap: 9px;
    }
    .stpl-banner.dup {
      border-color: rgba(251, 191, 36, 0.45); background: rgba(251, 191, 36, 0.12); color: #fde68a;
    }
    [data-theme="light"] .stpl-banner { background: #d1fae5; color: #065f46; }
    [data-theme="light"] .stpl-banner.dup { background: #fef3c7; color: #92400e; }

    .stpl-tags { display: flex; flex-wrap: wrap; gap: 5px; }
    .stpl-tag {
      font-size: 10.5px; padding: 2px 7px; border-radius: 99px;
      background: var(--panel-2); border: 1px solid var(--border); color: var(--muted);
    }
    .stpl-preview {
      height: 165px; resize: vertical;
      font-family: "JetBrains Mono", Menlo, Consolas, monospace;
      font-size: 11.2px; background: var(--bg); color: var(--muted);
    }

    .my-tpl-card {
      position: relative;
      padding: 11px; border-radius: 9px; border: 1px solid var(--border);
      background: var(--bg); cursor: pointer; display: flex; flex-direction: column; gap: 5px;
      transition: border-color 0.14s, background 0.14s;
    }
    .my-tpl-card:hover { border-color: var(--border-strong); background: var(--panel-2); }
    .my-tpl-card.active { border-color: var(--accent); background: var(--accent-soft); box-shadow: 0 0 0 1px var(--accent); }
    .my-tpl-del {
      position: absolute; top: 6px; right: 6px;
      width: 20px; height: 20px; padding: 0; border: none; border-radius: 5px;
      background: transparent; color: var(--faint); font-size: 11px;
    }
    .my-tpl-del:hover { background: rgba(248, 113, 113, 0.18); color: var(--danger); }

    .disc-row {
      padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg);
      display: flex; align-items: center; gap: 9px; font-size: 12px;
    }

    /* Backup Stats Grid */
    .bk-stats {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;
    }
    .bk-stat {
      padding: 12px; border-radius: 9px; border: 1px solid var(--border); background: var(--bg);
      text-align: center;
    }
    .bk-stat b { display: block; font-size: 20px; color: var(--text); font-variant-numeric: tabular-nums; }
    .bk-stat span { font-size: 11px; color: var(--muted); }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. COLLAPSIBLE FOLDER TREE + FILE RENAME / DUPLICATE / NEW FOLDER
  // =========================================================================
  const sideTitle = document.querySelector('#sidebar .side-title');
  if (sideTitle && !document.getElementById('newFolderSideBtn')) {
    const nfBtn = document.createElement('button');
    nfBtn.id = 'newFolderSideBtn';
    nfBtn.className = 'icon-btn';
    nfBtn.style.cssText = 'width:24px;height:24px;';
    nfBtn.title = 'Create new folder in project';
    nfBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>';
    const pinBtn = document.getElementById('pinSideBtn');
    sideTitle.insertBefore(nfBtn, pinBtn || null);
    nfBtn.onclick = () => promptNewFolder('');
  }

  async function promptNewFolder(parentPrefix = '') {
    if (!currentProject) return;
    const raw = (await window.lsPrompt(parentPrefix ? `New subfolder inside "${parentPrefix}/":` : 'New folder path (e.g. chapters or figures):'));
    if (!raw || !raw.trim()) return;
    const folderPath = (parentPrefix ? `${parentPrefix}/${raw.trim()}` : raw.trim()).replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/mkdir`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folderPath })
    });
    const data = await res.json();
    if (!res.ok || data.error) return (await window.lsAlert(data.error || 'Could not create folder'));
    await loadFiles();
    setStatus(`Created ${folderPath}/`, 'ok');
  }

  async function promptNewFileInFolder(folderPath) {
    if (!currentProject) return;
    const raw = await window.lsPrompt(
      `New file inside "${folderPath}/" (defaults to .tex if no extension is given):`,
      '',
      { title: 'Create New File', okText: 'Create File', placeholder: 'e.g. chapter2.tex (defaults to .tex)' }
    );
    const normalize = (s) => {
      if (typeof window.lsNormalizeNewFileName === 'function') return window.lsNormalizeNewFileName(s);
      let clean = String(s || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
      if (!clean) return '';
      const parts = clean.split('/').filter(Boolean);
      if (!parts.length) return '';
      let base = parts[parts.length - 1].trim();
      if (!/\.[^./]+$/.test(base)) base = base.replace(/\.+$/, '') + '.tex';
      parts[parts.length - 1] = base;
      return parts.join('/');
    };
    const norm = normalize(raw);
    if (!norm) return;
    const rel = `${folderPath}/${norm}`;
    const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/file?name=${encodeURIComponent(rel)}&exclusive=1`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: rel, content: rel.endsWith('.tex') ? `% ${rel}\n` : '', exclusive: true })
    });
    if (res.status === 409) {
      const openIt = await window.lsConfirm(`"${rel}" already exists. Open the existing file instead?`);
      if (openIt) { await loadFiles(); await openFile(rel); }
      return;
    }
    if (!res.ok) return (await window.lsAlert('Could not create file'));
    await loadFiles();
    await openFile(rel);
  }

  function evictDocCachePrefix(project, oldPath, isDir) {
    if (!window.__lsDocCache || !project) return;
    const exactKey = `${project}::${oldPath}`;
    const prefix = `${project}::${oldPath}/`;
    for (const k of [...window.__lsDocCache.keys()]) {
      if (k === exactKey || (isDir && k.startsWith(prefix))) {
        window.__lsDocCache.delete(k);
      }
    }
  }

  async function promptRenamePath(oldPath, isDir = false) {
    if (!currentProject) return;
    const next = (await window.lsPrompt(`Rename or move "${oldPath}" to:`, oldPath));
    if (next === null || next === undefined || !next.trim() || next.trim() === oldPath) return;
    const pathCheck = window.lsValidateFilePath ? window.lsValidateFilePath(next) : { ok: true, path: next.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '') };
    if (!pathCheck.ok) return (await window.lsAlert(pathCheck.error, { title: 'Invalid Path' }));
    const newPath = pathCheck.path;

    // Flush unsaved edits before renaming/moving an open file so edits are never lost
    const affectsCurrent = (!isDir && currentFile === oldPath) || (isDir && currentFile && currentFile.startsWith(oldPath + '/'));
    if (affectsCurrent && typeof isDirty !== 'undefined' && isDirty && typeof saveCurrentFile === 'function') {
      const saved = await saveCurrentFile();
      if (!saved) return;
    }

    const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/rename`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oldPath, newPath })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) return (await window.lsAlert(data.error || 'Rename failed'));

    evictDocCachePrefix(currentProject, oldPath, isDir);
    const reopen = (!isDir && currentFile === oldPath)
      ? newPath
      : (isDir && currentFile && currentFile.startsWith(oldPath + '/'))
        ? newPath + currentFile.slice(oldPath.length)
        : null;

    if (reopen) {
      currentFile = reopen;
      isDirty = false;
    }
    await loadFiles();
    if (reopen) await openFile(reopen);
    setStatus(`Moved → ${newPath}`, 'ok');
  }

  async function duplicateFilePath(filePath) {
    if (!currentProject) return;
    if (currentFile === filePath && typeof isDirty !== 'undefined' && isDirty && typeof saveCurrentFile === 'function') {
      await saveCurrentFile();
    }
    const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/duplicate-file`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) return (await window.lsAlert(data.error || 'Duplicate failed'));
    await loadFiles();
    if (data.newPath) await openFile(data.newPath);
    setStatus(`Duplicated → ${data.newPath.split('/').pop()}`, 'ok');
  }

  async function copyPathToClipboard(text) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function triggerFileDownload(filePath) {
    if (!currentProject || !filePath) return;
    const base = filePath.split('/').pop() || 'file';
    const a = document.createElement('a');
    a.href = `/api/projects/${encodeURIComponent(currentProject)}/download?name=${encodeURIComponent(filePath)}`;
    a.download = base;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setStatus(`Downloading ${base}...`, 'ok');
  }

  const FM_ICONS = {
    more: '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/></svg>',
    star: '<svg class="ic ic-sm" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    reset: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    eye: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    download: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    edit: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    copy: '<svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    link: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    trash: '<svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>'
  };

  const fileMenu = document.createElement('div');
  fileMenu.id = 'p13FileMenu';
  fileMenu.setAttribute('role', 'menu');
  document.body.appendChild(fileMenu);

  let activeFileMenuBtn = null;
  function closeFileMenu() {
    fileMenu.classList.remove('open');
    if (activeFileMenuBtn) activeFileMenuBtn.classList.remove('open');
    activeFileMenuBtn = null;
  }

  document.addEventListener('click', (e) => {
    if (fileMenu.classList.contains('open') && !fileMenu.contains(e.target) && !e.target.closest('.ft-more-btn')) {
      closeFileMenu();
    }
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && fileMenu.classList.contains('open')) closeFileMenu(); }, true);
  window.addEventListener('resize', closeFileMenu);
  const fileListScrollEl = document.getElementById('fileList');
  if (fileListScrollEl) fileListScrollEl.addEventListener('scroll', closeFileMenu, { passive: true });

  function addMenuItem({ label, iconSvg, cls = '', disabled = false, onClick = null }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'p13-fm-item' + (cls ? ' ' + cls : '');
    btn.setAttribute('role', 'menuitem');
    btn.disabled = disabled;
    btn.innerHTML = iconSvg || '';
    const txt = document.createElement('span');
    txt.textContent = label;
    btn.appendChild(txt);
    if (!disabled && typeof onClick === 'function') {
      btn.onclick = (e) => {
        e.stopPropagation();
        closeFileMenu();
        onClick();
      };
    }
    fileMenu.appendChild(btn);
    return btn;
  }

  function addMenuDivider() {
    const d = document.createElement('div');
    d.className = 'p13-fm-div';
    fileMenu.appendChild(d);
  }

  function openFileMenu(fullPath, anchorOrPoint, triggerBtn = null) {
    if (!fullPath || !currentProject) return;
    if (triggerBtn && activeFileMenuBtn === triggerBtn && fileMenu.classList.contains('open')) {
      closeFileMenu();
      return;
    }
    closeFileMenu();

    const parts = fullPath.split('/');
    const baseName = parts.pop() || fullPath;
    const folderSub = parts.join('/');
    const low = fullPath.toLowerCase();
    const isTex = low.endsWith('.tex');
    const isPdf = low.endsWith('.pdf');
    const isGuest = Boolean(document.getElementById('guestScopePill'));
    const isReadOnly = typeof cm !== 'undefined' && cm && typeof cm.getOption === 'function' && Boolean(cm.getOption('readOnly'));
    const canEdit = !isGuest && !isReadOnly;

    const rootInfo = typeof window.getProjectRootInfo === 'function'
      ? window.getProjectRootInfo()
      : { currentRoot: document.getElementById('mainFileSelect')?.value || '', manualRoot: null, autoRecommended: null };
    const isCurrentRoot = isTex && rootInfo.currentRoot === fullPath;

    fileMenu.innerHTML = '';

    // Header
    const hdr = document.createElement('div');
    hdr.className = 'p13-fm-hdr';
    const hdrTxt = document.createElement('div');
    hdrTxt.className = 'p13-fm-hdr-txt';
    const titleEl = document.createElement('b');
    titleEl.textContent = baseName;
    titleEl.title = fullPath;
    hdrTxt.appendChild(titleEl);
    if (folderSub) {
      const subEl = document.createElement('span');
      subEl.textContent = folderSub + '/';
      hdrTxt.appendChild(subEl);
    }
    hdr.appendChild(hdrTxt);
    if (isCurrentRoot) {
      const badge = document.createElement('span');
      badge.className = 'file-root-badge';
      badge.textContent = 'ROOT';
      hdr.appendChild(badge);
    }
    fileMenu.appendChild(hdr);

    // Root actions (.tex, host editor)
    if (isTex && canEdit) {
      if (isCurrentRoot) {
        addMenuItem({ label: 'Current Root File', iconSvg: FM_ICONS.star, cls: 'active-root', disabled: true });
        if (rootInfo.manualRoot === fullPath && rootInfo.autoRecommended && rootInfo.autoRecommended !== fullPath) {
          addMenuItem({
            label: 'Reset Root to Auto',
            iconSvg: FM_ICONS.reset,
            onClick: () => window.setProjectRootFile && window.setProjectRootFile(null, { resetAuto: true })
          });
        }
      } else {
        addMenuItem({
          label: 'Set as Root File',
          iconSvg: FM_ICONS.star,
          onClick: () => window.setProjectRootFile && window.setProjectRootFile(fullPath)
        });
      }
    }

    // PDF Preview
    if (isPdf) {
      addMenuItem({
        label: 'Preview in PDF Pane',
        iconSvg: FM_ICONS.eye,
        onClick: () => openFile(fullPath)
      });
    }

    // Download
    addMenuItem({
      label: 'Download File',
      iconSvg: FM_ICONS.download,
      onClick: () => triggerFileDownload(fullPath)
    });

    // Rename / Duplicate
    if (canEdit) {
      addMenuItem({
        label: 'Rename / Move',
        iconSvg: FM_ICONS.edit,
        onClick: () => promptRenamePath(fullPath, false)
      });
      addMenuItem({
        label: 'Duplicate',
        iconSvg: FM_ICONS.copy,
        onClick: () => duplicateFilePath(fullPath)
      });
    }

    // Copy Path
    addMenuItem({
      label: 'Copy Path',
      iconSvg: FM_ICONS.link,
      onClick: async () => {
        const ok = await copyPathToClipboard(fullPath);
        setStatus(ok ? `Copied: ${fullPath}` : 'Copy failed', ok ? 'ok' : 'err');
      }
    });

    // Delete
    if (canEdit) {
      addMenuDivider();
      addMenuItem({
        label: 'Delete File',
        iconSvg: FM_ICONS.trash,
        cls: 'danger',
        onClick: async () => {
          const ok = await (window.lsConfirm ? window.lsConfirm(`Delete file "${fullPath}"?`) : confirm(`Delete ${fullPath}?`));
          if (!ok) return;
          const delRes = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/file?name=${encodeURIComponent(fullPath)}`, { method: 'DELETE' });
          if (!delRes.ok) return setStatus('Delete failed', 'err');
          evictDocCachePrefix(currentProject, fullPath, false);
          if (currentFile === fullPath) { currentFile = null; isDirty = false; }
          await loadFiles();
          setStatus(`Deleted ${baseName}`, 'ok');
        }
      });
    }

    // Position smartly (flip upward if near bottom edge, clamp horizontally)
    if (triggerBtn) {
      activeFileMenuBtn = triggerBtn;
      triggerBtn.classList.add('open');
    }
    fileMenu.classList.add('open');
    const mw = fileMenu.offsetWidth || 214;
    const mh = fileMenu.offsetHeight || 220;

    let x = 12, y = 12;
    if (anchorOrPoint && typeof anchorOrPoint.getBoundingClientRect === 'function') {
      const r = anchorOrPoint.getBoundingClientRect();
      x = r.right - mw;
      y = r.bottom + 5;
      if (y + mh > window.innerHeight - 10) y = Math.max(8, r.top - mh - 5);
    } else if (anchorOrPoint && typeof anchorOrPoint.x === 'number') {
      x = anchorOrPoint.x;
      y = anchorOrPoint.y;
      if (y + mh > window.innerHeight - 10) y = Math.max(8, window.innerHeight - mh - 10);
    }
    x = Math.max(8, Math.min(x, window.innerWidth - mw - 10));
    fileMenu.style.left = x + 'px';
    fileMenu.style.top = y + 'px';
  }

  function enhanceFileItemNode(row, displayName) {
    if (!row) return;
    const fullPath = row.dataset.name;
    row.title = fullPath;

    // Update visible text span to basename when nested inside a folder
    const nameSpan = row.querySelector('.file-name, span:not(.file-root-badge):not(.file-del)');
    if (nameSpan && displayName) nameSpan.textContent = displayName;

    const oldActs = row.querySelector('.ft-item-acts');
    if (oldActs) oldActs.remove();

    if (!row.querySelector('.ft-more-btn')) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'ft-more-btn';
      moreBtn.title = 'File options';
      moreBtn.setAttribute('aria-label', 'File options for ' + fullPath);
      moreBtn.innerHTML = FM_ICONS.more;
      moreBtn.onclick = (e) => {
        e.stopPropagation();
        openFileMenu(fullPath, moreBtn, moreBtn);
      };
      const delBtn = row.querySelector('.file-del');
      row.insertBefore(moreBtn, delBtn || null);
    }

    row.oncontextmenu = (e) => {
      e.preventDefault();
      e.stopPropagation();
      openFileMenu(fullPath, { x: e.clientX, y: e.clientY }, null);
    };
  }

  async function buildCollapsibleFolderTree() {
    const listEl = document.getElementById('fileList');
    if (!listEl || !currentProject) return;

    // Collect existing .file-item nodes (preserving Pack 9 ROOT badges & original click handlers)
    const itemNodes = [...listEl.querySelectorAll('.file-item')];
    const nodeByPath = new Map(itemNodes.map(el => [el.dataset.name, el]));

    let emptyDirs = [];
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/tree`);
      if (res.ok) {
        const data = await res.json();
        emptyDirs = data.dirs || [];
      }
    } catch {}

    // Build virtual tree
    const root = { dirs: new Map(), files: [] };
    const ensureDirNode = (dirPath) => {
      const parts = dirPath.split('/').filter(Boolean);
      let cur = root, acc = '';
      for (const p of parts) {
        acc = acc ? `${acc}/${p}` : p;
        if (!cur.dirs.has(p)) cur.dirs.set(p, { name: p, fullPath: acc, dirs: new Map(), files: [] });
        cur = cur.dirs.get(p);
      }
      return cur;
    };

    for (const d of emptyDirs) ensureDirNode(d);
    for (const [fullPath, el] of nodeByPath.entries()) {
      const parts = fullPath.split('/');
      const base = parts.pop();
      const parent = parts.length ? ensureDirNode(parts.join('/')) : root;
      parent.files.push({ base, fullPath, el });
    }

    const collapseState = loadCollapse();
    const projKey = currentProject + ':';

    const renderBranch = (branch, container) => {
      const sortedDirs = [...branch.dirs.values()].sort((a, b) => a.name.localeCompare(b.name));
      for (const d of sortedDirs) {
        const foldEl = document.createElement('div');
        const isCol = Boolean(collapseState[projKey + d.fullPath]);
        foldEl.className = 'ft-folder' + (isCol ? ' collapsed' : '');

        const head = document.createElement('div');
        head.className = 'ft-folder-head';
        head.innerHTML = `
          <svg class="ic ft-chev" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
          <svg class="ic ic-sm" style="color:#fbbf24;flex-shrink:0;" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
          <span class="ft-folder-name">${esc(d.name)}</span>
          <span class="ft-folder-acts">
            <button class="ft-mini-btn f-add" title="New file in ${esc(d.fullPath)}/">+</button>
            <button class="ft-mini-btn f-up" title="Upload files into ${esc(d.fullPath)}/"><svg class="ic" style="width:11px;height:11px;" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg></button>
            <button class="ft-mini-btn f-ren" title="Rename folder">&#9998;</button>
            <button class="ft-mini-btn del f-del" title="Delete folder">&#10005;</button>
          </span>
        `;
        head.onclick = (e) => {
          if (e.target.closest('button')) return;
          const nowCol = foldEl.classList.toggle('collapsed');
          const m = loadCollapse();
          if (nowCol) m[projKey + d.fullPath] = 1;
          else delete m[projKey + d.fullPath];
          saveCollapse(m);
        };
        head.querySelector('.f-add').onclick = (e) => { e.stopPropagation(); promptNewFileInFolder(d.fullPath); };
        head.querySelector('.f-up').onclick = (e) => { e.stopPropagation(); promptUploadToFolder(d.fullPath); };
        head.querySelector('.f-ren').onclick = (e) => { e.stopPropagation(); promptRenamePath(d.fullPath, true); };
        head.querySelector('.f-del').onclick = async (e) => {
          e.stopPropagation();
          if (!(await window.lsConfirm(`Delete folder "${d.fullPath}" and everything inside it?`))) return;
          const delRes = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/rmdir?path=${encodeURIComponent(d.fullPath)}`, { method: 'DELETE' });
          if (!delRes.ok) return setStatus('Delete folder failed', 'err');
          evictDocCachePrefix(currentProject, d.fullPath, true);
          if (currentFile && (currentFile === d.fullPath || currentFile.startsWith(d.fullPath + '/'))) {
            currentFile = null;
            isDirty = false;
          }
          await loadFiles();
          setStatus(`Deleted ${d.fullPath}/`, 'ok');
        };

        const body = document.createElement('div');
        body.className = 'ft-folder-body';
        renderBranch(d, body);

        foldEl.append(head, body);
        container.appendChild(foldEl);
      }

      branch.files.sort((a, b) => a.base.localeCompare(b.base));
      for (const f of branch.files) {
        enhanceFileItemNode(f.el, f.base);
        container.appendChild(f.el);
      }
    };

    const frag = document.createDocumentFragment();
    renderBranch(root, frag);
    listEl.innerHTML = '';
    listEl.appendChild(frag);
  }

  // Hidden file input for uploading directly into a chosen folder
  const folderUploadInput = document.createElement('input');
  folderUploadInput.id = 'p13FolderUploadInput';
  folderUploadInput.type = 'file';
  folderUploadInput.multiple = true;
  folderUploadInput.style.display = 'none';
  document.body.appendChild(folderUploadInput);

  let pendingUploadFolder = '';
  function promptUploadToFolder(folderPath) {
    if (!currentProject) return;
    pendingUploadFolder = folderPath || '';
    folderUploadInput.value = '';
    folderUploadInput.click();
  }
  folderUploadInput.onchange = async (e) => {
    const files = e.target.files;
    if (!files || !files.length || !currentProject) return;
    const fd = new FormData();
    for (const f of files) fd.append('files', f);
    const qs = pendingUploadFolder ? `?folder=${encodeURIComponent(pendingUploadFolder)}` : '';
    setStatus(`Uploading to ${pendingUploadFolder || 'root'}...`, 'busy');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/upload${qs}`, { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) throw new Error(data.error || 'Upload failed');
      await loadFiles();
      setStatus(`Uploaded ${files.length} file${files.length > 1 ? 's' : ''}`, 'ok');
    } catch (err) {
      setStatus(err.message || 'Upload failed', 'err');
    } finally {
      e.target.value = '';
    }
  };

  // Clipboard image paste & drag-and-drop onto CodeMirror
  const IMG_EXT_RE = /\.(png|jpe?g|gif|webp|svg)$/i;
  const isImageFileObj = (f) => Boolean(f && ((f.type && f.type.startsWith('image/')) || IMG_EXT_RE.test(f.name || '')));
  const canInsertEditorImage = () => {
    if (!currentProject || !currentFile || isBinary(currentFile)) return false;
    const isGuest = Boolean(document.getElementById('guestScopePill'));
    const isReadOnly = typeof cm !== 'undefined' && cm && typeof cm.getOption === 'function' && Boolean(cm.getOption('readOnly'));
    return !(isGuest && isReadOnly);
  };
  const makePasteImageName = (file) => {
    const rawName = (file.name || '').trim();
    if (rawName && !/^image\.(png|jpe?g|gif|webp|svg)$/i.test(rawName)) return rawName;
    const now = new Date();
    const p2 = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}-${p2(now.getHours())}${p2(now.getMinutes())}${p2(now.getSeconds())}`;
    const mime = String(file.type || '').toLowerCase();
    const ext = mime.includes('jpeg') || mime.includes('jpg') ? 'jpg'
      : mime.includes('gif') ? 'gif'
      : mime.includes('webp') ? 'webp'
      : mime.includes('svg') ? 'svg'
      : 'png';
    return `paste-${stamp}.${ext}`;
  };
  async function uploadAndInsertImages(fileList) {
    const images = [...(fileList || [])].filter(isImageFileObj);
    if (!images.length || !canInsertEditorImage()) return false;
    const targetProject = currentProject;
    const targetFile = currentFile;
    const fd = new FormData();
    for (const f of images) {
      fd.append('files', f, makePasteImageName(f));
    }
    setStatus(`Uploading ${images.length} image${images.length > 1 ? 's' : ''}...`, 'busy');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(targetProject)}/upload?folder=images&unique=1`, {
        method: 'POST',
        body: fd
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) throw new Error(data.error || 'Image upload failed');
      const uploaded = Array.isArray(data.uploaded) ? data.uploaded : [];
      if (uploaded.length && typeof cm !== 'undefined' && currentProject === targetProject && currentFile === targetFile) {
        const snippet = uploaded.map(rel => `\\includegraphics[width=0.8\\linewidth]{${rel}}`).join('\n');
        cm.replaceSelection(snippet);
        cm.focus();
      }
      if (currentProject === targetProject) await loadFiles();
      setStatus(`Inserted ${uploaded.length} image${uploaded.length > 1 ? 's' : ''}`, 'ok');
      return true;
    } catch (err) {
      setStatus(err.message || 'Image upload failed', 'err');
      return false;
    }
  }

  if (typeof cm !== 'undefined' && cm && typeof cm.getWrapperElement === 'function') {
    const cmWrap = cm.getWrapperElement();
    cmWrap.addEventListener('paste', (e) => {
      const dt = e.clipboardData;
      if (!dt) return;
      let imgFiles = [];
      if (dt.files && dt.files.length) {
        imgFiles = [...dt.files].filter(isImageFileObj);
      } else if (dt.items && dt.items.length) {
        imgFiles = [...dt.items]
          .filter(it => it.kind === 'file' && String(it.type || '').startsWith('image/'))
          .map(it => it.getAsFile())
          .filter(Boolean);
      }
      if (!imgFiles.length) return;
      if (!canInsertEditorImage()) return;
      e.preventDefault();
      uploadAndInsertImages(imgFiles);
    });

    let dragDepth = 0;
    const hasDraggedFiles = (e) => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
    cmWrap.addEventListener('dragenter', (e) => {
      if (!hasDraggedFiles(e) || !canInsertEditorImage()) return;
      dragDepth++;
      cmWrap.classList.add('p13-drop-active');
    });
    cmWrap.addEventListener('dragover', (e) => {
      if (!hasDraggedFiles(e) || !canInsertEditorImage()) return;
      e.preventDefault();
      cmWrap.classList.add('p13-drop-active');
    });
    cmWrap.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) cmWrap.classList.remove('p13-drop-active');
    });
    cmWrap.addEventListener('drop', (e) => {
      dragDepth = 0;
      cmWrap.classList.remove('p13-drop-active');
      const dt = e.dataTransfer;
      if (!dt || !dt.files || !dt.files.length) return;
      const imgFiles = [...dt.files].filter(isImageFileObj);
      if (!imgFiles.length || !canInsertEditorImage()) return;
      e.preventDefault();
      e.stopPropagation();
      uploadAndInsertImages(imgFiles);
    });
  }

  if (window.LSBus) {
    window.LSBus.on('files-loaded', async () => {
      await buildCollapsibleFolderTree();
    }, 20);
  }
  const runInitialTree = () => { if (currentProject) buildCollapsibleFolderTree(); };
  if (window.LSBus && typeof window.LSBus.onReady === 'function') window.LSBus.onReady(runInitialTree, 35);
  else setTimeout(runInitialTree, 500);

  // =========================================================================
  // 2. CUSTOM SNIPPET MANAGER (Persistent + $0 / $SEL + Quick Bar Sync)
  // =========================================================================
  let customSnippets = [];
  let editingSnipId = null;

  async function insertSmartSnippet(body) {
    if (!currentFile || isBinary(currentFile)) return (await window.lsAlert('Open a .tex file first.'));
    if (cm.isReadOnly && cm.isReadOnly()) return;
    const sel = cm.getSelection() || '';
    // Use function replacer so literal $$ / $& in LaTeX math selection are never corrupted!
    let text = String(body || '').replace(/\$SEL/g, () => sel);
    const cursorMarker = text.indexOf('$0');
    const from = cm.getCursor('from');
    if (cursorMarker !== -1) text = text.slice(0, cursorMarker) + text.slice(cursorMarker + 2);
    cm.operation(() => {
      cm.replaceSelection(text, 'around');
      if (cursorMarker !== -1) {
        const startIdx = cm.indexFromPos(from);
        const targetPos = cm.posFromIndex(startIdx + cursorMarker);
        cm.setCursor(targetPos);
      }
    });
    cm.focus();
  }

  function injectSnippetsIntoQuickBar() {
    const bar = document.getElementById('snippetItems')
      || document.getElementById('snippetBar')
      || document.getElementById('snippetsBar')
      || document.querySelector('.snippet-bar, .snippets-bar');
    if (!bar) return;

    bar.querySelectorAll('.custom-snip-chip, .snip-mgr-pill').forEach(x => x.remove());

    const mgrBtn = document.createElement('button');
    mgrBtn.className = 'snip-btn snip-mgr-pill';
    mgrBtn.style.cssText = 'height:24px;padding:0 8px;font-size:11px;border-radius:6px;flex-shrink:0;';
    mgrBtn.title = 'Manage Custom Snippets (Ctrl+Shift+K)';
    mgrBtn.textContent = '+ My Snippets';
    mgrBtn.onclick = () => openSnippetManager();
    bar.insertBefore(mgrBtn, bar.firstChild);

    customSnippets.slice(0, 12).forEach(s => {
      const b = document.createElement('button');
      b.className = 'snip-btn custom-snip-chip';
      b.style.cssText = 'height:24px;padding:0 8px;font-size:11px;border-radius:6px;flex-shrink:0;';
      b.title = `[${s.category}] ${s.body.slice(0, 100)}`;
      b.textContent = s.title;
      b.onclick = () => insertSmartSnippet(s.body);
      bar.insertBefore(b, mgrBtn.nextSibling);
    });
  }

  async function refreshCustomSnippets() {
    try {
      const res = await fetch('/api/snippets');
      if (res.ok) customSnippets = await res.json();
      injectSnippetsIntoQuickBar();
    } catch {}
  }

  // Also place a quick "Snippets" button inside the Aa Format Popover
  const fmtPop = document.getElementById('edFmtPop');
  if (fmtPop && !document.getElementById('fmtOpenSnipBtn')) {
    const sb = document.createElement('button');
    sb.id = 'fmtOpenSnipBtn';
    sb.className = 'ed-btn';
    sb.style.gridColumn = 'span 4';
    sb.textContent = '★ Custom Snippets (Ctrl+Shift+K)';
    sb.onclick = () => { fmtPop.classList.remove('open'); openSnippetManager(); };
    fmtPop.appendChild(sb);
  }

  const snipModal = document.createElement('div');
  snipModal.id = 'snippetMgrModal';
  snipModal.className = 'modal-bg';
  snipModal.innerHTML = `
    <div class="modal p13-modal">
      <div class="p13-head">
        <h3>Custom Snippet Manager</h3>
        <span style="font-size:11.5px;color:var(--muted);">Use <code>$0</code> for cursor &amp; <code>$SEL</code> for selected text</span>
        <div class="spacer"></div>
        <button id="snipCloseBtn" class="icon-btn">&#10005;</button>
      </div>
      <div class="p13-body">
        <div class="snip-form">
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <input id="snipTitleIn" placeholder="Snippet name (e.g. Leavitt Path Algebra)" style="flex:1;min-width:170px;height:29px;font-size:12px;" />
            <select id="snipCatSel" style="height:29px;font-size:12px;">
              <option value="Math">Math</option>
              <option value="Environments">Environments</option>
              <option value="Diagrams">Diagrams</option>
              <option value="Thesis">Thesis</option>
              <option value="Custom">Custom</option>
            </select>
            <button id="snipUseSelBtn" class="ghost-btn" style="height:29px;font-size:11.5px;" title="Pull current editor selection into snippet body">From Selection</button>
          </div>
          <textarea id="snipBodyIn" spellcheck="false" placeholder="\\begin{lemma}\\label{lem:$0}\n  $SEL\n\\end{lemma}"></textarea>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span id="snipFormStatus" style="font-size:11.5px;color:var(--muted);"></span>
            <div style="display:flex;gap:6px;">
              <button id="snipResetFormBtn" class="ghost-btn" style="height:27px;font-size:11.5px;display:none;">Cancel Edit</button>
              <button id="snipSaveBtn" class="primary" style="height:27px;font-size:11.5px;">+ Save Snippet</button>
            </div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:7px;">
          <input id="snipFilterIn" placeholder="Search saved snippets..." style="flex:1;height:28px;font-size:12px;" />
          <span id="snipCountLbl" style="font-size:11.5px;color:var(--muted);">0 snippets</span>
        </div>
        <div id="snipListBox" class="snip-list"></div>
      </div>
    </div>
  `;
  document.body.appendChild(snipModal);

  function resetSnipForm() {
    editingSnipId = null;
    document.getElementById('snipTitleIn').value = '';
    document.getElementById('snipBodyIn').value = '';
    document.getElementById('snipSaveBtn').textContent = '+ Save Snippet';
    document.getElementById('snipResetFormBtn').style.display = 'none';
    document.getElementById('snipFormStatus').textContent = '';
  }

  function renderSnipList() {
    const q = document.getElementById('snipFilterIn').value.trim().toLowerCase();
    const list = customSnippets.filter(s => !q || s.title.toLowerCase().includes(q) || s.category.toLowerCase().includes(q) || s.body.toLowerCase().includes(q));
    document.getElementById('snipCountLbl').textContent = `${list.length} snippet${list.length === 1 ? '' : 's'}`;
    const box = document.getElementById('snipListBox');
    box.innerHTML = '';

    if (!list.length) {
      box.innerHTML = '<div style="padding:20px;text-align:center;color:var(--muted);font-size:12px;">No custom snippets match yet. Create one above!</div>';
      return;
    }

    list.forEach(s => {
      const card = document.createElement('div');
      card.className = 'snip-card';
      card.innerHTML = `
        <div class="snip-card-info">
          <div class="snip-card-top">
            <b style="font-size:12.5px;">${esc(s.title)}</b>
            <span class="snip-cat">${esc(s.category)}</span>
          </div>
          <div class="snip-code-prev">${esc(s.body)}</div>
        </div>
        <div style="display:flex;gap:5px;flex-shrink:0;">
          <button class="primary s-ins" style="height:26px;font-size:11.5px;">Insert</button>
          <button class="ghost-btn s-ed" style="height:26px;font-size:11.5px;">Edit</button>
          <button class="ghost-btn s-del" style="height:26px;font-size:11.5px;color:var(--danger);">&#10005;</button>
        </div>
      `;
      card.querySelector('.s-ins').onclick = () => { snipModal.classList.remove('open'); insertSmartSnippet(s.body); };
      card.querySelector('.s-ed').onclick = () => {
        editingSnipId = s.id;
        document.getElementById('snipTitleIn').value = s.title;
        document.getElementById('snipCatSel').value = s.category;
        document.getElementById('snipBodyIn').value = s.body;
        document.getElementById('snipSaveBtn').textContent = 'Update Snippet';
        document.getElementById('snipResetFormBtn').style.display = 'inline-flex';
        document.getElementById('snipTitleIn').focus();
      };
      card.querySelector('.s-del').onclick = async () => {
        if (!(await window.lsConfirm(`Delete snippet "${s.title}"?`))) return;
        await fetch(`/api/snippets/${encodeURIComponent(s.id)}`, { method: 'DELETE' });
        await refreshCustomSnippets();
        renderSnipList();
      };
      box.appendChild(card);
    });
  }

  async function openSnippetManager() {
    resetSnipForm();
    await refreshCustomSnippets();
    renderSnipList();
    snipModal.classList.add('open');
  }

  document.getElementById('snipCloseBtn').onclick = () => snipModal.classList.remove('open');
  snipModal.addEventListener('click', (e) => { if (e.target === snipModal) snipModal.classList.remove('open'); });
  document.getElementById('snipResetFormBtn').onclick = resetSnipForm;
  document.getElementById('snipFilterIn').addEventListener('input', renderSnipList);
  document.getElementById('snipUseSelBtn').onclick = () => {
    const sel = cm.getSelection();
    if (!sel) { document.getElementById('snipFormStatus').textContent = 'Highlight text in the editor first.'; return; }
    document.getElementById('snipBodyIn').value = sel;
  };
  document.getElementById('snipSaveBtn').onclick = async () => {
    const title = document.getElementById('snipTitleIn').value.trim();
    const category = document.getElementById('snipCatSel').value;
    const body = document.getElementById('snipBodyIn').value;
    const st = document.getElementById('snipFormStatus');
    if (!title || !body.trim()) { st.textContent = 'Enter both a name and LaTeX snippet.'; st.style.color = 'var(--warn)'; return; }

    const url = editingSnipId ? `/api/snippets/${encodeURIComponent(editingSnipId)}` : '/api/snippets';
    const method = editingSnipId ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, category, body }) });
    if (!res.ok) { st.textContent = 'Failed to save snippet.'; st.style.color = 'var(--danger)'; return; }
    resetSnipForm();
    await refreshCustomSnippets();
    renderSnipList();
    st.textContent = 'Saved!';
    st.style.color = 'var(--success)';
  };
  refreshCustomSnippets();

  // =========================================================================
  // 3. SMART REUSABLE TEMPLATES (Extract, Strip Writings, Auto-Name, Discover)
  // =========================================================================
  let savedTemplates = [];
  let activeSmartAnalysis = null;
  let selectedCustomTplId = null;

  const smartTplModal = document.createElement('div');
  smartTplModal.id = 'smartTplModal';
  smartTplModal.className = 'modal-bg';
  smartTplModal.innerHTML = `
    <div class="modal p13-modal">
      <div class="p13-head">
        <h3>Save as Smart Reusable Template</h3>
        <div class="spacer"></div>
        <button id="stplCloseBtn" class="icon-btn">&#10005;</button>
      </div>
      <div id="stplBody" class="p13-body"></div>
      <div class="p13-foot">
        <span id="stplStatus" style="font-size:11.5px;color:var(--muted);"></span>
        <div style="display:flex;gap:7px;">
          <button id="stplCancelBtn" class="ghost-btn">Cancel</button>
          <button id="stplUpdateBtn" class="ghost-btn" style="display:none;">Update Existing</button>
          <button id="stplSaveNewBtn" class="primary">Save Clean Template</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(smartTplModal);

  async function openSaveSmartTemplate(projectName) {
    if (!projectName) return;
    smartTplModal.classList.add('open');
    const body = document.getElementById('stplBody');
    const st = document.getElementById('stplStatus');
    const updBtn = document.getElementById('stplUpdateBtn');
    const saveBtn = document.getElementById('stplSaveNewBtn');
    body.innerHTML = '<div style="padding:26px;text-align:center;color:var(--muted);">Analyzing preamble, structure &amp; stripping writings...</div>';
    st.textContent = '';
    updBtn.style.display = 'none';
    saveBtn.disabled = true;

    try {
      const res = await fetch(`/api/templates/analyze/${encodeURIComponent(projectName)}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Analysis failed');
      activeSmartAnalysis = data;

      const isNew = data.isNewTemplate;
      const bannerHtml = isNew
        ? `<div class="stpl-banner"><span>&#10024; <b>New Unique Template Detected!</b> Auto-named as <b>${esc(data.suggestedName)}</b> — all personal writings &amp; names stripped.</span></div>`
        : `<div class="stpl-banner dup"><span>&#9888; <b>Matches existing template "${esc(data.matchedTemplate.name)}" (${Math.round(data.matchedTemplate.similarity * 100)}% similar).</b> You can update the existing one or save as a new variant.</span></div>`;

      body.innerHTML = `
        ${bannerHtml}
        <div class="stpl-tags">${(data.tags || []).map(t => `<span class="stpl-tag">${esc(t)}</span>`).join('')}<span class="stpl-tag">${(data.fileSummary || []).length} clean files kept</span></div>
        <div style="display:flex;flex-direction:column;gap:5px;">
          <label style="font-size:11.5px;color:var(--muted);">Smart Template Name</label>
          <input id="stplNameIn" value="${esc(data.suggestedName)}" />
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;">
          <label style="font-size:11.5px;color:var(--muted);">Description</label>
          <input id="stplDescIn" value="${esc(data.description)}" />
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;">
          <label style="font-size:11.5px;color:var(--muted);">Stripped Skeleton Preview (${esc(data.mainFile)} — ready to compile with zero writings)</label>
          <textarea class="stpl-preview" readonly>${esc(data.previewCode)}</textarea>
        </div>
        <div style="font-size:11px;color:var(--muted);">Included clean files: <code>${esc((data.fileSummary || []).join(', '))}</code></div>
      `;

      saveBtn.disabled = false;
      saveBtn.textContent = isNew ? 'Save New Template' : 'Save as New Variant';
      if (!isNew && data.matchedTemplate) {
        updBtn.style.display = 'inline-flex';
        updBtn.onclick = () => commitSmartTemplate(projectName, data.matchedTemplate.id);
      }
      saveBtn.onclick = () => commitSmartTemplate(projectName, null);
    } catch (err) {
      body.innerHTML = `<div style="padding:20px;color:var(--danger);">${esc(err.message)}</div>`;
    }
  }

  async function commitSmartTemplate(projectName, updateId) {
    const name = document.getElementById('stplNameIn')?.value.trim();
    const description = document.getElementById('stplDescIn')?.value.trim();
    const st = document.getElementById('stplStatus');
    st.textContent = 'Saving clean template...';
    const res = await fetch(`/api/templates/from-project/${encodeURIComponent(projectName)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description, updateId })
    });
    const data = await res.json();
    if (!res.ok || data.error) { st.textContent = data.error || 'Failed'; st.style.color = 'var(--danger)'; return; }
    smartTplModal.classList.remove('open');
    await refreshSavedTemplates();
    setStatus(`Template saved: ${data.template.name}`, 'ok');
  }

  document.getElementById('stplCloseBtn').onclick = () => smartTplModal.classList.remove('open');
  document.getElementById('stplCancelBtn').onclick = () => smartTplModal.classList.remove('open');
  smartTplModal.addEventListener('click', (e) => { if (e.target === smartTplModal) smartTplModal.classList.remove('open'); });

  // Inject "My Templates" Tab into Pack 5's Create Project Studio (#createStudioModal)
  async function refreshSavedTemplates() {
    try {
      const res = await fetch('/api/templates');
      if (res.ok) savedTemplates = await res.json();
      renderMyTemplatesGrid();
    } catch {}
  }

  function renderMyTemplatesGrid() {
    const grid = document.getElementById('myTplGrid');
    const badge = document.getElementById('myTplTabCnt');
    if (badge) badge.textContent = savedTemplates.length ? ` (${savedTemplates.length})` : '';
    if (!grid) return;
    grid.innerHTML = '';

    if (!savedTemplates.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;padding:18px;text-align:center;color:var(--muted);font-size:12px;">No saved templates yet. Tap <b>Scan Projects</b> above to automatically extract clean, writing-free templates from your existing work!</div>';
      selectedCustomTplId = null;
      return;
    }

    if (!selectedCustomTplId || !savedTemplates.some(t => t.id === selectedCustomTplId)) {
      selectedCustomTplId = savedTemplates[0].id;
    }

    savedTemplates.forEach(t => {
      const card = document.createElement('div');
      card.className = 'my-tpl-card' + (t.id === selectedCustomTplId ? ' active' : '');
      card.innerHTML = `
        <button class="my-tpl-del" title="Delete template">&#10005;</button>
        <b style="font-size:12.5px;padding-right:18px;">${esc(t.name)}</b>
        <span style="font-size:11px;color:var(--muted);line-height:1.35;">${esc(t.description || t.category)}</span>
        <div class="stpl-tags" style="margin-top:2px;">${(t.tags || []).slice(0, 3).map(x => `<span class="stpl-tag">${esc(x)}</span>`).join('')}</div>
      `;
      card.onclick = (e) => {
        if (e.target.closest('.my-tpl-del')) return;
        selectedCustomTplId = t.id;
        renderMyTemplatesGrid();
      };
      card.querySelector('.my-tpl-del').onclick = async (e) => {
        e.stopPropagation();
        if (!(await window.lsConfirm(`Delete template "${t.name}"?`))) return;
        await fetch(`/api/templates/${encodeURIComponent(t.id)}`, { method: 'DELETE' });
        await refreshSavedTemplates();
      };
      grid.appendChild(card);
    });
  }

  function wireCreateStudioMyTemplates() {
    const modal = document.getElementById('createStudioModal');
    if (!modal || document.getElementById('myTplTabBtn')) return;
    const tabsBar = modal.querySelector('.cstudio-tabs');
    const body = modal.querySelector('.cstudio-body');
    const submitBtn = document.getElementById('csSubmitBtn');
    if (!tabsBar || !body || !submitBtn) return;

    const myTab = document.createElement('button');
    myTab.id = 'myTplTabBtn';
    myTab.className = 'cstudio-tab';
    myTab.dataset.tab = 'my-templates';
    myTab.innerHTML = 'My Templates<span id="myTplTabCnt"></span>';
    tabsBar.insertBefore(myTab, tabsBar.children[1] || null);

    const myPane = document.createElement('div');
    myPane.id = 'myTplPane';
    myPane.className = 'cstudio-pane';
    myPane.dataset.tab = 'my-templates';
    myPane.innerHTML = `
      <div style="display:flex;gap:7px;align-items:center;">
        <input id="csMyTplProjName" placeholder="New project name (e.g. Thesis_Final)" style="flex:1;" />
        <button id="scanProjectsForTplBtn" class="ghost-btn" style="height:32px;font-size:11.5px;" title="Scan existing projects for new reusable templates">&#10024; Scan Projects</button>
      </div>
      <div id="myTplDiscoverBox" style="display:none;flex-direction:column;gap:6px;"></div>
      <div id="myTplGrid" class="tpl-grid"></div>
    `;
    body.appendChild(myPane);

    // Coordinate active state cleanly with Pack 5's existing 3 tabs
    const allTabs = () => modal.querySelectorAll('.cstudio-tab');
    const allPanes = () => modal.querySelectorAll('.cstudio-pane');

    myTab.onclick = async () => {
      allTabs().forEach(t => t.classList.toggle('active', t === myTab));
      allPanes().forEach(p => p.classList.toggle('active', p === myPane));
      submitBtn.textContent = 'Create from Template';
      document.getElementById('csStatusMsg').textContent = '';
      await refreshSavedTemplates();
    };
    modal.querySelectorAll('.cstudio-tab:not(#myTplTabBtn)').forEach(t => {
      t.addEventListener('click', () => {
        myTab.classList.remove('active');
        myPane.classList.remove('active');
      });
    });

    // Smart Discovery Scanner inside My Templates tab
    document.getElementById('scanProjectsForTplBtn').onclick = async () => {
      const box = document.getElementById('myTplDiscoverBox');
      box.style.display = 'flex';
      box.innerHTML = '<div style="font-size:12px;color:var(--muted);padding:6px;">Scanning all projects for unique templates...</div>';
      const res = await fetch('/api/templates/discover');
      const items = res.ok ? await res.json() : [];
      const newOnes = items.filter(x => x.isNewTemplate);
      if (!newOnes.length) {
        box.innerHTML = '<div style="font-size:12px;color:var(--success);padding:6px;">All your projects\' templates are already saved!</div>';
        return;
      }
      box.innerHTML = `<div style="font-size:11.5px;font-weight:600;color:var(--text);">Found ${newOnes.length} new reusable template${newOnes.length === 1 ? '' : 's'} (auto-stripped &amp; named):</div>`;
      newOnes.forEach(item => {
        const row = document.createElement('div');
        row.className = 'disc-row';
        row.innerHTML = `
          <div style="flex:1;min-width:0;">
            <b>${esc(item.suggestedName)}</b>
            <div style="font-size:11px;color:var(--muted);">From <code>${esc(item.project)}</code> · ${item.fileCount} clean files</div>
          </div>
          <button class="primary" style="height:26px;font-size:11px;">Review &amp; Save</button>
        `;
        row.querySelector('button').onclick = () => openSaveSmartTemplate(item.project);
        box.appendChild(row);
      });
    };

    // Intercept Submit when My Templates tab is active
    submitBtn.addEventListener('click', async (e) => {
      if (!myPane.classList.contains('active')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const msg = document.getElementById('csStatusMsg');
      if (!selectedCustomTplId) { msg.textContent = 'Select or save a template first.'; msg.style.color = 'var(--warn)'; return; }
      const projName = document.getElementById('csMyTplProjName').value.trim();
      if (!projName) { msg.textContent = 'Enter a name for the new project.'; msg.style.color = 'var(--warn)'; return; }

      submitBtn.disabled = true;
      msg.style.color = 'var(--muted)';
      msg.textContent = 'Creating project from template...';
      try {
        const res = await fetch(`/api/templates/${encodeURIComponent(selectedCustomTplId)}/instantiate`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: projName })
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || 'Creation failed');
        modal.classList.remove('open');
        const homeEl = document.getElementById('homeOverlay');
        if (homeEl) homeEl.classList.remove('open');
        await loadProjects(data.name);
        if (data.mainFile && data.mainFile !== currentFile) {
          try { await openFile(data.mainFile); } catch {}
        }
        cm.refresh();
        setStatus(`Created ${data.name} from template`, 'ok');
      } catch (err) {
        msg.textContent = err.message;
        msg.style.color = 'var(--danger)';
      } finally {
        submitBtn.disabled = false;
      }
    }, true);

    refreshSavedTemplates();
  }
  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(wireCreateStudioMyTemplates, 30);
  } else {
    setTimeout(wireCreateStudioMyTemplates, 250);
  }

  // Add "Save as Smart Template" icon button on every Home Dashboard Project Card
  const homeBody = document.getElementById('homeBody');
  function decorateCardsWithTemplateBtn() {
    if (!homeBody) return;
    homeBody.querySelectorAll('.proj-card, .proj-row').forEach(el => {
      const nameEl = el.querySelector('.proj-name');
      const actions = el.querySelector('.proj-actions');
      if (!nameEl || !actions || actions.querySelector('.save-tpl-btn')) return;
      const projName = nameEl.textContent.trim();
      const btn = document.createElement('button');
      btn.className = 'save-tpl-btn';
      btn.title = 'Save as Smart Reusable Template (strips all writings)';
      btn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
      btn.onclick = (e) => { e.stopPropagation(); openSaveSmartTemplate(projName); };
      actions.insertBefore(btn, actions.firstChild);
    });
  }
  if (homeBody) {
    new MutationObserver(() => decorateCardsWithTemplateBtn()).observe(homeBody, { childList: true });
    if (window.LSBus && typeof window.LSBus.onReady === 'function') {
      window.LSBus.onReady(decorateCardsWithTemplateBtn, 35);
    } else {
      setTimeout(decorateCardsWithTemplateBtn, 300);
    }
  }

  // =========================================================================
  // 4. ONE-TAP FULL WORKSPACE BACKUP & RESTORE (Home Dashboard)
  // =========================================================================
  const homeNewProjBtn = document.getElementById('homeNewProjBtn');
  if (homeNewProjBtn && homeNewProjBtn.parentNode && !document.getElementById('homeBackupBtn')) {
    const bkBtn = document.createElement('button');
    bkBtn.id = 'homeBackupBtn';
    bkBtn.className = 'ghost-btn';
    bkBtn.style.height = '32px';
    bkBtn.title = 'One-Tap Full Workspace Backup & Restore';
    bkBtn.innerHTML =
      '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
      '<span>Backup</span>';
    bkBtn.onclick = () => openBackupModal();
    const importBtn = document.getElementById('homeImportZipProjBtn');
    homeNewProjBtn.parentNode.insertBefore(bkBtn, importBtn || homeNewProjBtn);
  }

  const backupModal = document.createElement('div');
  backupModal.id = 'backupModal';
  backupModal.className = 'modal-bg';
  backupModal.innerHTML = `
    <div class="modal p13-modal" style="width:560px !important;">
      <div class="p13-head">
        <h3>Full Workspace Backup &amp; Restore</h3>
        <div class="spacer"></div>
        <button id="bkCloseBtn" class="icon-btn">&#10005;</button>
      </div>
      <div class="p13-body">
        <div class="bk-stats">
          <div class="bk-stat"><b id="bkCntProj">–</b><span>Projects</span></div>
          <div class="bk-stat"><b id="bkCntTpl">–</b><span>Smart Templates</span></div>
          <div class="bk-stat"><b id="bkCntSnip">–</b><span>Custom Snippets</span></div>
        </div>
        <div style="font-size:12px;color:var(--muted);line-height:1.5;">
          Downloads one dated <code>.zip</code> archive with all your projects (excluding cache/build junk), saved reusable templates, version history, and custom snippets.
        </div>
        <button id="bkDownloadBtn" class="primary" style="height:36px;font-size:13px;">&#11015; Download Full Workspace Backup (.zip)</button>
        <div style="border-top:1px solid var(--border);padding-top:11px;display:flex;flex-direction:column;gap:8px;">
          <b style="font-size:12.5px;">Local Full Backup (.json)</b>
          <div style="font-size:11.5px;color:var(--muted);line-height:1.45;">Save or restore all local projects, templates, snippets, and app settings in a single <code>.json</code> file on your device so clearing cache never loses your work.</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="bkExportJsonBtn" class="ghost-btn" style="height:32px;font-size:12px;">Export Full Backup (.json)</button>
            <button type="button" id="bkImportJsonBtn" class="ghost-btn" style="height:32px;font-size:12px;">Import Backup (.json)</button>
            <input id="bkImportJsonFile" type="file" accept=".json,application/json" hidden />
          </div>
          <span id="bkJsonStatus" style="font-size:11.5px;color:var(--muted);min-height:14px;"></span>
        </div>
        <div style="border-top:1px solid var(--border);padding-top:12px;display:flex;flex-direction:column;gap:9px;">
          <b style="font-size:12.5px;">Restore from Backup or Project Archive (.zip)</b>
          <div style="font-size:11.5px;color:var(--muted);">Pick any backup or multi-project <code>.zip</code> — we scan it first so you can restore <b>all</b> projects or pick only specific ones safely.</div>
          <div id="bkDropZone" class="dropzone compact" style="padding:11px 13px;border-width:1.5px;">
            <div style="display:flex;flex-direction:column;gap:2px;min-width:0;">
              <b id="bkDropTitle" style="font-size:12.5px;">Tap or drop a backup .zip here</b>
              <span id="bkDropSub" style="font-size:11px;">Supports full LoTusX backups, multi-project ZIPs, or single projects</span>
            </div>
            <button type="button" id="bkPickBtn" class="ghost-btn" style="height:28px;font-size:11.5px;flex-shrink:0;">Choose .zip</button>
            <input id="bkRestoreFile" type="file" accept=".zip,application/zip,application/x-zip-compressed" hidden />
          </div>

          <div id="bkScanBox" class="zscan-box">
            <div class="zscan-head">
              <span id="bkKindBadge" class="zscan-badge backup">Workspace Backup</span>
              <span id="bkMetaTxt" style="font-size:11px;color:var(--muted);"></span>
            </div>
            <div class="zscan-toolbar">
              <input id="bkFilterIn" placeholder="Filter projects..." style="flex:1;min-width:120px;height:27px;font-size:11.5px;" />
              <button type="button" id="bkSelAllBtn" class="ghost-btn" style="height:25px;font-size:11px;padding:0 8px;">Select All</button>
              <button type="button" id="bkSelNoneBtn" class="ghost-btn" style="height:25px;font-size:11px;padding:0 8px;">None</button>
            </div>
            <div id="bkProjList" class="zscan-list" style="max-height:175px;"></div>
            <div id="bkExtras" class="zscan-extras" style="display:none;"></div>
            <div class="zscan-opts">
              <span>If name exists:</span>
              <select id="bkColSel" style="height:26px;font-size:11.5px;">
                <option value="rename">Keep both (_restored — Safe)</option>
                <option value="skip">Skip existing</option>
                <option value="overwrite">Replace existing (safety backup)</option>
              </select>
            </div>
            <button type="button" id="bkRestoreBtn" class="primary" style="height:34px;font-size:12.5px;">Restore Selected</button>
          </div>

          <span id="bkStatus" style="font-size:12px;color:var(--muted);"></span>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(backupModal);

  const bkSafeJson = async (url, opts) => {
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
  const bkFmtBytes = (b) => {
    const n = Number(b) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  };

  let bkScan = null;
  let bkSelIds = new Set();
  let bkBusy = false;

  async function cancelBkScan() {
    if (!bkScan || !bkScan.token) return;
    const tok = bkScan.token;
    bkScan = null;
    bkSelIds.clear();
    try {
      await fetch('/api/import/cancel-zip', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tok })
      });
    } catch {}
  }

  function resetBkScanUi() {
    document.getElementById('bkScanBox').classList.remove('show');
    document.getElementById('bkRestoreFile').value = '';
    document.getElementById('bkFilterIn').value = '';
    document.getElementById('bkDropTitle').textContent = 'Tap or drop a backup .zip here';
    document.getElementById('bkDropSub').textContent = 'Supports full LoTusX backups, multi-project ZIPs, or single projects';
  }

  async function refreshBackupStats() {
    try {
      const { ok, data: s } = await bkSafeJson('/api/workspace/stats');
      if (ok && typeof s.projects === 'number') {
        document.getElementById('bkCntProj').textContent = s.projects;
        document.getElementById('bkCntTpl').textContent = s.templates;
        document.getElementById('bkCntSnip').textContent = s.snippets;
      }
    } catch {}
  }

  function updateBkRestoreBtn() {
    const btn = document.getElementById('bkRestoreBtn');
    if (!bkScan) return;
    const total = bkScan.projects.length;
    const cnt = bkSelIds.size;
    const hasExtra = Boolean(
      document.getElementById('bkIncTpl')?.checked ||
      document.getElementById('bkIncSnip')?.checked ||
      document.getElementById('bkIncHist')?.checked
    );
    btn.disabled = bkBusy || (cnt === 0 && !hasExtra);
    if (cnt === total && total > 1) btn.textContent = `Restore All (${total} Projects)`;
    else if (cnt > 0) btn.textContent = `Restore ${cnt} Selected Project${cnt === 1 ? '' : 's'}`;
    else if (hasExtra) btn.textContent = 'Restore Selected Extras';
    else btn.textContent = 'Select at least 1 item';
  }

  function renderBkProjectList() {
    if (!bkScan) return;
    const listEl = document.getElementById('bkProjList');
    const q = (document.getElementById('bkFilterIn').value || '').trim().toLowerCase();
    const filtered = bkScan.projects.filter(p => !q || p.name.toLowerCase().includes(q));
    listEl.innerHTML = '';
    if (!filtered.length) {
      listEl.innerHTML = '<div style="padding:12px;text-align:center;font-size:11.5px;color:var(--muted);">No projects match that filter.</div>';
      updateBkRestoreBtn();
      return;
    }
    filtered.forEach(p => {
      const checked = bkSelIds.has(p.id);
      const row = document.createElement('label');
      row.className = 'zscan-item' + (checked ? ' selected' : '');
      row.innerHTML = `
        <input type="checkbox" ${checked ? 'checked' : ''} style="accent-color:var(--accent);flex-shrink:0;" />
        <div class="zscan-item-meta">
          <b title="${esc(p.name)}">${esc(p.name)}</b>
          <span>${p.fileCount} file${p.fileCount === 1 ? '' : 's'} · ${bkFmtBytes(p.totalBytes)}${p.mainTex ? ' · ' + esc(p.mainTex.split('/').pop()) : ''}</span>
        </div>
        ${p.hasHistory ? '<span class="zscan-pill">History</span>' : ''}
        ${p.existsLocally ? '<span class="zscan-pill warn">Exists</span>' : ''}
      `;
      row.querySelector('input').onchange = (e) => {
        if (e.target.checked) bkSelIds.add(p.id);
        else bkSelIds.delete(p.id);
        row.classList.toggle('selected', e.target.checked);
        updateBkRestoreBtn();
      };
      listEl.appendChild(row);
    });
    updateBkRestoreBtn();
  }

  async function scanBackupZip(file) {
    if (!file || bkBusy) return;
    await cancelBkScan();
    const st = document.getElementById('bkStatus');
    st.textContent = `Scanning ${file.name} (${bkFmtBytes(file.size)})...`;
    st.style.color = 'var(--muted)';
    document.getElementById('bkDropTitle').textContent = file.name;
    document.getElementById('bkDropSub').textContent = bkFmtBytes(file.size) + ' — tap to pick another .zip';

    try {
      const fd = new FormData();
      fd.append('zip', file);
      const { ok, data } = await bkSafeJson('/api/import/scan-zip', { method: 'POST', body: fd });
      if (!ok) throw new Error(data.error || 'Could not inspect this .zip file.');
      bkScan = data;
      bkSelIds = new Set((data.projects || []).map(p => p.id));

      const badge = document.getElementById('bkKindBadge');
      const isBackup = data.kind === 'workspace-backup';
      badge.className = 'zscan-badge' + (isBackup ? ' backup' : '');
      badge.textContent = isBackup
        ? 'Workspace Backup'
        : (data.projects.length === 1 ? 'Single Project' : `Multi-Project Archive (${data.projects.length})`);

      const dateStr = data.manifest?.createdAt ? `Backed up ${new Date(data.manifest.createdAt).toLocaleDateString()} · ` : '';
      document.getElementById('bkMetaTxt').textContent = `${dateStr}${data.projects.length} project(s)`;
      document.getElementById('bkFilterIn').style.display = data.projects.length > 4 ? '' : 'none';

      const ex = data.extras || {};
      const checks = [];
      if (ex.templatesCount > 0) checks.push(`<label><input id="bkIncTpl" type="checkbox" checked style="accent-color:var(--accent);" /> Templates (${ex.templatesCount})</label>`);
      if (ex.snippetsCount > 0) checks.push(`<label><input id="bkIncSnip" type="checkbox" checked style="accent-color:var(--accent);" /> Snippets (${ex.snippetsCount})</label>`);
      if (ex.historyProjectCount > 0) checks.push(`<label><input id="bkIncHist" type="checkbox" checked style="accent-color:var(--accent);" /> History (${ex.historyProjectCount} proj)</label>`);
      const extrasEl = document.getElementById('bkExtras');
      if (checks.length) {
        extrasEl.innerHTML = checks.join('');
        extrasEl.style.display = 'flex';
        extrasEl.querySelectorAll('input').forEach(c => c.addEventListener('change', updateBkRestoreBtn));
      } else {
        extrasEl.innerHTML = '';
        extrasEl.style.display = 'none';
      }

      renderBkProjectList();
      document.getElementById('bkScanBox').classList.add('show');
      st.textContent = `Ready! Keep all checked or pick only the projects you want to restore.`;
      st.style.color = 'var(--success)';
    } catch (err) {
      document.getElementById('bkScanBox').classList.remove('show');
      st.textContent = err.message || 'Could not inspect this .zip file.';
      st.style.color = 'var(--danger)';
    }
  }

  async function openBackupModal() {
    await cancelBkScan();
    resetBkScanUi();
    document.getElementById('bkStatus').textContent = '';
    backupModal.classList.add('open');
    await refreshBackupStats();
  }
  async function closeBackupModal() {
    backupModal.classList.remove('open');
    await cancelBkScan();
    resetBkScanUi();
  }

  document.getElementById('bkCloseBtn').onclick = closeBackupModal;
  backupModal.addEventListener('click', (e) => { if (e.target === backupModal) closeBackupModal(); });
  document.getElementById('bkDownloadBtn').onclick = () => {
    window.__lsWebDownload('/api/workspace/backup', 'LaTeX_Studio_Backup.zip');
    document.getElementById('bkStatus').textContent = 'Backup download started!';
    document.getElementById('bkStatus').style.color = 'var(--success)';
  };
  const bkJsonStatus = document.getElementById('bkJsonStatus');
  const bkExportJsonBtn = document.getElementById('bkExportJsonBtn');
  const bkImportJsonBtn = document.getElementById('bkImportJsonBtn');
  const bkImportJsonFile = document.getElementById('bkImportJsonFile');
  if (bkExportJsonBtn) {
    bkExportJsonBtn.onclick = () => {
      if (typeof window.exportFullJsonBackup === 'function') {
        window.exportFullJsonBackup(bkJsonStatus);
      }
    };
  }
  if (bkImportJsonBtn && bkImportJsonFile) {
    bkImportJsonBtn.onclick = () => { bkImportJsonFile.value = ''; bkImportJsonFile.click(); };
    bkImportJsonFile.onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      bkImportJsonFile.value = '';
      if (!f || typeof window.importFullJsonBackup !== 'function') return;
      const ok = await window.importFullJsonBackup(f, bkJsonStatus);
      if (ok) await refreshBackupStats();
    };
  }

  const bkDrop = document.getElementById('bkDropZone');
  const bkFileIn = document.getElementById('bkRestoreFile');
  document.getElementById('bkPickBtn').onclick = (e) => { e.stopPropagation(); bkFileIn.value = ''; bkFileIn.click(); };
  bkDrop.onclick = () => { bkFileIn.value = ''; bkFileIn.click(); };
  bkFileIn.onchange = (e) => { if (e.target.files[0]) scanBackupZip(e.target.files[0]); };
  bkDrop.addEventListener('dragover', (e) => { e.preventDefault(); bkDrop.classList.add('dragover'); });
  bkDrop.addEventListener('dragleave', () => bkDrop.classList.remove('dragover'));
  bkDrop.addEventListener('drop', (e) => {
    e.preventDefault();
    bkDrop.classList.remove('dragover');
    if (e.dataTransfer.files[0]) scanBackupZip(e.dataTransfer.files[0]);
  });

  document.getElementById('bkFilterIn').addEventListener('input', renderBkProjectList);
  document.getElementById('bkSelAllBtn').onclick = () => {
    if (!bkScan) return;
    bkSelIds = new Set(bkScan.projects.map(p => p.id));
    renderBkProjectList();
  };
  document.getElementById('bkSelNoneBtn').onclick = () => {
    bkSelIds.clear();
    renderBkProjectList();
  };

  document.getElementById('bkRestoreBtn').onclick = async () => {
    if (!bkScan || bkBusy) return;
    const st = document.getElementById('bkStatus');
    const btn = document.getElementById('bkRestoreBtn');
    bkBusy = true;
    btn.disabled = true;
    st.textContent = 'Restoring selected workspace items...';
    st.style.color = 'var(--muted)';

    try {
      const { ok, data } = await bkSafeJson('/api/import/commit-zip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: bkScan.token,
          selectedProjects: [...bkSelIds],
          selectAll: false,
          collisionMode: document.getElementById('bkColSel').value || 'rename',
          includeTemplates: Boolean(document.getElementById('bkIncTpl')?.checked),
          includeSnippets: Boolean(document.getElementById('bkIncSnip')?.checked),
          includeHistory: Boolean(document.getElementById('bkIncHist')?.checked)
        })
      });
      if (!ok) throw new Error(data.error || 'Restore failed');
      bkScan = null;
      bkSelIds.clear();
      resetBkScanUi();

      const parts = [];
      if (data.projectsRestored) parts.push(`${data.projectsRestored} project(s)`);
      if (data.templatesRestored) parts.push(`${data.templatesRestored} template(s)`);
      if (data.snippetsMerged) parts.push(`${data.snippetsMerged} snippet(s)`);
      if (data.historyRestored) parts.push(`${data.historyRestored} history file(s)`);
      st.textContent = `Restored ${parts.join(', ') || 'items'}!`;
      st.style.color = 'var(--success)';

      await loadProjects(currentProject);
      if (typeof window.renderHomeDashboard === 'function') await window.renderHomeDashboard();
      await refreshSavedTemplates();
      await refreshCustomSnippets();
      await refreshBackupStats();
    } catch (err) {
      st.textContent = err.message || 'Restore failed';
      st.style.color = 'var(--danger)';
    } finally {
      bkBusy = false;
      updateBkRestoreBtn();
    }
  };

  if (window.LSBus) {
    window.LSBus.on('workspace-imported', async () => {
      await refreshSavedTemplates();
      await refreshCustomSnippets();
    });
  }

  // Global Shortcuts: Ctrl+Shift+K (Custom Snippets), Esc closes Pack 13 modals
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSnippetManager();
    } else if (e.key === 'Escape') {
      if (snipModal.classList.contains('open')) snipModal.classList.remove('open');
      if (smartTplModal.classList.contains('open')) smartTplModal.classList.remove('open');
      if (backupModal.classList.contains('open')) closeBackupModal();
    }
  }, true);
})();
