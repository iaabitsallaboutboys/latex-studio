(() => {
  const AC_KEY = 'latex_autocompile_v1';
  let acConfig = { enabled: false, delayMs: 2200 };
  try { acConfig = { ...acConfig, ...JSON.parse(localStorage.getItem(AC_KEY) || '{}') }; } catch {}
  const saveAcConfig = () => localStorage.setItem(AC_KEY, JSON.stringify(acConfig));

  const style = document.createElement('style');
  style.textContent = `
    /* PDF Page Wrapper & SyncTeX Pulse */
    .pdf-page-wrap {
      position: relative;
      display: inline-block;
      line-height: 0;
      cursor: pointer;
    }
    .synctex-pulse {
      position: absolute;
      border-radius: 4px;
      background: rgba(var(--accent-rgb), 0.32);
      border: 2px solid var(--accent-hover);
      box-shadow: 0 0 18px rgba(var(--accent-rgb), 0.65);
      pointer-events: none;
      animation: syncFade 1.9s ease-out forwards;
      z-index: 5;
    }
    @keyframes syncFade {
      0% { opacity: 1; transform: scale(1.03); }
      70% { opacity: 0.9; transform: scale(1); }
      100% { opacity: 0; transform: scale(1); }
    }

    /* Inline Error & Warning Highlights in CodeMirror */
    .cm-diag-err-line {
      background: rgba(248, 113, 113, 0.16) !important;
      box-shadow: inset 3px 0 0 #ef4444;
    }
    .cm-diag-warn-line {
      background: rgba(251, 191, 36, 0.11) !important;
      box-shadow: inset 3px 0 0 #f59e0b;
    }
    .cm-synctex-jump {
      background: rgba(var(--accent-rgb), 0.34) !important;
      transition: background 1.2s ease;
    }

    /* Diagnostics Banner & Status Badge */
    .diag-badge {
      display: none;
      align-items: center;
      gap: 4px;
      height: 20px;
      padding: 0 7px;
      border-radius: 99px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
    }
    .diag-badge.show { display: inline-flex; }
    .diag-badge.err { background: rgba(248, 113, 113, 0.16); border-color: rgba(248, 113, 113, 0.4); color: #fca5a5; }
    .diag-badge.warn { background: rgba(251, 191, 36, 0.14); border-color: rgba(251, 191, 36, 0.38); color: #fcd34d; }
    [data-theme="light"] .diag-badge.err { color: #b91c1c; background: #fee2e2; }
    [data-theme="light"] .diag-badge.warn { color: #b45309; background: #fef3c7; }

    .diag-toast {
      position: absolute;
      left: 12px;
      right: 12px;
      bottom: 32px;
      z-index: 30;
      background: rgba(20, 24, 36, 0.96);
      border: 1px solid rgba(248, 113, 113, 0.45);
      border-radius: 8px;
      padding: 7px 10px;
      font-size: 12px;
      color: #fecaca;
      display: none;
      align-items: center;
      gap: 8px;
      box-shadow: 0 10px 28px rgba(0,0,0,0.45);
    }
    [data-theme="light"] .diag-toast { background: #fef2f2; color: #991b1b; }
    .diag-toast.warn { border-color: rgba(251, 191, 36, 0.45); color: #fde68a; }
    [data-theme="light"] .diag-toast.warn { background: #fffbeb; color: #92400e; }
    .diag-toast.show { display: flex; }
    .diag-toast-msg { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    /* Clickable Log Lines */
    .log-line { display: block; padding: 1px 4px; border-radius: 4px; }
    .log-line.clickable { cursor: pointer; text-decoration: underline; text-decoration-style: dotted; }
    .log-line.err { color: #fca5a5; background: rgba(248, 113, 113, 0.1); }
    .log-line.warn { color: #fcd34d; }
    [data-theme="light"] .log-line.err { color: #b91c1c; background: #fee2e2; }
    [data-theme="light"] .log-line.warn { color: #b45309; }
    .log-line.clickable:hover { background: rgba(var(--accent-rgb), 0.24); }

    /* Auto-Compile Pill Button */
    button.auto-btn {
      height: 28px;
      padding: 0 8px;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: var(--muted);
      font-size: 11.5px;
      gap: 5px;
    }
    button.auto-btn:hover { background: var(--panel-3); color: var(--text); }
    button.auto-btn.on {
      background: rgba(52, 211, 153, 0.16);
      color: var(--success);
    }
    .auto-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--faint);
    }
    button.auto-btn.on .auto-dot {
      background: var(--success);
      box-shadow: 0 0 8px var(--success);
    }

    /* Stop / Cancel Compile Button */
    #cancelCompileBtn {
      display: none;
      align-items: center;
      gap: 4px;
      height: 28px;
      padding: 0 9px;
      border-radius: 6px;
      border: 1px solid rgba(248, 113, 113, 0.45);
      background: rgba(248, 113, 113, 0.16);
      color: #fca5a5;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }
    #cancelCompileBtn.show { display: inline-flex; }
    #cancelCompileBtn:hover:not(:disabled) { background: rgba(248, 113, 113, 0.28); }
    #cancelCompileBtn:disabled { opacity: 0.55; cursor: wait; }
    [data-theme="light"] #cancelCompileBtn {
      color: #b91c1c;
      background: #fee2e2;
      border-color: rgba(185, 28, 28, 0.35);
    }

    /* Compiler Problems Popover */
    #diagPop {
      position: fixed;
      z-index: 162;
      width: 410px;
      max-width: 94vw;
      max-height: 440px;
      border-radius: 13px;
      background: rgba(16, 20, 30, 0.97);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--border-strong);
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.58);
      display: none;
      flex-direction: column;
      overflow: hidden;
      color: var(--text);
      font-size: 12px;
    }
    [data-theme="light"] #diagPop {
      background: rgba(255, 255, 255, 0.98);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 18px 44px rgba(15, 23, 42, 0.16);
    }
    #diagPop.open {
      display: flex;
      animation: lsMenuUnfurl 0.16s cubic-bezier(0.34,1.56,0.64,1) both;
    }
    .dp-head {
      padding: 10px 13px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .dp-tabs {
      display: inline-flex;
      gap: 4px;
      padding: 6px 12px;
      border-bottom: 1px solid var(--border);
      background: var(--bg);
    }
    .dp-tab {
      height: 24px;
      padding: 0 9px;
      border-radius: 99px;
      border: 1px solid var(--border);
      background: transparent;
      color: var(--muted);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }
    .dp-tab.active {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent-hover);
    }
    [data-theme="light"] .dp-tab.active { color: var(--accent); }
    .dp-list {
      flex: 1;
      overflow-y: auto;
      padding: 7px 8px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .dp-file-hdr {
      font-size: 10.6px;
      font-weight: 700;
      color: var(--muted);
      padding: 5px 4px 2px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .dp-item {
      padding: 7px 9px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      display: flex;
      align-items: flex-start;
      gap: 8px;
      cursor: pointer;
      transition: border-color 0.14s ease, background-color 0.14s ease;
    }
    .dp-item:hover { border-color: var(--accent); background: var(--accent-soft); }
    .dp-sev {
      font-size: 9.5px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 99px;
      text-transform: uppercase;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .dp-sev.err { background: rgba(239,68,68,0.18); color: #f87171; }
    .dp-sev.warn { background: rgba(245,158,11,0.18); color: #fbbf24; }
    [data-theme="light"] .dp-sev.err { color: #b91c1c; }
    [data-theme="light"] .dp-sev.warn { color: #b45309; }
    .dp-body { flex: 1; min-width: 0; line-height: 1.38; word-break: break-word; }
    .dp-line { font-family: monospace; font-size: 10.5px; color: var(--muted); margin-right: 4px; }
    .dp-ask-btn {
      height: 22px;
      padding: 0 7px;
      border-radius: 6px;
      border: 1px solid rgba(var(--accent-rgb), 0.4);
      background: rgba(var(--accent-rgb), 0.14);
      color: var(--accent-light);
      font-size: 10.5px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .dp-ask-btn:hover { background: rgba(var(--accent-rgb), 0.28); }
    [data-theme="light"] .dp-ask-btn { color: var(--accent); }
    .dp-foot {
      padding: 8px 12px;
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: var(--panel);
    }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. UI CONTROLS: Auto-Compile Button, Code->PDF Sync Button, Diagnostics
  // =========================================================================
  const compileBtn = document.getElementById('compileBtn');
  const cancelCompileBtn = document.createElement('button');
  cancelCompileBtn.id = 'cancelCompileBtn';
  cancelCompileBtn.type = 'button';
  cancelCompileBtn.title = 'Stop running compile';
  cancelCompileBtn.innerHTML = '<span>&#9632; Stop</span>';
  compileBtn.parentNode.insertBefore(cancelCompileBtn, compileBtn.nextSibling);

  const autoBtn = document.createElement('button');
  autoBtn.id = 'autoCompileBtn';
  autoBtn.className = 'auto-btn';
  autoBtn.title = 'Toggle Auto-Compile on pause';
  autoBtn.innerHTML = '<span class="auto-dot"></span><span>Auto</span>';
  compileBtn.parentNode.appendChild(autoBtn);

  // Add Code -> PDF Sync button in Editor Action Bar
  const edOutlineBtn = document.getElementById('edOutlineBtn');
  if (edOutlineBtn) {
    const syncBtn = document.createElement('button');
    syncBtn.id = 'edSyncPdfBtn';
    syncBtn.className = 'ed-btn';
    syncBtn.title = 'Sync cursor to PDF (Ctrl+J)';
    syncBtn.innerHTML =
      '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>' +
      '<span>Sync PDF</span>';
    syncBtn.onclick = () => forwardSync();
    edOutlineBtn.parentNode.insertBefore(syncBtn, edOutlineBtn);
  }

  // Add Diagnostics Badge to Bottom Status Bar + Hover Toast in Editor
  const edStatus = document.getElementById('edStatusBar');
  const diagBadge = document.createElement('button');
  diagBadge.id = 'diagBadge';
  diagBadge.className = 'diag-badge';
  diagBadge.title = 'Click to view compiler problems';
  if (edStatus) {
    const lineStat = document.getElementById('edLineStat');
    edStatus.insertBefore(diagBadge, lineStat ? lineStat.nextSibling : edStatus.firstChild);
  }

  const editorPane = document.getElementById('editorPane');
  const diagToast = document.createElement('div');
  diagToast.id = 'diagToast';
  diagToast.className = 'diag-toast';
  diagToast.innerHTML = '<span id="diagToastMsg" class="diag-toast-msg"></span><button id="diagToastClose" class="icon-btn" style="width:20px;height:20px;">&#10005;</button>';
  editorPane.appendChild(diagToast);
  document.getElementById('diagToastClose').onclick = () => diagToast.classList.remove('show');

  // Inject Auto-Compile Controls into General Settings -> Workflow Tab
  const wfPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="workflow"]');
  if (wfPane) {
    const row1 = document.createElement('div');
    row1.className = 'gset-item';
    row1.innerHTML = `
      <div class="gset-label"><b>Auto-Compile Mode</b><span>Silently recompile after you pause typing</span></div>
      <div class="gset-ctrl"><input id="setAutoCompile" type="checkbox" /></div>
    `;
    const row2 = document.createElement('div');
    row2.className = 'gset-item';
    row2.innerHTML = `
      <div class="gset-label"><b>Auto-Compile Delay</b><span>How long to wait after your last keystroke</span></div>
      <div class="gset-ctrl">
        <select id="setAutoDelay">
          <option value="1500">1.5 sec</option>
          <option value="2200">2.2 sec</option>
          <option value="3500">3.5 sec</option>
          <option value="5000">5.0 sec</option>
        </select>
      </div>
    `;
    wfPane.insertBefore(row2, wfPane.firstChild);
    wfPane.insertBefore(row1, wfPane.firstChild);

    document.getElementById('setAutoCompile').addEventListener('change', (e) => {
      acConfig.enabled = e.target.checked;
      saveAcConfig();
      syncAutoUi();
    });
    document.getElementById('setAutoDelay').addEventListener('change', (e) => {
      acConfig.delayMs = Number(e.target.value) || 2200;
      saveAcConfig();
    });
  }

  function syncAutoUi() {
    autoBtn.classList.toggle('on', Boolean(acConfig.enabled));
    const chk = document.getElementById('setAutoCompile');
    const del = document.getElementById('setAutoDelay');
    if (chk) chk.checked = Boolean(acConfig.enabled);
    if (del) del.value = String(acConfig.delayMs);
  }
  autoBtn.onclick = () => {
    acConfig.enabled = !acConfig.enabled;
    saveAcConfig();
    syncAutoUi();
    setStatus(acConfig.enabled ? 'Auto-compile ON' : 'Auto-compile OFF', acConfig.enabled ? 'ok' : '');
  };
  syncAutoUi();

  // =========================================================================
  // 2. INLINE ERROR HIGHLIGHTS & CLICKABLE LOGS
  // =========================================================================
  let currentDiagnostics = [];
  let diagCycleIdx = 0;
  let markedHandles = [];

  function clearDiagMarks() {
    const curDoc = cm.getDoc();
    cm.operation(() => {
      markedHandles.forEach(({ doc, h, cls }) => {
        if (!doc || doc === curDoc) {
          try { cm.removeLineClass(h, 'background', cls); } catch {}
        }
      });
      markedHandles = [];
    });
    diagToast.classList.remove('show');
  }

  function applyDiagnosticsToEditor() {
    clearDiagMarks();
    const errs = currentDiagnostics.filter(d => d.severity === 'error');
    const warns = currentDiagnostics.filter(d => d.severity === 'warning');

    if (errs.length) {
      diagBadge.className = 'diag-badge show err';
      diagBadge.textContent = `${errs.length} error${errs.length > 1 ? 's' : ''}` + (warns.length ? ` · ${warns.length} warn` : '');
    } else if (warns.length) {
      diagBadge.className = 'diag-badge show warn';
      diagBadge.textContent = `${warns.length} warning${warns.length > 1 ? 's' : ''}`;
    } else {
      diagBadge.className = 'diag-badge';
      if (typeof closeDiagPop === 'function') closeDiagPop();
    }

    if (!currentFile || isBinary(currentFile)) return;
    const normCur = currentFile.replace(/^\.\//, '');
    const curDoc = cm.getDoc();
    cm.operation(() => {
      for (const d of currentDiagnostics) {
        if (d.file !== normCur && !normCur.endsWith('/' + d.file)) continue;
        const ln = Math.min(cm.lineCount() - 1, Math.max(0, d.line - 1));
        const h = cm.getLineHandle(ln);
        if (h) {
          const cls = d.severity === 'error' ? 'cm-diag-err-line' : 'cm-diag-warn-line';
          cm.addLineClass(h, 'background', cls);
          markedHandles.push({ doc: curDoc, h, cls });
        }
      }
    });
  }

  cm.on('swapDoc', () => {
    markedHandles = [];
    if (currentDiagnostics.length) applyDiagnosticsToEditor();
  });
  const resetDiagnosticsState = () => {
    currentDiagnostics = [];
    diagCycleIdx = 0;
    lastDiagProject = null;
    clearDiagMarks();
    closeDiagPop();
    diagToast.classList.remove('show');
    diagBadge.className = 'diag-badge';
    if (typeof renderSeq !== 'undefined') renderSeq++;
  };
  window.LSBus?.on('project-switched', resetDiagnosticsState, 15);
  window.LSBus?.on('workspace-reset', resetDiagnosticsState, 15);

  const pathIsTurbo = (f) => /(?:^|\/)_turbo_/i.test(String(f || ''));

  function resolveProjectFile(file) {
    const cleanFile = String(file || '').trim().replace(/\\/g, '/').replace(/^\.\//, '');
    if (!cleanFile) return '';
    const projFiles = [...document.querySelectorAll('#fileList .file-item')]
      .map(el => el.dataset.name)
      .filter(Boolean);
    if (!projFiles.length) return pathIsTurbo(cleanFile) ? null : cleanFile;
    if (projFiles.includes(cleanFile)) return cleanFile;
    const low = cleanFile.toLowerCase();
    const ci = projFiles.find(f => f.toLowerCase() === low);
    if (ci) return ci;
    const suffixHits = projFiles.filter(f => {
      const fl = f.toLowerCase();
      return low.endsWith('/' + fl) || fl.endsWith('/' + low);
    });
    if (suffixHits.length === 1) return suffixHits[0];
    if (pathIsTurbo(cleanFile)) return null;
    return cleanFile;
  }

  async function jumpToSource(file, line, pulse = true) {
    const target = resolveProjectFile(file);
    if (!target) {
      setStatus('Source file unavailable', '');
      return false;
    }
    if (target !== currentFile) {
      try {
        const ok = await openFile(target);
        if (ok === false) return false;
      } catch {
        return false;
      }
    }
    const row = [...document.querySelectorAll('#fileList .file-item')].find(el => el.dataset.name === target);
    if (row) row.scrollIntoView({ block: 'nearest' });
    const splitStage = document.getElementById('splitStage');
    if (window.innerWidth <= 767 && splitStage && splitStage.classList.contains('layout-pdf') && typeof window.__lsApplyLayoutMode === 'function') {
      window.__lsApplyLayoutMode('focus', false);
      setTimeout(() => { try { cm.refresh(); } catch {} }, 120);
    }
    const ln = Math.min(cm.lineCount() - 1, Math.max(0, (parseInt(line, 10) || 1) - 1));
    cm.setCursor({ line: ln, ch: 0 });
    cm.scrollIntoView({ line: ln, ch: 0 }, 120);
    cm.focus();
    if (pulse) {
      const h = cm.getLineHandle(ln);
      if (h) {
        cm.addLineClass(h, 'background', 'cm-synctex-jump');
        setTimeout(() => cm.removeLineClass(h, 'background', 'cm-synctex-jump'), 1100);
      }
    }
    return true;
  }

  const escDiag = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const diagPop = document.createElement('div');
  diagPop.id = 'diagPop';
  diagPop.innerHTML = `
    <div class="dp-head">
      <div><b style="font-size:12.8px;">Compiler Problems</b> <span id="dpCounts" style="font-size:11px;color:var(--muted);margin-left:5px;"></span></div>
      <button id="dpCloseBtn" type="button" class="icon-btn" style="width:22px;height:22px;">&#10005;</button>
    </div>
    <div class="dp-tabs">
      <button type="button" class="dp-tab active" data-filter="all">All</button>
      <button type="button" class="dp-tab" data-filter="error">Errors</button>
      <button type="button" class="dp-tab" data-filter="warning">Warnings</button>
    </div>
    <div id="dpList" class="dp-list"></div>
    <div class="dp-foot">
      <span style="font-size:11px;color:var(--muted);">Click an item to jump to line</span>
      <button id="dpOpenLogBtn" type="button" class="ghost-btn" style="height:26px;padding:0 10px;font-size:11.3px;">Open Full Log</button>
    </div>
  `;
  document.body.appendChild(diagPop);

  let diagFilter = 'all';
  function closeDiagPop() { diagPop.classList.remove('open'); }

  function renderDiagPop() {
    const listEl = document.getElementById('dpList');
    const countsEl = document.getElementById('dpCounts');
    const errs = currentDiagnostics.filter(d => d.severity === 'error');
    const warns = currentDiagnostics.filter(d => d.severity === 'warning');
    countsEl.textContent = `${errs.length} err · ${warns.length} warn`;

    diagPop.querySelectorAll('.dp-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.filter === diagFilter);
    });

    const filtered = currentDiagnostics.filter(d => diagFilter === 'all' || d.severity === diagFilter);
    if (!filtered.length) {
      listEl.innerHTML = `<div style="padding:18px 10px;text-align:center;color:var(--muted);font-size:11.8px;">No ${diagFilter === 'all' ? 'problems' : diagFilter + 's'} found.</div>`;
      return;
    }

    const groups = new Map();
    for (const d of filtered) {
      const key = d.file || 'main.tex';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(d);
    }

    listEl.innerHTML = '';
    for (const [file, items] of groups.entries()) {
      items.sort((a, b) => {
        const sA = a.severity === 'error' ? 0 : 1;
        const sB = b.severity === 'error' ? 0 : 1;
        return sA - sB || (a.line || 0) - (b.line || 0);
      });

      const hdr = document.createElement('div');
      hdr.className = 'dp-file-hdr';
      hdr.title = file;
      hdr.textContent = `${file} (${items.length})`;
      listEl.appendChild(hdr);

      for (const d of items) {
        const row = document.createElement('div');
        row.className = 'dp-item';
        const isErr = d.severity === 'error';
        row.innerHTML = `
          <span class="dp-sev ${isErr ? 'err' : 'warn'}">${isErr ? 'ERR' : 'WARN'}</span>
          <div class="dp-body"><span class="dp-line">L${Number(d.line) || 1}</span>${escDiag(d.message)}</div>
          <button type="button" class="dp-ask-btn" title="Ask Gemini AI to fix this">Ask AI</button>
        `;
        row.onclick = async () => {
          closeDiagPop();
          const jumped = await jumpToSource(d.file, d.line, true);
          document.getElementById('diagToastMsg').textContent = `${d.file}:${d.line} — ${d.message}${jumped ? '' : ' (file not in project)'}`;
          diagToast.className = 'diag-toast show' + (isErr ? '' : ' warn');
        };
        row.querySelector('.dp-ask-btn').onclick = async (e) => {
          e.stopPropagation();
          closeDiagPop();
          await jumpToSource(d.file, d.line, true);
          const prompt = `Fix this LaTeX ${d.severity} in ${d.file} at line ${d.line}:\n${d.message}`;
          if (typeof window.askAiWithPrompt === 'function') {
            window.askAiWithPrompt(prompt, true);
          } else {
            const aiSide = document.getElementById('aiSidebar');
            if (aiSide) aiSide.classList.remove('hidden');
            const aiInput = document.getElementById('aiPrompt');
            if (aiInput) aiInput.value = prompt;
          }
        };
        listEl.appendChild(row);
      }
    }
  }

  diagPop.querySelectorAll('.dp-tab').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      diagFilter = btn.dataset.filter || 'all';
      renderDiagPop();
    };
  });
  document.getElementById('dpCloseBtn').onclick = closeDiagPop;
  document.getElementById('dpOpenLogBtn').onclick = () => {
    closeDiagPop();
    document.getElementById('logDrawer').classList.add('open');
  };

  diagBadge.onclick = (e) => {
    e.stopPropagation();
    if (!currentDiagnostics.length) { closeDiagPop(); return; }
    if (diagPop.classList.contains('open')) { closeDiagPop(); return; }
    openProblemsPopover(diagFilter, diagBadge);
  };

  function openProblemsPopover(filter = 'all', anchorEl = null) {
    diagFilter = filter || 'all';
    renderDiagPop();
    diagPop.classList.add('open');
    const pw = diagPop.offsetWidth || 410;
    const ph = diagPop.offsetHeight || 300;
    const target = anchorEl || diagBadge;
    const r = target && target.getBoundingClientRect ? target.getBoundingClientRect() : null;
    if (r && r.width > 0 && r.height > 0) {
      diagPop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 10)) + 'px';
      let top = r.top - ph - 8;
      if (top < 8) top = Math.min(window.innerHeight - ph - 10, r.bottom + 8);
      diagPop.style.top = Math.max(8, top) + 'px';
    } else {
      const hdr = document.querySelector('header');
      const hdrBottom = hdr ? hdr.getBoundingClientRect().bottom : 50;
      diagPop.style.left = Math.max(8, window.innerWidth - pw - 10) + 'px';
      diagPop.style.top = Math.max(8, Math.min(window.innerHeight - ph - 10, Math.round(hdrBottom + 8))) + 'px';
    }
  }
  window.__lsOpenProblemsPopover = openProblemsPopover;

  document.addEventListener('click', (e) => {
    if (diagPop.classList.contains('open') && !diagPop.contains(e.target) && e.target !== diagBadge && !diagBadge.contains(e.target)) {
      closeDiagPop();
    }
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && diagPop.classList.contains('open')) closeDiagPop();
  }, true);

  let lastDiagProject = null;
  function clearStaleDiagnosticsIfProjectChanged() {
    if (lastDiagProject !== currentProject) {
      lastDiagProject = currentProject;
      currentDiagnostics = [];
      diagCycleIdx = 0;
      closeDiagPop();
      applyDiagnosticsToEditor();
    }
  }
  const projSel1 = document.getElementById('projectSelect');
  if (projSel1) {
    projSel1.addEventListener('change', () => {
      lastDiagProject = projSel1.value || currentProject;
      currentDiagnostics = [];
      diagCycleIdx = 0;
      closeDiagPop();
      applyDiagnosticsToEditor();
    });
  }
  if (window.LSBus) {
    window.LSBus.on('before-files-load', () => clearStaleDiagnosticsIfProjectChanged(), 10);
  }

  // Show toast when cursor enters an error/warning line
  cm.on('cursorActivity', () => {
    if (!currentDiagnostics.length || !currentFile) return;
    const ln = cm.getCursor().line + 1;
    const normCur = currentFile.replace(/^\.\//, '');
    const hit = currentDiagnostics.find(d => (d.file === normCur || normCur.endsWith('/' + d.file)) && d.line === ln);
    if (hit) {
      document.getElementById('diagToastMsg').textContent = `Line ${hit.line}: ${hit.message}`;
      diagToast.className = 'diag-toast show' + (hit.severity === 'warning' ? ' warn' : '');
    } else {
      diagToast.classList.remove('show');
    }
  });

  function renderClickableLog(logText) {
    const body = document.getElementById('logBody');
    body.innerHTML = '';
    const mainFile = document.getElementById('mainFileSelect').value || 'main.tex';
    const logContent = String(logText || '').trim() ? String(logText) : 'No logs yet.';
    logContent.split(/\r?\n/).forEach(line => {
      const span = document.createElement('span');
      span.className = 'log-line';
      span.textContent = line;

      const m1 = line.match(/^(?:(error|warning):\s+)?([^:\s][^:]*\.tex):(\d+):/i);
      const m2 = line.match(/^l\.(\d+)\b/);
      if (m1) {
        const sev = (m1[1] || 'error').toLowerCase();
        span.classList.add('clickable', sev === 'warning' ? 'warn' : 'err');
        span.title = `Jump to ${m1[2]}:${m1[3]}`;
        span.onclick = () => jumpToSource(m1[2], m1[3], true);
      } else if (m2) {
        span.classList.add('clickable', 'err');
        span.title = `Jump to ${mainFile}:${m2[1]}`;
        span.onclick = () => jumpToSource(mainFile, m2[1], true);
      } else if (/^error:|^\!\s/i.test(line.trim())) {
        span.classList.add('err');
      } else if (/^warning:/i.test(line.trim())) {
        span.classList.add('warn');
      }
      body.appendChild(span);
    });
  }

  // Re-apply highlights when switching files
  if (window.LSBus) {
    window.LSBus.on('file-opened', () => applyDiagnosticsToEditor(), 10);
  }

  // =========================================================================
  // 3. SCROLL-POSITION MEMORY + ATOMIC PDF RENDERING + INVERSE SYNCTEX
  // =========================================================================
  const scrollMemory = {};
  const pdfContainer = document.getElementById('pdfContainer');
  pdfContainer.addEventListener('scroll', () => {
    if (currentProject) {
      scrollMemory[currentProject] = {
        top: pdfContainer.scrollTop,
        left: pdfContainer.scrollLeft,
        h: pdfContainer.scrollHeight || 1
      };
    }
  });

  async function inverseSync(pageNum, xPt, yPt) {
    if (!currentProject) return;
    const mainFile = document.getElementById('mainFileSelect').value || 'main.tex';
    setStatus('Syncing...', 'busy');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/synctex/inverse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mainFile, page: pageNum, x: xPt, y: yPt })
      });
      const data = await res.json();
      if (data.ok && data.file) {
        await jumpToSource(data.file, data.line, true);
        setStatus(`Synced → ${data.file}:${data.line}`, 'ok');
      } else {
        setStatus(data.error || 'No SyncTeX match', '');
      }
    } catch (err) {
      setStatus('Sync error', 'err');
    }
  }

  async function forwardSync() {
    if (!currentProject || !currentFile || isBinary(currentFile)) return;
    const mainFile = document.getElementById('mainFileSelect').value || 'main.tex';
    const line = cm.getCursor().line + 1;
    setStatus('Syncing PDF...', 'busy');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/synctex/forward`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mainFile, file: currentFile, line })
      });
      const data = await res.json();
      if (!data.ok) {
        setStatus(data.error || 'Compile once for SyncTeX', '');
        return;
      }
      const wrap = pdfContainer.querySelector(`.pdf-page-wrap[data-page="${data.page}"]`);
      if (!wrap) {
        setStatus(`Page ${data.page} not rendered yet`, '');
        return;
      }
      const targetY = wrap.offsetTop + data.y * currentScale;
      pdfContainer.scrollTo({
        top: Math.max(0, targetY - pdfContainer.clientHeight * 0.35),
        behavior: 'smooth'
      });

      const pulse = document.createElement('div');
      pulse.className = 'synctex-pulse';
      pulse.style.left = Math.max(0, data.x * currentScale - 4) + 'px';
      pulse.style.top = Math.max(0, data.y * currentScale - 3) + 'px';
      pulse.style.width = Math.min(wrap.clientWidth - 8, Math.max(80, data.w * currentScale + 8)) + 'px';
      pulse.style.height = Math.max(16, data.h * currentScale + 6) + 'px';
      wrap.appendChild(pulse);
      setTimeout(() => pulse.remove(), 1950);
      setStatus(`Synced → Page ${data.page}`, 'ok');
    } catch {
      setStatus('Sync error', 'err');
    }
  }
  window.forwardSyncPdf = forwardSync;

  let renderSeq = 0;
  window.drawPdfPages = async function() {
    if (!currentPdfDoc) return;
    const mySeq = ++renderSeq;
    const prevScroll = {
      top: pdfContainer.scrollTop,
      left: pdfContainer.scrollLeft,
      h: pdfContainer.scrollHeight
    };
    const saved = scrollMemory[currentProject];
    const hasExisting = pdfContainer.querySelectorAll('.pdf-page-wrap').length > 0;
    const restoreTop = hasExisting ? prevScroll.top : (saved ? saved.top : 0);
    const restoreLeft = hasExisting ? prevScroll.left : (saved ? saved.left : 0);
    const prevH = hasExisting ? prevScroll.h : (saved ? saved.h : 0);

    document.getElementById('pageCount').textContent = `${currentPdfDoc.numPages} pg${currentPdfDoc.numPages > 1 ? 's' : ''}`;
    document.getElementById('zoomLabel').textContent = `${Math.round(currentScale * 100)}%`;

    const dpr = window.__lsSafePdfDpr ? window.__lsSafePdfDpr() : (window.devicePixelRatio || 1);
    const frag = document.createDocumentFragment();

    for (let i = 1; i <= currentPdfDoc.numPages; i++) {
      if (mySeq !== renderSeq) return;
      const page = await currentPdfDoc.getPage(i);
      const viewport = page.getViewport({ scale: currentScale });

      const wrap = document.createElement('div');
      wrap.className = 'pdf-page-wrap';
      wrap.dataset.page = String(i);
      wrap.title = 'Double-click or double-tap to jump to LaTeX source';

      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = Math.floor(viewport.width) + 'px';
      canvas.style.height = Math.floor(viewport.height) + 'px';
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      await page.render({ canvasContext: ctx, viewport }).promise;
      if (mySeq !== renderSeq) return;

      // Desktop double-click -> Inverse SyncTeX
      const triggerSync = (clientX, clientY) => {
        const rect = canvas.getBoundingClientRect();
        const xPt = (clientX - rect.left) / currentScale;
        const yPt = (clientY - rect.top) / currentScale;
        inverseSync(i, xPt, yPt);
      };
      canvas.addEventListener('dblclick', (e) => {
        e.preventDefault();
        triggerSync(e.clientX, e.clientY);
      });

      // Tablet touch / S Pen double-tap -> Inverse SyncTeX
      let lastTap = 0, lastX = 0, lastY = 0;
      canvas.addEventListener('touchend', (e) => {
        if (e.changedTouches.length !== 1) return;
        const t = e.changedTouches[0];
        const now = Date.now();
        if (now - lastTap < 330 && Math.hypot(t.clientX - lastX, t.clientY - lastY) < 28) {
          e.preventDefault();
          lastTap = 0;
          triggerSync(t.clientX, t.clientY);
        } else {
          lastTap = now;
          lastX = t.clientX;
          lastY = t.clientY;
        }
      }, { passive: false });

      wrap.appendChild(canvas);
      frag.appendChild(wrap);
    }

    if (mySeq !== renderSeq) return;
    pdfContainer.innerHTML = '';
    pdfContainer.appendChild(frag);

    // Restore scroll position seamlessly (proportional if zoom changed height)
    if (restoreTop > 0) {
      const newH = pdfContainer.scrollHeight;
      const ratio = prevH > 0 ? newH / prevH : 1;
      const targetTop = Math.abs(ratio - 1) > 0.08 ? restoreTop * ratio : restoreTop;
      pdfContainer.scrollTop = Math.min(targetTop, Math.max(0, newH - pdfContainer.clientHeight));
      pdfContainer.scrollLeft = restoreLeft;
    }
  };

  // =========================================================================
  // 4. ENHANCED COMPILE & DEBOUNCED AUTO-COMPILE ENGINE
  // =========================================================================
  let compilingNow = false;
  let queuedAuto = false;
  let autoTimer = null;
  let activeCompileAbort = null;
  let compileTickTimer = null;
  let activeCompileToken = 0;

  window.__lsCancelInFlightCompile = function __lsCancelInFlightCompile() {
    activeCompileToken++;
    clearTimeout(autoTimer);
    autoTimer = null;
    queuedAuto = false;
    clearInterval(compileTickTimer);
    compileTickTimer = null;
    window.__lsCompilePhase = '';
    const wasCompiling = compilingNow;
    const projToCancel = currentProject;
    compilingNow = false;
    if (activeCompileAbort) {
      try { activeCompileAbort.abort(); } catch {}
      activeCompileAbort = null;
    }
    if (wasCompiling && projToCancel) {
      fetch(`/api/projects/${encodeURIComponent(projToCancel)}/compile/cancel`, { method: 'POST' }).catch(() => {});
    }
    compileBtn.disabled = false;
    cancelCompileBtn.classList.remove('show');
    cancelCompileBtn.disabled = false;
  };

  cancelCompileBtn.onclick = () => {
    if (!compilingNow) return;
    cancelCompileBtn.disabled = true;
    setStatus('Stopping compile...', 'busy');
    if (currentProject) {
      fetch(`/api/projects/${encodeURIComponent(currentProject)}/compile/cancel`, { method: 'POST' }).catch(() => {});
    }
    if (activeCompileAbort) {
      try { activeCompileAbort.abort(); } catch {}
    }
  };

  function emitLiveStatus(patch) {
    if (!patch || typeof patch !== 'object') return;
    if (typeof window.__lsUpdateLiveStatus === 'function') {
      window.__lsUpdateLiveStatus(patch);
      return;
    }
    window.__lsStatusStore = Object.assign(window.__lsStatusStore || {}, patch);
    try { window.dispatchEvent(new CustomEvent('ls-status-change', { detail: patch })); } catch {}
  }

  function extractFirstErrorInfo(diags, logText) {
    const errDiag = (Array.isArray(diags) ? diags : []).find(d => d && d.severity === 'error');
    if (errDiag) {
      return {
        message: String(errDiag.message || errDiag.text || '').trim().slice(0, 260),
        line: errDiag.line || null,
        file: errDiag.file || ''
      };
    }
    const raw = String(logText || '');
    const bangM = raw.match(/^!\s*(.+)$/m);
    if (bangM) {
      const lineM = raw.slice(bangM.index || 0).match(/^l\.(\d+)\b/m);
      return { message: bangM[1].trim().slice(0, 260), line: lineM ? Number(lineM[1]) : null, file: '' };
    }
    const errM = raw.match(/^(.*error:.*)$/im);
    if (errM) return { message: errM[1].trim().slice(0, 260), line: null, file: '' };
    return { message: '', line: null, file: '' };
  }

  window.saveAndCompile = async function(isAuto = false) {
    if (!currentProject) return;
    if (compilingNow) {
      if (isAuto) queuedAuto = true;
      return;
    }
    const compileProj = currentProject;
    const mySessionToken = window.__lsWorkspaceSessionToken || 0;
    const myCompileToken = ++activeCompileToken;
    const isStale = () => (
      myCompileToken !== activeCompileToken ||
      mySessionToken !== (window.__lsWorkspaceSessionToken || 0) ||
      currentProject !== compileProj ||
      Boolean(document.getElementById('homeOverlay')?.classList.contains('open'))
    );

    compilingNow = true;
    compileBtn.disabled = true;
    cancelCompileBtn.disabled = false;
    cancelCompileBtn.classList.add('show');
    activeCompileAbort = typeof AbortController === 'function' ? new AbortController() : null;

    const compileStartMs = Date.now();
    const baseLabel = isAuto ? 'Auto-compiling' : 'Compiling';
    emitLiveStatus({
      compiling: true,
      compileStartedAt: compileStartMs,
      elapsedMs: 0,
      rawPhase: baseLabel,
      project: compileProj,
      mainFile: document.getElementById('mainFileSelect')?.value || 'main.tex',
      needsOnline: false,
      missingResources: [],
      offlineReason: '',
      errorCount: 0,
      warningCount: 0,
      firstError: '',
      firstErrorLine: null,
      firstErrorFile: ''
    });

    const updateElapsed = () => {
      if (!compilingNow || isStale()) return;
      const elapsedMs = Math.max(0, Date.now() - compileStartMs);
      const secs = Math.floor(elapsedMs / 1000);
      const phase = window.__lsCompilePhase || `${baseLabel}…`;
      setStatus(secs > 0 ? `${phase} · ${secs}s` : phase, 'busy');
      emitLiveStatus({ compiling: true, elapsedMs, rawPhase: window.__lsCompilePhase || baseLabel });
    };
    updateElapsed();
    clearInterval(compileTickTimer);
    compileTickTimer = setInterval(updateElapsed, 1000);

    try {
      const saved = await saveCurrentFile();
      if (isStale()) return;
      if (saved === false) {
        clearInterval(compileTickTimer);
        compileTickTimer = null;
        compilingNow = false;
        setStatus('Save failed — compile aborted', 'err');
        emitLiveStatus({
          compiling: false,
          errorCount: 1,
          firstError: 'Save failed — compile aborted before running LaTeX.'
        });
        return;
      }
      if (isStale()) return;
      const mainFile = document.getElementById('mainFileSelect').value || 'main.tex';
      const fetchOpts = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mainFile })
      };
      if (activeCompileAbort) fetchOpts.signal = activeCompileAbort.signal;

      const res = await fetch(`/api/projects/${encodeURIComponent(compileProj)}/compile`, fetchOpts);
      if (isStale()) return;
      clearInterval(compileTickTimer);
      compileTickTimer = null;
      const rawText = await res.text().catch(() => '');
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        const cleaned = rawText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220);
        data = { ok: false, log: cleaned || `Server returned HTTP ${res.status}`, error: cleaned || `Server returned HTTP ${res.status}` };
      }

      if (isStale()) return;

      compilingNow = false;
      window.__lsCompilePhase = '';

      lastCompilerLog = data.log || data.error || '';
      currentDiagnostics = Array.isArray(data.diagnostics) ? data.diagnostics : [];
      diagCycleIdx = 0;

      renderClickableLog(lastCompilerLog);
      applyDiagnosticsToEditor();

      const errDiags = currentDiagnostics.filter(d => d.severity === 'error');
      const warnDiags = currentDiagnostics.filter(d => d.severity === 'warning');
      const firstErr = extractFirstErrorInfo(currentDiagnostics, lastCompilerLog);
      const missingRes = (Array.isArray(data.missingResources) && data.missingResources.length)
        ? data.missingResources
        : (Array.isArray(data.missingPackages) ? data.missingPackages : []);
      const buildMs = data.durationMs || (Date.now() - compileStartMs);

      if (data && data.cancelled) {
        setStatus('Compile cancelled', '');
        emitLiveStatus({ compiling: false, rawPhase: 'Cancelled', elapsedMs: buildMs, statusClass: '', statusText: 'Compile cancelled' });
        return;
      }

      if (data.ok && data.pdfUrl) {
        if (currentPdfUrl && currentPdfUrl !== data.pdfUrl) {
          window.__lsRevokeBlobUrl?.(currentPdfUrl);
        }
        currentPdfUrl = data.pdfUrl;
        const errCnt = errDiags.length;
        setStatus(errCnt ? `Compiled (${errCnt} err)` : (isAuto ? 'Auto-compiled' : 'Compiled'), errCnt ? 'err' : 'ok');
        emitLiveStatus({
          compiling: false,
          lastCompileAt: Date.now(),
          durationMs: buildMs,
          rawPhase: '',
          errorCount: errCnt,
          warningCount: warnDiags.length,
          firstError: firstErr.message,
          firstErrorLine: firstErr.line,
          firstErrorFile: firstErr.file,
          needsOnline: false,
          missingResources: [],
          offlineReason: '',
          turbo: data.turbo || null
        });
        if (isStale()) return;
        await renderPdf(data.pdfUrl);
        if (errCnt === 0 && typeof window.__lsOnCompileSuccessPhoneAutoPdf === 'function') {
          window.__lsOnCompileSuccessPhoneAutoPdf(Boolean(isAuto));
        }
        if (!isAuto && !isStale()) {
          const pdfBase = data.pdfName || '';
          const hasPdfNode = pdfBase && [...document.querySelectorAll('#fileList .file-item')].some(el => (el.dataset.name || '').endsWith(pdfBase));
          if (!hasPdfNode) await loadFiles();
        }
      } else if (data.needsOnline) {
        setStatus('Missing resources', 'warn');
        emitLiveStatus({
          compiling: false,
          lastCompileAt: Date.now(),
          durationMs: buildMs,
          rawPhase: '',
          needsOnline: true,
          missingResources: missingRes,
          offlineReason: data.offlineReason || '',
          errorCount: errDiags.length,
          warningCount: warnDiags.length,
          firstError: firstErr.message,
          firstErrorLine: firstErr.line,
          firstErrorFile: firstErr.file,
          turbo: data.turbo || null
        });
        // Pack 31 displays the dedicated Online Needed modal (with a "View Log" button)
      } else {
        setStatus('Compile Error', 'err');
        emitLiveStatus({
          compiling: false,
          lastCompileAt: Date.now(),
          durationMs: buildMs,
          rawPhase: '',
          needsOnline: false,
          errorCount: Math.max(1, errDiags.length),
          warningCount: warnDiags.length,
          firstError: firstErr.message || 'LaTeX compilation failed — open Compiler Logs for details.',
          firstErrorLine: firstErr.line,
          firstErrorFile: firstErr.file,
          turbo: data.turbo || null
        });
        if (!isAuto) document.getElementById('logDrawer').classList.add('open');
      }
    } catch (err) {
      if (isStale()) return;
      if (err && err.name === 'AbortError') {
        setStatus('Compile cancelled', '');
        emitLiveStatus({ compiling: false, rawPhase: 'Cancelled', statusClass: '', statusText: 'Compile cancelled' });
      } else {
        setStatus('Error', 'err');
        lastCompilerLog = err.message;
        renderClickableLog(err.message);
        emitLiveStatus({
          compiling: false,
          lastCompileAt: Date.now(),
          durationMs: Date.now() - compileStartMs,
          rawPhase: '',
          errorCount: 1,
          warningCount: 0,
          firstError: (err && err.message) ? err.message : 'Unexpected compile error.'
        });
        if (!isAuto) document.getElementById('logDrawer').classList.add('open');
      }
    } finally {
      if (myCompileToken === activeCompileToken) {
        clearInterval(compileTickTimer);
        compileTickTimer = null;
        activeCompileAbort = null;
        compilingNow = false;
        compileBtn.disabled = false;
        cancelCompileBtn.classList.remove('show');
        cancelCompileBtn.disabled = false;
        if (queuedAuto && !isStale()) {
          queuedAuto = false;
          clearTimeout(autoTimer);
          autoTimer = setTimeout(() => window.saveAndCompile(true), 600);
        } else {
          queuedAuto = false;
        }
      }
    }
  };

  compileBtn.onclick = () => window.saveAndCompile(false);

  cm.on('change', (_, chg) => {
    if (!acConfig.enabled) return;
    if (chg.origin === 'setValue' || !currentFile || !currentFile.endsWith('.tex')) return;
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => {
      if (acConfig.enabled && currentProject) window.saveAndCompile(true);
    }, acConfig.delayMs || 2200);
  });

  // Ctrl+J shortcut for Code -> PDF SyncTeX
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
      e.preventDefault();
      forwardSync();
    }
  }, true);
})();
