(() => {
  const DIFF_VIEW_KEY = 'latex_diff_view_v1';
  let diffViewMode = localStorage.getItem(DIFF_VIEW_KEY) || 'split';

  const style = document.createElement('style');
  style.textContent = `
    .hist-modal {
      width: 960px !important;
      max-width: calc(100vw - 16px) !important;
      height: 86dvh;
      max-height: calc(100dvh - 16px) !important;
      padding: 0 !important;
      gap: 0 !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
      box-sizing: border-box;
    }
    .hist-modal * { box-sizing: border-box; }
    .hist-head {
      padding: 12px 16px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
      min-width: 0;
    }
    .hist-head h3 {
      margin: 0;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .hist-head .view-toggle { flex-shrink: 0; }
    .hist-head #histCloseBtn { flex-shrink: 0; }
    .hist-create-bar {
      padding: 9px 14px;
      border-bottom: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.015);
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
      min-width: 0;
    }
    .hist-create-bar input { flex: 1 1 auto; min-width: 0; height: 30px; font-size: 12.5px; }
    .hist-create-bar button { flex-shrink: 0; white-space: nowrap; }

    .hist-body {
      flex: 1 1 auto;
      display: flex;
      min-height: 0;
      overflow: hidden;
    }
    .hist-list-pane {
      width: 265px;
      flex-shrink: 0;
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      background: var(--panel);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: 8px;
      gap: 6px;
    }
    @media (max-width: 720px) {
      .hist-modal {
        width: calc(100vw - 16px) !important;
        height: calc(100dvh - 16px) !important;
      }
      .hist-head {
        padding: 9px 12px;
        gap: 6px;
        flex-wrap: wrap;
      }
      .hist-head h3 {
        font-size: 13.5px;
        flex: 1 1 120px;
      }
      .hist-head .spacer { display: none; }
      .hist-head .view-toggle { order: 3; width: 100%; display: flex; }
      .hist-head .view-toggle button { flex: 1; font-size: 11.5px; height: 26px; }
      .hist-head #histCloseBtn { order: 2; margin-left: auto; }
      .hist-create-bar {
        padding: 7px 10px;
        gap: 6px;
      }
      .hist-body { flex-direction: column; }
      .hist-list-pane {
        width: 100%;
        flex: 0 0 auto;
        max-height: min(32%, 175px);
        border-right: none;
        border-bottom: 1px solid var(--border);
      }
      .hist-diff-pane {
        flex: 1 1 auto;
        min-height: 0;
      }
      .diff-action-bar {
        padding: 6px 10px;
        gap: 6px;
      }
    }

    .snap-item {
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 4px;
      transition: border-color 0.12s, background 0.12s;
    }
    .snap-item:hover { border-color: var(--border-strong); background: var(--panel-2); }
    .snap-item.active { border-color: var(--accent); background: var(--accent-soft); }
    .snap-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .snap-label { font-size: 12.5px; font-weight: 600; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .snap-meta { display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: var(--muted); gap: 6px; }
    .snap-badge {
      font-size: 9.5px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 99px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      flex-shrink: 0;
    }
    .snap-badge.manual { background: rgba(var(--accent-rgb), 0.22); color: var(--accent-light); }
    .snap-badge.ai { background: rgba(var(--accent-rgb), 0.24); color: #e9d5ff; }
    .snap-badge.restore { background: rgba(251, 191, 36, 0.2); color: #fde68a; }
    [data-theme="light"] .snap-badge.manual { color: var(--accent-dark); }
    [data-theme="light"] .snap-badge.ai { color: var(--accent-dark); }
    [data-theme="light"] .snap-badge.restore { color: #92400e; }
    .snap-del {
      width: 20px; height: 20px; padding: 0; border: none; background: transparent;
      color: var(--faint); border-radius: 4px; flex-shrink: 0;
    }
    .snap-del:hover { color: var(--danger); background: rgba(248, 113, 113, 0.16); }

    /* Diff Viewer Right Pane */
    .hist-diff-pane {
      flex: 1 1 auto;
      min-width: 0;
      min-height: 0;
      display: flex;
      flex-direction: column;
      background: var(--bg);
      overflow: hidden;
    }
    .diff-file-bar {
      padding: 8px 12px;
      border-bottom: 1px solid var(--border);
      background: var(--panel);
      display: flex;
      align-items: center;
      gap: 6px;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      flex-shrink: 0;
    }
    .diff-file-bar::-webkit-scrollbar { display: none; }
    .diff-file-pill {
      height: 25px;
      padding: 0 9px;
      border-radius: 99px;
      font-size: 11.5px;
      font-family: monospace;
      background: var(--panel-2);
      border: 1px solid var(--border);
      color: var(--muted);
      display: inline-flex;
      align-items: center;
      gap: 5px;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .diff-file-pill.active { background: var(--accent-soft); border-color: var(--accent); color: var(--text); font-weight: 600; }
    .df-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
    .df-dot.mod { background: #fbbf24; }
    .df-dot.add { background: #34d399; }
    .df-dot.del { background: #f87171; }
    .df-dot.same { background: var(--faint); }

    .diff-action-bar {
      padding: 7px 12px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      flex-shrink: 0;
      font-size: 11.5px;
    }
    .diff-stat-add { color: var(--success); font-family: monospace; font-weight: 600; }
    .diff-stat-del { color: var(--danger); font-family: monospace; font-weight: 600; }

    .diff-scroll {
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      -webkit-overflow-scrolling: touch;
      font-family: "JetBrains Mono", Menlo, Consolas, monospace;
      font-size: 12px;
      line-height: 1.5;
    }
    .diff-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }
    .diff-table th {
      position: sticky;
      top: 0;
      z-index: 2;
      background: var(--panel-2);
      color: var(--muted);
      font-family: sans-serif;
      font-size: 11px;
      font-weight: 600;
      text-align: left;
      padding: 5px 10px;
      border-bottom: 1px solid var(--border);
    }
    .diff-table td {
      padding: 1px 8px;
      vertical-align: top;
      white-space: pre-wrap;
      word-break: break-word;
      border-bottom: 1px solid rgba(255, 255, 255, 0.025);
    }
    [data-theme="light"] .diff-table td { border-bottom-color: rgba(15, 23, 42, 0.04); }
    .diff-ln {
      width: 42px;
      color: var(--faint);
      text-align: right;
      user-select: none;
      border-right: 1px solid var(--border);
      padding-right: 6px !important;
      font-size: 11px;
    }
    .diff-mid-sep { border-left: 1px solid var(--border-strong); }
    .diff-del { background: rgba(248, 113, 113, 0.14); color: #fecaca; }
    .diff-add { background: rgba(52, 211, 153, 0.13); color: #a7f3d0; }
    .diff-empty { background: rgba(255, 255, 255, 0.02); }
    [data-theme="light"] .diff-del { background: #fee2e2; color: #991b1b; }
    [data-theme="light"] .diff-add { background: #dcfce7; color: #166534; }
    [data-theme="light"] .diff-empty { background: #f8fafc; }
    .diff-sign { width: 20px; text-align: center; user-select: none; font-weight: 700; }
    .snap-day-hdr {
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted);
      padding: 8px 6px 4px;
      margin-top: 2px;
      border-bottom: 1px solid var(--border);
    }
    .snap-badge.auto { background: rgba(var(--accent-rgb), 0.16); color: var(--accent-light); }
    .snap-badge.safety { background: rgba(245, 158, 11, 0.18); color: #fcd34d; }
    [data-theme="light"] .snap-badge.auto { background: var(--accent-light); color: var(--accent-dark); }
    [data-theme="light"] .snap-badge.safety { background: #fef3c7; color: #92400e; }
  `;
  document.head.appendChild(style);

  // Add History Button to Editor Action Bar
  const edOutlineBtn = document.getElementById('edOutlineBtn');
  if (edOutlineBtn) {
    const histBtn = document.createElement('button');
    histBtn.id = 'edHistoryBtn';
    histBtn.className = 'ed-btn';
    histBtn.title = 'Version History & Diff Viewer (Ctrl+Shift+H)';
    histBtn.innerHTML =
      '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>' +
      '<span>History</span>';
    histBtn.onclick = () => openHistoryModal();
    edOutlineBtn.parentNode.insertBefore(histBtn, edOutlineBtn);
  }

  // Create Snapshot Helper (also used for auto-backup before AI Replace)
  async function createSnapshot(label, reason = 'manual', skipIfIdentical = false) {
    if (!currentProject) return null;
    if (typeof isDirty !== 'undefined' && isDirty && currentFile && !isBinary(currentFile)) {
      await saveCurrentFile();
    }
    const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label, reason, skipIfIdentical })
    });
    if (!res.ok) return null;
    return res.json();
  }
  window.createLaTeXSnapshot = createSnapshot;

  // Note: AI "Replace" safety snapshot is now triggered inside index.html AFTER user confirms.

  // Build History & Diff Modal
  const modalBg = document.createElement('div');
  modalBg.id = 'historyModalBg';
  modalBg.className = 'modal-bg';
  modalBg.style.zIndex = '66';
  modalBg.innerHTML = `
    <div class="modal hist-modal">
      <div class="hist-head">
        <svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
        <h3>Version History &amp; Diff Viewer</h3>
        <div class="spacer"></div>
        <div class="view-toggle">
          <button id="diffSplitBtn" title="Side-by-Side Diff">Side-by-Side</button>
          <button id="diffUnifiedBtn" title="Unified Diff">Unified</button>
        </div>
        <button id="histCloseBtn" class="icon-btn" title="Close (Esc)">&#10005;</button>
      </div>
      <div class="hist-create-bar">
        <input id="snapLabelInput" placeholder="Snapshot label (e.g. Before defense slides edit)..." />
        <button id="saveSnapBtn" class="primary" style="height:30px;">+ Save Snapshot</button>
      </div>
      <div class="hist-body">
        <div id="histListPane" class="hist-list-pane"></div>
        <div class="hist-diff-pane">
          <div id="diffFileBar" class="diff-file-bar"></div>
          <div id="diffActionBar" class="diff-action-bar"></div>
          <div id="diffScroll" class="diff-scroll">
            <div class="empty-state" style="margin-top:60px;">Select a snapshot on the left to compare it with your current files.</div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modalBg);

  let snapshots = [];
  let activeSnapId = null;
  let activeSnapData = null; // { snapshot, currentFiles }
  let activeDiffFile = null;

  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function fmtDate(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
      ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }

  // Fast Prefix/Suffix-Trimmed LCS Line Diff
  function computeLineDiff(oldText, newText) {
    const a = String(oldText || '').split(/\r?\n/);
    const b = String(newText || '').split(/\r?\n/);
    if (oldText === '' && newText === '') return [];

    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;

    let endA = a.length - 1;
    let endB = b.length - 1;
    while (endA >= start && endB >= start && a[endA] === b[endB]) {
      endA--;
      endB--;
    }

    const ops = [];
    for (let i = 0; i < start; i++) ops.push({ type: 'eq', text: a[i], oldLn: i + 1, newLn: i + 1 });

    const midA = a.slice(start, endA + 1);
    const midB = b.slice(start, endB + 1);
    const m = midA.length, n = midB.length;

    if (m === 0) {
      for (let j = 0; j < n; j++) ops.push({ type: 'add', text: midB[j], newLn: start + j + 1 });
    } else if (n === 0) {
      for (let i = 0; i < m; i++) ops.push({ type: 'del', text: midA[i], oldLn: start + i + 1 });
    } else if (m * n > 240000) {
      // Safe linear fallback for massive complete rewrites
      for (let i = 0; i < m; i++) ops.push({ type: 'del', text: midA[i], oldLn: start + i + 1 });
      for (let j = 0; j < n; j++) ops.push({ type: 'add', text: midB[j], newLn: start + j + 1 });
    } else {
      const cols = n + 1;
      const dp = new Int32Array((m + 1) * cols);
      for (let i = m - 1; i >= 0; i--) {
        const rowOff = i * cols;
        const nextRow = (i + 1) * cols;
        for (let j = n - 1; j >= 0; j--) {
          if (midA[i] === midB[j]) dp[rowOff + j] = dp[nextRow + j + 1] + 1;
          else dp[rowOff + j] = dp[nextRow + j] >= dp[rowOff + j + 1] ? dp[nextRow + j] : dp[rowOff + j + 1];
        }
      }
      let i = 0, j = 0;
      while (i < m && j < n) {
        if (midA[i] === midB[j]) {
          ops.push({ type: 'eq', text: midA[i], oldLn: start + i + 1, newLn: start + j + 1 });
          i++; j++;
        } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
          ops.push({ type: 'del', text: midA[i], oldLn: start + i + 1 });
          i++;
        } else {
          ops.push({ type: 'add', text: midB[j], newLn: start + j + 1 });
          j++;
        }
      }
      while (i < m) { ops.push({ type: 'del', text: midA[i], oldLn: start + i + 1 }); i++; }
      while (j < n) { ops.push({ type: 'add', text: midB[j], newLn: start + j + 1 }); j++; }
    }

    for (let i = endA + 1, j = endB + 1; i < a.length; i++, j++) {
      ops.push({ type: 'eq', text: a[i], oldLn: i + 1, newLn: j + 1 });
    }
    return ops;
  }

  function syncDiffModeBtns() {
    document.getElementById('diffSplitBtn').classList.toggle('active', diffViewMode === 'split');
    document.getElementById('diffUnifiedBtn').classList.toggle('active', diffViewMode === 'unified');
  }

  function renderDiff() {
    syncDiffModeBtns();
    const fileBar = document.getElementById('diffFileBar');
    const actionBar = document.getElementById('diffActionBar');
    const scroll = document.getElementById('diffScroll');

    if (!activeSnapData) {
      fileBar.innerHTML = '';
      actionBar.innerHTML = '';
      scroll.innerHTML = '<div class="empty-state" style="margin-top:60px;">Save your first snapshot above or pick one from the left.</div>';
      return;
    }

    const snap = activeSnapData.snapshot;
    const snapFiles = snap.files || {};
    const curFiles = activeSnapData.currentFiles || {};
    const allNames = [...new Set([...Object.keys(snapFiles), ...Object.keys(curFiles)])].sort();

    const fileStatuses = allNames.map(name => {
      const inSnap = name in snapFiles;
      const inCur = name in curFiles;
      let st = 'same';
      if (inSnap && !inCur) st = 'del';
      else if (!inSnap && inCur) st = 'add';
      else if (snapFiles[name] !== curFiles[name]) st = 'mod';
      return { name, st, inSnap, inCur };
    });

    if (!activeDiffFile || !allNames.includes(activeDiffFile)) {
      const firstChanged = fileStatuses.find(f => f.st !== 'same');
      activeDiffFile = firstChanged ? firstChanged.name : (allNames.includes(currentFile) ? currentFile : allNames[0]);
    }

    // File selector pills
    fileBar.innerHTML = '';
    fileStatuses.forEach(f => {
      const pill = document.createElement('button');
      pill.className = 'diff-file-pill' + (f.name === activeDiffFile ? ' active' : '');
      pill.innerHTML = `<span class="df-dot ${f.st}"></span><span>${esc(f.name)}</span>`;
      pill.onclick = () => { activeDiffFile = f.name; renderDiff(); };
      fileBar.appendChild(pill);
    });

    if (!activeDiffFile) {
      actionBar.innerHTML = '';
      scroll.innerHTML = '<div class="empty-state">No text files in this snapshot.</div>';
      return;
    }

    const inSnap = activeDiffFile in snapFiles;
    const oldText = inSnap ? snapFiles[activeDiffFile] : '';
    const newText = (activeDiffFile in curFiles) ? curFiles[activeDiffFile] : '';
    const ops = computeLineDiff(oldText, newText);
    const added = ops.filter(o => o.type === 'add').length;
    const removed = ops.filter(o => o.type === 'del').length;

    actionBar.innerHTML = `
      <span style="font-weight:600;color:var(--text);">${esc(activeDiffFile)}</span>
      <span class="diff-stat-add">+${added}</span>
      <span class="diff-stat-del">-${removed}</span>
      <span style="color:var(--muted);">${added === 0 && removed === 0 ? 'Identical to current' : 'Snapshot vs Current'}</span>
      <div class="spacer"></div>
      ${inSnap ? `<button id="restoreOneBtn" class="ghost-btn" style="height:26px;font-size:11.5px;">Restore ${esc(activeDiffFile)}</button>` : ''}
      <button id="restoreAllBtn" class="primary" style="height:26px;font-size:11.5px;">Restore Entire Snapshot</button>
    `;

    const rOne = document.getElementById('restoreOneBtn');
    if (rOne) rOne.onclick = () => doRestore(snap.id, activeDiffFile, false);
    document.getElementById('restoreAllBtn').onclick = () => doRestore(snap.id, null, true);

    if (diffViewMode === 'unified') {
      let rows = '';
      for (const o of ops) {
        const cls = o.type === 'add' ? 'diff-add' : o.type === 'del' ? 'diff-del' : '';
        const sign = o.type === 'add' ? '+' : o.type === 'del' ? '−' : ' ';
        rows += `<tr class="${cls}">
          <td class="diff-ln">${o.oldLn || ''}</td>
          <td class="diff-ln">${o.newLn || ''}</td>
          <td class="diff-sign">${sign}</td>
          <td>${esc(o.text) || '&nbsp;'}</td>
        </tr>`;
      }
      scroll.innerHTML = `<table class="diff-table">
        <thead><tr>
          <th style="width:42px;">Old</th>
          <th style="width:42px;">New</th>
          <th style="width:20px;"></th>
          <th>Snapshot (${esc(snap.label)}) → Current</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
    } else {
      // Side-by-Side paired rows
      let rows = '';
      let i = 0;
      while (i < ops.length) {
        if (ops[i].type === 'eq') {
          const t = esc(ops[i].text) || '&nbsp;';
          rows += `<tr>
            <td class="diff-ln">${ops[i].oldLn}</td>
            <td>${t}</td>
            <td class="diff-ln diff-mid-sep">${ops[i].newLn}</td>
            <td>${t}</td>
          </tr>`;
          i++;
        } else {
          const dels = [], adds = [];
          while (i < ops.length && ops[i].type !== 'eq') {
            if (ops[i].type === 'del') dels.push(ops[i]);
            else adds.push(ops[i]);
            i++;
          }
          const maxLen = Math.max(dels.length, adds.length);
          for (let k = 0; k < maxLen; k++) {
            const d = dels[k], a = adds[k];
            rows += `<tr>
              <td class="diff-ln ${d ? 'diff-del' : 'diff-empty'}">${d ? d.oldLn : ''}</td>
              <td class="${d ? 'diff-del' : 'diff-empty'}">${d ? (esc(d.text) || '&nbsp;') : ''}</td>
              <td class="diff-ln diff-mid-sep ${a ? 'diff-add' : 'diff-empty'}">${a ? a.newLn : ''}</td>
              <td class="${a ? 'diff-add' : 'diff-empty'}">${a ? (esc(a.text) || '&nbsp;') : ''}</td>
            </tr>`;
          }
        }
      }
      scroll.innerHTML = `<table class="diff-table">
        <thead><tr>
          <th style="width:42px;">#</th>
          <th>Snapshot: ${esc(snap.label)}</th>
          <th style="width:42px;" class="diff-mid-sep">#</th>
          <th>Current Editor Version</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
    }
  }

  let snapSelectSeq = 0;
  async function selectSnapshot(id) {
    const mySeq = ++snapSelectSeq;
    const reqProj = currentProject;
    activeSnapId = id;
    renderSnapshotList();
    if (!id || !reqProj) { activeSnapData = null; renderDiff(); return; }
    document.getElementById('diffScroll').innerHTML = '<div class="empty-state" style="margin-top:60px;">Computing diff...</div>';
    const res = await fetch(`/api/projects/${encodeURIComponent(reqProj)}/history/${encodeURIComponent(id)}`);
    if (mySeq !== snapSelectSeq || currentProject !== reqProj) return;
    if (!res.ok) { activeSnapData = null; renderDiff(); return; }
    const parsed = await res.json();
    if (mySeq !== snapSelectSeq || currentProject !== reqProj) return;
    activeSnapData = parsed;
    renderDiff();
  }

  function dayGroupLabel(ts) {
    if (!ts) return 'Earlier';
    const d = new Date(ts);
    const now = new Date();
    const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diffDays = Math.round((startOf(now) - startOf(d)) / 86400000);
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
  }

  function renderSnapshotList() {
    const pane = document.getElementById('histListPane');
    pane.innerHTML = '';
    if (!snapshots.length) {
      pane.innerHTML = '<div style="padding:18px 10px;text-align:center;color:var(--muted);font-size:12px;">No versions saved yet.<br><br>LoTusX Studio automatically records revisions as you edit, or tap <b>+ Save Snapshot</b> anytime.</div>';
      return;
    }
    let lastDay = '';
    snapshots.forEach(s => {
      const day = dayGroupLabel(s.createdAt);
      if (day !== lastDay) {
        lastDay = day;
        const hdr = document.createElement('div');
        hdr.className = 'snap-day-hdr';
        hdr.textContent = day;
        pane.appendChild(hdr);
      }
      const card = document.createElement('div');
      card.className = 'snap-item' + (s.id === activeSnapId ? ' active' : '');
      const badgeMap = {
        safety: 'Safety Guard',
        auto: 'Auto-save',
        ai: 'AI Backup',
        restore: 'Pre-Restore',
        manual: 'Named'
      };
      const badgeLabel = badgeMap[s.reason] || 'Named';
      const timeStr = s.createdAt ? new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      card.innerHTML = `
        <div class="snap-top">
          <span class="snap-label" title="${esc(s.label)}">${esc(s.label)}</span>
          <button class="snap-del" title="Delete version">&#10005;</button>
        </div>
        <div class="snap-meta">
          <span class="snap-badge ${esc(s.reason)}">${badgeLabel}</span>
          <span>${timeStr}</span>
        </div>
      `;
      card.onclick = (e) => {
        if (e.target.closest('.snap-del')) return;
        selectSnapshot(s.id);
      };
      card.querySelector('.snap-del').onclick = async (e) => {
        e.stopPropagation();
        if (!(await window.lsConfirm(`Delete version "${s.label}"?`))) return;
        await fetch(`/api/projects/${encodeURIComponent(currentProject)}/history/${encodeURIComponent(s.id)}`, { method: 'DELETE' });
        if (activeSnapId === s.id) { activeSnapId = null; activeSnapData = null; }
        await refreshSnapshots();
      };
      pane.appendChild(card);
    });
  }

  let refreshSnapSeq = 0;
  async function refreshSnapshots() {
    const reqProj = currentProject;
    if (!reqProj) return;
    const mySeq = ++refreshSnapSeq;
    if (typeof isDirty !== 'undefined' && isDirty && currentFile && !isBinary(currentFile)) {
      await saveCurrentFile();
    }
    if (mySeq !== refreshSnapSeq || currentProject !== reqProj) return;
    const res = await fetch(`/api/projects/${encodeURIComponent(reqProj)}/history`);
    if (mySeq !== refreshSnapSeq || currentProject !== reqProj) return;
    snapshots = res.ok ? await res.json() : [];
    renderSnapshotList();
    if (snapshots.length) {
      const keep = snapshots.find(s => s.id === activeSnapId);
      await selectSnapshot(keep ? keep.id : snapshots[0].id);
    } else {
      activeSnapId = null;
      activeSnapData = null;
      renderDiff();
    }
  }

  async function doRestore(snapId, file, all) {
    const reqProj = currentProject;
    if (!reqProj) return;
    const msg = all
      ? 'Restore ALL text files from this snapshot? (A safety backup of your current files will be saved first.)'
      : `Restore "${file}" from this snapshot? (A safety backup of your current file will be saved first.)`;
    if (!(await window.lsConfirm(msg))) return;
    if (currentProject !== reqProj) return;

    const res = await fetch(`/api/projects/${encodeURIComponent(reqProj)}/history/${encodeURIComponent(snapId)}/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file, all })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) return (await window.lsAlert(data.error || 'Restore failed'));
    if (currentProject !== reqProj) return;

    isDirty = false;
    if (typeof window.__lsClearDocCache === 'function') window.__lsClearDocCache(reqProj, all ? null : file);
    if (typeof window.__lsClearLocalDraft === 'function') window.__lsClearLocalDraft(reqProj, all ? null : file);
    await loadFiles();
    const reopen = file || currentFile;
    if (reopen) await openFile(reopen);
    setStatus(all ? `Restored ${data.restored.length} files` : `Restored ${file}`, 'ok');
    modalBg.classList.remove('open');
  }

  async function openHistoryModal() {
    if (!currentProject) return;
    activeDiffFile = currentFile;
    modalBg.style.zIndex = '255';
    modalBg.classList.add('open');
    await refreshSnapshots();
  }
  window.openHistoryModal = openHistoryModal;

  document.getElementById('histCloseBtn').onclick = () => modalBg.classList.remove('open');
  modalBg.addEventListener('click', (e) => { if (e.target === modalBg) modalBg.classList.remove('open'); });
  document.getElementById('diffSplitBtn').onclick = () => {
    diffViewMode = 'split';
    localStorage.setItem(DIFF_VIEW_KEY, 'split');
    renderDiff();
  };
  document.getElementById('diffUnifiedBtn').onclick = () => {
    diffViewMode = 'unified';
    localStorage.setItem(DIFF_VIEW_KEY, 'unified');
    renderDiff();
  };

  document.getElementById('saveSnapBtn').onclick = async () => {
    const saveBtn = document.getElementById('saveSnapBtn');
    const inp = document.getElementById('snapLabelInput');
    if (saveBtn.disabled) return;
    saveBtn.disabled = true;
    try {
      const label = inp.value.trim() || `Snapshot (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
      const created = await createSnapshot(label, 'manual', false);
      if (created) {
        inp.value = '';
        activeSnapId = created.id;
        setStatus('Snapshot saved', 'ok');
        await refreshSnapshots();
      }
    } finally {
      saveBtn.disabled = false;
    }
  };
  document.getElementById('snapLabelInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('saveSnapBtn').click(); }
  });

  // Shortcuts: Ctrl+Shift+H (History), Ctrl+Shift+S (Quick Snapshot), Esc (Close)
  window.addEventListener('keydown', async (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'h') {
      e.preventDefault();
      openHistoryModal();
    } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      const label = (await window.lsPrompt('Save quick snapshot label:', `Checkpoint ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`));
      if (label === null) return;
      const snap = await createSnapshot(label || 'Checkpoint', 'manual', false);
      if (snap) setStatus('Snapshot saved', 'ok');
    } else if (e.key === 'Escape' && modalBg.classList.contains('open')) {
      modalBg.classList.remove('open');
    }
  }, true);
})();
