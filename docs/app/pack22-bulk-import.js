(() => {
  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const BUILD_JUNK_RE = /\.(aux|bbl|blg|toc|out|nav|snm|vrb|lof|lot|fls|fdb_latexmk|log|bcf|run\.xml|synctex\.gz|xdv|idx|ilg|ind|glo|gls|acn|acr|alg)$/i;
  const ASSET_DIR_RE = /^(?:fig|figs|figure|figures|img|imgs|image|images|assets|media|bib|bibliography|styles|style|cls|sty|fonts|font|data|tables|diagrams|tikz|chapters|sections|frontmatter|backmatter|appendices|appendix|parts|src|tex|include|includes)$/i;

  const isHiddenOrSystem = (seg) => !seg || seg.startsWith('.') || seg === '__MACOSX' || seg === 'node_modules' || seg === 'Thumbs.db' || seg === 'desktop.ini';

  const fmtBytes = (b) => {
    if (!b) return '0 B';
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const style = document.createElement('style');
  style.textContent = `
    /* Fix Create Project Studio tab bar so all 5 tabs fit & scroll cleanly without clipping */
    #createStudioModal .cstudio-tabs {
      flex-wrap: nowrap !important;
      overflow-x: auto !important;
      scrollbar-width: none;
      gap: 4px !important;
    }
    #createStudioModal .cstudio-tabs::-webkit-scrollbar { display: none; }
    #createStudioModal .cstudio-tab {
      white-space: nowrap !important;
      flex-shrink: 0 !important;
      padding-left: 10px !important;
      padding-right: 10px !important;
    }

    /* Bulk Folder Importer UI */
    .bi-dropzone {
      border: 1.5px dashed var(--border-strong);
      border-radius: 12px;
      padding: 16px 14px;
      background: var(--bg);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      text-align: center;
      cursor: pointer;
      transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.16s cubic-bezier(0.34,1.56,0.64,1);
    }
    .bi-dropzone:hover,
    .bi-dropzone.dragover {
      border-color: var(--accent, #6366f1);
      background: var(--accent-soft, rgba(99, 102, 241, 0.08));
    }
    .bi-dropzone b { font-size: 13px; color: var(--text); }
    .bi-dropzone span { font-size: 11.5px; color: var(--muted); line-height: 1.4; max-width: 440px; }

    .bi-local-box {
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--bg);
      padding: 8px 11px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .bi-local-toggle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11.8px;
      font-weight: 600;
      color: var(--muted);
      cursor: pointer;
      user-select: none;
    }
    .bi-local-toggle:hover { color: var(--text); }
    .bi-local-body {
      display: none;
      flex-direction: column;
      gap: 7px;
      padding-top: 4px;
      border-top: 1px solid var(--border);
    }
    .bi-local-body.open { display: flex; }
    .bi-quick-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      max-height: 76px;
      overflow-y: auto;
    }
    .bi-qchip {
      height: 24px;
      padding: 0 8px;
      border-radius: 99px;
      border: 1px solid var(--border);
      background: var(--panel);
      color: var(--text);
      font-size: 11px;
      cursor: pointer;
      max-width: 190px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .bi-qchip:hover { border-color: var(--accent); background: var(--accent-soft); }

    .bi-opts-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 11.5px;
      color: var(--muted);
    }
    .bi-summary {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 11px;
      border-radius: 9px;
      background: var(--accent-soft, rgba(99, 102, 241, 0.12));
      border: 1px solid rgba(99, 102, 241, 0.3);
      font-size: 12px;
      color: var(--text);
      flex-wrap: wrap;
    }
    .bi-summary.show { display: flex; }

    .bi-proj-list {
      display: none;
      flex-direction: column;
      gap: 5px;
      max-height: 205px;
      overflow-y: auto;
      padding: 2px;
    }
    .bi-proj-list.show { display: flex; }
    .bi-proj-item {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 7px 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--bg);
      font-size: 12px;
      cursor: pointer;
      transition: border-color 0.14s ease, background-color 0.14s ease;
    }
    .bi-proj-item:hover { border-color: var(--border-strong); background: var(--panel-2); }
    .bi-proj-meta {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .bi-proj-meta b {
      font-size: 12.4px;
      color: var(--text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .bi-proj-meta span {
      font-size: 10.8px;
      color: var(--muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .bi-tex-pill {
      font-family: monospace;
      font-size: 10.5px;
      padding: 2px 7px;
      border-radius: 99px;
      background: var(--panel-2);
      border: 1px solid var(--border);
      color: var(--muted);
      flex-shrink: 0;
      max-width: 115px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .bi-prog-box {
      display: none;
      flex-direction: column;
      gap: 6px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--bg);
    }
    .bi-prog-box.show { display: flex; }
    .bi-prog-track {
      height: 7px;
      border-radius: 99px;
      background: var(--panel-2);
      overflow: hidden;
    }
    .bi-prog-fill {
      height: 100%;
      width: 0%;
      border-radius: 99px;
      background: linear-gradient(90deg, #6366f1, #10b981);
      transition: width 0.16s ease;
    }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // SMART CLIENT-SIDE MULTI-PROJECT DETECTOR (Browser FileList -> Projects[])
  // =========================================================================
  function detectProjectsFromBrowserFiles(rawFileItems, skipJunk) {
    // rawFileItems: [{ file, relPath }]
    let skippedJunkCount = 0;

    // Build virtual directory tree
    const root = { name: '', dirs: new Map(), files: [] };
    const ensureDir = (segs) => {
      let cur = root;
      for (const s of segs) {
        if (!cur.dirs.has(s)) cur.dirs.set(s, { name: s, dirs: new Map(), files: [] });
        cur = cur.dirs.get(s);
      }
      return cur;
    };

    for (const item of rawFileItems) {
      const cleanRel = String(item.relPath || item.file.webkitRelativePath || item.file.name)
        .replace(/\\/g, '/').replace(/^\/+/, '');
      const segs = cleanRel.split('/').filter(Boolean);
      if (!segs.length || segs.some(isHiddenOrSystem)) continue;
      const fname = segs[segs.length - 1];
      if (skipJunk && BUILD_JUNK_RE.test(fname)) { skippedJunkCount++; continue; }
      const dirNode = ensureDir(segs.slice(0, -1));
      dirNode.files.push({ name: fname, file: item.file, size: item.file.size || 0 });
    }

    const collectAll = (node, prefix = '') => {
      let arr = [];
      for (const f of node.files) {
        arr.push({ rel: prefix ? `${prefix}/${f.name}` : f.name, file: f.file, size: f.size });
      }
      for (const [dn, child] of node.dirs.entries()) {
        arr = arr.concat(collectAll(child, prefix ? `${prefix}/${dn}` : dn));
      }
      return arr;
    };

    const nodeHasTex = (node) => {
      if (node.files.some(f => f.name.toLowerCase().endsWith('.tex'))) return true;
      for (const child of node.dirs.values()) if (nodeHasTex(child)) return true;
      return false;
    };

    const detected = [];
    const pushProjectNode = (name, node) => {
      const files = collectAll(node);
      if (!files.length) return;
      const texList = files.filter(f => f.rel.toLowerCase().endsWith('.tex')).map(f => f.rel);
      const mainTex = texList.find(f => /(?:^|\/)(?:main|thesis|index)\.tex$/i.test(f)) || texList[0] || '';
      detected.push({
        id: 'bp_' + detected.length + '_' + Math.random().toString(36).slice(2, 5),
        mode: 'browser',
        name: name || 'Imported_Project',
        checked: true,
        files,
        fileCount: files.length,
        totalBytes: files.reduce((a, b) => a + b.size, 0),
        mainTex
      });
    };

    function walk(node, nameHint) {
      const hasDirectTex = node.files.some(f => f.name.toLowerCase().endsWith('.tex'));
      const childEntries = [...node.dirs.entries()];

      if (hasDirectTex) {
        pushProjectNode(nameHint, node);
        return;
      }

      const texChildren = childEntries.filter(([, c]) => nodeHasTex(c));

      if (texChildren.length >= 2) {
        for (const [dn, child] of childEntries) {
          if (nodeHasTex(child)) {
            walk(child, dn);
          } else if (!ASSET_DIR_RE.test(dn)) {
            const files = collectAll(child);
            if (files.length) pushProjectNode(dn, child);
          }
        }
        return;
      }

      // Single wrapper folder (e.g. Prism_Export/ -> projects/ -> ProjA, ProjB)
      if (texChildren.length === 1 && childEntries.length === 1 && node.files.length === 0) {
        walk(texChildren[0][1], texChildren[0][0]);
        return;
      }

      // Single .tex subfolder alongside asset folders (e.g. MyPaper/src/main.tex + MyPaper/figures/)
      if (texChildren.length === 1 && childEntries.every(([dn, c]) => c === texChildren[0][1] || ASSET_DIR_RE.test(dn))) {
        pushProjectNode(nameHint || texChildren[0][0], node);
        return;
      }

      for (const [dn, child] of childEntries) walk(child, dn);
    }

    // Start from top-level selected folder(s)
    if (root.dirs.size === 1 && root.files.length === 0) {
      const [[topName, topNode]] = [...root.dirs.entries()];
      walk(topNode, topName);
    } else {
      walk(root, 'Imported_Project');
    }

    // Fallback: if folder had files with no .tex at all, still offer it as 1 project
    if (!detected.length) {
      const all = collectAll(root);
      if (all.length) {
        const topName = root.dirs.size === 1 ? [...root.dirs.keys()][0] : 'Imported_Folder';
        pushProjectNode(topName, root.dirs.size === 1 ? [...root.dirs.values()][0] : root);
      }
    }

    detected.sort((a, b) => a.name.localeCompare(b.name));
    return { projects: detected, skippedJunkCount };
  }

  // Recursive Drag-and-Drop Directory Reader
  async function readDroppedEntries(dataTransferItems) {
    const out = [];
    const readEntry = (entry, prefix = '') => new Promise((resolve) => {
      if (!entry) return resolve();
      if (entry.isFile) {
        entry.file((f) => {
          out.push({ file: f, relPath: prefix ? `${prefix}/${f.name}` : f.name });
          resolve();
        }, () => resolve());
      } else if (entry.isDirectory) {
        const reader = entry.createReader();
        const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
        const readAll = () => {
          reader.readEntries(async (batch) => {
            if (!batch || !batch.length) return resolve();
            for (const child of batch) await readEntry(child, nextPrefix);
            readAll();
          }, () => resolve());
        };
        readAll();
      } else {
        resolve();
      }
    });

    for (const item of [...(dataTransferItems || [])]) {
      const entry = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
      if (entry) await readEntry(entry, '');
    }
    return out;
  }

  // =========================================================================
  // MOUNT "Import Folder(s)" TAB INTO #createStudioModal
  // =========================================================================
  let rawBrowserItems = [];
  let detectedProjects = [];
  let skippedJunkCount = 0;
  let importMode = 'browser'; // 'browser' | 'local'
  let cancelRequested = false;
  let isImporting = false;

  function wireBulkImportTab() {
    const modal = document.getElementById('createStudioModal');
    if (!modal || document.getElementById('bulkFolderTabBtn')) return;
    const tabsBar = modal.querySelector('.cstudio-tabs');
    const body = modal.querySelector('.cstudio-body');
    const submitBtn = document.getElementById('csSubmitBtn');
    if (!tabsBar || !body || !submitBtn) return;

    const tabBtn = document.createElement('button');
    tabBtn.id = 'bulkFolderTabBtn';
    tabBtn.type = 'button';
    tabBtn.className = 'cstudio-tab';
    tabBtn.dataset.tab = 'bulk-folder';
    tabBtn.textContent = 'Import Folder(s)';
    tabsBar.appendChild(tabBtn);

    const pane = document.createElement('div');
    pane.id = 'bulkFolderPane';
    pane.className = 'cstudio-pane';
    pane.dataset.tab = 'bulk-folder';
    pane.innerHTML = `
      <input id="biDirInput" type="file" webkitdirectory directory multiple style="display:none;" />
      <div id="biDropZone" class="bi-dropzone">
        <svg class="ic" style="width:28px;height:28px;color:var(--accent-hover);" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><polyline points="9 14 12 11 15 14"/></svg>
        <b>Choose One Major Folder (Loads All Projects Inside)</b>
        <span>Pick your extracted Prism folder — LoTusX Studio automatically detects every project subfolder and uploads them cleanly in batches.</span>
        <button id="biPickBtn" type="button" class="primary" style="height:31px;padding:0 14px;font-size:12px;margin-top:2px;">&#128193; Select Folder</button>
      </div>

      <div id="biLocalBox" class="bi-local-box">
        <div id="biLocalToggle" class="bi-local-toggle">
          <span>&#9889; Huge folder on tablet? Copy directly from storage (Instant, Zero Upload)</span>
          <span id="biLocalChev">&#9662;</span>
        </div>
        <div id="biLocalBody" class="bi-local-body">
          <div style="display:flex;gap:6px;">
            <input id="biLocalPathIn" placeholder="/sdcard/Download/Your_Prism_Folder" style="flex:1;height:30px;font-size:12px;font-family:monospace;" />
            <button id="biScanLocalBtn" type="button" class="ghost-btn" style="height:30px;font-size:11.5px;">Scan</button>
          </div>
          <div id="biQuickFolders" class="bi-quick-chips"></div>
        </div>
      </div>

      <div class="bi-opts-row">
        <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
          <input id="biSkipJunkChk" type="checkbox" checked style="accent-color:var(--accent);" />
          Skip build junk (<code>.aux</code>, <code>.log</code>, <code>.out</code>…)
        </label>
        <label style="display:inline-flex;align-items:center;gap:6px;">
          <span>If exists:</span>
          <select id="biCollisionSel" style="height:27px;font-size:11.5px;">
            <option value="rename">Rename (Project_2)</option>
            <option value="skip">Skip existing</option>
            <option value="overwrite">Overwrite</option>
          </select>
        </label>
      </div>

      <div id="biSummary" class="bi-summary">
        <span id="biSummaryTxt"></span>
        <div style="display:flex;gap:5px;">
          <button id="biSelAllBtn" type="button" class="ghost-btn" style="height:23px;font-size:10.5px;padding:0 7px;">All</button>
          <button id="biSelNoneBtn" type="button" class="ghost-btn" style="height:23px;font-size:10.5px;padding:0 7px;">None</button>
        </div>
      </div>

      <div id="biProjList" class="bi-proj-list"></div>

      <div id="biProgBox" class="bi-prog-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.8px;">
          <span id="biProgTxt" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Preparing...</span>
          <button id="biCancelBtn" type="button" class="ghost-btn" style="height:23px;font-size:10.5px;color:var(--danger);">Cancel</button>
        </div>
        <div class="bi-prog-track"><div id="biProgFill" class="bi-prog-fill"></div></div>
      </div>
    `;
    body.appendChild(pane);

    const dirInput = document.getElementById('biDirInput');
    const dropZone = document.getElementById('biDropZone');
    const pickBtn = document.getElementById('biPickBtn');
    const skipJunkChk = document.getElementById('biSkipJunkChk');
    const colSel = document.getElementById('biCollisionSel');
    const summaryEl = document.getElementById('biSummary');
    const summaryTxt = document.getElementById('biSummaryTxt');
    const listEl = document.getElementById('biProjList');
    const progBox = document.getElementById('biProgBox');
    const progTxt = document.getElementById('biProgTxt');
    const progFill = document.getElementById('biProgFill');

    const allTabs = () => modal.querySelectorAll('.cstudio-tab');
    const allPanes = () => modal.querySelectorAll('.cstudio-pane');

    function updateSubmitLabel() {
      if (!pane.classList.contains('active')) return;
      const selected = detectedProjects.filter(p => p.checked);
      submitBtn.textContent = selected.length > 1
        ? `Import ${selected.length} Projects`
        : (selected.length === 1 ? 'Import 1 Project' : 'Import Folder(s)');
    }

    function renderDetectedList() {
      const selected = detectedProjects.filter(p => p.checked);
      const totalFiles = selected.reduce((a, p) => a + p.fileCount, 0);
      const totalBytes = selected.reduce((a, p) => a + p.totalBytes, 0);

      if (!detectedProjects.length) {
        summaryEl.classList.remove('show');
        listEl.classList.remove('show');
        listEl.innerHTML = '';
        updateSubmitLabel();
        return;
      }

      summaryEl.classList.add('show');
      const junkNote = skippedJunkCount > 0 ? ` · ${skippedJunkCount} junk skipped` : '';
      const modeTag = importMode === 'local' ? '⚡ Instant Disk' : '📁 Folder';
      summaryTxt.innerHTML = `<b>${selected.length}/${detectedProjects.length} project${detectedProjects.length === 1 ? '' : 's'}</b> (${totalFiles} files · ${fmtBytes(totalBytes)}${junkNote}) · ${modeTag}`;

      listEl.classList.add('show');
      listEl.innerHTML = '';
      detectedProjects.forEach((proj, idx) => {
        const row = document.createElement('label');
        row.className = 'bi-proj-item';
        row.innerHTML = `
          <input type="checkbox" ${proj.checked ? 'checked' : ''} style="accent-color:var(--accent);flex-shrink:0;" />
          <div class="bi-proj-meta">
            <b title="${esc(proj.name)}">${esc(proj.name)}</b>
            <span>${proj.fileCount} file${proj.fileCount === 1 ? '' : 's'} · ${fmtBytes(proj.totalBytes)}</span>
          </div>
          ${proj.mainTex ? `<span class="bi-tex-pill" title="${esc(proj.mainTex)}">${esc(proj.mainTex.split('/').pop())}</span>` : ''}
        `;
        row.querySelector('input').onchange = (e) => {
          detectedProjects[idx].checked = e.target.checked;
          renderDetectedList();
        };
        listEl.appendChild(row);
      });
      updateSubmitLabel();
    }

    function analyzeBrowserSelection(items) {
      importMode = 'browser';
      rawBrowserItems = items;
      const res = detectProjectsFromBrowserFiles(items, skipJunkChk.checked);
      detectedProjects = res.projects;
      skippedJunkCount = res.skippedJunkCount;
      const msg = document.getElementById('csStatusMsg');
      if (msg) {
        msg.style.color = detectedProjects.length ? 'var(--success)' : 'var(--warn)';
        msg.textContent = detectedProjects.length
          ? `Detected ${detectedProjects.length} project${detectedProjects.length === 1 ? '' : 's'} ready to import.`
          : 'No files found in the selected folder.';
      }
      renderDetectedList();
    }

    const isAndroidApk = Boolean(window.AndroidBridge);
    if (isAndroidApk) {
      const note = document.createElement('div');
      note.style.cssText = 'font-size:11.5px;color:var(--muted);padding:7px 10px;border-radius:9px;background:var(--accent-soft);border:1px solid rgba(99,102,241,0.28);';
      note.innerHTML = '<b>Tip on Android:</b> Importing a <code>.zip</code> archive via the <b>Import .zip / Backup</b> tab is the fastest &amp; most reliable way to import multiple projects on tablets.';
      pane.insertBefore(note, pane.firstChild);
    }

    const safeJson = async (url, opts) => {
      if (typeof window.lsFetchJson === 'function') return window.lsFetchJson(url, opts);
      const res = await fetch(url, opts);
      const raw = await res.text();
      let data = {};
      try { data = raw ? JSON.parse(raw) : {}; } catch {
        return { res, ok: false, data: { ok: false, error: `Server returned HTTP ${res.status}` } };
      }
      return { res, ok: res.ok && !data.error, data };
    };

    if (window.LSBus) {
      window.LSBus.on('create-studio-opened', () => {
        if (isImporting) return;
        rawBrowserItems = [];
        detectedProjects = [];
        skippedJunkCount = 0;
        progBox.classList.remove('show');
        progFill.style.width = '0%';
        renderDetectedList();
      });
    }

    // Tab switching coordination
    tabBtn.onclick = () => {
      allTabs().forEach(t => t.classList.toggle('active', t === tabBtn));
      allPanes().forEach(p => p.classList.toggle('active', p === pane));
      const msg = document.getElementById('csStatusMsg');
      if (msg) msg.textContent = '';
      submitBtn.disabled = false;
      updateSubmitLabel();
    };
    modal.querySelectorAll('.cstudio-tab:not(#bulkFolderTabBtn)').forEach(t => {
      t.addEventListener('click', () => {
        tabBtn.classList.remove('active');
        pane.classList.remove('active');
      });
    });

    // Folder Picker & Drag-and-Drop
    pickBtn.onclick = (e) => { e.stopPropagation(); dirInput.value = ''; dirInput.click(); };
    dropZone.onclick = () => { dirInput.value = ''; dirInput.click(); };
    dirInput.onchange = () => {
      const files = [...(dirInput.files || [])];
      if (!files.length) return;
      analyzeBrowserSelection(files.map(f => ({ file: f, relPath: f.webkitRelativePath || f.name })));
    };
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', async (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      const items = await readDroppedEntries(e.dataTransfer?.items);
      if (items.length) analyzeBrowserSelection(items);
    });

    skipJunkChk.onchange = () => {
      if (importMode === 'browser' && rawBrowserItems.length) analyzeBrowserSelection(rawBrowserItems);
      else if (importMode === 'local' && document.getElementById('biLocalPathIn').value.trim()) {
        document.getElementById('biScanLocalBtn').click();
      }
    };

    document.getElementById('biSelAllBtn').onclick = () => { detectedProjects.forEach(p => p.checked = true); renderDetectedList(); };
    document.getElementById('biSelNoneBtn').onclick = () => { detectedProjects.forEach(p => p.checked = false); renderDetectedList(); };
    document.getElementById('biCancelBtn').onclick = () => { cancelRequested = true; progTxt.textContent = 'Cancelling after current batch...'; };

    // Instant Local Storage Scanner (Termux Downloads / /sdcard)
    let localRootsLoaded = false;
    document.getElementById('biLocalToggle').onclick = async () => {
      const b = document.getElementById('biLocalBody');
      const isOpen = b.classList.toggle('open');
      document.getElementById('biLocalChev').textContent = isOpen ? '▴' : '▾';
      if (isOpen && !localRootsLoaded) {
        localRootsLoaded = true;
        const chipsBox = document.getElementById('biQuickFolders');
        chipsBox.innerHTML = '<span style="font-size:11px;color:var(--muted);">Checking tablet Downloads...</span>';
        try {
          const { ok, data: d } = await safeJson('/api/bulk-import/local-roots');
          if (ok && d.quickFolders && d.quickFolders.length) {
            chipsBox.innerHTML = '';
            d.quickFolders.forEach(f => {
              const c = document.createElement('button');
              c.type = 'button';
              c.className = 'bi-qchip';
              c.title = f.fullPath;
              c.textContent = `📁 ${f.name}`;
              c.onclick = () => {
                document.getElementById('biLocalPathIn').value = f.fullPath;
                document.getElementById('biScanLocalBtn').click();
              };
              chipsBox.appendChild(c);
            });
          } else {
            chipsBox.innerHTML = '<span style="font-size:11px;color:var(--muted);">Tip: Run <code>termux-setup-storage</code> in Termux to browse Downloads here, or use the Select Folder button above.</span>';
          }
        } catch {
          chipsBox.innerHTML = '';
        }
      }
    };

    document.getElementById('biScanLocalBtn').onclick = async () => {
      const folderPath = document.getElementById('biLocalPathIn').value.trim();
      const msg = document.getElementById('csStatusMsg');
      if (!folderPath) { msg.style.color = 'var(--warn)'; msg.textContent = 'Enter or tap a folder path first.'; return; }
      msg.style.color = 'var(--muted)';
      msg.textContent = 'Scanning folder on tablet storage...';
      try {
        const { ok, data } = await safeJson('/api/bulk-import/scan-local', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ folderPath, skipJunk: skipJunkChk.checked })
        });
        if (!ok) throw new Error(data.error || 'Scan failed');
        importMode = 'local';
        skippedJunkCount = 0;
        detectedProjects = (data.projects || []).map((p, idx) => ({ ...p, id: 'lp_' + idx, mode: 'local', checked: true }));
        msg.style.color = detectedProjects.length ? 'var(--success)' : 'var(--warn)';
        msg.textContent = detectedProjects.length
          ? `Found ${detectedProjects.length} project${detectedProjects.length === 1 ? '' : 's'} on disk (instant copy ready!).`
          : 'No project subfolders found inside that folder.';
        renderDetectedList();
      } catch (err) {
        msg.style.color = 'var(--danger)';
        msg.textContent = err.message;
      }
    };

    // Intercept Submit Button when Import Folder(s) tab is active
    submitBtn.addEventListener('click', async (e) => {
      if (!pane.classList.contains('active')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (isImporting) return;

      const msg = document.getElementById('csStatusMsg');
      const selected = detectedProjects.filter(p => p.checked);
      if (!selected.length) {
        msg.style.color = 'var(--warn)';
        msg.textContent = 'Select a folder and keep at least one project checked.';
        return;
      }

      isImporting = true;
      cancelRequested = false;
      submitBtn.disabled = true;
      progBox.classList.add('show');
      progFill.style.width = '3%';
      msg.style.color = 'var(--muted)';
      msg.textContent = '';

      const collisionMode = colSel.value || 'rename';
      let importedNames = [];
      let skippedCount = 0;

      try {
        if (importMode === 'local') {
          progTxt.textContent = `Copying ${selected.length} project(s) directly on tablet storage...`;
          progFill.style.width = '45%';
          const { ok, data } = await safeJson('/api/bulk-import/copy-local', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              projects: selected.map(p => ({ name: p.name, sourceDir: p.sourceDir })),
              collisionMode,
              skipJunk: skipJunkChk.checked
            })
          });
          if (!ok) throw new Error(data.error || 'Local copy failed');
          importedNames = data.imported || [];
          skippedCount = (data.skipped || []).length;
          progFill.style.width = '100%';
          progTxt.textContent = `Done! Copied ${importedNames.length} project(s) (${data.totalFiles} files).`;
        } else {
          // 1. Prepare target names once per project using unique IDs so duplicate folder names never collide
          progTxt.textContent = `Preparing ${selected.length} project(s)...`;
          const { ok: prepOk, data: prepData } = await safeJson('/api/bulk-import/prepare', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              items: selected.map(p => ({ id: p.id, name: p.name })),
              collisionMode
            })
          });
          if (!prepOk) throw new Error(prepData.error || 'Could not prepare import');

          const totalFilesAll = Math.max(1, selected.reduce((a, p) => a + p.files.length, 0));
          let doneFiles = 0;
          const MAX_BATCH_FILES = 40;
          const MAX_BATCH_BYTES = 24 * 1024 * 1024;

          for (let pIdx = 0; pIdx < selected.length; pIdx++) {
            if (cancelRequested) break;
            const proj = selected[pIdx];
            const entry = prepData.plan?.[proj.id] || prepData.plan?.[proj.name];
            if (!entry || entry.action === 'skip') {
              skippedCount++;
              doneFiles += proj.files.length;
              progFill.style.width = Math.round((doneFiles / totalFilesAll) * 100) + '%';
              continue;
            }

            // Split large projects into safe batches
            const batches = [];
            let curBatch = [], curBytes = 0;
            for (const f of proj.files) {
              if (curBatch.length >= MAX_BATCH_FILES || (curBatch.length > 0 && curBytes + f.size > MAX_BATCH_BYTES)) {
                batches.push(curBatch);
                curBatch = [];
                curBytes = 0;
              }
              curBatch.push(f);
              curBytes += f.size;
            }
            if (curBatch.length) batches.push(curBatch);

            for (let bIdx = 0; bIdx < batches.length; bIdx++) {
              if (cancelRequested) break;
              const batch = batches[bIdx];
              const batchLabel = batches.length > 1 ? ` (part ${bIdx + 1}/${batches.length})` : '';
              progTxt.textContent = `Importing ${pIdx + 1}/${selected.length}: ${proj.name}${batchLabel}…`;

              const fd = new FormData();
              fd.append('projectName', entry.targetName);
              fd.append('relPaths', JSON.stringify(batch.map(x => x.rel)));
              batch.forEach(x => fd.append('files', x.file, x.file.name));

              const { ok: upOk, data: upData } = await safeJson('/api/bulk-import/upload-chunk', { method: 'POST', body: fd });
              if (!upOk) throw new Error(upData.error || `Failed uploading ${proj.name}`);

              doneFiles += batch.length;
              progFill.style.width = Math.min(100, Math.round((doneFiles / totalFilesAll) * 100)) + '%';
            }

            if (!cancelRequested) importedNames.push(entry.targetName);
          }
        }

        const skipTxt = skippedCount ? ` (${skippedCount} skipped)` : '';
        const statusSummary = cancelRequested
          ? `Stopped — imported ${importedNames.length} project(s)${skipTxt}.`
          : `Imported ${importedNames.length} project${importedNames.length === 1 ? '' : 's'}${skipTxt}!`;
        msg.style.color = 'var(--success)';
        msg.textContent = statusSummary;
        progTxt.textContent = statusSummary;

        // Refresh projects & Home Dashboard immediately
        if (importedNames.length === 1 && !cancelRequested) {
          modal.classList.remove('open');
          document.getElementById('homeOverlay')?.classList.remove('open');
          if (typeof loadProjects === 'function') await loadProjects(importedNames[0]);
          if (typeof setStatus === 'function') setStatus(`Imported ${importedNames[0]}`, 'ok');
        } else if (importedNames.length > 0) {
          if (typeof loadProjects === 'function') await loadProjects(typeof currentProject !== 'undefined' ? currentProject : importedNames[0]);
          // Trigger Home Dashboard re-render so all newly imported cards show up right away
          const homeEl = document.getElementById('homeOverlay');
          if (homeEl && homeEl.classList.contains('open')) {
            if (typeof window.renderHomeDashboard === 'function') await window.renderHomeDashboard();
            else {
              homeEl.classList.remove('open');
              requestAnimationFrame(() => homeEl.classList.add('open'));
            }
          }
          if (typeof setStatus === 'function') setStatus(statusSummary, 'ok');
          setTimeout(() => { modal.classList.remove('open'); }, 900);
        }
      } catch (err) {
        msg.style.color = 'var(--danger)';
        msg.textContent = err.message;
        progTxt.textContent = 'Error: ' + err.message;
      } finally {
        isImporting = false;
        submitBtn.disabled = false;
      }
    }, true);
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(wireBulkImportTab, 35);
  } else {
    setTimeout(wireBulkImportTab, 280);
  }
})();
