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
      background: rgba(99, 102, 241, 0.32);
      border: 2px solid #818cf8;
      box-shadow: 0 0 18px rgba(99, 102, 241, 0.65);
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
      background: rgba(99, 102, 241, 0.34) !important;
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
    .log-line.clickable:hover { background: rgba(99, 102, 241, 0.24); }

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
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. UI CONTROLS: Auto-Compile Button, Code->PDF Sync Button, Diagnostics
  // =========================================================================
  const compileBtn = document.getElementById('compileBtn');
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
  diagBadge.title = 'Click to jump to next error/warning';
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
    cm.operation(() => {
      markedHandles.forEach(({ h, cls }) => cm.removeLineClass(h, 'background', cls));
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
    }

    if (!currentFile || isBinary(currentFile)) return;
    const normCur = currentFile.replace(/^\.\//, '');
    cm.operation(() => {
      for (const d of currentDiagnostics) {
        if (d.file !== normCur && !normCur.endsWith('/' + d.file)) continue;
        const ln = Math.min(cm.lineCount() - 1, Math.max(0, d.line - 1));
        const h = cm.getLineHandle(ln);
        if (h) {
          const cls = d.severity === 'error' ? 'cm-diag-err-line' : 'cm-diag-warn-line';
          cm.addLineClass(h, 'background', cls);
          markedHandles.push({ h, cls });
        }
      }
    });
  }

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

  diagBadge.onclick = async () => {
    if (!currentDiagnostics.length) return;
    const ordered = [
      ...currentDiagnostics.filter(d => d.severity === 'error'),
      ...currentDiagnostics.filter(d => d.severity === 'warning')
    ];
    const d = ordered[diagCycleIdx % ordered.length];
    diagCycleIdx = (diagCycleIdx + 1) % ordered.length;
    const jumped = await jumpToSource(d.file, d.line, true);
    document.getElementById('diagToastMsg').textContent = `${d.file}:${d.line} — ${d.message}${jumped ? '' : ' (file not in project)'}`;
    diagToast.className = 'diag-toast show' + (d.severity === 'warning' ? ' warn' : '');
  };

  let lastDiagProject = null;
  function clearStaleDiagnosticsIfProjectChanged() {
    if (lastDiagProject !== currentProject) {
      lastDiagProject = currentProject;
      currentDiagnostics = [];
      diagCycleIdx = 0;
      applyDiagnosticsToEditor();
    }
  }
  const projSel1 = document.getElementById('projectSelect');
  if (projSel1) {
    projSel1.addEventListener('change', () => {
      lastDiagProject = projSel1.value || currentProject;
      currentDiagnostics = [];
      diagCycleIdx = 0;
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
    String(logText || 'No logs yet.').split(/\r?\n/).forEach(line => {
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

    const dpr = window.devicePixelRatio || 1;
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

  window.saveAndCompile = async function(isAuto = false) {
    if (!currentProject) return;
    if (compilingNow) {
      if (isAuto) queuedAuto = true;
      return;
    }
    compilingNow = true;
    compileBtn.disabled = true;
    setStatus(isAuto ? 'Auto-compiling...' : 'Compiling...', 'busy');

    try {
      await saveCurrentFile();
      const mainFile = document.getElementById('mainFileSelect').value || 'main.tex';
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/compile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mainFile })
      });
      const data = await res.json();
      lastCompilerLog = data.log || '';
      currentDiagnostics = Array.isArray(data.diagnostics) ? data.diagnostics : [];
      diagCycleIdx = 0;

      renderClickableLog(lastCompilerLog);
      applyDiagnosticsToEditor();

      if (data.ok && data.pdfUrl) {
        currentPdfUrl = data.pdfUrl;
        const errCnt = currentDiagnostics.filter(d => d.severity === 'error').length;
        setStatus(errCnt ? `Compiled (${errCnt} err)` : (isAuto ? 'Auto-compiled' : 'Compiled'), errCnt ? 'err' : 'ok');
        await renderPdf(data.pdfUrl);
        if (!isAuto) {
          const pdfBase = data.pdfName || '';
          const hasPdfNode = pdfBase && [...document.querySelectorAll('#fileList .file-item')].some(el => (el.dataset.name || '').endsWith(pdfBase));
          if (!hasPdfNode) await loadFiles();
        }
      } else {
        setStatus('Compile Error', 'err');
        if (!isAuto) document.getElementById('logDrawer').classList.add('open');
      }
    } catch (err) {
      setStatus('Error', 'err');
      lastCompilerLog = err.message;
      renderClickableLog(err.message);
      if (!isAuto) document.getElementById('logDrawer').classList.add('open');
    } finally {
      compilingNow = false;
      compileBtn.disabled = false;
      if (queuedAuto) {
        queuedAuto = false;
        clearTimeout(autoTimer);
        autoTimer = setTimeout(() => window.saveAndCompile(true), 600);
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
