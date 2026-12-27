(() => {
  const style = document.createElement('style');
  style.textContent = `
    .fr-bar {
      position: absolute;
      top: 10px;
      right: 12px;
      z-index: 32;
      width: 385px;
      max-width: calc(100% - 24px);
      background: rgba(18, 22, 33, 0.96);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 10px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.65);
      padding: 8px;
      display: none;
      flex-direction: column;
      gap: 6px;
    }
    .fr-bar.open { display: flex; }
    .fr-row { display: flex; align-items: center; gap: 5px; }
    .fr-input {
      flex: 1;
      min-width: 0;
      height: 28px;
      padding: 0 8px;
      font-size: 12.5px;
      background: #0c0e14;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px;
      color: #edf2fa;
      font-family: "JetBrains Mono", Menlo, Consolas, monospace;
    }
    .fr-count {
      font-size: 11.5px;
      color: #9aa5be;
      min-width: 54px;
      text-align: center;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .fr-count.none { color: #f87171; }
    .fr-btn {
      height: 28px;
      padding: 0 8px;
      font-size: 11.5px;
      border-radius: 6px;
      background: #1a1f2e;
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #dbe4f5;
      cursor: pointer;
    }
    .fr-btn:hover { background: #262d42; color: #fff; }
    .fr-btn.active { background: rgba(var(--accent-rgb), 0.25); border-color: var(--accent-hover); color: #fff; }
    .fr-btn.icon { width: 28px; padding: 0; }
    .fr-btn.danger { color: #fca5a5; border-color: rgba(248, 113, 113, 0.3); }
    .fr-btn.danger:hover { background: rgba(248, 113, 113, 0.18); color: #fff; }
    .fr-match { background: rgba(251, 191, 36, 0.26); border-radius: 2px; }
    .fr-match-active {
      background: rgba(245, 158, 11, 0.62);
      outline: 1px solid #fbbf24;
      border-radius: 2px;
    }
  `;
  document.head.appendChild(style);

  // Toolbar Find button for touch access
  const logsBtn = document.getElementById('logsBtn');
  const findBtn = document.createElement('button');
  findBtn.id = 'findToolbarBtn';
  findBtn.className = 'ghost-btn';
  findBtn.title = 'Find & Replace (Ctrl+F)';
  findBtn.innerHTML =
    '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
    '<span>Find</span>';
  logsBtn.parentNode.insertBefore(findBtn, logsBtn);

  // Floating Find & Replace Bar inside editorPane
  const editorPane = document.getElementById('editorPane');
  const bar = document.createElement('div');
  bar.id = 'frBar';
  bar.className = 'fr-bar';
  bar.innerHTML = `
    <div class="fr-row">
      <input id="frFindInput" class="fr-input" placeholder="Find in file..." />
      <span id="frCount" class="fr-count">0 / 0</span>
      <button id="frCaseBtn" class="fr-btn icon" title="Match case">Aa</button>
      <button id="frPrevBtn" class="fr-btn icon" title="Previous match (Shift+Enter)">&#8593;</button>
      <button id="frNextBtn" class="fr-btn icon" title="Next match (Enter)">&#8595;</button>
      <button id="frCloseBtn" class="fr-btn icon" title="Close (Esc)">&#10005;</button>
    </div>
    <div class="fr-row">
      <input id="frReplaceInput" class="fr-input" placeholder="Replace with..." />
      <button id="frReplaceBtn" class="fr-btn" title="Replace current match">Replace</button>
      <button id="frReplaceAllBtn" class="fr-btn" title="Replace all matches">All</button>
      <button id="frDeleteBtn" class="fr-btn danger" title="Delete current match">Delete</button>
    </div>
  `;
  editorPane.appendChild(bar);

  const findIn = document.getElementById('frFindInput');
  const repIn = document.getElementById('frReplaceInput');
  const countEl = document.getElementById('frCount');
  const caseBtn = document.getElementById('frCaseBtn');

  let caseSensitive = false;
  let matches = [];
  let currentIdx = -1;
  let marks = [];
  let activeMark = null;

  function clearMarks() {
    cm.operation(() => {
      marks.forEach(m => m.clear());
      marks = [];
      if (activeMark) { activeMark.clear(); activeMark = null; }
    });
  }

  function scanMatches(keepIndex = false) {
    clearMarks();
    matches = [];
    const raw = findIn.value;
    if (!raw) {
      currentIdx = -1;
      countEl.textContent = '0 / 0';
      countEl.className = 'fr-count';
      return;
    }

    const q = caseSensitive ? raw : raw.toLowerCase();
    const len = raw.length;
    const totalLines = cm.lineCount();

    for (let lineNo = 0; lineNo < totalLines; lineNo++) {
      const text = cm.getLine(lineNo);
      const hay = caseSensitive ? text : text.toLowerCase();
      let pos = 0;
      while ((pos = hay.indexOf(q, pos)) !== -1) {
        matches.push({
          from: { line: lineNo, ch: pos },
          to: { line: lineNo, ch: pos + len }
        });
        pos += len;
      }
    }

    if (!matches.length) {
      currentIdx = -1;
      countEl.textContent = '0 / 0';
      countEl.className = 'fr-count none';
      return;
    }

    cm.operation(() => {
      const limit = Math.min(matches.length, 400);
      for (let i = 0; i < limit; i++) {
        marks.push(cm.markText(matches[i].from, matches[i].to, { className: 'fr-match' }));
      }
    });

    if (keepIndex && currentIdx >= 0) {
      currentIdx = Math.min(currentIdx, matches.length - 1);
    } else {
      const cur = cm.getCursor();
      const next = matches.findIndex(m =>
        m.from.line > cur.line || (m.from.line === cur.line && m.from.ch >= cur.ch)
      );
      currentIdx = next === -1 ? 0 : next;
    }
    focusMatch(currentIdx, false);
  }

  function focusMatch(idx, selectInEditor = true) {
    if (!matches.length) return;
    currentIdx = (idx + matches.length) % matches.length;
    const m = matches[currentIdx];
    if (activeMark) activeMark.clear();
    activeMark = cm.markText(m.from, m.to, { className: 'fr-match-active' });
    cm.scrollIntoView({ from: m.from, to: m.to }, 90);
    if (selectInEditor) cm.setSelection(m.from, m.to);
    countEl.textContent = `${currentIdx + 1} / ${matches.length}`;
    countEl.className = 'fr-count';
  }

  function openBar(focusReplace = false) {
    if (!currentFile || isBinary(currentFile)) return;
    const sel = cm.getSelection();
    if (sel && !sel.includes('\n')) findIn.value = sel;
    bar.classList.add('open');
    scanMatches(false);
    if (focusReplace) { repIn.focus(); repIn.select(); }
    else { findIn.focus(); findIn.select(); }
  }

  function closeBar() {
    bar.classList.remove('open');
    clearMarks();
    matches = [];
    currentIdx = -1;
    cm.focus();
  }

  function replaceCurrent(replacement) {
    if (cm.isReadOnly?.()) return;
    if (!matches.length || currentIdx < 0) return;
    const m = matches[currentIdx];
    cm.replaceRange(replacement, m.from, m.to, '+replace');
    scanMatches(true);
  }

  function replaceAll() {
    if (cm.isReadOnly?.()) return;
    if (!matches.length) return;
    const rep = repIn.value;
    cm.operation(() => {
      for (let i = matches.length - 1; i >= 0; i--) {
        cm.replaceRange(rep, matches[i].from, matches[i].to, '+replace');
      }
    });
    scanMatches(false);
  }

  findBtn.onclick = () => openBar(false);
  document.getElementById('frCloseBtn').onclick = closeBar;
  document.getElementById('frNextBtn').onclick = () => focusMatch(currentIdx + 1, true);
  document.getElementById('frPrevBtn').onclick = () => focusMatch(currentIdx - 1, true);
  document.getElementById('frReplaceBtn').onclick = () => replaceCurrent(repIn.value);
  document.getElementById('frReplaceAllBtn').onclick = replaceAll;
  document.getElementById('frDeleteBtn').onclick = () => replaceCurrent('');

  caseBtn.onclick = () => {
    caseSensitive = !caseSensitive;
    caseBtn.classList.toggle('active', caseSensitive);
    scanMatches(false);
  };

  findIn.addEventListener('input', () => scanMatches(false));
  findIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      focusMatch(currentIdx + (e.shiftKey ? -1 : 1), true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeBar();
    }
  });
  repIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); replaceCurrent(repIn.value); }
    else if (e.key === 'Escape') { e.preventDefault(); closeBar(); }
  });

  let frRescanTimer = null;
  cm.on('change', (_, chg) => {
    if (bar.classList.contains('open') && chg.origin !== '+replace') {
      clearTimeout(frRescanTimer);
      frRescanTimer = setTimeout(() => {
        if (bar.classList.contains('open')) scanMatches(true);
      }, 120);
    }
  });

  cm.on('swapDoc', () => {
    clearTimeout(frRescanTimer);
    marks = [];
    activeMark = null;
    matches = [];
    currentIdx = -1;
    if (bar.classList.contains('open')) {
      if (currentFile && !isBinary(currentFile)) scanMatches(false);
      else bar.classList.remove('open');
    }
  });

  function resetFrState() {
    clearTimeout(frRescanTimer);
    bar.classList.remove('open');
    clearMarks();
    matches = [];
    currentIdx = -1;
    findIn.value = '';
    repIn.value = '';
    countEl.textContent = '0 / 0';
    countEl.className = 'fr-count';
  }
  window.LSBus?.on('workspace-reset', resetFrState, 20);
  window.LSBus?.on('project-switched', resetFrState, 20);

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      openBar(false);
    } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'h') {
      e.preventDefault();
      openBar(true);
    } else if (e.key === 'Escape' && bar.classList.contains('open')) {
      e.preventDefault();
      closeBar();
    }
  }, true);
})();
