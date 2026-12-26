(() => {
  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const fmtBytes = (b) => {
    if (!b) return '0 B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(0) + ' KB';
    return (b / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // =========================================================================
  // 1. INJECT CURSOR LINE INTO EVERY /compile REQUEST (for Quick Draft Isolation)
  // =========================================================================
  const prevFetch26 = window.fetch.bind(window);
  window.fetch = async function bookStudioFetch(input, init) {
    const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    const isCompile = /\/api\/projects\/[^/]+\/compile(?:\?|$)/.test(url) && init && String(init.method || 'GET').toUpperCase() === 'POST';
    if (isCompile && typeof init.body === 'string') {
      try {
        const parsed = JSON.parse(init.body);
        if (typeof cm !== 'undefined' && cm && typeof cm.getCursor === 'function') {
          parsed.cursorLine = (cm.getCursor().line || 0) + 1;
        }
        init = { ...init, body: JSON.stringify(parsed) };
      } catch {}
    }
    return prevFetch26(input, init);
  };

  // Update Quick Draft tooltip text inside Pack 21's popover whenever it opens
  const turboPop = document.getElementById('turboPop');
  if (turboPop) {
    new MutationObserver(() => {
      if (!turboPop.classList.contains('open')) return;
      const draftCard = turboPop.querySelector('.tb-mode-card[data-m="draft"] > div > span');
      if (draftCard && !draftCard.dataset.p26) {
        draftCard.dataset.p26 = '1';
        draftCard.textContent = 'Compiles only the page/slide at your cursor (using fast cached 1-page PDF backgrounds) or active chapter.';
      }
    }).observe(turboPop, { attributes: true, attributeFilter: ['class'], childList: true });
  }

  // =========================================================================
  // 2. BOOK PDF MERGER MODAL & STYLES
  // =========================================================================
  const style = document.createElement('style');
  style.textContent = `
    #bookMergerModal {
      position: fixed;
      inset: 0;
      z-index: 230;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(8, 11, 18, 0.66);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
    }
    [data-theme="light"] #bookMergerModal { background: rgba(15, 23, 42, 0.36); }
    #bookMergerModal.open { display: flex; }

    .bm-dialog {
      width: 680px;
      max-width: 100%;
      max-height: calc(100vh - 36px);
      border-radius: 17px;
      background: rgba(18, 22, 34, 0.97);
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 28px 68px rgba(0, 0, 0, 0.62);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      color: var(--text);
      animation: lsMenuUnfurl 0.19s cubic-bezier(0.34,1.56,0.64,1) both;
    }
    [data-theme="light"] .bm-dialog {
      background: rgba(255, 255, 255, 0.99);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
    }

    .bm-head {
      padding: 14px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .bm-head h3 { margin: 0; font-size: 15px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
    .bm-body {
      padding: 14px 18px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 13px;
      flex: 1;
    }
    .bm-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 12px;
      color: var(--muted);
    }
    .bm-cols {
      display: grid;
      grid-template-columns: 1fr 1.15fr;
      gap: 12px;
      min-height: 230px;
    }
    @media (max-width: 680px) { .bm-cols { grid-template-columns: 1fr; } }

    .bm-box {
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--bg);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      min-height: 210px;
      max-height: 300px;
    }
    .bm-box-hdr {
      padding: 8px 11px;
      border-bottom: 1px solid var(--border);
      background: var(--panel);
      font-size: 11.4px;
      font-weight: 650;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .bm-list {
      flex: 1;
      overflow-y: auto;
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .bm-avail-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 9px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--panel);
      cursor: pointer;
      transition: border-color 0.14s ease, background-color 0.14s ease;
    }
    .bm-avail-row:hover { border-color: var(--accent, #6366f1); background: var(--accent-soft, rgba(99,102,241,0.1)); }
    .bm-avail-row.picked { border-color: rgba(99,102,241,0.45); background: var(--accent-soft, rgba(99,102,241,0.12)); }
    .bm-meta { flex: 1; min-width: 0; }
    .bm-meta b { display: block; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bm-meta span { display: block; font-size: 10.5px; color: var(--muted); }

    .bm-q-row {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 6px 8px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--panel);
    }
    .bm-q-idx {
      width: 20px;
      height: 20px;
      border-radius: 6px;
      background: var(--accent-soft, rgba(99,102,241,0.16));
      color: var(--accent-hover, #6366f1);
      font-size: 10.5px;
      font-weight: 700;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .bm-pages-in {
      width: 58px !important;
      height: 24px !important;
      padding: 0 6px !important;
      font-size: 11px !important;
      font-family: monospace;
      text-align: center;
      border-radius: 6px !important;
      border: 1px solid var(--border-strong) !important;
      background: var(--bg) !important;
      color: var(--text) !important;
      flex-shrink: 0;
    }
    .bm-mini-btn {
      width: 24px !important;
      height: 24px !important;
      padding: 0 !important;
      border-radius: 6px !important;
      border: 1px solid var(--border) !important;
      background: var(--bg) !important;
      color: var(--muted) !important;
      font-size: 11px !important;
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
    }
    .bm-mini-btn:hover { color: var(--text) !important; border-color: var(--border-strong) !important; }
    .bm-mini-btn.del:hover { color: #ef4444 !important; border-color: rgba(239,68,68,0.4) !important; }

    .bm-out-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding: 10px 12px;
      border-radius: 11px;
      border: 1px solid var(--border);
      background: var(--bg);
    }
    .bm-foot {
      padding: 12px 18px;
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      background: var(--panel);
    }
  `;
  document.head.appendChild(style);

  const modal = document.createElement('div');
  modal.id = 'bookMergerModal';
  modal.innerHTML = `
    <div class="bm-dialog">
      <div class="bm-head">
        <h3>
          <svg class="ic" style="color:var(--accent-hover);" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          1-Click Book PDF Merger
        </h3>
        <button id="bmCloseBtn" type="button" class="ghost-btn" style="height:28px;padding:0 9px;">&#10005;</button>
      </div>

      <div class="bm-body">
        <div class="bm-toolbar">
          <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
            <input id="bmAllProjChk" type="checkbox" style="accent-color:var(--accent);" />
            <span>Show PDFs from all projects</span>
          </label>
          <div style="display:flex;gap:6px;">
            <button id="bmSortBtn" type="button" class="ghost-btn" style="height:26px;font-size:11.2px;" title="Sort queue naturally (Part 1, Part 2, ...)">Sort 1&#8594;N</button>
            <button id="bmAddAllBtn" type="button" class="ghost-btn" style="height:26px;font-size:11.2px;">Add All</button>
            <button id="bmClearBtn" type="button" class="ghost-btn" style="height:26px;font-size:11.2px;">Clear</button>
          </div>
        </div>

        <div class="bm-cols">
          <div class="bm-box">
            <div class="bm-box-hdr">
              <span>Available PDFs</span>
              <span id="bmAvailCount" style="color:var(--muted);font-weight:500;">0</span>
            </div>
            <div id="bmAvailList" class="bm-list"></div>
          </div>

          <div class="bm-box">
            <div class="bm-box-hdr">
              <span>Final Book Order</span>
              <span id="bmQueueSummary" style="color:var(--accent-hover);font-weight:600;">0 selected</span>
            </div>
            <div id="bmQueueList" class="bm-list"></div>
          </div>
        </div>

        <div class="bm-out-row">
          <div style="flex:1;min-width:190px;display:flex;flex-direction:column;gap:3px;">
            <label for="bmOutName" style="font-size:11px;color:var(--muted);font-weight:600;">Output PDF Filename</label>
            <input id="bmOutName" style="height:31px;font-size:12.4px;" placeholder="6th_Research_Colloquium_Book_FINAL.pdf" />
          </div>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:11.8px;cursor:pointer;padding-top:14px;">
            <input id="bmSaveCopyChk" type="checkbox" checked style="accent-color:var(--accent);" />
            <span>Also save copy in current project</span>
          </label>
        </div>
      </div>

      <div class="bm-foot">
        <span id="bmStatusTxt" style="font-size:11.8px;color:var(--muted);">Tap PDFs on the left to add them in order.</span>
        <div style="display:flex;gap:8px;">
          <button id="bmCancelBtn" type="button" class="ghost-btn" style="height:33px;">Cancel</button>
          <button id="bmRunBtn" type="button" class="primary" style="height:33px;padding:0 16px;">Merge &amp; Download PDF</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  let availablePdfs = [];
  let mergeQueue = []; // [{ uid, project, file, pagesCount, sizeBytes, pagesSpec }]

  const availListEl = document.getElementById('bmAvailList');
  const queueListEl = document.getElementById('bmQueueList');
  const statusEl = document.getElementById('bmStatusTxt');
  const allProjChk = document.getElementById('bmAllProjChk');
  const outNameIn = document.getElementById('bmOutName');
  const saveCopyChk = document.getElementById('bmSaveCopyChk');
  const runBtn = document.getElementById('bmRunBtn');

  function renderMergerLists() {
    document.getElementById('bmAvailCount').textContent = String(availablePdfs.length);
    const inQueueSet = new Set(mergeQueue.map(q => `${q.project}::${q.file}`));

    if (!availablePdfs.length) {
      availListEl.innerHTML = '<div style="padding:18px 10px;text-align:center;color:var(--muted);font-size:11.8px;">No PDFs found yet. Compile your parts first or check "Show PDFs from all projects".</div>';
    } else {
      availListEl.innerHTML = '';
      availablePdfs.forEach((p) => {
        const key = `${p.project}::${p.file}`;
        const picked = inQueueSet.has(key);
        const row = document.createElement('div');
        row.className = 'bm-avail-row' + (picked ? ' picked' : '');
        const sub = `${p.pages ? p.pages + 'p' : '?p'} · ${fmtBytes(p.sizeBytes)}${allProjChk.checked ? ' · ' + p.project : ''}`;
        row.innerHTML = `
          <span style="font-size:13px;color:${picked ? 'var(--accent-hover)' : 'var(--muted)'};">${picked ? '&#10003;' : '+'}</span>
          <div class="bm-meta">
            <b title="${esc(p.file)}">${esc(p.file)}</b>
            <span>${esc(sub)}</span>
          </div>
        `;
        row.onclick = () => {
          mergeQueue.push({
            uid: Math.random().toString(36).slice(2, 9),
            project: p.project,
            file: p.file,
            pagesCount: p.pages || 0,
            sizeBytes: p.sizeBytes || 0,
            pagesSpec: 'all'
          });
          renderMergerLists();
        };
        availListEl.appendChild(row);
      });
    }

    const totalP = mergeQueue.reduce((a, q) => a + (q.pagesCount || 0), 0);
    const totalB = mergeQueue.reduce((a, q) => a + (q.sizeBytes || 0), 0);
    document.getElementById('bmQueueSummary').textContent = mergeQueue.length
      ? `${mergeQueue.length} file${mergeQueue.length === 1 ? '' : 's'} · ~${totalP}p (${fmtBytes(totalB)})`
      : '0 selected';

    if (!mergeQueue.length) {
      queueListEl.innerHTML = '<div style="padding:18px 10px;text-align:center;color:var(--muted);font-size:11.8px;">Tap PDFs on the left to build your final book order.</div>';
    } else {
      queueListEl.innerHTML = '';
      mergeQueue.forEach((q, idx) => {
        const row = document.createElement('div');
        row.className = 'bm-q-row';
        row.innerHTML = `
          <span class="bm-q-idx">${idx + 1}</span>
          <div class="bm-meta">
            <b title="${esc(q.project + '/' + q.file)}">${esc(q.file)}</b>
            <span>${q.pagesCount ? q.pagesCount + 'p' : '?p'} · ${fmtBytes(q.sizeBytes)}</span>
          </div>
          <input class="bm-pages-in" value="${esc(q.pagesSpec)}" title="Pages to include (e.g. all, 1-9, 1,3-5)" />
          <button type="button" class="bm-mini-btn up" title="Move up">&#9650;</button>
          <button type="button" class="bm-mini-btn dn" title="Move down">&#9660;</button>
          <button type="button" class="bm-mini-btn del" title="Remove">&#10005;</button>
        `;
        row.querySelector('.bm-pages-in').onchange = (e) => { q.pagesSpec = e.target.value.trim() || 'all'; };
        row.querySelector('.up').onclick = () => {
          if (idx === 0) return;
          [mergeQueue[idx - 1], mergeQueue[idx]] = [mergeQueue[idx], mergeQueue[idx - 1]];
          renderMergerLists();
        };
        row.querySelector('.dn').onclick = () => {
          if (idx >= mergeQueue.length - 1) return;
          [mergeQueue[idx + 1], mergeQueue[idx]] = [mergeQueue[idx], mergeQueue[idx + 1]];
          renderMergerLists();
        };
        row.querySelector('.del').onclick = () => {
          mergeQueue.splice(idx, 1);
          renderMergerLists();
        };
        queueListEl.appendChild(row);
      });
    }
  }

  async function loadAvailablePdfs() {
    availListEl.innerHTML = '<div style="padding:18px 10px;text-align:center;color:var(--muted);font-size:11.8px;">Scanning PDFs...</div>';
    const proj = typeof currentProject !== 'undefined' ? currentProject : '';
    const url = `/api/book-merger/pdfs?project=${encodeURIComponent(proj)}${allProjChk.checked ? '&all=1' : ''}`;
    try {
      const r = await fetch(url);
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Could not list PDFs');
      availablePdfs = d.pdfs || [];
      renderMergerLists();
    } catch (err) {
      availListEl.innerHTML = `<div style="padding:14px;color:var(--danger);font-size:11.8px;">${esc(err.message)}</div>`;
    }
  }

  async function openBookMerger() {
    const proj = typeof currentProject !== 'undefined' ? currentProject : '';
    outNameIn.value = proj ? `${proj}_Complete.pdf` : 'Merged_Book.pdf';
    statusEl.style.color = 'var(--muted)';
    statusEl.textContent = 'Tap PDFs on the left to add them in order.';
    modal.classList.add('open');
    await loadAvailablePdfs();
  }

  function closeBookMerger() { modal.classList.remove('open'); }

  document.getElementById('bmCloseBtn').onclick = closeBookMerger;
  document.getElementById('bmCancelBtn').onclick = closeBookMerger;
  modal.onclick = (e) => { if (e.target === modal) closeBookMerger(); };
  allProjChk.onchange = loadAvailablePdfs;

  document.getElementById('bmSortBtn').onclick = () => {
    mergeQueue.sort((a, b) => a.file.localeCompare(b.file, undefined, { numeric: true, sensitivity: 'base' }));
    renderMergerLists();
  };
  document.getElementById('bmAddAllBtn').onclick = () => {
    const existing = new Set(mergeQueue.map(q => `${q.project}::${q.file}`));
    for (const p of availablePdfs) {
      if (existing.has(`${p.project}::${p.file}`)) continue;
      mergeQueue.push({
        uid: Math.random().toString(36).slice(2, 9),
        project: p.project,
        file: p.file,
        pagesCount: p.pages || 0,
        sizeBytes: p.sizeBytes || 0,
        pagesSpec: 'all'
      });
    }
    renderMergerLists();
  };
  document.getElementById('bmClearBtn').onclick = () => { mergeQueue = []; renderMergerLists(); };

  runBtn.onclick = async () => {
    if (!mergeQueue.length) {
      statusEl.style.color = 'var(--warn)';
      statusEl.textContent = 'Add at least one PDF to the queue first.';
      return;
    }
    runBtn.disabled = true;
    statusEl.style.color = 'var(--muted)';
    statusEl.textContent = `Merging ${mergeQueue.length} PDF(s)...`;

    try {
      const proj = typeof currentProject !== 'undefined' ? currentProject : '';
      const res = await fetch('/api/book-merger/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: mergeQueue.map(q => ({ project: q.project, file: q.file, pages: q.pagesSpec })),
          outputName: outNameIn.value.trim() || 'Merged_Book.pdf',
          saveToProject: saveCopyChk.checked ? proj : ''
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Merge failed');

      statusEl.style.color = 'var(--success)';
      statusEl.textContent = `Merged ${data.totalPages} pages (${fmtBytes(data.sizeBytes)}) — downloading...`;
      if (typeof setStatus === 'function') setStatus(`Merged ${data.totalPages}p PDF`, 'ok');

      // Trigger direct download
      const a = document.createElement('a');
      a.href = data.downloadUrl;
      a.download = data.downloadName;
      document.body.appendChild(a);
      a.click();
      a.remove();

      if (data.savedRel && typeof loadFiles === 'function') {
        await loadFiles();
      }
    } catch (err) {
      statusEl.style.color = 'var(--danger)';
      statusEl.textContent = err.message;
    } finally {
      runBtn.disabled = false;
    }
  };

  // =========================================================================
  // 3. ADD "Merge Book PDFs" INTO EXPORT MENU (#ergExportMenu) + Ctrl+Shift+M
  // =========================================================================
  function mountMergeMenuItem() {
    const menu = document.getElementById('ergExportMenu');
    if (!menu || document.getElementById('bmExportItem')) return;

    const btn = document.createElement('button');
    btn.id = 'bmExportItem';
    btn.className = 'erg-menu-item';
    btn.dataset.act = 'merge-pdf';
    btn.innerHTML = `
      <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
      <div class="erg-mi-txt"><b>Merge Book PDFs</b><span>Combine parts into one single PDF</span></div>
      <span class="erg-mi-kbd">&#8679;M</span>
    `;
    btn.onclick = () => {
      menu.classList.remove('open');
      openBookMerger();
    };

    const div = menu.querySelector('.erg-menu-div');
    if (div) menu.insertBefore(btn, div);
    else menu.appendChild(btn);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      closeBookMerger();
    } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
      e.preventDefault();
      openBookMerger();
    }
  }, true);

  window.openBookMerger = openBookMerger;
  setTimeout(mountMergeMenuItem, 280);
})();
