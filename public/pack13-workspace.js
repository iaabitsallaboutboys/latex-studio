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

    #fileList .file-item .ft-item-acts {
      display: none; align-items: center; gap: 1px; margin-left: auto; flex-shrink: 0;
    }
    #fileList .file-item:hover .ft-item-acts,
    #fileList .file-item.active .ft-item-acts { display: inline-flex; }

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
      background: var(--accent-soft); color: #c7d2fe; font-weight: 600;
    }
    [data-theme="light"] .snip-cat { color: var(--accent); }
    .snip-code-prev {
      font-family: monospace; font-size: 11.2px; color: var(--muted);
      white-space: pre-wrap; max-height: 48px; overflow: hidden;
    }
    .custom-snip-chip {
      border-color: rgba(129, 140, 248, 0.36) !important;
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
    const raw = (await window.lsPrompt(`New file inside "${folderPath}/" (e.g. chapter4.tex):`));
    if (!raw || !raw.trim()) return;
    const rel = `${folderPath}/${raw.trim().replace(/^\/+/, '')}`;
    const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/file?name=${encodeURIComponent(rel)}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: rel.endsWith('.tex') ? `% ${rel}\n` : '' })
    });
    if (!res.ok) return (await window.lsAlert('Could not create file'));
    await loadFiles();
    await openFile(rel);
  }

  async function promptRenamePath(oldPath, isDir = false) {
    if (!currentProject) return;
    const next = (await window.lsPrompt(`Rename or move "${oldPath}" to:`, oldPath));
    if (!next || !next.trim() || next.trim() === oldPath) return;
    const newPath = next.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/rename`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oldPath, newPath })
    });
    const data = await res.json();
    if (!res.ok || data.error) return (await window.lsAlert(data.error || 'Rename failed'));

    const reopen = (!isDir && currentFile === oldPath)
      ? newPath
      : (isDir && currentFile && currentFile.startsWith(oldPath + '/'))
        ? newPath + currentFile.slice(oldPath.length)
        : null;

    await loadFiles();
    if (reopen) await openFile(reopen);
    setStatus(`Moved → ${newPath}`, 'ok');
  }

  async function duplicateFilePath(filePath) {
    if (!currentProject) return;
    const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/duplicate-file`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath })
    });
    const data = await res.json();
    if (!res.ok || data.error) return (await window.lsAlert(data.error || 'Duplicate failed'));
    await loadFiles();
    if (data.newPath) await openFile(data.newPath);
    setStatus(`Duplicated → ${data.newPath.split('/').pop()}`, 'ok');
  }

  function enhanceFileItemNode(row, displayName) {
    if (!row) return;
    const fullPath = row.dataset.name;
    row.title = fullPath;

    // Update visible text span to basename when nested inside a folder
    const nameSpan = row.querySelector('.file-name, span:not(.file-root-badge):not(.file-del)');
    if (nameSpan && displayName) nameSpan.textContent = displayName;

    if (!row.querySelector('.ft-item-acts')) {
      const acts = document.createElement('span');
      acts.className = 'ft-item-acts';
      acts.innerHTML = `
        <button class="ft-mini-btn ft-ren" title="Rename / Move">&#9998;</button>
        <button class="ft-mini-btn ft-dup" title="Duplicate file">&#10697;</button>
      `;
      acts.querySelector('.ft-ren').onclick = (e) => { e.stopPropagation(); promptRenamePath(fullPath, false); };
      acts.querySelector('.ft-dup').onclick = (e) => { e.stopPropagation(); duplicateFilePath(fullPath); };
      const delBtn = row.querySelector('.file-del');
      row.insertBefore(acts, delBtn || null);
    }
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
        head.querySelector('.f-ren').onclick = (e) => { e.stopPropagation(); promptRenamePath(d.fullPath, true); };
        head.querySelector('.f-del').onclick = async (e) => {
          e.stopPropagation();
          if (!(await window.lsConfirm(`Delete folder "${d.fullPath}" and everything inside it?`))) return;
          await fetch(`/api/projects/${encodeURIComponent(currentProject)}/rmdir?path=${encodeURIComponent(d.fullPath)}`, { method: 'DELETE' });
          await loadFiles();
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

  const origLoadFiles13 = window.loadFiles;
  if (typeof origLoadFiles13 === 'function') {
    window.loadFiles = async function() {
      await origLoadFiles13();
      await buildCollapsibleFolderTree();
    };
  }
  setTimeout(() => { if (currentProject) buildCollapsibleFolderTree(); }, 500);

  // =========================================================================
  // 2. CUSTOM SNIPPET MANAGER (Persistent + $0 / $SEL + Quick Bar Sync)
  // =========================================================================
  let customSnippets = [];
  let editingSnipId = null;

  async function insertSmartSnippet(body) {
    if (!currentFile || isBinary(currentFile)) return (await window.lsAlert('Open a .tex file first.'));
    const sel = cm.getSelection() || '';
    let text = String(body || '').replace(/\$SEL/g, sel);
    const cursorMarker = text.indexOf('$0');
    const from = cm.getCursor('from');
    if (cursorMarker !== -1) text = text.slice(0, cursorMarker) + text.slice(cursorMarker + 2);
    cm.replaceSelection(text, 'around');
    if (cursorMarker !== -1) {
      const startIdx = cm.indexFromPos(from);
      const targetPos = cm.posFromIndex(startIdx + cursorMarker);
      cm.setCursor(targetPos);
    }
    cm.focus();
  }

  function injectSnippetsIntoQuickBar() {
    const bar = document.getElementById('snippetBar')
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
  setTimeout(wireCreateStudioMyTemplates, 250);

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
    setTimeout(decorateCardsWithTemplateBtn, 300);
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
    <div class="modal p13-modal" style="width:520px !important;">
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
        <div style="border-top:1px solid var(--border);padding-top:12px;display:flex;flex-direction:column;gap:8px;">
          <b style="font-size:12.5px;">Restore from a Backup (.zip)</b>
          <div style="font-size:11.5px;color:var(--muted);">Safely imports projects (renaming any collisions as <code>_restored</code>), templates, and snippets.</div>
          <div style="display:flex;gap:8px;align-items:center;">
            <input id="bkRestoreFile" type="file" accept=".zip,application/zip" style="flex:1;font-size:12px;" />
            <button id="bkRestoreBtn" class="ghost-btn" style="height:32px;">Restore</button>
          </div>
          <span id="bkStatus" style="font-size:12px;color:var(--muted);"></span>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(backupModal);

  async function openBackupModal() {
    document.getElementById('bkStatus').textContent = '';
    document.getElementById('bkRestoreFile').value = '';
    backupModal.classList.add('open');
    try {
      const res = await fetch('/api/workspace/stats');
      if (res.ok) {
        const s = await res.json();
        document.getElementById('bkCntProj').textContent = s.projects;
        document.getElementById('bkCntTpl').textContent = s.templates;
        document.getElementById('bkCntSnip').textContent = s.snippets;
      }
    } catch {}
  }
  document.getElementById('bkCloseBtn').onclick = () => backupModal.classList.remove('open');
  backupModal.addEventListener('click', (e) => { if (e.target === backupModal) backupModal.classList.remove('open'); });
  document.getElementById('bkDownloadBtn').onclick = () => {
    window.location.href = '/api/workspace/backup';
    document.getElementById('bkStatus').textContent = 'Backup download started!';
    document.getElementById('bkStatus').style.color = 'var(--success)';
  };
  document.getElementById('bkRestoreBtn').onclick = async () => {
    const file = document.getElementById('bkRestoreFile').files[0];
    const st = document.getElementById('bkStatus');
    if (!file) { st.textContent = 'Select a backup .zip file first.'; st.style.color = 'var(--warn)'; return; }
    st.textContent = 'Restoring workspace...'; st.style.color = 'var(--muted)';
    const fd = new FormData();
    fd.append('backup', file);
    const res = await fetch('/api/workspace/restore', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok || data.error) { st.textContent = data.error || 'Restore failed'; st.style.color = 'var(--danger)'; return; }
    st.textContent = `Restored ${data.projectsRestored} project(s), ${data.templatesRestored} template(s), ${data.snippetsMerged} snippet(s)!`;
    st.style.color = 'var(--success)';
    await loadProjects(currentProject);
    await refreshSavedTemplates();
    await refreshCustomSnippets();
  };

  // Global Shortcuts: Ctrl+Shift+K (Custom Snippets), Esc closes Pack 13 modals
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSnippetManager();
    } else if (e.key === 'Escape') {
      if (snipModal.classList.contains('open')) snipModal.classList.remove('open');
      if (smartTplModal.classList.contains('open')) smartTplModal.classList.remove('open');
      if (backupModal.classList.contains('open')) backupModal.classList.remove('open');
    }
  }, true);
})();
