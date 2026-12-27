(() => {
  const MATH_KEY = 'latex_inline_math_preview_v1';
  let mathPreviewOn = localStorage.getItem(MATH_KEY) !== '0';

  const style = document.createElement('style');
  style.textContent = `
    /* Code Folding Gutter & Markers */
    .CodeMirror-foldgutter { width: 15px; }
    .CodeMirror-foldgutter-open,
    .CodeMirror-foldgutter-folded {
      cursor: pointer;
      color: var(--faint);
      font-size: 11px;
      line-height: 1.6;
      text-align: center;
      transition: color 0.12s;
    }
    .CodeMirror-foldgutter-open:hover,
    .CodeMirror-foldgutter-folded:hover { color: var(--accent-hover); }
    .CodeMirror-foldgutter-open::after { content: "▾"; }
    .CodeMirror-foldgutter-folded::after { content: "▸"; color: var(--accent-hover); }
    .CodeMirror-foldmarker {
      display: inline-block;
      margin: 0 4px;
      padding: 0 6px;
      border-radius: 4px;
      font-size: 11px;
      background: var(--accent-soft);
      border: 1px solid rgba(var(--accent-rgb), 0.4);
      color: var(--accent-light);
      cursor: pointer;
      text-shadow: none;
    }
    [data-theme="light"] .CodeMirror-foldmarker { color: var(--accent); }

    /* Matching Brackets & \begin/\end Environment Highlights */
    .CodeMirror-matchingbracket {
      color: #fff !important;
      background: rgba(var(--accent-rgb), 0.42);
      border-bottom: 1.5px solid var(--accent-hover);
      border-radius: 2px;
      font-weight: 700;
    }
    [data-theme="light"] .CodeMirror-matchingbracket {
      color: var(--accent-dark) !important;
      background: rgba(var(--accent-rgb), 0.2);
      border-bottom-color: var(--accent);
    }
    .CodeMirror-nonmatchingbracket {
      color: #fecaca !important;
      background: rgba(239, 68, 68, 0.36);
      border-radius: 2px;
    }
    .cm-match-env {
      background: rgba(52, 211, 153, 0.22);
      border-bottom: 1.5px solid #34d399;
      border-radius: 2px;
    }
    [data-theme="light"] .cm-match-env {
      background: rgba(16, 185, 129, 0.18);
      border-bottom-color: #059669;
    }

    /* Citation Autocomplete Popup */
    .bib-popup {
      position: fixed;
      z-index: 999;
      width: 360px;
      max-width: 92vw;
      max-height: 250px;
      overflow-y: auto;
      background: rgba(18, 22, 33, 0.97);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.65);
      padding: 5px;
      display: none;
    }
    .bib-popup.open { display: block; }
    [data-theme="light"] .bib-popup { background: rgba(255, 255, 255, 0.98); box-shadow: 0 14px 36px rgba(15, 23, 42, 0.16); }
    .bib-item {
      padding: 7px 9px;
      border-radius: 6px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .bib-item.active, .bib-item:hover { background: var(--accent); color: #fff; }
    .bib-item-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .bib-key { font-family: monospace; font-size: 12.5px; font-weight: 600; color: #fcd34d; }
    [data-theme="light"] .bib-key { color: #b45309; }
    .bib-item.active .bib-key, .bib-item:hover .bib-key { color: #fff; }
    .bib-meta { font-size: 10.5px; color: var(--muted); white-space: nowrap; }
    .bib-title { font-size: 11.5px; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bib-item.active .bib-meta, .bib-item:hover .bib-meta,
    .bib-item.active .bib-title, .bib-item:hover .bib-title { color: var(--accent-light); }

    /* Offline KaTeX Inline Math Preview Tooltip */
    .math-preview-pop {
      position: fixed;
      z-index: 44;
      font-size: clamp(0.84rem, 0.78rem + 0.32vw, 1.0rem);
      line-height: 1.45;
      max-width: min(460px, calc(100vw - 20px));
      max-height: min(196px, 34dvh);
      overflow: auto;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
      touch-action: pan-x pan-y;
      padding: 8px 12px;
      border-radius: 10px;
      background: rgba(16, 20, 30, 0.96);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(var(--accent-rgb), 0.35);
      box-shadow: 0 14px 34px rgba(0, 0, 0, 0.58);
      color: #f1f5f9;
      display: none;
      pointer-events: auto;
    }
    .math-preview-pop.open { display: block; }
    [data-theme="light"] .math-preview-pop {
      background: rgba(255, 255, 255, 0.98);
      color: #0f172a;
      border-color: rgba(var(--accent-rgb), 0.3);
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.16);
    }
    .math-preview-pop #mathPreviewBody {
      max-width: 100%;
      overflow-x: auto;
      overflow-y: visible;
    }
    .math-preview-pop .katex {
      font-size: clamp(0.92rem, 0.85rem + 0.3vw, 1.12rem) !important;
      line-height: 1.35;
    }
    .math-preview-pop .katex-display {
      margin: 3px 0;
      overflow-x: auto;
      overflow-y: hidden;
      max-width: 100%;
      padding-bottom: 2px;
    }
    .math-preview-pop .katex-display > .katex {
      white-space: nowrap;
      text-align: left;
    }
    .math-preview-label {
      font-size: 9.5px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--faint);
      margin-bottom: 4px;
    }
    @media (max-width: 767px), (max-height: 500px) {
      .math-preview-pop {
        max-width: calc(100vw - 16px);
        max-height: min(144px, 28dvh);
        padding: 7px 10px;
      }
      .math-preview-pop .katex {
        font-size: clamp(0.86rem, 0.82rem + 0.35vw, 0.98rem) !important;
      }
    }

    /* Multi-File Search Modal & Reference Helper Modal */
    .ide-modal {
      width: 620px !important;
      max-width: 94vw !important;
      max-height: 84dvh;
      padding: 0 !important;
      gap: 0 !important;
      overflow: hidden;
    }
    .ide-modal-head {
      padding: 13px 16px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .ide-modal-bar {
      padding: 10px 16px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 6px;
      background: rgba(255, 255, 255, 0.015);
    }
    .ide-modal-body {
      flex: 1;
      overflow-y: auto;
      padding: 10px 16px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .mfs-group {
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
      background: var(--bg);
    }
    .mfs-file {
      padding: 6px 10px;
      background: var(--panel-2);
      border-bottom: 1px solid var(--border);
      font-size: 12px;
      font-weight: 600;
      color: var(--text);
      display: flex;
      justify-content: space-between;
    }
    .mfs-hit {
      padding: 6px 10px;
      border-bottom: 1px solid var(--border);
      cursor: pointer;
      display: flex;
      gap: 10px;
      font-family: monospace;
      font-size: 11.8px;
      color: var(--muted);
    }
    .mfs-hit:last-child { border-bottom: none; }
    .mfs-hit:hover { background: var(--accent-soft); color: var(--text); }
    .mfs-ln { color: var(--faint); min-width: 34px; text-align: right; flex-shrink: 0; }
    .mfs-txt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .mfs-txt mark { background: rgba(251, 191, 36, 0.38); color: inherit; border-radius: 2px; padding: 0 2px; }

    .ref-card {
      padding: 9px 11px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--bg);
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .ref-card-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .ref-card-title { font-size: 12.5px; color: var(--text); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ref-card-sub { font-size: 11px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ref-add-box {
      padding: 12px 16px;
      border-top: 1px solid var(--border);
      background: var(--panel);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .ref-add-box textarea {
      height: 82px;
      resize: vertical;
      font-family: monospace;
      font-size: 11.5px;
      background: var(--bg);
    }
    .ed-stat-btn.math-on { color: var(--success); }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. CODE FOLDING & MATCHING PAIR HIGHLIGHTS
  // =========================================================================
  const SECTION_LEVEL = { part: 0, chapter: 1, section: 2, subsection: 3, subsubsection: 4 };

  if (typeof CodeMirror !== 'undefined') {
    CodeMirror.registerHelper('fold', 'stex', (editor, start) => {
      const lineNo = start.line;
      const lineText = editor.getLine(lineNo) || '';
      const lastLine = editor.lastLine();

      // 1) Fold \begin{env} ... \end{env}
      const bm = lineText.match(/\\begin\{([a-zA-Z0-9*]+)\}/);
      if (bm) {
        const env = bm[1];
        const esc = env.replace(/\*/g, '\\*');
        const openRe = new RegExp('\\\\begin\\{' + esc + '\\}', 'g');
        const closeRe = new RegExp('\\\\end\\{' + esc + '\\}', 'g');
        let depth = (lineText.match(openRe) || []).length - (lineText.match(closeRe) || []).length;
        if (depth > 0) {
          for (let i = lineNo + 1; i <= lastLine; i++) {
            const t = editor.getLine(i) || '';
            depth += (t.match(openRe) || []).length;
            depth -= (t.match(closeRe) || []).length;
            if (depth <= 0) {
              return {
                from: CodeMirror.Pos(lineNo, lineText.length),
                to: CodeMirror.Pos(i, t.length)
              };
            }
          }
        }
      }

      // 2) Fold \section / \subsection / \chapter blocks
      const sm = lineText.match(/^\s*\\(part|chapter|section|subsection|subsubsection)\*?\{/);
      if (sm) {
        const lvl = SECTION_LEVEL[sm[1]];
        let endLine = lastLine;
        for (let i = lineNo + 1; i <= lastLine; i++) {
          const t = editor.getLine(i) || '';
          if (/^\s*\\end\{document\}/.test(t)) { endLine = i - 1; break; }
          const nm = t.match(/^\s*\\(part|chapter|section|subsection|subsubsection)\*?\{/);
          if (nm && SECTION_LEVEL[nm[1]] <= lvl) { endLine = i - 1; break; }
        }
        while (endLine > lineNo && !(editor.getLine(endLine) || '').trim()) endLine--;
        if (endLine > lineNo) {
          return {
            from: CodeMirror.Pos(lineNo, lineText.length),
            to: CodeMirror.Pos(endLine, (editor.getLine(endLine) || '').length)
          };
        }
      }
      return undefined;
    });

    cm.setOption('matchBrackets', true);
    cm.setOption('foldGutter', true);
    cm.setOption('gutters', ['CodeMirror-linenumbers', 'CodeMirror-foldgutter']);
    cm.refresh();
  }

  // Highlight matching \begin{env} <-> \end{env} when cursor touches either (debounced + swapDoc-safe)
  let envMarks = [];
  let envMatchTimer = null;
  function clearEnvMarks() {
    envMarks.forEach(m => { try { m.clear(); } catch {} });
    envMarks = [];
  }
  function highlightMatchingEnv() {
    clearEnvMarks();
    if (!currentFile || isBinary(currentFile)) return;
    const cur = cm.getCursor();
    const line = cm.getLine(cur.line) || '';
    const re = /\\(begin|end)\{([a-zA-Z0-9*]+)\}/g;
    let hit = null, m;
    while ((m = re.exec(line))) {
      if (cur.ch >= m.index && cur.ch <= m.index + m[0].length) {
        hit = { kind: m[1], env: m[2], from: m.index, to: m.index + m[0].length, line: cur.line };
        break;
      }
    }
    if (!hit) return;

    const escEnv = hit.env.replace(/\*/g, '\\*');
    const tokRe = new RegExp('\\\\(begin|end)\\{' + escEnv + '\\}', 'g');
    let depth = 0;
    let partner = null;

    if (hit.kind === 'begin') {
      outerDown:
      for (let i = hit.line; i < cm.lineCount(); i++) {
        const t = cm.getLine(i) || '';
        tokRe.lastIndex = (i === hit.line) ? hit.to : 0;
        let tm;
        while ((tm = tokRe.exec(t))) {
          if (tm[1] === 'begin') depth++;
          else if (depth === 0) { partner = { line: i, from: tm.index, to: tm.index + tm[0].length }; break outerDown; }
          else depth--;
        }
      }
    } else {
      outerUp:
      for (let i = hit.line; i >= 0; i--) {
        const t = cm.getLine(i) || '';
        const endLimit = (i === hit.line) ? hit.from : t.length;
        const found = [];
        tokRe.lastIndex = 0;
        let tm;
        while ((tm = tokRe.exec(t)) && tm.index < endLimit) {
          found.push({ kind: tm[1], from: tm.index, to: tm.index + tm[0].length });
        }
        for (let k = found.length - 1; k >= 0; k--) {
          if (found[k].kind === 'end') depth++;
          else if (depth === 0) { partner = { line: i, from: found[k].from, to: found[k].to }; break outerUp; }
          else depth--;
        }
      }
    }

    if (partner) {
      envMarks.push(cm.markText({ line: hit.line, ch: hit.from }, { line: hit.line, ch: hit.to }, { className: 'cm-match-env' }));
      envMarks.push(cm.markText({ line: partner.line, ch: partner.from }, { line: partner.line, ch: partner.to }, { className: 'cm-match-env' }));
    }
  }
  cm.on('cursorActivity', () => {
    clearTimeout(envMatchTimer);
    envMatchTimer = setTimeout(highlightMatchingEnv, 60);
  });
  cm.on('swapDoc', () => {
    clearTimeout(envMatchTimer);
    envMarks = [];
    hideBibPopup();
  });

  // Add Fold All / Unfold All + Refs buttons to Editor Action Bar
  const edOutlineBtn = document.getElementById('edOutlineBtn');
  let foldedAll = false;
  if (edOutlineBtn) {
    const foldBtn = document.createElement('button');
    foldBtn.id = 'edFoldToggleBtn';
    foldBtn.className = 'ed-btn';
    foldBtn.title = 'Fold / Unfold all sections & frames';
    foldBtn.innerHTML =
      '<svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>' +
      '<span>Fold</span>';
    foldBtn.onclick = () => {
      foldedAll = !foldedAll;
      cm.operation(() => {
        for (let i = 0; i < cm.lineCount(); i++) {
          if (foldedAll) cm.foldCode(CodeMirror.Pos(i, 0), null, 'fold');
          else cm.foldCode(CodeMirror.Pos(i, 0), null, 'unfold');
        }
      });
      foldBtn.querySelector('span').textContent = foldedAll ? 'Unfold' : 'Fold';
    };

    const refsBtn = document.createElement('button');
    refsBtn.id = 'edRefsBtn';
    refsBtn.className = 'ed-btn';
    refsBtn.title = 'Browse .bib citations or add via DOI / BibTeX';
    refsBtn.innerHTML =
      '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>' +
      '<span>Refs</span>';
    refsBtn.onclick = () => openRefsModal();

    edOutlineBtn.parentNode.insertBefore(refsBtn, edOutlineBtn);
    edOutlineBtn.parentNode.insertBefore(foldBtn, edOutlineBtn);
  }

  // =========================================================================
  // 2. LIVE .BIB CITATION AUTOCOMPLETE & REFERENCE HELPER
  // =========================================================================
  let bibCache = { project: null, files: [], entries: [] };

  async function refreshBibCache(force = false) {
    if (!currentProject) return;
    if (!force && bibCache.project === currentProject && bibCache.entries.length) return;
    const reqProj = currentProject;
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(reqProj)}/bib`);
      if (res.ok && currentProject === reqProj) {
        const data = await res.json();
        bibCache = { project: reqProj, files: data.files || [], entries: data.entries || [] };
      }
    } catch {}
  }

  // Refresh bib cache on project switch or saving a .bib file
  document.getElementById('projectSelect').addEventListener('change', () => {
    bibCache = { project: null, files: [], entries: [] };
    setTimeout(() => refreshBibCache(true), 250);
  });
  if (window.LSBus) {
    window.LSBus.on('file-saved', () => {
      if (currentFile && currentFile.toLowerCase().endsWith('.bib')) refreshBibCache(true);
    }, 20);
  }
  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(() => refreshBibCache(true), 75);
  } else {
    setTimeout(() => refreshBibCache(true), 600);
  }

  // Citation Autocomplete Popup
  const bibPopup = document.createElement('div');
  bibPopup.className = 'bib-popup';
  document.body.appendChild(bibPopup);

  let bibMatches = [];
  let bibSel = 0;
  let bibRange = null;
  let bibPopSeq = 0;

  function hideBibPopup() {
    bibPopSeq++;
    bibPopup.classList.remove('open');
    bibMatches = [];
    bibRange = null;
  }

  function applyBibItem(idx) {
    if (cm.isReadOnly?.()) return hideBibPopup();
    const item = bibMatches[idx];
    if (!item || !bibRange) return;
    const cur = cm.getCursor();
    const line = cm.getLine(cur.line) || '';
    const rest = line.slice(cur.ch);
    const hasImmediateClose = rest[0] === '}';
    const hasCloseAhead = /^[^\{\n]*\}/.test(rest);
    const insertText = item.key + (hasCloseAhead ? '' : '}');
    cm.operation(() => {
      cm.replaceRange(insertText, { line: cur.line, ch: bibRange.from }, { line: cur.line, ch: cur.ch }, '+cite');
      const afterKeyCh = bibRange.from + item.key.length;
      const newCh = hasImmediateClose
        ? afterKeyCh + 1
        : (hasCloseAhead ? afterKeyCh : afterKeyCh + 1);
      cm.setCursor({ line: cur.line, ch: Math.min((cm.getLine(cur.line) || '').length, newCh) });
    });
    hideBibPopup();
    cm.focus();
  }

  function renderBibPopup() {
    bibPopup.innerHTML = '';
    bibMatches.forEach((it, i) => {
      const row = document.createElement('div');
      row.className = 'bib-item' + (i === bibSel ? ' active' : '');
      const top = document.createElement('div');
      top.className = 'bib-item-top';
      const k = document.createElement('span'); k.className = 'bib-key'; k.textContent = it.key;
      const meta = document.createElement('span'); meta.className = 'bib-meta';
      const shortAuthor = (it.author || '').split(' and ')[0].split(',')[0].slice(0, 20);
      meta.textContent = [shortAuthor, it.year].filter(Boolean).join(' · ') || it.type;
      top.append(k, meta);

      const title = document.createElement('div');
      title.className = 'bib-title';
      title.textContent = it.title || it.file;

      row.append(top, title);
      row.onmousedown = (e) => e.preventDefault();
      row.onclick = () => applyBibItem(i);
      bibPopup.appendChild(row);
    });
    const act = bibPopup.children[bibSel];
    if (act) act.scrollIntoView({ block: 'nearest' });
  }

  async function updateBibPopup() {
    if (!currentFile || isBinary(currentFile) || cm.isReadOnly?.()) return hideBibPopup();
    const mySeq = ++bibPopSeq;
    const startDoc = cm.getDoc();
    const cur = cm.getCursor();
    const before = (cm.getLine(cur.line) || '').slice(0, cur.ch);
    const m = before.match(/\\(?:[a-z]*cite[a-z]*|nocite)\*?(?:\[[^\]]*\]){0,2}\{([^}]*)$/);
    if (!m) return hideBibPopup();

    await refreshBibCache(false);
    if (mySeq !== bibPopSeq || cm.getDoc() !== startDoc) return;
    const nowCur = cm.getCursor();
    if (nowCur.line !== cur.line || nowCur.ch !== cur.ch) return;
    if (!bibCache.entries.length) return hideBibPopup();

    const inside = m[1];
    const lastComma = inside.lastIndexOf(',');
    const rawToken = lastComma === -1 ? inside : inside.slice(lastComma + 1);
    const leadingSpaces = (rawToken.match(/^\s*/) || [''])[0].length;
    const q = rawToken.trim().toLowerCase();
    const fromCh = cur.ch - rawToken.length + leadingSpaces;

    const list = bibCache.entries.filter(e =>
      !q ||
      e.key.toLowerCase().includes(q) ||
      (e.title && e.title.toLowerCase().includes(q)) ||
      (e.author && e.author.toLowerCase().includes(q)) ||
      (e.year && e.year.includes(q))
    ).slice(0, 12);

    if (!list.length) return hideBibPopup();
    bibMatches = list;
    bibSel = 0;
    bibRange = { from: fromCh };
    renderBibPopup();

    const c = cm.cursorCoords(true, 'window');
    bibPopup.classList.add('open');
    const pw = bibPopup.offsetWidth || 360;
    const ph = bibPopup.offsetHeight || 200;
    bibPopup.style.left = Math.max(8, Math.min(c.left, window.innerWidth - pw - 8)) + 'px';
    bibPopup.style.top = (c.bottom + ph + 10 > window.innerHeight ? Math.max(8, c.top - ph - 4) : c.bottom + 4) + 'px';
  }

  cm.on('change', (_, chg) => {
    if (chg.origin === '+input' || chg.origin === '+delete') updateBibPopup();
    else hideBibPopup();
  });
  cm.on('keydown', (_, e) => {
    if (!bibPopup.classList.contains('open')) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); bibSel = (bibSel + 1) % bibMatches.length; renderBibPopup(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); bibSel = (bibSel - 1 + bibMatches.length) % bibMatches.length; renderBibPopup(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); applyBibItem(bibSel); }
    else if (e.key === 'Escape') { e.preventDefault(); hideBibPopup(); }
  });
  cm.on('blur', () => setTimeout(hideBibPopup, 150));
  cm.on('scroll', hideBibPopup);

  // Reference Helper Modal (Browse / Fetch DOI / Append BibTeX)
  const refsModal = document.createElement('div');
  refsModal.id = 'refsModalBg';
  refsModal.className = 'modal-bg';
  refsModal.innerHTML = `
    <div class="modal ide-modal">
      <div class="ide-modal-head">
        <h3>References &amp; BibTeX Helper</h3>
        <div class="spacer"></div>
        <button id="refsCloseBtn" class="icon-btn">&#10005;</button>
      </div>
      <div class="ide-modal-bar">
        <input id="refsFilterInput" placeholder="Search citations by key, author, year, or title..." style="flex:1;height:30px;" />
        <span id="refsCountBadge" style="font-size:11.5px;color:var(--muted);">0 refs</span>
      </div>
      <div id="refsListBody" class="ide-modal-body"></div>
      <div class="ref-add-box">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <input id="doiInput" placeholder="Auto-fetch BibTeX from DOI (e.g. 10.1007/...)" style="flex:1;min-width:180px;height:30px;" />
          <button id="fetchDoiBtn" class="ghost-btn" style="height:30px;">Fetch DOI</button>
          <select id="bibTargetSelect" style="height:30px;max-width:150px;"></select>
        </div>
        <textarea id="bibPasteArea" placeholder="Or paste a BibTeX entry here (@article{key2026, title={...}, author={...}, year={2026}})"></textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span id="bibAddStatus" style="font-size:11.5px;color:var(--muted);"></span>
          <button id="appendBibBtn" class="primary" style="height:30px;">+ Save to .bib</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(refsModal);

  function renderRefsList() {
    const q = document.getElementById('refsFilterInput').value.trim().toLowerCase();
    const list = bibCache.entries.filter(e =>
      !q ||
      e.key.toLowerCase().includes(q) ||
      (e.title && e.title.toLowerCase().includes(q)) ||
      (e.author && e.author.toLowerCase().includes(q)) ||
      (e.year && e.year.includes(q))
    );
    document.getElementById('refsCountBadge').textContent = `${list.length} ref${list.length === 1 ? '' : 's'}`;
    const body = document.getElementById('refsListBody');
    body.innerHTML = '';

    if (!list.length) {
      body.innerHTML = '<div style="text-align:center;color:var(--muted);padding:20px;font-size:12.5px;">No BibTeX entries yet. Fetch a DOI or paste a BibTeX entry below to create <code>references.bib</code>.</div>';
      return;
    }

    list.forEach(e => {
      const card = document.createElement('div');
      card.className = 'ref-card';
      const info = document.createElement('div');
      info.className = 'ref-card-info';
      const t = document.createElement('div'); t.className = 'ref-card-title'; t.textContent = e.title || e.key;
      const s = document.createElement('div'); s.className = 'ref-card-sub';
      s.textContent = `[${e.key}] · ${e.author || 'Unknown author'} ${e.year ? '(' + e.year + ')' : ''} · ${e.file}`;
      info.append(t, s);

      const ins = document.createElement('button');
      ins.className = 'primary';
      ins.style.height = '26px';
      ins.textContent = 'Insert \\cite';
      ins.onclick = async () => {
        if (!currentFile || isBinary(currentFile)) return (await window.lsAlert('Open a .tex file first.'));
        if (cm.isReadOnly?.()) return (await window.lsAlert('This file is read-only.'));
        cm.replaceSelection(`\\cite{${e.key}}`);
        refsModal.classList.remove('open');
        cm.focus();
      };
      card.append(info, ins);
      body.appendChild(card);
    });
  }

  async function openRefsModal() {
    document.getElementById('bibAddStatus').textContent = '';
    await refreshBibCache(true);
    const sel = document.getElementById('bibTargetSelect');
    const files = bibCache.files.length ? bibCache.files : ['references.bib'];
    const escOpt = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    sel.innerHTML = files.map(f => `<option value="${escOpt(f)}">${escOpt(f)}</option>`).join('');
    renderRefsList();
    refsModal.classList.add('open');
    document.getElementById('refsFilterInput').focus();
  }

  document.getElementById('refsCloseBtn').onclick = () => refsModal.classList.remove('open');
  refsModal.addEventListener('click', (e) => { if (e.target === refsModal) refsModal.classList.remove('open'); });
  document.getElementById('refsFilterInput').addEventListener('input', renderRefsList);

  document.getElementById('fetchDoiBtn').onclick = async () => {
    const doi = document.getElementById('doiInput').value.trim();
    const st = document.getElementById('bibAddStatus');
    if (!doi) return;
    st.textContent = 'Fetching from doi.org...';
    st.style.color = 'var(--muted)';
    try {
      const res = await fetch('/api/bib/doi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doi })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        st.textContent = data.error || 'Fetch failed';
        st.style.color = 'var(--danger)';
      } else {
        document.getElementById('bibPasteArea').value = data.bibtex;
        st.textContent = 'Fetched! Review and tap "+ Save to .bib".';
        st.style.color = 'var(--success)';
      }
    } catch (err) {
      st.textContent = err.message;
      st.style.color = 'var(--danger)';
    }
  };

  document.getElementById('appendBibBtn').onclick = async () => {
    const entry = document.getElementById('bibPasteArea').value.trim();
    const file = document.getElementById('bibTargetSelect').value || 'references.bib';
    const st = document.getElementById('bibAddStatus');
    if (!entry) return;
    const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/bib/append`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file, entry })
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      st.textContent = data.error || 'Failed to save';
      st.style.color = 'var(--danger)';
      return;
    }
    document.getElementById('bibPasteArea').value = '';
    document.getElementById('doiInput').value = '';
    st.textContent = `Saved to ${data.file}!`;
    st.style.color = 'var(--success)';
    await refreshBibCache(true);
    renderRefsList();
    if (typeof loadFiles === 'function') await loadFiles();
  };

  // =========================================================================
  // 3. MULTI-FILE SEARCH (Ctrl+Shift+F)
  // =========================================================================
  const sideTitle = document.querySelector('#sidebar .side-title');
  if (sideTitle) {
    const mfsSideBtn = document.createElement('button');
    mfsSideBtn.id = 'mfsOpenBtn';
    mfsSideBtn.className = 'icon-btn';
    mfsSideBtn.style.cssText = 'width:24px;height:24px;';
    mfsSideBtn.title = 'Search across all project files (Ctrl+Shift+F)';
    mfsSideBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
    const pinBtn = document.getElementById('pinSideBtn');
    sideTitle.insertBefore(mfsSideBtn, pinBtn);
    mfsSideBtn.onclick = () => openMultiSearch();
  }

  const mfsModal = document.createElement('div');
  mfsModal.id = 'mfsModalBg';
  mfsModal.className = 'modal-bg';
  mfsModal.innerHTML = `
    <div class="modal ide-modal">
      <div class="ide-modal-head">
        <h3>Search Across Project</h3>
        <div class="spacer"></div>
        <span id="mfsStats" style="font-size:11.5px;color:var(--muted);">Ctrl+Shift+F</span>
        <button id="mfsCloseBtn" class="icon-btn">&#10005;</button>
      </div>
      <div class="ide-modal-bar">
        <input id="mfsInput" placeholder="Search all .tex, .bib, and .sty files..." style="flex:1;height:32px;font-family:monospace;" />
        <button id="mfsCaseBtn" class="ghost-btn" style="height:32px;padding:0 10px;" title="Match case">Aa</button>
      </div>
      <div id="mfsResults" class="ide-modal-body">
        <div style="text-align:center;color:var(--muted);padding:24px;font-size:12.5px;">Type to search across every file in the current project.</div>
      </div>
    </div>
  `;
  document.body.appendChild(mfsModal);

  let mfsCase = false;
  let mfsTimer = null;
  const esc = (s) => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  async function runMultiSearch() {
    const q = document.getElementById('mfsInput').value;
    const box = document.getElementById('mfsResults');
    const stat = document.getElementById('mfsStats');
    if (!q.trim()) {
      stat.textContent = 'Ctrl+Shift+F';
      box.innerHTML = '<div style="text-align:center;color:var(--muted);padding:24px;font-size:12.5px;">Type to search across every file in the current project.</div>';
      return;
    }
    const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/search?q=${encodeURIComponent(q)}&cs=${mfsCase ? 1 : 0}`);
    const data = await res.json();
    stat.textContent = `${data.total}${data.truncated ? '+' : ''} match${data.total === 1 ? '' : 'es'} in ${data.files.length} file${data.files.length === 1 ? '' : 's'}`;
    box.innerHTML = '';

    if (!data.files.length) {
      box.innerHTML = '<div style="text-align:center;color:var(--muted);padding:24px;font-size:12.5px;">No matches found in this project.</div>';
      return;
    }

    data.files.forEach(group => {
      const card = document.createElement('div');
      card.className = 'mfs-group';
      card.innerHTML = `<div class="mfs-file"><span>${esc(group.file)}</span><span style="color:var(--muted);font-weight:400;">${group.matches.length}</span></div>`;

      group.matches.forEach(hit => {
        const row = document.createElement('div');
        row.className = 'mfs-hit';
        const before = esc(hit.text.slice(0, hit.ch));
        const mid = esc(hit.text.slice(hit.ch, hit.ch + hit.len));
        const after = esc(hit.text.slice(hit.ch + hit.len));
        row.innerHTML = `<span class="mfs-ln">${hit.line}</span><span class="mfs-txt">${before}<mark>${mid}</mark>${after}</span>`;
        row.onclick = async () => {
          mfsModal.classList.remove('open');
          if (group.file !== currentFile) await openFile(group.file);
          const ln = Math.max(0, hit.line - 1);
          cm.setSelection({ line: ln, ch: hit.ch }, { line: ln, ch: hit.ch + hit.len });
          cm.scrollIntoView({ line: ln, ch: hit.ch }, 120);
          cm.focus();
        };
        card.appendChild(row);
      });
      box.appendChild(card);
    });
  }

  function openMultiSearch() {
    if (!currentProject) return;
    const sel = cm.getSelection();
    if (sel && !sel.includes('\n')) document.getElementById('mfsInput').value = sel;
    mfsModal.classList.add('open');
    const inp = document.getElementById('mfsInput');
    inp.focus();
    inp.select();
    if (inp.value.trim()) runMultiSearch();
  }

  document.getElementById('mfsCloseBtn').onclick = () => mfsModal.classList.remove('open');
  mfsModal.addEventListener('click', (e) => { if (e.target === mfsModal) mfsModal.classList.remove('open'); });
  document.getElementById('mfsCaseBtn').onclick = (e) => {
    mfsCase = !mfsCase;
    e.currentTarget.style.borderColor = mfsCase ? 'var(--accent)' : '';
    e.currentTarget.style.color = mfsCase ? 'var(--text)' : '';
    runMultiSearch();
  };
  document.getElementById('mfsInput').addEventListener('input', () => {
    clearTimeout(mfsTimer);
    mfsTimer = setTimeout(runMultiSearch, 180);
  });

  // =========================================================================
  // 4. OFFLINE INLINE MATH PREVIEW (KaTeX)
  // =========================================================================
  const mathPop = document.createElement('div');
  mathPop.id = 'mathPreviewPop';
  mathPop.className = 'math-preview-pop';
  mathPop.innerHTML = '<div class="math-preview-label">Math Preview</div><div id="mathPreviewBody"></div>';
  document.body.appendChild(mathPop);

  // Add Math Preview toggle to Bottom Status Bar
  const edStatus = document.getElementById('edStatusBar');
  const mathToggleBtn = document.createElement('button');
  mathToggleBtn.id = 'mathPreviewToggleBtn';
  mathToggleBtn.className = 'ed-stat-btn';
  mathToggleBtn.title = 'Toggle instant offline KaTeX math preview';
  if (edStatus) {
    const saveStat = document.getElementById('edSaveStat');
    edStatus.insertBefore(mathToggleBtn, saveStat);
  }
  function syncMathBtn() {
    mathToggleBtn.textContent = mathPreviewOn ? 'Math: ON' : 'Math: OFF';
    mathToggleBtn.classList.toggle('math-on', mathPreviewOn);
    if (!mathPreviewOn) mathPop.classList.remove('open');
  }
  mathToggleBtn.onclick = () => {
    mathPreviewOn = !mathPreviewOn;
    localStorage.setItem(MATH_KEY, mathPreviewOn ? '1' : '0');
    syncMathBtn();
  };
  syncMathBtn();

  function extractMacros(docText) {
    const macros = {};
    let m;
    const r1 = /\\(?:re)?newcommand\*?\{\\([a-zA-Z]+)\}(?:\[\d+\])?\{([^{}\n]+)\}/g;
    while ((m = r1.exec(docText))) {
      if (!m[0].includes('[')) macros['\\' + m[1]] = m[2];
    }
    const r2 = /\\DeclareMathOperator\*?\{\\([a-zA-Z]+)\}\{([^{}\n]+)\}/g;
    while ((m = r2.exec(docText))) {
      macros['\\' + m[1]] = '\\operatorname{' + m[2] + '}';
    }
    return macros;
  }

  function findMathAtCursor() {
    const doc = cm.getValue();
    const curIdx = cm.indexFromPos(cm.getCursor());
    const winStart = Math.max(0, curIdx - 3000);
    const winEnd = Math.min(doc.length, curIdx + 3000);
    const text = doc.slice(winStart, winEnd);
    const target = curIdx - winStart;

    let i = 0;
    const n = text.length;
    const isEsc = (pos) => {
      let c = 0;
      for (let k = pos - 1; k >= 0 && text[k] === '\\'; k--) c++;
      return c % 2 === 1;
    };

    while (i < n) {
      // Skip comments
      if (text[i] === '%' && !isEsc(i)) {
        const nl = text.indexOf('\n', i);
        i = nl === -1 ? n : nl + 1;
        continue;
      }

      // $$ ... $$
      if (text[i] === '$' && text[i + 1] === '$' && !isEsc(i)) {
        let j = i + 2;
        while (j < n - 1 && !(text[j] === '$' && text[j + 1] === '$' && !isEsc(j))) j++;
        if (j < n - 1) {
          if (target >= i && target <= j + 2) return { expr: text.slice(i + 2, j), display: true };
          i = j + 2;
          continue;
        }
      }

      // $ ... $
      if (text[i] === '$' && text[i + 1] !== '$' && !isEsc(i)) {
        let j = i + 1;
        while (j < n && !(text[j] === '$' && !isEsc(j)) && !(text[j] === '\n' && text[j + 1] === '\n')) j++;
        if (j < n && text[j] === '$') {
          if (target >= i && target <= j + 1) return { expr: text.slice(i + 1, j), display: false };
          i = j + 1;
          continue;
        }
      }

      // \[ ... \] or \( ... \)
      if (text[i] === '\\' && (text[i + 1] === '[' || text[i + 1] === '(') && !isEsc(i)) {
        const disp = text[i + 1] === '[';
        const closeTok = disp ? '\\]' : '\\)';
        const j = text.indexOf(closeTok, i + 2);
        if (j !== -1) {
          if (target >= i && target <= j + 2) return { expr: text.slice(i + 2, j), display: disp };
          i = j + 2;
          continue;
        }
      }

      // Math environments: equation, align, gather, multline
      if (text[i] === '\\' && text.startsWith('\\begin{', i)) {
        const em = text.slice(i, i + 30).match(/^\\begin\{(equation\*?|align\*?|gather\*?|multline\*?)\}/);
        if (em) {
          const env = em[1];
          const closeTag = '\\end{' + env + '}';
          const j = text.indexOf(closeTag, i + em[0].length);
          if (j !== -1) {
            if (target >= i && target <= j + closeTag.length) {
              let inner = text.slice(i + em[0].length, j).replace(/\\label\{[^}]*\}/g, '');
              if (env.startsWith('align')) inner = '\\begin{aligned}' + inner + '\\end{aligned}';
              else if (env.startsWith('gather')) inner = '\\begin{gathered}' + inner + '\\end{gathered}';
              return { expr: inner, display: true };
            }
            i = j + closeTag.length;
            continue;
          }
        }
      }

      i++;
    }
    return null;
  }

  let mathTimer = null;
  let mathPopInteracting = false;
  mathPop.addEventListener('mousedown', (e) => { e.preventDefault(); });
  mathPop.addEventListener('pointerdown', () => { mathPopInteracting = true; });
  window.addEventListener('pointerup', () => { mathPopInteracting = false; });
  window.addEventListener('pointercancel', () => { mathPopInteracting = false; });

  function updateMathPreview() {
    const homeOpen = Boolean(document.getElementById('homeOverlay')?.classList.contains('open'));
    const editorWrap = cm.getWrapperElement();
    const editorHidden = !editorWrap || editorWrap.offsetParent === null || getComputedStyle(editorWrap).display === 'none';
    if (!mathPreviewOn || homeOpen || editorHidden || typeof katex === 'undefined' || !currentFile || !currentFile.endsWith('.tex')) {
      mathPop.classList.remove('open');
      return;
    }
    const acOpen = document.querySelector('.ac-popup.open, .bib-popup.open');
    if (acOpen) { mathPop.classList.remove('open'); return; }

    const hit = findMathAtCursor();
    if (!hit || !hit.expr.trim()) {
      mathPop.classList.remove('open');
      return;
    }

    const body = document.getElementById('mathPreviewBody');
    try {
      katex.render(hit.expr.trim(), body, {
        displayMode: hit.display,
        throwOnError: false,
        strict: false,
        trust: true,
        macros: extractMacros(cm.getValue().slice(0, 6000))
      });
    } catch {
      mathPop.classList.remove('open');
      return;
    }

    const coords = cm.cursorCoords(true, 'window');
    const vv = window.visualViewport;
    const vpLeft = vv ? vv.offsetLeft : 0;
    const vpTop = vv ? vv.offsetTop : 0;
    const vpW = vv ? vv.width : window.innerWidth;
    const vpH = vv ? vv.height : window.innerHeight;
    const vpBottom = vpTop + vpH;

    const hdrEl = document.querySelector('header');
    const mvsEl = document.getElementById('mobileViewSwitchBar');
    const hdrBottom = hdrEl ? hdrEl.getBoundingClientRect().bottom : 50;
    const mvsBottom = (mvsEl && getComputedStyle(mvsEl).display !== 'none') ? mvsEl.getBoundingClientRect().bottom : 0;
    const safeTop = Math.max(vpTop + 8, hdrBottom + 6, mvsBottom + 6);

    mathPop.style.maxHeight = '';
    mathPop.style.visibility = 'hidden';
    mathPop.classList.add('open');

    const natH = mathPop.offsetHeight || 72;
    const spaceBelow = Math.max(0, vpBottom - coords.bottom - 12);
    const spaceAbove = Math.max(0, coords.top - safeTop - 12);
    const placeBelow = spaceBelow >= Math.min(natH, 92) || spaceBelow >= spaceAbove;
    const chosenSpace = placeBelow ? spaceBelow : spaceAbove;
    const maxCap = (window.innerWidth <= 767 || window.innerHeight <= 500) ? 144 : 196;
    const finalMaxH = Math.max(68, Math.min(maxCap, chosenSpace - 4));
    mathPop.style.maxHeight = finalMaxH + 'px';

    const pw = mathPop.offsetWidth || 240;
    const ph = Math.min(mathPop.offsetHeight || 72, finalMaxH);
    const left = Math.max(vpLeft + 8, Math.min(coords.left, vpLeft + vpW - pw - 8));
    const top = placeBelow
      ? Math.max(safeTop, Math.min(vpBottom - ph - 8, coords.bottom + 8))
      : Math.max(safeTop, Math.min(vpBottom - ph - 8, coords.top - ph - 8));

    mathPop.style.left = Math.round(left) + 'px';
    mathPop.style.top = Math.round(top) + 'px';
    mathPop.style.visibility = '';
  }

  const scheduleMath = () => {
    clearTimeout(mathTimer);
    mathTimer = setTimeout(updateMathPreview, 130);
  };
  const closeTransientIdePopups = () => {
    clearTimeout(mathTimer);
    mathPop.classList.remove('open');
    mfsModal.classList.remove('open');
    refsModal.classList.remove('open');
    if (typeof bibPopup !== 'undefined' && bibPopup) bibPopup.classList.remove('open');
    const mfsIn = document.getElementById('mfsInput');
    const mfsRes = document.getElementById('mfsResults');
    if (mfsIn) mfsIn.value = '';
    if (mfsRes) mfsRes.innerHTML = '';
  };
  window.LSBus?.on('workspace-reset', closeTransientIdePopups, 20);
  window.LSBus?.on('project-switched', closeTransientIdePopups, 20);

  cm.on('cursorActivity', scheduleMath);
  cm.on('change', scheduleMath);
  cm.on('swapDoc', () => { clearTimeout(mathTimer); mathPop.classList.remove('open'); });
  cm.on('scroll', () => mathPop.classList.remove('open'));
  cm.on('blur', () => setTimeout(() => { if (!mathPopInteracting) mathPop.classList.remove('open'); }, 150));
  window.addEventListener('resize', () => { if (mathPop.classList.contains('open')) scheduleMath(); });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => { if (mathPop.classList.contains('open')) scheduleMath(); });
  }

  // Global Shortcuts: Ctrl+Shift+F (Multi-File Search), Esc closes modals
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f') {
      const inPdf = document.activeElement && document.getElementById('pdfPane')?.contains(document.activeElement);
      if (inPdf) return;
      e.preventDefault();
      openMultiSearch();
    } else if (e.key === 'Escape') {
      if (mfsModal.classList.contains('open')) mfsModal.classList.remove('open');
      if (refsModal.classList.contains('open')) refsModal.classList.remove('open');
      mathPop.classList.remove('open');
    }
  }, true);
})();
