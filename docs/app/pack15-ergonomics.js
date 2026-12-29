(() => {
  const PIN_CHAT_KEY = 'latex_always_show_chat_v1';
  let alwaysShowChat = localStorage.getItem(PIN_CHAT_KEY) === '1';

  const style = document.createElement('style');
  style.textContent = `
    /* =====================================================================
       PACK 15: WORKSPACE ERGONOMICS & TOOLBAR DECLUTTER
       ===================================================================== */

    /* 1. Hide redundant active-file pill when Open File Tabs strip is visible */
    body.has-file-tabs #edActionBar .ed-file-pill {
      display: none !important;
    }

    /* 2. Subtle vertical dividers for clean tool grouping */
    .erg-sep {
      width: 1px;
      height: 16px;
      background: var(--border-strong);
      opacity: 0.65;
      margin: 0 3px;
      flex-shrink: 0;
    }
    .ed-bar .erg-sep {
      height: 15px;
      margin: 0 2px;
      opacity: 0.55;
    }

    /* 3. Style moved editor tools (Σ Snippets & Find) seamlessly inside #edActionBar */
    .erg-ed-moved {
      height: 26px !important;
      min-width: 26px !important;
      padding: 0 7px !important;
      border-radius: 6px !important;
      font-size: 12.5px !important;
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      gap: 4px;
      flex-shrink: 0;
    }

    /* 4. Hide merged individual buttons (kept in DOM for shortcuts & click-forwarding) */
    .erg-delegated-hidden {
      display: none !important;
    }

    /* 5. Unified Export & History Trigger Buttons */
    #unifiedExportBtn {
      height: 30px;
      padding: 0 9px !important;
      gap: 4px;
      font-size: 12px;
      font-weight: 500;
      border-radius: 8px;
      flex-shrink: 0;
    }
    #unifiedExportBtn .erg-chev,
    #unifiedHistBtn .erg-chev {
      width: 11px !important;
      height: 11px !important;
      opacity: 0.7;
    }
    @media (max-width: 1120px) {
      #unifiedExportBtn .erg-btn-txt { display: none; }
      #unifiedExportBtn { padding: 0 7px !important; }
    }

    #unifiedHistBtn {
      gap: 3px;
      padding: 0 7px !important;
    }

    /* 6. Context-aware Chat button (hidden while writing solo unless pinned or share live) */
    #edChatBtn.erg-chat-quiet {
      display: none !important;
    }

    /* 7. Clean Floating Dropdown Menus (mounted on body so portrait overflow never clips them) */
    .erg-menu {
      position: fixed;
      z-index: 90;
      min-width: 215px;
      padding: 5px;
      border-radius: 10px;
      background: rgba(16, 20, 30, 0.97);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--border-strong);
      box-shadow: 0 18px 44px rgba(0, 0, 0, 0.55);
      display: none;
      flex-direction: column;
      gap: 2px;
    }
    .erg-menu.open { display: flex; }
    [data-theme="light"] .erg-menu {
      background: rgba(255, 255, 255, 0.98);
      box-shadow: 0 14px 36px rgba(15, 23, 42, 0.16);
    }
    .erg-menu-hdr {
      padding: 4px 9px 3px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.07em;
      color: var(--faint);
    }
    .erg-menu-item {
      width: 100%;
      height: auto;
      padding: 7px 9px;
      border: none;
      border-radius: 7px;
      background: transparent;
      color: var(--text);
      display: flex;
      align-items: center;
      gap: 9px;
      text-align: left;
      cursor: pointer;
      transition: background 0.12s;
    }
    .erg-menu-item:hover { background: var(--accent-soft); }
    .erg-menu-item .ic { color: var(--muted); flex-shrink: 0; }
    .erg-menu-item:hover .ic { color: var(--accent-hover); }
    .erg-mi-txt { display: flex; flex-direction: column; gap: 1px; flex: 1; min-width: 0; }
    .erg-mi-txt b { font-size: 12px; font-weight: 600; color: var(--text); }
    .erg-mi-txt span { font-size: 10.5px; color: var(--muted); }
    .erg-mi-kbd {
      font-family: monospace;
      font-size: 10px;
      color: var(--faint);
      padding: 1px 5px;
      border-radius: 4px;
      background: var(--panel-2);
      flex-shrink: 0;
    }
    .erg-menu-div {
      height: 1px;
      background: var(--border);
      margin: 3px 6px;
    }
    .erg-export-row {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .erg-export-row .erg-menu-item {
      flex: 1;
      min-width: 0;
    }
    .erg-share-btn {
      flex-shrink: 0;
      height: 30px;
      padding: 0 9px;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--panel-2);
      color: var(--muted);
      font-size: 11px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      cursor: pointer;
      transition: background 0.12s, color 0.12s, border-color 0.12s;
    }
    .erg-share-btn:hover {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent-hover);
    }
    .erg-share-btn .ic {
      width: 12px;
      height: 12px;
    }
  `;
  document.head.appendChild(style);

  function makeSep(id) {
    const s = document.createElement('span');
    s.className = 'erg-sep';
    if (id) s.id = id;
    return s;
  }

  function positionMenu(menu, anchorBtn) {
    const r = anchorBtn.getBoundingClientRect();
    menu.classList.add('open');
    const mw = menu.offsetWidth || 260;
    const left = Math.max(8, Math.min(r.right - mw, window.innerWidth - mw - 10));
    menu.style.top = (r.bottom + 6) + 'px';
    menu.style.left = left + 'px';
  }

  const SHARE_ICON_SVG = '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';

  // Create Floating Menus on document.body
  const exportMenu = document.createElement('div');
  exportMenu.id = 'ergExportMenu';
  exportMenu.className = 'erg-menu';
  exportMenu.style.minWidth = '270px';
  exportMenu.innerHTML = `
    <div class="erg-menu-hdr">Export &amp; Share</div>
    <div class="erg-export-row">
      <button class="erg-menu-item" data-act="pdf">
        <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        <div class="erg-mi-txt"><b>Download PDF</b><span>Latest compiled manuscript</span></div>
      </button>
      <button type="button" class="erg-share-btn" data-share="pdf" title="Share PDF to Messenger, Gmail, Classroom...">
        ${SHARE_ICON_SVG}<span>Share</span>
      </button>
    </div>
    <div class="erg-export-row">
      <button class="erg-menu-item" data-act="docx">
        <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13l1.5 5L12 14l2.5 4L16 13"/></svg>
        <div class="erg-mi-txt"><b>Export to Word (.docx)</b><span>Editable equations or exact visual</span></div>
        <span class="erg-mi-kbd">⇧W</span>
      </button>
      <button type="button" class="erg-share-btn" data-share="docx" title="Export &amp; Share .docx via Share Sheet">
        ${SHARE_ICON_SVG}<span>Share</span>
      </button>
    </div>
    <div class="erg-menu-div"></div>
    <div class="erg-export-row">
      <button class="erg-menu-item" data-act="zip">
        <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/></svg>
        <div class="erg-mi-txt"><b>Download Project (.zip)</b><span>All .tex, .bib &amp; figure sources</span></div>
      </button>
      <button type="button" class="erg-share-btn" data-share="zip" title="Share Project .zip via Share Sheet">
        ${SHARE_ICON_SVG}<span>Share</span>
      </button>
    </div>
  `;
  document.body.appendChild(exportMenu);

  const histMenu = document.createElement('div');
  histMenu.id = 'ergHistMenu';
  histMenu.className = 'erg-menu';
  histMenu.innerHTML = `
    <div class="erg-menu-hdr">Version History</div>
    <button class="erg-menu-item" data-act="snapshots">
      <svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
      <div class="erg-mi-txt"><b>Project Snapshots</b><span>Manual &amp; compile checkpoints</span></div>
    </button>
    <button class="erg-menu-item" data-act="collab">
      <svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>
      <div class="erg-mi-txt"><b>Live Contributor History</b><span>See who edited what &amp; restore</span></div>
      <span class="erg-mi-kbd">⇧V</span>
    </button>
  `;
  document.body.appendChild(histMenu);

  function closeMenus() {
    exportMenu.classList.remove('open');
    histMenu.classList.remove('open');
  }

  exportMenu.querySelectorAll('.erg-menu-item').forEach(item => {
    item.onclick = () => {
      closeMenus();
      const act = item.dataset.act;
      if (act === 'pdf') {
        document.getElementById('downloadPdfBtn')?.click();
      } else if (act === 'docx') {
        document.getElementById('exportDocxBtn')?.click();
      } else if (act === 'zip') {
        if (!currentProject) return;
        const existingZip = document.getElementById('exportZipBtn') || document.getElementById('downloadZipBtn');
        if (existingZip) existingZip.click();
        else { if (typeof setStatus === 'function') setStatus('Packing .zip...', 'busy'); window.__lsWebDownload(`/api/projects/${encodeURIComponent(currentProject)}/export-zip`, `${currentProject}.zip`); setTimeout(() => { if (typeof setStatus === 'function') setStatus('Ready', 'ok'); }, 2200); }
      }
    };
  });

  exportMenu.querySelectorAll('.erg-share-btn').forEach(btn => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      closeMenus();
      const kind = btn.dataset.share;
      try {
        if (kind === 'pdf') {
          if (typeof currentPdfUrl === 'undefined' || !currentPdfUrl) {
            return (window.lsAlert ? window.lsAlert('Compile your document first.') : alert('Compile your document first.'));
          }
          const pdfName = (document.getElementById('mainFileSelect')?.value || currentProject || 'document')
            .split('/').pop().replace(/\.tex$/i, '.pdf');
          if (typeof setStatus === 'function') setStatus('Preparing PDF to share...', 'busy');
          await window.lsShareExportUrl(currentPdfUrl, pdfName, 'application/pdf');
          if (typeof setStatus === 'function') setStatus('Ready', 'ok');
        } else if (kind === 'docx') {
          if (!currentProject) return;
          if (typeof window.lsExportAndShareDocx === 'function') {
            await window.lsExportAndShareDocx();
          } else {
            document.getElementById('exportDocxBtn')?.click();
          }
        } else if (kind === 'zip') {
          if (!currentProject) return;
          const zipName = `${currentProject}.zip`;
          if (typeof setStatus === 'function') setStatus('Packing .zip to share...', 'busy');
          await window.lsShareExportUrl(`/api/projects/${encodeURIComponent(currentProject)}/export-zip`, zipName, 'application/zip');
          if (typeof setStatus === 'function') setStatus('Ready', 'ok');
        }
      } catch (err) {
        if (typeof setStatus === 'function') setStatus('Share failed', 'err');
        if (window.lsAlert) window.lsAlert(err?.message || 'Could not share export.', { title: 'Share Failed' });
      }
    };
  });

  histMenu.querySelectorAll('.erg-menu-item').forEach(item => {
    item.onclick = () => {
      closeMenus();
      if (item.dataset.act === 'snapshots') {
        const b = document.getElementById('edHistoryBtn');
        if (b) b.click();
      } else {
        const b = document.getElementById('edCollabHistBtn');
        if (b) b.click();
      }
    };
  });

  document.addEventListener('click', (e) => {
    if (!exportMenu.contains(e.target) && !e.target.closest('#unifiedExportBtn')) exportMenu.classList.remove('open');
    if (!histMenu.contains(e.target) && !e.target.closest('#unifiedHistBtn') && !e.target.closest('#mobileOverflowBtn') && !e.target.closest('#mobileOverflowMenu')) histMenu.classList.remove('open');
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenus(); }, true);

  // Sync context-aware Chat button visibility
  function syncChatButtonVisibility() {
    const chatBtn = document.getElementById('edChatBtn');
    if (!chatBtn) return;
    const shareLive = document.getElementById('wifiShareBtn')?.classList.contains('live');
    const hasPeers = document.getElementById('collabBarGroup')?.classList.contains('show');
    const hasUnread = document.getElementById('chatUnreadDot')?.classList.contains('show');
    const isGuest = Boolean(document.getElementById('guestScopePill'));
    const shouldShow = alwaysShowChat || shareLive || hasPeers || hasUnread || isGuest;
    chatBtn.classList.toggle('erg-chat-quiet', !shouldShow);
  }

  // Ensure Ctrl+P Quick File Switcher stays cleanly anchored even when .ed-file-pill is hidden
  function guardQuickSwitcherAnchor() {
    const qPop = document.getElementById('quickFilePop');
    if (!qPop) return;
    new MutationObserver(() => {
      if (!qPop.classList.contains('open')) return;
      const topVal = parseFloat(qPop.style.top) || 0;
      if (topVal < 28) {
        const anchor = document.getElementById('edTabsStrip') || document.getElementById('edActionBar');
        if (anchor) {
          const r = anchor.getBoundingClientRect();
          qPop.style.top = (r.bottom + 4) + 'px';
          qPop.style.left = Math.max(8, r.left + 8) + 'px';
        }
      }
    }).observe(qPop, { attributes: true, attributeFilter: ['class'] });
  }

  // Main Ergonomic Reorganization
  function applyErgonomics() {
    const header = document.querySelector('header');
    const edBar = document.getElementById('edActionBar');
    if (!header || !edBar || document.getElementById('unifiedExportBtn')) return;

    // -----------------------------------------------------------------------
    // A. Identify right-side Global Header controls reliably
    // -----------------------------------------------------------------------
    const dlPdfBtn = document.getElementById('downloadPdfBtn');
    const docxBtn = document.getElementById('exportDocxBtn');
    const shareBtn = document.getElementById('wifiShareBtn');
    const aiBtn = document.getElementById('toggleAiBtn');
    const rightParent = (dlPdfBtn && dlPdfBtn.parentElement) || header;

    const headerBtns = [...header.querySelectorAll('button')];
    const findHdrBtn = (ids, titleRe, predicate) => {
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el) return el;
      }
      return headerBtns.find(b =>
        (titleRe && titleRe.test(b.title || b.getAttribute('aria-label') || '')) ||
        (predicate && predicate(b))
      ) || null;
    };

    const snipBtn = findHdrBtn(
      ['toggleSnippetsBtn', 'snippetsBtn', 'mathSnippetsBtn', 'snippetBtn'],
      /snippet|symbol|math bar/i,
      b => b.textContent.trim() === 'Σ' || b.textContent.trim() === '∑'
    );
    const findBtn = findHdrBtn(
      ['findBtn', 'searchBtn', 'toggleFindBtn', 'findReplaceBtn'],
      /find|replace|search/i,
      b => Boolean(b.querySelector('circle[cx="11"][cy="11"]'))
    );
    const layoutBtn = findHdrBtn(
      ['lsViewSwitcher', 'layoutMenuTrigger', 'layoutBtn', 'layoutToggleBtn', 'splitLayoutBtn'],
      /layout|split|pane/i,
      b => Boolean(b.querySelector('rect') && b.querySelector('line[x1="12"], line[x1="9"]'))
    );
    const logsBtn = findHdrBtn(
      ['toggleLogsBtn', 'logsBtn', 'consoleBtn', 'logBtn'],
      /log|console|output|terminal/i,
      b => Boolean(b.querySelector('polyline[points*="4 17"]'))
    );
    const themeBtn = findHdrBtn(
      ['themeBtn', 'toggleThemeBtn', 'themeToggleBtn'],
      /theme|dark|light/i,
      null
    );
    const settingsBtn = findHdrBtn(
      ['genSettingsBtn', 'openSettingsBtn', 'settingsBtn'],
      /setting/i,
      null
    );

    // -----------------------------------------------------------------------
    // B. Build Unified Export Dropdown & Declutter Top-Right Header
    // -----------------------------------------------------------------------
    const unifiedExportBtn = document.createElement('button');
    unifiedExportBtn.id = 'unifiedExportBtn';
    unifiedExportBtn.className = 'icon-btn';
    unifiedExportBtn.title = 'Export PDF, Word (.docx), or Project (.zip)';
    unifiedExportBtn.innerHTML =
      '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
      '<span class="erg-btn-txt">Export</span>' +
      '<svg class="ic erg-chev" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>';
    unifiedExportBtn.onclick = (e) => {
      e.stopPropagation();
      const wasOpen = exportMenu.classList.contains('open');
      closeMenus();
      if (!wasOpen) {
        const zipRow = exportMenu.querySelector('[data-act="zip"]');
        if (zipRow) zipRow.style.display = document.getElementById('guestScopePill') ? 'none' : 'flex';
        positionMenu(exportMenu, unifiedExportBtn);
      }
    };

    if (dlPdfBtn) dlPdfBtn.classList.add('erg-delegated-hidden');
    if (docxBtn) docxBtn.classList.add('erg-delegated-hidden');

    // Look up editor bar history buttons early so header History button can delegate to them
    const edSpacer = edBar.querySelector('.spacer');
    const edBtns = [...edBar.querySelectorAll('button')];
    const saveBtn = document.getElementById('edSaveBtn');
    const pinBtn = document.getElementById('edPendingBtn');
    const undoBtn = document.getElementById('edUndoBtn') || edBtns.find(b => /undo/i.test(b.title || ''));
    const redoBtn = document.getElementById('edRedoBtn') || edBtns.find(b => /redo/i.test(b.title || ''));
    const fmtBtn = document.getElementById('edFmtBtn') || edBtns.find(b => /\bAa\b/.test(b.textContent || ''));

    const syncBtn = document.getElementById('edSyncBtn') || edBtns.find(b => /sync|jump to pdf/i.test(b.title || ''));
    const outlineBtn = document.getElementById('edOutlineBtn');
    const refsBtn = document.getElementById('edRefsBtn') || edBtns.find(b => /ref|bib|citation/i.test(b.title || ''));
    const tikzBtn = document.getElementById('edTikzBtn');
    const researchBtn = document.getElementById('edResearchBtn');
    const snapHistBtn = document.getElementById('edHistoryBtn') || edBtns.find(b => /history|snapshot/i.test(b.title || '') && b.id !== 'edCollabHistBtn');
    const collabHistBtn = document.getElementById('edCollabHistBtn');
    const chatBtn = document.getElementById('edChatBtn');
    const collabGroup = document.getElementById('collabBarGroup');

    // Build Unified History ▾ Button as a top-level header control (not in editing bar)
    const unifiedHistBtn = document.createElement('button');
    unifiedHistBtn.id = 'unifiedHistBtn';
    unifiedHistBtn.className = 'icon-btn';
    unifiedHistBtn.title = 'Version History (Project Snapshots & Live Contributors)';
    unifiedHistBtn.innerHTML =
      '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>' +
      '<svg class="ic erg-chev" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>';

    const openVersionHistory = (anchorEl) => {
      // If Snapshots is hidden (e.g. Guest mode), jump straight to Live Contributor History
      const snapHidden = !snapHistBtn || snapHistBtn.style.display === 'none';
      if (snapHidden && collabHistBtn) { collabHistBtn.click(); return; }
      const wasOpen = histMenu.classList.contains('open');
      closeMenus();
      if (!wasOpen) {
        const target = anchorEl || unifiedHistBtn;
        const rect = target && target.getBoundingClientRect ? target.getBoundingClientRect() : null;
        if (rect && rect.width > 0 && rect.height > 0) {
          positionMenu(histMenu, target);
        } else {
          histMenu.classList.add('open');
          const hdr = document.querySelector('header');
          const top = hdr ? Math.round(hdr.getBoundingClientRect().bottom + 6) : 56;
          const mw = histMenu.offsetWidth || 240;
          histMenu.style.top = top + 'px';
          histMenu.style.left = Math.max(8, window.innerWidth - mw - 10) + 'px';
          histMenu.style.right = 'auto';
        }
      }
    };
    window.__lsOpenVersionHistory = openVersionHistory;

    unifiedHistBtn.onclick = (e) => {
      e.stopPropagation();
      openVersionHistory(unifiedHistBtn);
    };

    if (snapHistBtn) snapHistBtn.classList.add('erg-delegated-hidden');
    if (collabHistBtn) collabHistBtn.classList.add('erg-delegated-hidden');

    // Reorder Top-Right Header cleanly: [Layout] [Logs] | [History] [Export ▾] [Share] | [Theme] [Settings] [✦ AI] [NetPill] [Files] [⋯]
    const netPillEl = document.getElementById('lsNetPill');
    const toggleSideEl = document.getElementById('toggleSideBtn');
    const mobileOvEl = document.getElementById('mobileOverflowBtn');
    const hdrOrdered = [
      layoutBtn, logsBtn,
      makeSep('ergHdrSep1'),
      unifiedHistBtn, unifiedExportBtn, shareBtn,
      makeSep('ergHdrSep2'),
      themeBtn, settingsBtn, aiBtn,
      netPillEl, toggleSideEl, mobileOvEl
    ].filter(Boolean);

    for (const el of hdrOrdered) {
      rightParent.appendChild(el);
    }

    // -----------------------------------------------------------------------
    // C. Reorganize Editor Action Bar (Pure Editing & Authoring Only)
    // -----------------------------------------------------------------------
    // Move Σ Snippets & Find/Replace into the Editor Bar right beside Aa ▾
    const leftInsertAnchor = edSpacer || null;
    if (snipBtn) {
      snipBtn.classList.add('ed-btn', 'erg-ed-moved');
      if (!snipBtn.title) snipBtn.title = 'Math & Snippet Quick Bar';
    }
    if (findBtn) {
      findBtn.classList.add('ed-btn', 'erg-ed-moved');
      if (!findBtn.title) findBtn.title = 'Find & Replace (Ctrl+F)';
    }

    const leftGroup = [
      saveBtn, pinBtn,
      (undoBtn || redoBtn) ? makeSep('ergEdSepL1') : null,
      undoBtn, redoBtn,
      (fmtBtn || snipBtn || findBtn) ? makeSep('ergEdSepL2') : null,
      fmtBtn, snipBtn, findBtn
    ].filter(Boolean);

    for (const el of leftGroup) {
      if (leftInsertAnchor) edBar.insertBefore(el, leftInsertAnchor);
      else edBar.appendChild(el);
    }
    if (collabGroup && leftInsertAnchor) edBar.insertBefore(collabGroup, leftInsertAnchor);

    // Reorder Right Side of Editor Bar: [SyncTeX] [Outline] | [Refs] [TikZ] [Research] | [Chat]
    const rightGroup = [
      syncBtn, outlineBtn,
      (refsBtn || tikzBtn || researchBtn) ? makeSep('ergEdSepR1') : null,
      refsBtn, tikzBtn, researchBtn,
      chatBtn ? makeSep('ergEdSepR2') : null,
      chatBtn
    ].filter(Boolean);

    for (const el of rightGroup) {
      edBar.appendChild(el);
    }

    // Add "Always Show Chat Button" option inside General Settings -> Appearance
    const appPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="appearance"]');
    if (appPane && !document.getElementById('setAlwaysShowChat')) {
      const row = document.createElement('div');
      row.className = 'gset-item';
      row.innerHTML = `
        <div class="gset-label"><b>Always Show Live Chat Button</b><span>Keep the Chat icon visible in the editor bar even when working solo</span></div>
        <div class="gset-ctrl"><input id="setAlwaysShowChat" type="checkbox" /></div>
      `;
      appPane.appendChild(row);
      const chk = document.getElementById('setAlwaysShowChat');
      chk.checked = alwaysShowChat;
      chk.addEventListener('change', (e) => {
        alwaysShowChat = e.target.checked;
        localStorage.setItem(PIN_CHAT_KEY, alwaysShowChat ? '1' : '0');
        syncChatButtonVisibility();
      });
    }

    // Watch share/peer/unread changes to auto-reveal Chat button seamlessly
    const watchTargets = [
      document.getElementById('wifiShareBtn'),
      document.getElementById('collabBarGroup'),
      document.getElementById('chatUnreadDot')
    ].filter(Boolean);
    const mo = new MutationObserver(syncChatButtonVisibility);
    watchTargets.forEach(t => mo.observe(t, { attributes: true, attributeFilter: ['class'] }));

    syncChatButtonVisibility();
    guardQuickSwitcherAnchor();
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(applyErgonomics, 10);
    window.LSBus.onReady(syncChatButtonVisibility, 80);
  } else {
    setTimeout(applyErgonomics, 120);
    setTimeout(syncChatButtonVisibility, 900);
  }
})();
