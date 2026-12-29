(() => {
  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const NAME_KEY = 'latex_collab_display_name_v1';

  const style = document.createElement('style');
  style.textContent = `
    #exportDocxBtn, #wifiShareBtn { width: 30px; padding: 0 !important; position: relative; }
    #wifiShareBtn.live {
      background: rgba(52, 211, 153, 0.16) !important;
      border-color: rgba(52, 211, 153, 0.5) !important;
      color: var(--success) !important;
    }
    #wifiShareBtn .wifi-live-dot {
      position: absolute; top: 4px; right: 4px; width: 6px; height: 6px;
      border-radius: 50%; background: var(--success); box-shadow: 0 0 7px var(--success); display: none;
    }
    #wifiShareBtn.live .wifi-live-dot { display: block; }

    #edChatBtn, #edCollabHistBtn { position: relative; }
    #edChatBtn span.ed-lbl, #edCollabHistBtn span.ed-lbl { display: none; }
    .chat-unread-dot {
      position: absolute; top: 2px; right: 2px; min-width: 14px; height: 14px; padding: 0 3px;
      border-radius: 99px; background: #ef4444; color: #fff; font-size: 9px; font-weight: 700;
      display: none; align-items: center; justify-content: center; line-height: 1;
    }
    .chat-unread-dot.show { display: inline-flex; }

    /* Live Collaborator Presence Pills */
    .collab-bar-group { display: none; align-items: center; gap: 4px; margin-left: 4px; flex-shrink: 0; }
    .collab-bar-group.show { display: inline-flex; }
    .collab-avatar {
      display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 7px;
      border-radius: 99px; font-size: 10.5px; font-weight: 600; color: #fff; cursor: pointer;
      white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,0.25);
    }
    .collab-avatar.typing::after { content: "…"; animation: colBlink 0.9s infinite; }
    @keyframes colBlink { 0%,100%{opacity:1} 50%{opacity:0.2} }

    /* ZERO-SHIFT FLOATING REMOTE CURSOR OVERLAY (Never modifies DOM text flow!) */
    .cm-remote-overlay-layer {
      position: absolute;
      top: 0; left: 0; right: 0; bottom: 0;
      pointer-events: none;
      z-index: 26;
      overflow: visible;
    }
    .cm-rc-item {
      position: absolute;
      width: 2.2px;
      border-radius: 2px;
      pointer-events: none;
      transition: left 0.05s linear, top 0.05s linear;
    }
    .cm-rc-flag {
      position: absolute;
      left: 0;
      top: -16px;
      padding: 1px 6px;
      border-radius: 4px 4px 4px 0;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 9.5px;
      font-weight: 700;
      color: #ffffff;
      white-space: nowrap;
      line-height: 1.3;
      box-shadow: 0 2px 8px rgba(0,0,0,0.35);
      pointer-events: none;
    }
    .cm-rc-item.below .cm-rc-flag {
      top: auto;
      bottom: -16px;
      border-radius: 0 4px 4px 4px;
    }

    .guest-scope-pill {
      display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px;
      border-radius: 99px; background: var(--accent-soft); border: 1px solid var(--accent);
      color: var(--text); font-size: 11.5px; font-weight: 600; white-space: nowrap;
    }

    /* Modals */
    #wifiModal, #docxModal, #collabHistModal { z-index: 84 !important; }
    .p14-modal {
      width: min(600px, calc(100vw - 16px)) !important;
      max-width: calc(100vw - 16px) !important;
      max-height: calc(100dvh - 16px) !important;
      padding: 0 !important;
      gap: 0 !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
      box-sizing: border-box;
    }
    .p14-modal *, .ch-modal * { box-sizing: border-box; }
    .p14-head {
      padding: 12px 16px; border-bottom: 1px solid var(--border);
      display: flex; align-items: center; gap: 8px; flex-shrink: 0; min-width: 0;
    }
    .p14-head h3 { margin: 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .p14-head .icon-btn { flex-shrink: 0; }
    .p14-body {
      flex: 1 1 auto;
      min-height: 0;
      padding: 14px 16px;
      overflow-y: auto;
      overflow-x: hidden;
      -webkit-overflow-scrolling: touch;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .p14-body > * { min-width: 0; max-width: 100%; }

    /* Word Export Cards */
    .docx-mode-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; min-width: 0; }
    @media (max-width: 540px) {
      .docx-mode-grid { grid-template-columns: 1fr; }
      #docxEditableOpts { grid-template-columns: 1fr !important; }
    }
    #docxEditableOpts { min-width: 0; max-width: 100%; }
    #docxEditableOpts label { min-width: 0; max-width: 100%; }
    #docxEditableOpts select { width: 100%; min-width: 0; max-width: 100%; }
    .docx-mode-card {
      padding: 11px 12px; border-radius: 10px; border: 1.5px solid var(--border);
      background: var(--bg); cursor: pointer; display: flex; flex-direction: column; gap: 5px;
      min-width: 0; max-width: 100%; overflow-wrap: break-word;
      transition: border-color 0.14s, background 0.14s;
    }
    .docx-mode-card:hover { border-color: var(--border-strong); }
    .docx-mode-card.active { border-color: var(--accent); background: var(--accent-soft); }
    .docx-mode-card b { font-size: 12.5px; color: var(--text); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .docx-mode-card span { font-size: 11.2px; color: var(--muted); line-height: 1.42; }
    .docx-tag {
      font-size: 9.5px; padding: 1px 6px; border-radius: 99px; font-weight: 700;
    }
    .docx-tag.edit { background: rgba(52, 211, 153, 0.18); color: #6ee7b7; }
    .docx-tag.img { background: rgba(251, 191, 36, 0.18); color: #fde68a; }
    [data-theme="light"] .docx-tag.edit { background: #d1fae5; color: #065f46; }
    [data-theme="light"] .docx-tag.img { background: #fef3c7; color: #92400e; }
    .docx-prog-wrap { height: 6px; border-radius: 99px; background: var(--panel-2); overflow: hidden; display: none; }
    .docx-prog-wrap.show { display: block; }
    .docx-prog-bar { height: 100%; width: 0%; background: linear-gradient(90deg, var(--accent), #34d399); transition: width 0.15s; }

    /* Share Modal */
    .sh-create-box { padding: 12px; border-radius: 11px; border: 1px solid var(--border); background: var(--bg); display: flex; flex-direction: column; gap: 9px; }
    .sh-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
    .sh-row label { font-size: 11.5px; color: var(--muted); min-width: 78px; }
    .sh-row select { flex: 1; height: 30px; font-size: 12px; min-width: 0; max-width: 100%; }
    .sh-file-picker { max-height: 125px; overflow-y: auto; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--border); background: var(--panel); display: none; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 4px 8px; font-size: 11.8px; }
    .sh-file-picker.open { display: grid; }
    .sh-file-picker label { display: flex; align-items: center; gap: 6px; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sh-card { padding: 11px 12px; border-radius: 10px; border: 1px solid var(--border); background: var(--bg); display: flex; flex-direction: column; gap: 9px; }
    .sh-card-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .sh-badge { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 99px; text-transform: uppercase; letter-spacing: 0.04em; }
    .sh-badge.editor { background: rgba(52, 211, 153, 0.18); color: #6ee7b7; }
    .sh-badge.viewer { background: rgba(56, 189, 248, 0.18); color: #7dd3fc; }
    [data-theme="light"] .sh-badge.editor { background: #d1fae5; color: #065f46; }
    [data-theme="light"] .sh-badge.viewer { background: #e0f2fe; color: #0369a1; }
    .sh-qr-row { display: grid; grid-template-columns: 148px 1fr; gap: 12px; align-items: center; }
    @media (max-width: 480px) { .sh-qr-row { grid-template-columns: 1fr; justify-items: center; } }
    .sh-qr-box { width: 148px; height: 148px; background: #fff; border-radius: 10px; padding: 7px; display: grid; place-items: center; box-shadow: 0 8px 20px rgba(0,0,0,0.28); }
    .sh-qr-box svg { width: 100%; height: 100%; display: block; }
    .sh-pin-num { font-family: "JetBrains Mono", monospace; font-size: 18px; font-weight: 700; letter-spacing: 0.16em; color: var(--accent-hover); }

    /* Google-Docs-Style Contributor History Modal */
    .ch-modal { width: 980px !important; max-width: calc(100vw - 16px) !important; height: 86dvh; max-height: calc(100dvh - 16px) !important; padding: 0 !important; gap: 0 !important; display: flex !important; flex-direction: column !important; overflow: hidden !important; }
    .ch-body { flex: 1 1 auto; min-height: 0; display: flex; overflow: hidden; }
    .ch-timeline { width: 290px; flex-shrink: 0; border-right: 1px solid var(--border); background: var(--panel); overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 9px; display: flex; flex-direction: column; gap: 6px; }
    @media (max-width: 720px) { .ch-body { flex-direction: column; } .ch-timeline { width: 100%; max-height: min(32%, 190px); border-right: none; border-bottom: 1px solid var(--border); } }
    .ch-contribs { padding: 8px 14px; border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 7px; flex-wrap: wrap; font-size: 11.5px; background: rgba(255,255,255,0.015); flex-shrink: 0; }
    .ch-contrib-chip { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 99px; background: var(--bg); border: 1px solid var(--border); }
    .ch-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
    .ch-rev-card {
      padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg);
      cursor: pointer; display: flex; flex-direction: column; gap: 4px;
    }
    .ch-rev-card:hover { background: var(--panel-2); border-color: var(--border-strong); }
    .ch-rev-card.active { background: var(--accent-soft); border-color: var(--accent); }
    .ch-rev-card.danger { border-color: rgba(248, 113, 113, 0.55); }
    .ch-diff-pane { flex: 1; min-width: 0; display: flex; flex-direction: column; background: var(--bg); overflow: hidden; }
    .ch-diff-head { padding: 8px 12px; border-bottom: 1px solid var(--border); background: var(--panel); display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; }
    .ch-diff-scroll { flex: 1; overflow: auto; font-family: "JetBrains Mono", Menlo, monospace; font-size: 11.8px; line-height: 1.5; padding: 8px 0; }
    .ch-dline { display: flex; padding: 1px 10px; white-space: pre-wrap; word-break: break-word; }
    .ch-dline.add { background: rgba(52, 211, 153, 0.14); color: #a7f3d0; }
    .ch-dline.del { background: rgba(248, 113, 113, 0.15); color: #fecaca; }
    [data-theme="light"] .ch-dline.add { background: #dcfce7; color: #166534; }
    [data-theme="light"] .ch-dline.del { background: #fee2e2; color: #991b1b; }
    .ch-dsign { width: 18px; flex-shrink: 0; font-weight: 700; user-select: none; }

    /* Live Collaborator Chat Drawer */
    .chat-drawer {
      position: fixed;
      top: 52px;
      right: 10px;
      bottom: 34px;
      width: 320px;
      max-width: calc(100vw - 20px);
      z-index: 64;
      background: rgba(16, 20, 30, 0.97);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--border-strong);
      border-radius: 13px;
      box-shadow: 0 20px 54px rgba(0, 0, 0, 0.6);
      display: none;
      flex-direction: column;
      overflow: hidden;
    }
    .chat-drawer.open { display: flex; }
    [data-theme="light"] .chat-drawer {
      background: rgba(255, 255, 255, 0.98);
      box-shadow: 0 16px 42px rgba(15, 23, 42, 0.18);
    }
    .chat-head {
      padding: 10px 12px; border-bottom: 1px solid var(--border);
      display: flex; align-items: center; gap: 7px; flex-shrink: 0;
    }
    .chat-msgs {
      flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 8px;
    }
    .chat-msg {
      display: flex; flex-direction: column; gap: 3px; max-width: 92%;
    }
    .chat-msg.mine { align-self: flex-end; align-items: flex-end; }
    .chat-meta { font-size: 10.5px; color: var(--muted); display: flex; align-items: center; gap: 5px; }
    .chat-bubble {
      padding: 7px 10px; border-radius: 10px; font-size: 12.2px; line-height: 1.42;
      background: var(--panel-2); border: 1px solid var(--border); color: var(--text);
      word-break: break-word;
    }
    .chat-msg.mine .chat-bubble {
      background: var(--accent-soft); border-color: rgba(var(--accent-rgb), 0.45);
    }
    .chat-line-chip {
      display: inline-flex; align-items: center; gap: 3px; padding: 1px 6px; margin-top: 4px;
      border-radius: 99px; font-size: 10.5px; font-family: monospace; font-weight: 600;
      background: rgba(var(--accent-rgb), 0.22); color: var(--accent-light); border: none; cursor: pointer;
    }
    [data-theme="light"] .chat-line-chip { background: var(--accent-light); color: var(--accent-dark); }
    .chat-typing-bar {
      padding: 3px 12px; font-size: 11px; color: var(--muted); min-height: 18px; font-style: italic;
    }
    .chat-input-row {
      padding: 8px 10px; border-top: 1px solid var(--border);
      display: flex; align-items: center; gap: 5px; flex-shrink: 0; background: var(--panel);
    }
    .chat-input-row input { flex: 1; height: 31px; font-size: 12px; min-width: 0; }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. TOP BAR & EDITOR BAR BUTTONS
  // =========================================================================
  const dlPdfBtn = document.getElementById('downloadPdfBtn');
  const docxBtn = document.createElement('button');
  docxBtn.id = 'exportDocxBtn';
  docxBtn.className = 'icon-btn';
  docxBtn.title = 'Export to Word (.docx) (Ctrl+Shift+W)';
  docxBtn.innerHTML =
    '<svg class="ic ic-sm" viewBox="0 0 24 24">' +
      '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>' +
      '<polyline points="14 2 14 8 20 8"/>' +
      '<path d="M8 13l1.5 5L12 14l2.5 4L16 13"/>' +
    '</svg>';

  const wifiBtn = document.createElement('button');
  wifiBtn.id = 'wifiShareBtn';
  wifiBtn.className = 'icon-btn';
  wifiBtn.title = 'Share File & Live Real-Time Co-Editing (QR Code)';
  wifiBtn.innerHTML =
    '<svg class="ic ic-sm" viewBox="0 0 24 24">' +
      '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>' +
      '<line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>' +
    '</svg><span class="wifi-live-dot"></span>';

  if (dlPdfBtn && dlPdfBtn.parentNode) {
    dlPdfBtn.parentNode.insertBefore(docxBtn, dlPdfBtn.nextSibling);
    dlPdfBtn.parentNode.insertBefore(wifiBtn, docxBtn.nextSibling);
  }

  // Collaborator Pills + Live Contributor History + Live Chat inside Editor Action Bar
  const collabGroup = document.createElement('div');
  collabGroup.id = 'collabBarGroup';
  collabGroup.className = 'collab-bar-group';

  const edCollabHistBtn = document.createElement('button');
  edCollabHistBtn.id = 'edCollabHistBtn';
  edCollabHistBtn.className = 'ed-btn';
  edCollabHistBtn.title = 'Contributor Version History & Restore (Ctrl+Shift+V)';
  edCollabHistBtn.innerHTML =
    '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>' +
    '<span class="ed-lbl">Live History</span>';

  const edChatBtn = document.createElement('button');
  edChatBtn.id = 'edChatBtn';
  edChatBtn.className = 'ed-btn';
  edChatBtn.title = 'Collaborator Chat Panel (Ctrl+Shift+C)';
  edChatBtn.innerHTML =
    '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
    '<span class="ed-lbl">Chat</span><span id="chatUnreadDot" class="chat-unread-dot">0</span>';

  const edActionBar = document.getElementById('edActionBar');
  const edOutlineBtn = document.getElementById('edOutlineBtn');
  if (edActionBar) {
    const spacer = edActionBar.querySelector('.spacer');
    if (spacer) edActionBar.insertBefore(collabGroup, spacer);
    edActionBar.insertBefore(edCollabHistBtn, edOutlineBtn || null);
    edActionBar.insertBefore(edChatBtn, edOutlineBtn || null);
  }

  // =========================================================================
  // 2. WORD (.docx) EXPORT MODAL (True High-Fidelity Editable + Labeled Visual)
  // =========================================================================
  let docxMode = 'editable'; // Default to True Editable!
  let hasPandoc = false, pandocVer = '';

  const docxModal = document.createElement('div');
  docxModal.id = 'docxModal';
  docxModal.className = 'modal-bg';
  docxModal.innerHTML = `
    <div class="modal p14-modal" style="width:min(560px, calc(100vw - 16px));">
      <div class="p14-head">
        <h3>Export to Microsoft Word (.docx)</h3>
        <div class="spacer"></div>
        <button id="docxCloseBtn" class="icon-btn">&#10005;</button>
      </div>
      <div class="p14-body">
        <div class="docx-mode-grid">
          <div class="docx-mode-card active" data-dmode="editable">
            <b>High-Fidelity Editable <span class="docx-tag edit">Fully Editable</span></b>
            <span>Creates real clickable MS Word OMML equations, embeds your logos &amp; figures, expands adviser/panel macros, formats Notations &amp; Approval Sheet as Word tables, and keeps real Roman/Arabic page numbering &amp; margins.</span>
          </div>
          <div class="docx-mode-card" data-dmode="visual">
            <b>Exact PDF Visual Match <span class="docx-tag img">Image Pages · Not Editable</span></b>
            <span>Places each compiled PDF page as a crisp HiDPI image inside Word. <b>Note:</b> Text &amp; equations cannot be edited in Word — best only when you need a 100% pixel-exact visual copy.</span>
          </div>
        </div>
        <div id="docxEditableOpts" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:11.5px;">
          <label style="display:flex;flex-direction:column;gap:4px;color:var(--muted);">Document Font
            <select id="docxFontSelect" style="height:29px;font-size:12px;">
              <option value="auto" selected>Auto (Match LaTeX Preamble)</option>
              <option value="Cambria">Cambria (Matches Word Math)</option>
              <option value="Times New Roman">Times New Roman (Thesis Std)</option>
              <option value="Latin Modern Roman">Latin Modern Roman (LaTeX)</option>
            </select>
          </label>
          <label style="display:flex;flex-direction:column;gap:4px;color:var(--muted);">Page Number Position
            <select id="docxPgPosSelect" style="height:29px;font-size:12px;">
              <option value="auto" selected>Auto (Match PDF)</option>
              <option value="top-right">Top-Right Header (Thesis)</option>
              <option value="bottom-center">Bottom-Center Footer</option>
            </select>
          </label>
        </div>
        <div id="docxEngineInfo" style="font-size:11.5px;color:var(--muted);padding:9px 11px;border-radius:8px;background:var(--bg);border:1px solid var(--border);line-height:1.45;"></div>
        <div id="docxProgWrap" class="docx-prog-wrap"><div id="docxProgBar" class="docx-prog-bar"></div></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span id="docxStatusTxt" style="font-size:12px;color:var(--muted);"></span>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <button id="docxPandocBtn" class="ghost-btn" style="height:34px;display:none;">Export via Pandoc</button>
            <button id="docxShareBtn" class="ghost-btn" style="height:34px;padding:0 13px;display:inline-flex;align-items:center;gap:6px;" title="Export &amp; share directly via Android Share Sheet">
              <svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
              <span>Share .docx</span>
            </button>
            <button id="docxRunBtn" class="primary" style="height:34px;padding:0 15px;">&#11015; Download .docx</button>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(docxModal);

  function updateDocxModeUi() {
    docxModal.querySelectorAll('.docx-mode-card').forEach(c => c.classList.toggle('active', c.dataset.dmode === docxMode));
    const info = document.getElementById('docxEngineInfo');
    const pBtn = document.getElementById('docxPandocBtn');
    pBtn.style.display = (docxMode === 'editable' && hasPandoc) ? 'inline-flex' : 'none';
    const edOpts = document.getElementById('docxEditableOpts');
    if (edOpts) edOpts.style.display = docxMode === 'editable' ? 'grid' : 'none';

    if (docxMode === 'editable') {
      info.innerHTML = `<b style="color:var(--success);">Native MS Word OMML Engine Active:</b> Every <code>$...$</code> and display equation becomes a real editable Word equation object (Cambria Math), all macros &amp; citations resolve, and tables/margins follow your thesis preamble.${hasPandoc ? ` <i>(${esc(pandocVer)} also available.)</i>` : ''}`;
    } else {
      info.innerHTML = `<b style="color:var(--warn);">Heads up — Image-Based Word File:</b> Every page of your compiled PDF is rendered as an uneditable high-resolution page image inside <code>.docx</code>. Choose <b>High-Fidelity Editable</b> on the left if you or your adviser need to edit text or equations in Word.`;
    }
  }

  docxModal.querySelectorAll('.docx-mode-card').forEach(c => {
    c.onclick = () => { docxMode = c.dataset.dmode; updateDocxModeUi(); };
  });

  async function openDocxModal() {
    if (!currentProject) return;
    document.getElementById('docxStatusTxt').textContent = '';
    document.getElementById('docxProgWrap').classList.remove('show');
    docxModal.classList.add('open');
    try {
      const r = await fetch('/api/docx/status');
      if (r.ok) { const d = await r.json(); hasPandoc = Boolean(d.pandoc); pandocVer = d.pandocVersion || ''; }
    } catch {}
    updateDocxModeUi();
  }

  async function exportExactVisualDocx(st, progWrap, progBar) {
    if (!currentPdfDoc || (typeof isDirty !== 'undefined' && isDirty)) {
      st.textContent = 'Compiling latest PDF first...';
      if (typeof window.saveAndCompile === 'function') await window.saveAndCompile(false);
    }
    if (!currentPdfDoc) throw new Error('Compile your document to PDF first.');

    const numPages = currentPdfDoc.numPages;
    progWrap.classList.add('show');
    progBar.style.width = '4%';
    const pages = [];
    const renderScale = numPages > 40 ? 2.0 : 2.35;

    for (let i = 1; i <= numPages; i++) {
      st.textContent = `Rendering page ${i} of ${numPages} at HiDPI...`;
      progBar.style.width = Math.round((i / (numPages + 1)) * 90) + '%';
      const page = await currentPdfDoc.getPage(i);
      const vp1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: renderScale });
      const cv = document.createElement('canvas');
      cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      const ctx = cv.getContext('2d', { alpha: false });
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvasContext: ctx, viewport: vp, intent: 'print' }).promise;
      pages.push({ widthPt: vp1.width, heightPt: vp1.height, type: 'jpg', data: cv.toDataURL('image/jpeg', 0.93) });
      cv.width = 0; cv.height = 0;
    }

    st.textContent = 'Packaging Word (.docx)...';
    progBar.style.width = '95%';
    const mainFile = document.getElementById('mainFileSelect')?.value || currentProject;
    const baseName = mainFile.split('/').pop().replace(/\.tex$/i, '') || currentProject;
    const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/export-docx-pages`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: baseName, pages })
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Export failed');
    progBar.style.width = '100%';
    return { blob: await res.blob(), fileName: `${baseName}_visual.docx` };
  }

  
  async function extractPdfTocPageHints() {
    const byTitle = {};
    const byNum = {};
    if (typeof currentPdfDoc === 'undefined' || !currentPdfDoc) return { byTitle, byNum };
    try {
      const scanMax = Math.min(currentPdfDoc.numPages, 7);
      let inToc = false;
      for (let p = 1; p <= scanMax; p++) {
        const page = await currentPdfDoc.getPage(p);
        const tc = await page.getTextContent();
        const items = (tc.items || [])
          .filter(it => String(it.str || '').trim())
          .map(it => ({ x: it.transform ? it.transform[4] : 0, y: it.transform ? it.transform[5] : 0, txt: String(it.str).trim() }))
          .sort((a, b) => b.y - a.y || a.x - b.x);

        // Cluster into visual lines within 5.5pt vertical tolerance (keeps math-heavy headings on the same line!)
        const clusters = [];
        for (const it of items) {
          const last = clusters[clusters.length - 1];
          if (last && Math.abs(last.y - it.y) <= 5.5) last.items.push(it);
          else clusters.push({ y: it.y, items: [it] });
        }
        const lines = clusters.map(c => c.items.sort((a, b) => a.x - b.x).map(o => o.txt).join(' '));
        const joined = lines.join('\n').toUpperCase();
        if (joined.includes('TABLE OF CONTENTS')) inToc = true;
        else if (inToc && joined.includes('CHAPTER 1')) break;
        if (!inToc) continue;

        for (const ln of lines) {
          const m = ln.match(/^(.+?)\s+(?:\.{2,}\s*)?([ivxlcdm]+|\d+)$/i);
          if (!m) continue;
          const left = m[1].replace(/\.{2,}/g, '').replace(/\s+/g, ' ').trim();
          const pg = m[2].trim();
          if (pg.length > 5) continue;
          const numM = left.match(/^(\d+(?:\.\d+)*)\s+(.+)$/);
          if (numM) {
            byNum[numM[1]] = pg;
            byTitle[numM[2].toUpperCase().trim()] = pg;
          } else if (left.length >= 3) {
            byTitle[left.toUpperCase()] = pg;
          }
        }
      }
    } catch {}
    return { byTitle, byNum };
  }

  async function runDocxExport(forceEngine = null, opts = {}) {
    if (!currentProject) return;
    const shareMode = Boolean(opts && opts.share);
    const btn = document.getElementById('docxRunBtn');
    const shareBtn = document.getElementById('docxShareBtn');
    const st = document.getElementById('docxStatusTxt');
    const progWrap = document.getElementById('docxProgWrap');
    const progBar = document.getElementById('docxProgBar');
    if (btn) btn.disabled = true;
    if (shareBtn) shareBtn.disabled = true;
    if (st) st.style.color = 'var(--warn)';
    if (shareMode && typeof setStatus === 'function') setStatus('Exporting .docx to share...', 'busy');

    try {
      let result;
      if (docxMode === 'visual' && !forceEngine) {
        result = await exportExactVisualDocx(st, progWrap, progBar);
      } else {
        if (st) st.textContent = 'Building high-fidelity editable .docx with native Word equations...';
        if (typeof isDirty !== 'undefined' && isDirty && currentFile && !isBinary(currentFile)) await saveCurrentFile();
        const mainFile = document.getElementById('mainFileSelect')?.value || 'main.tex';
        const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/export-docx`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mainFile,
            engine: forceEngine || 'native',
            fontFamily: document.getElementById('docxFontSelect')?.value || 'auto',
            pageNumPos: document.getElementById('docxPgPosSelect')?.value || 'auto',
            tocPageHints: await extractPdfTocPageHints()
          })
        });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Export failed');
        const disp = res.headers.get('Content-Disposition') || '';
        const fnM = disp.match(/filename="([^"]+)"/);
        result = { blob: await res.blob(), fileName: fnM ? fnM[1] : `${currentProject}_editable.docx` };
      }

      const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      if (shareMode && typeof window.lsShareExportBlob === 'function') {
        await window.lsShareExportBlob(result.blob, result.fileName, DOCX_MIME);
        if (st) {
          st.style.color = 'var(--success)';
          st.textContent = `Sharing ${result.fileName}...`;
        }
        setStatus(`Shared ${result.fileName}`, 'ok');
      } else {
        const url = URL.createObjectURL(result.blob);
        const a = document.createElement('a'); a.href = url; a.download = result.fileName; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        if (st) {
          st.style.color = 'var(--success)';
          st.textContent = `Downloaded ${result.fileName}!`;
        }
        setStatus(`Exported ${result.fileName}`, 'ok');
      }
    } catch (err) {
      if (st) { st.style.color = 'var(--danger)'; st.textContent = err.message; }
      if (shareMode) {
        setStatus('Word share failed', 'err');
        if (window.lsAlert) window.lsAlert(err?.message || 'Could not export .docx to share.', { title: 'Word Share Failed' });
      }
    } finally {
      if (btn) btn.disabled = false;
      if (shareBtn) shareBtn.disabled = false;
    }
  }

  window.lsExportAndShareDocx = () => runDocxExport(null, { share: true });

  docxBtn.onclick = openDocxModal;
  document.getElementById('docxCloseBtn').onclick = () => docxModal.classList.remove('open');
  docxModal.addEventListener('click', (e) => { if (e.target === docxModal) docxModal.classList.remove('open'); });
  document.getElementById('docxRunBtn').onclick = () => runDocxExport(null, { share: false });
  document.getElementById('docxShareBtn').onclick = () => runDocxExport(null, { share: true });
  document.getElementById('docxPandocBtn').onclick = () => runDocxExport('pandoc', { share: false });

  // =========================================================================
  // 3. SCOPED FILE SHARING MODAL (HOST)
  // =========================================================================
  const wifiModal = document.createElement('div');
  wifiModal.id = 'wifiModal';
  wifiModal.className = 'modal-bg';
  wifiModal.innerHTML = `
    <div class="modal p14-modal">
      <div class="p14-head">
        <svg class="ic" style="color:var(--accent-hover);" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
        <h3 id="shareModalTitle">Share File (Live Sync)</h3>
        <div class="spacer"></div>
        <button id="wifiCloseBtn" class="icon-btn">&#10005;</button>
      </div>
      <div id="wifiBody" class="p14-body"></div>
    </div>
  `;
  document.body.appendChild(wifiModal);

  let sessionMe = { isHost: true, role: 'host' };
  let sharesData = { lanIp: null, port: 3000, shares: [] };

  const getProjectFilesList = () => [...document.querySelectorAll('#fileList .file-item')].map(el => el.dataset.name).filter(Boolean);

  async function refreshShares(renderModal = false) {
    if (!sessionMe.isHost) return;
    try {
      const res = await fetch('/api/shares');
      if (!res.ok) return;
      sharesData = await res.json();
      wifiBtn.classList.toggle('live', (sharesData.shares || []).length > 0);
      if (renderModal || wifiModal.classList.contains('open')) renderShareModal();
    } catch {}
  }

  const isStaticWebMode = () => Boolean(window.__lsWebDownload || sharesData.webMode);

  function renderShareModal() {
    const body = document.getElementById('wifiBody');
    document.getElementById('shareModalTitle').textContent = currentFile ? `Share "${currentFile.split('/').pop()}"` : 'Share Files';
    const availFiles = getProjectFilesList();
    const curFileShort = currentFile || availFiles[0] || 'main.tex';

    if (isStaticWebMode()) {
      body.innerHTML = `
        <div class="sh-create-box" style="gap:10px;">
          <b style="font-size:13px;">LAN Wi-Fi Share Requires Local Server</b>
          <div style="font-size:12.2px;color:var(--muted);line-height:1.5;">
            Real-time LAN Wi-Fi Share, QR pairing, and live collaboration require the <b>Android APK</b> or <b>Desktop local server</b>. The static GitHub Pages Web app runs entirely in your browser with no local Node.js backend.
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:4px;">
            <button id="shWebExportZipBtn" type="button" class="primary" style="height:34px;padding:0 14px;flex:1 1 auto;justify-content:center;">Export Project (.zip)</button>
            <button id="shWebDownloadPdfBtn" type="button" class="ghost-btn" style="height:34px;padding:0 14px;flex:0 1 auto;justify-content:center;">Download PDF</button>
          </div>
          <div style="font-size:11px;color:var(--faint);">
            Share the exported .zip archive with collaborators, or open it in LoTusX Studio for Android / Desktop for live Wi-Fi co-editing.
          </div>
        </div>
      `;
      const zipBtn = document.getElementById('shWebExportZipBtn');
      if (zipBtn) {
        zipBtn.onclick = () => {
          wifiModal.classList.remove('open');
          const nativeZip = document.getElementById('exportZipBtn');
          if (nativeZip) {
            nativeZip.click();
          } else if (typeof window.__lsWebDownload === 'function' && currentProject) {
            window.__lsWebDownload(`/api/projects/${encodeURIComponent(currentProject)}/export-zip`, `${currentProject}.zip`);
          }
        };
      }
      const pdfBtn = document.getElementById('shWebDownloadPdfBtn');
      if (pdfBtn) {
        pdfBtn.onclick = () => {
          wifiModal.classList.remove('open');
          document.getElementById('downloadPdfBtn')?.click();
        };
      }
      return;
    }

    const noWifi = !sharesData.lanIp;

    const activeCardsHtml = (sharesData.shares || []).length
      ? sharesData.shares.map(s => {
          const scopeLabel = s.scope === 'project'
            ? `Whole project: ${s.project}`
            : (s.files.length === 1 ? `${s.project} / ${s.files[0]}` : `${s.project} (${s.files.length} files: ${s.files.slice(0, 3).join(', ')}${s.files.length > 3 ? '…' : ''})`);
          const liveCount = (s.liveClients || []).length;
          return `
            <div class="sh-card" data-sid="${esc(s.id)}">
              <div class="sh-card-top">
                <b style="font-size:12.5px;flex:1;min-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(scopeLabel)}">${esc(scopeLabel)}</b>
                <span class="sh-badge ${s.role}">${s.role === 'editor' ? 'Editor' : 'Viewer'}</span>
                ${liveCount ? `<span style="font-size:11px;color:var(--success);font-weight:600;">● ${liveCount} live</span>` : ''}
              </div>
              <div class="sh-qr-row">
                <div class="sh-qr-box">${s.qrSvg || '<span style="color:#64748b;font-size:11px;">No Wi-Fi</span>'}</div>
                <div style="display:flex;flex-direction:column;gap:8px;min-width:0;width:100%;">
                  <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;border-radius:8px;background:var(--panel);border:1px solid var(--border);">
                    <div><div style="font-size:10px;color:var(--muted);">ACCESS PIN</div><div class="sh-pin-num">${esc(s.pin)}</div></div>
                    <button class="ghost-btn sh-rot-btn" style="height:25px;font-size:11px;">New PIN</button>
                  </div>
                  <div style="display:flex;gap:5px;">
                    <input readonly value="${esc(s.shareUrl || '')}" style="flex:1;height:28px;font-family:monospace;font-size:11px;min-width:0;" />
                    <button class="ghost-btn sh-copy-btn" data-url="${esc(s.shareUrl || '')}" style="height:28px;font-size:11px;">Copy</button>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <select class="sh-role-sel" style="height:26px;font-size:11.5px;flex:1;">
                      <option value="editor" ${s.role === 'editor' ? 'selected' : ''}>Can Edit (Real-Time Live)</option>
                      <option value="viewer" ${s.role === 'viewer' ? 'selected' : ''}>Can View Only (Read-Only)</option>
                    </select>
                    <button class="ghost-btn sh-revoke-btn" style="height:26px;font-size:11.5px;color:var(--danger);">Revoke</button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')
      : '<div style="padding:14px;text-align:center;color:var(--muted);font-size:12px;">No active shared links. Your workspace is 100% private.</div>';

    body.innerHTML = `
      ${noWifi ? '<div style="padding:9px 11px;border-radius:8px;border:1px solid rgba(251,191,36,0.45);background:rgba(251,191,36,0.1);color:var(--warn);font-size:12px;">Connect to Wi-Fi (or turn on Mobile Hotspot) so collaborators can open the share link.</div>' : ''}
      <div class="sh-create-box">
        <b style="font-size:12.5px;">Create Scoped Share Link</b>
        <div class="sh-row">
          <label>Share Scope</label>
          <select id="shScopeSel">
            <option value="file">Only this file (${esc(curFileShort)})</option>
            <option value="files">Pick specific files in ${esc(currentProject || '')}...</option>
            <option value="project">Only this project (${esc(currentProject || '')})</option>
          </select>
        </div>
        <div id="shFilePicker" class="sh-file-picker">
          ${availFiles.map(f => `<label><input type="checkbox" class="sh-fchk" value="${esc(f)}" ${f === currentFile ? 'checked' : ''} /> <span>${esc(f)}</span></label>`).join('')}
        </div>
        <div class="sh-row">
          <label>Permission</label>
          <select id="shRoleSel">
            <option value="editor">Editor — Live real-time co-editing, cursors &amp; chat</option>
            <option value="viewer">Viewer — Live read-only view, chat &amp; PDF/Word download</option>
          </select>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:var(--muted);cursor:pointer;">
            <input id="shAllowPdfChk" type="checkbox" checked style="accent-color:var(--accent);" /> Allow PDF preview
          </label>
          <button id="shCreateBtn" class="primary" style="height:30px;padding:0 13px;">+ Generate Share Link &amp; QR</button>
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <b style="font-size:12px;color:var(--muted);">Active Shared Links (${(sharesData.shares || []).length})</b>
        <span style="font-size:11px;color:var(--faint);">All edits tracked in Live History (Owner-only Restore)</span>
      </div>
      ${activeCardsHtml}
    `;

    const scopeSel = document.getElementById('shScopeSel');
    const picker = document.getElementById('shFilePicker');
    scopeSel.onchange = () => picker.classList.toggle('open', scopeSel.value === 'files');

    const createBtn = document.getElementById('shCreateBtn');
    createBtn.onclick = async () => {
      const scope = scopeSel.value, role = document.getElementById('shRoleSel').value;
      const allowPdf = document.getElementById('shAllowPdfChk').checked;
      let files = [];
      if (scope === 'file') files = [curFileShort];
      else if (scope === 'files') files = [...picker.querySelectorAll('.sh-fchk:checked')].map(x => x.value);
      if (scope !== 'project' && !files.length) return (await window.lsAlert('Select at least one file.'));

      const origLabel = createBtn.textContent;
      createBtn.disabled = true;
      createBtn.textContent = 'Generating…';
      try {
        const res = await fetch('/api/shares', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ project: currentProject, scope, files, role, allowPdf })
        });
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          setStatus(errJson.error || 'Could not create share', 'err');
          return (await window.lsAlert(errJson.error || 'Could not create share link.'));
        }
        await refreshShares(true);
        ensureCollabConnected();
        if (!sharesData.lanIp) {
          const msg = 'No local Wi-Fi or hotspot IP detected. Connect to Wi-Fi or turn on Mobile Hotspot, then retry.';
          setStatus(msg, 'warn');
          await window.lsAlert(msg);
        } else {
          setStatus('Share link created!', 'ok');
        }
      } catch (err) {
        const msg = 'Could not reach local share server. Check your connection and retry.';
        setStatus(msg, 'err');
        await window.lsAlert(msg);
      } finally {
        createBtn.disabled = false;
        createBtn.textContent = origLabel;
      }
    };

    body.querySelectorAll('.sh-card').forEach(card => {
      const sid = card.dataset.sid;
      card.querySelector('.sh-copy-btn').onclick = (e) => { navigator.clipboard?.writeText(e.currentTarget.dataset.url); setStatus('Copied share link', 'ok'); };
      card.querySelector('.sh-rot-btn').onclick = async () => {
        await fetch(`/api/shares/${encodeURIComponent(sid)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rotatePin: true }) });
        await refreshShares(true); setStatus('PIN rotated & old guests disconnected', 'ok');
      };
      card.querySelector('.sh-role-sel').onchange = async (e) => {
        await fetch(`/api/shares/${encodeURIComponent(sid)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: e.target.value }) });
        await refreshShares(true); setStatus(`Updated permission → ${e.target.value}`, 'ok');
      };
      card.querySelector('.sh-revoke-btn').onclick = async () => {
        if (!(await window.lsConfirm('Revoke this share link and disconnect its collaborators?'))) return;
        await fetch(`/api/shares/${encodeURIComponent(sid)}`, { method: 'DELETE' });
        await refreshShares(true); setStatus('Share link revoked', 'ok');
      };
    });
  }

  wifiBtn.onclick = async () => { if (!sessionMe.isHost) return; wifiModal.classList.add('open'); await refreshShares(true); };
  document.getElementById('wifiCloseBtn').onclick = () => wifiModal.classList.remove('open');
  wifiModal.addEventListener('click', (e) => { if (e.target === wifiModal) wifiModal.classList.remove('open'); });

  // =========================================================================
  // 4. GOOGLE-DOCS-STYLE CONTRIBUTOR VERSION HISTORY MODAL (OWNER RESTORE)
  // =========================================================================
  const chModal = document.createElement('div');
  chModal.id = 'collabHistModal';
  chModal.className = 'modal-bg';
  chModal.innerHTML = `
    <div class="modal ch-modal">
      <div class="p14-head">
        <svg class="ic" style="color:var(--accent-hover);" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>
        <h3 id="chTitle">Live Contributor History</h3>
        <div class="spacer"></div>
        <button id="chRefreshBtn" class="ghost-btn" style="height:27px;font-size:11.5px;">Refresh</button>
        <button id="chCloseBtn" class="icon-btn">&#10005;</button>
      </div>
      <div id="chContribs" class="ch-contribs"></div>
      <div class="ch-body">
        <div id="chTimeline" class="ch-timeline"></div>
        <div class="ch-diff-pane">
          <div id="chDiffHead" class="ch-diff-head"></div>
          <div id="chDiffScroll" class="ch-diff-scroll"></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(chModal);

  let chData = null, chSelIdx = 0;

  function simpleLineDiff(oldStr, newStr) {
    const a = String(oldStr || '').split(/\r?\n/), b = String(newStr || '').split(/\r?\n/);
    let s = 0;
    while (s < a.length && s < b.length && a[s] === b[s]) s++;
    let ea = a.length - 1, eb = b.length - 1;
    while (ea >= s && eb >= s && a[ea] === b[eb]) { ea--; eb--; }
    const out = [];
    for (let i = Math.max(0, s - 3); i < s; i++) out.push({ t: 'eq', txt: a[i] });
    for (let i = s; i <= ea; i++) out.push({ t: 'del', txt: a[i] });
    for (let j = s; j <= eb; j++) out.push({ t: 'add', txt: b[j] });
    for (let i = ea + 1; i < Math.min(a.length, ea + 4); i++) out.push({ t: 'eq', txt: a[i] });
    return out;
  }

  function renderCollabHistoryDiff() {
    const head = document.getElementById('chDiffHead');
    const scroll = document.getElementById('chDiffScroll');
    const revs = chData?.revisions || [];
    const cur = revs[chSelIdx];
    if (!cur) {
      head.innerHTML = '<span style="color:var(--muted);">No revisions recorded for this file yet.</span>';
      scroll.innerHTML = '';
      return;
    }

    const prev = revs[chSelIdx + 1]; // revisions are newest-first
    const timeStr = new Date(cur.ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const canRestore = Boolean(chData.isHost);

    head.innerHTML = `
      <span class="ch-dot" style="background:${esc(cur.color)};"></span>
      <b>${esc(cur.author)}</b>
      <span style="color:var(--muted);">${timeStr}</span>
      ${cur.reason === 'large-delete' ? '<span style="color:var(--danger);font-weight:700;">⚠ Large Deletion</span>' : ''}
      <div class="spacer"></div>
      ${canRestore ? '<button id="chRestoreBtn" class="primary" style="height:27px;font-size:11.5px;">Restore This Version</button>' : '<span style="font-size:11px;color:var(--faint);">Only Owner can restore</span>'}
    `;

    const rBtn = document.getElementById('chRestoreBtn');
    if (rBtn) {
      rBtn.onclick = async () => {
        if (!(await window.lsConfirm(`Restore "${chData.file}" to the version by ${cur.author} (${timeStr})? All live collaborators will immediately sync to this version.`))) return;
        const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/collab-history/restore`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ file: chData.file, revId: cur.id })
        });
        const d = await res.json();
        if (!res.ok || d.error) return (await window.lsAlert(d.error || 'Restore failed'));
        applyingRemote = true;
        cm.setValue(d.text);
        isDirty = false;
        applyingRemote = false;
        chModal.classList.remove('open');
        setStatus(`Restored version from ${cur.author}`, 'ok');
      };
    }

    if (!prev) {
      scroll.innerHTML = `<div style="padding:8px 12px;color:var(--muted);font-family:sans-serif;font-size:11.5px;">Baseline snapshot (${cur.text.length} chars):</div>` +
        cur.text.split(/\r?\n/).slice(0, 200).map(l => `<div class="ch-dline"><span class="ch-dsign"> </span><span>${esc(l) || '&nbsp;'}</span></div>`).join('');
      return;
    }

    const diff = simpleLineDiff(prev.text, cur.text);
    scroll.innerHTML = diff.length
      ? diff.map(d => `<div class="ch-dline ${d.t}"><span class="ch-dsign">${d.t === 'add' ? '+' : (d.t === 'del' ? '−' : ' ')}</span><span>${esc(d.txt) || '&nbsp;'}</span></div>`).join('')
      : '<div style="padding:18px;color:var(--muted);text-align:center;">No line differences from previous revision.</div>';
  }

  async function openCollabHistory() {
    if (!currentProject || !currentFile || isBinary(currentFile)) return setStatus('Open a .tex file first', '');
    chModal.classList.add('open');
    document.getElementById('chTitle').textContent = `Contributor History — ${currentFile.split('/').pop()}`;
    document.getElementById('chTimeline').innerHTML = '<div style="padding:16px;color:var(--muted);font-size:12px;">Loading revisions...</div>';

    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/collab-history?file=${encodeURIComponent(currentFile)}`);
      chData = res.ok ? await res.json() : null;
    } catch { chData = null; }

    const cBar = document.getElementById('chContribs');
    const tl = document.getElementById('chTimeline');
    if (!chData || !chData.revisions.length) {
      cBar.innerHTML = '<span style="color:var(--muted);">No collaborative edits tracked on this file yet.</span>';
      tl.innerHTML = '<div style="padding:16px;color:var(--muted);font-size:12px;">Revisions appear automatically as you and collaborators type.</div>';
      renderCollabHistoryDiff();
      return;
    }

    cBar.innerHTML = '<b style="color:var(--muted);">Contributors:</b>' + (chData.contributors.length
      ? chData.contributors.map(c => `<span class="ch-contrib-chip"><span class="ch-dot" style="background:${esc(c.color)};"></span><b>${esc(c.author)}</b><span style="color:var(--success);">+${c.added}</span><span style="color:var(--danger);">−${c.deleted}</span></span>`).join('')
      : '<span style="color:var(--faint);">Baseline only</span>');

    chSelIdx = 0;
    const renderTl = () => {
      tl.innerHTML = '';
      chData.revisions.forEach((r, idx) => {
        const card = document.createElement('div');
        card.className = 'ch-rev-card' + (idx === chSelIdx ? ' active' : '') + (r.reason === 'large-delete' ? ' danger' : '');
        const tStr = new Date(r.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const stats = r.reason === 'initial' ? 'Initial baseline'
          : (r.reason === 'restore' ? `Restored (${r.restoredFrom || ''})`
          : (r.reason === 'pre-delete' || r.reason === 'pre-restore' ? 'Auto safety backup'
          : `+${r.added} / −${r.deleted} chars`));
        card.innerHTML = `
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="ch-dot" style="background:${esc(r.color)};"></span>
            <b style="font-size:12px;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.author)}</b>
            <span style="font-size:10.5px;color:var(--muted);">${tStr}</span>
          </div>
          <div style="font-size:11px;color:${r.reason === 'large-delete' ? 'var(--danger)' : 'var(--muted)'};display:flex;justify-content:space-between;">
            <span>${r.reason === 'large-delete' ? '⚠ ' : ''}${esc(stats)}</span>
            <span style="opacity:.7;">v${r.rev}</span>
          </div>
        `;
        card.onclick = () => { chSelIdx = idx; renderTl(); renderCollabHistoryDiff(); };
        tl.appendChild(card);
      });
    };
    renderTl();
    renderCollabHistoryDiff();
  }

  edCollabHistBtn.onclick = openCollabHistory;
  document.getElementById('chRefreshBtn').onclick = openCollabHistory;
  document.getElementById('chCloseBtn').onclick = () => chModal.classList.remove('open');
  chModal.addEventListener('click', (e) => { if (e.target === chModal) chModal.classList.remove('open'); });

  // =========================================================================
  // 5. LIVE COLLABORATOR CHAT PANEL
  // =========================================================================
  const chatDrawer = document.createElement('div');
  chatDrawer.id = 'collabChatDrawer';
  chatDrawer.className = 'chat-drawer';
  chatDrawer.innerHTML = `
    <div class="chat-head">
      <svg class="ic ic-sm" style="color:var(--accent-hover);" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      <b id="chatHeadTitle" style="font-size:12.5px;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Live Chat</b>
      <button id="chatNameBtn" class="ghost-btn" style="height:23px;font-size:10.5px;" title="Change your display name">Name</button>
      <button id="chatCloseBtn" class="icon-btn" style="width:24px;height:24px;">&#10005;</button>
    </div>
    <div id="chatMsgsBox" class="chat-msgs"></div>
    <div id="chatTypingBar" class="chat-typing-bar"></div>
    <div class="chat-input-row">
      <button id="chatAddLineBtn" class="ghost-btn" style="height:31px;padding:0 7px;font-size:11px;" title="Attach your current cursor line number">+ Line</button>
      <input id="chatMsgInput" placeholder="Message collaborators..." maxlength="600" />
      <button id="chatSendBtn" class="primary" style="height:31px;padding:0 11px;font-size:12px;">Send</button>
    </div>
  `;
  document.body.appendChild(chatDrawer);

  let chatMessages = [];
  let chatUnread = 0;
  let chatPendingLineRef = null;
  let chatTypingPeers = new Map();
  let myChatTypeTimer = null;

  function updateUnreadBadge() {
    const dot = document.getElementById('chatUnreadDot');
    if (!dot) return;
    dot.textContent = chatUnread > 9 ? '9+' : String(chatUnread);
    dot.classList.toggle('show', chatUnread > 0 && !chatDrawer.classList.contains('open'));
  }

  function renderChatMessages() {
    const box = document.getElementById('chatMsgsBox');
    if (!chatMessages.length) {
      box.innerHTML = '<div style="margin:auto;text-align:center;color:var(--muted);font-size:12px;padding:20px;">No messages yet.<br>Say hi or tap <b>+ Line</b> to point collaborators to an exact line!</div>';
      return;
    }
    box.innerHTML = '';
    chatMessages.forEach(m => {
      const mine = m.clientId === myClientId || (m.author === getMyDisplayName() && !m.clientId);
      const wrap = document.createElement('div');
      wrap.className = 'chat-msg' + (mine ? ' mine' : '');
      const t = new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const lineHtml = m.lineRef ? `<div><button class="chat-line-chip" data-ln="${m.lineRef}">&#8627; Line ${m.lineRef}</button></div>` : '';
      wrap.innerHTML = `
        <div class="chat-meta">
          <span class="ch-dot" style="background:${esc(m.color || 'var(--accent)')};width:7px;height:7px;"></span>
          <b>${esc(m.author)}</b>
          <span>${t}</span>
        </div>
        <div class="chat-bubble">${esc(m.text)}${lineHtml}</div>
      `;
      const lBtn = wrap.querySelector('.chat-line-chip');
      if (lBtn) {
        lBtn.onclick = () => {
          const ln = Math.max(0, (parseInt(lBtn.dataset.ln, 10) || 1) - 1);
          cm.setCursor({ line: Math.min(cm.lineCount() - 1, ln), ch: 0 });
          cm.scrollIntoView({ line: ln, ch: 0 }, 130);
          cm.focus();
        };
      }
      box.appendChild(wrap);
    });
    box.scrollTop = box.scrollHeight;
  }

  function renderChatTypingBar() {
    const names = [...chatTypingPeers.values()];
    document.getElementById('chatTypingBar').textContent = names.length
      ? `${names.slice(0, 2).join(', ')} ${names.length > 1 ? 'are' : 'is'} typing...`
      : '';
  }

  function toggleChatDrawer(forceOpen = null) {
    const open = forceOpen !== null ? forceOpen : !chatDrawer.classList.contains('open');
    chatDrawer.classList.toggle('open', open);
    if (open) {
      chatUnread = 0;
      updateUnreadBadge();
      document.getElementById('chatHeadTitle').textContent = currentFile ? `Chat — ${currentFile.split('/').pop()}` : 'Live Chat';
      ensureCollabConnected();
      renderChatMessages();
      document.getElementById('chatMsgInput').focus();
    }
  }

  edChatBtn.onclick = () => toggleChatDrawer();
  document.getElementById('chatCloseBtn').onclick = () => toggleChatDrawer(false);
  document.getElementById('chatNameBtn').onclick = async () => {
    const next = (await window.lsPrompt('Display name for live cursors, history & chat:', getMyDisplayName()));
    if (!next || !next.trim()) return;
    localStorage.setItem(NAME_KEY, next.trim().slice(0, 24));
    if (!sessionMe.isHost) sessionMe.guestName = next.trim().slice(0, 24);
    sendWs({ type: 'rename', name: next.trim().slice(0, 24) });
    setStatus(`Name set: ${next.trim()}`, 'ok');
  };
  document.getElementById('chatAddLineBtn').onclick = () => {
    const ln = cm.getCursor().line + 1;
    chatPendingLineRef = ln;
    document.getElementById('chatAddLineBtn').textContent = `L${ln} ✓`;
    document.getElementById('chatAddLineBtn').style.borderColor = 'var(--accent)';
    document.getElementById('chatMsgInput').focus();
  };

  function sendChatMessage() {
    const inp = document.getElementById('chatMsgInput');
    const txt = inp.value.trim();
    if (!txt) return;
    if (!ws || ws.readyState !== 1) ensureCollabConnected();
    sendWs({ type: 'chat', text: txt, lineRef: chatPendingLineRef });
    inp.value = '';
    chatPendingLineRef = null;
    document.getElementById('chatAddLineBtn').textContent = '+ Line';
    document.getElementById('chatAddLineBtn').style.borderColor = '';
    sendWs({ type: 'chat-typing', typing: false });
  }
  document.getElementById('chatSendBtn').onclick = sendChatMessage;
  document.getElementById('chatMsgInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); sendChatMessage(); }
  });
  document.getElementById('chatMsgInput').addEventListener('input', () => {
    sendWs({ type: 'chat-typing', typing: true });
    clearTimeout(myChatTypeTimer);
    myChatTypeTimer = setTimeout(() => sendWs({ type: 'chat-typing', typing: false }), 1500);
  });

  // =========================================================================
  // 6. REAL-TIME WEBSOCKET SYNC & ZERO-SHIFT FLOATING CURSOR OVERLAY
  // =========================================================================
  let ws = null, myClientId = null, docRev = 0, applyingRemote = false;
  let remotePeers = new Map();
  const remoteSelectionMarks = new Map();
  let typingTimer = null, rafCursorFrame = null;

  function getRemoteOverlayLayer() {
    const wrap = cm.getWrapperElement();
    const cursorsEl = wrap.querySelector('.CodeMirror-cursors');
    if (!cursorsEl || !cursorsEl.parentElement) return null;
    let layer = cursorsEl.parentElement.querySelector('.cm-remote-overlay-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'cm-remote-overlay-layer';
      cursorsEl.parentElement.appendChild(layer);
    }
    return layer;
  }

  function clearSelectionMarks(cid = null) {
    const ids = cid ? [cid] : [...remoteSelectionMarks.keys()];
    for (const id of ids) {
      const m = remoteSelectionMarks.get(id);
      if (m) { try { m.clear(); } catch {} remoteSelectionMarks.delete(id); }
    }
  }

  function renderAllRemoteCursors() {
    const layer = getRemoteOverlayLayer();
    if (!layer) return;
    layer.innerHTML = '';
    clearSelectionMarks();

    const lineCount = cm.lineCount();
    const clampPos = (p) => {
      const ln = Math.max(0, Math.min(lineCount - 1, p.line | 0));
      const ch = Math.max(0, Math.min((cm.getLine(ln) || '').length, p.ch | 0));
      return { line: ln, ch };
    };

    for (const peer of remotePeers.values()) {
      if (!peer || peer.id === myClientId || !peer.cursor || !peer.cursor.head) continue;
      const head = clampPos(peer.cursor.head);
      const anchor = peer.cursor.anchor ? clampPos(peer.cursor.anchor) : head;

      // Selection highlight (CSS background only — zero text layout shift!)
      if (anchor.line !== head.line || anchor.ch !== head.ch) {
        const from = (anchor.line < head.line || (anchor.line === head.line && anchor.ch < head.ch)) ? anchor : head;
        const to = from === anchor ? head : anchor;
        const mk = cm.markText(from, to, { css: `background-color: ${peer.color}36; border-radius: 2px;` });
        remoteSelectionMarks.set(peer.id, mk);
      }

      // Floating Caret + Flag positioned purely via charCoords('local') — NEVER touches text DOM!
      try {
        const coords = cm.charCoords(head, 'local');
        const h = Math.max(14, (coords.bottom - coords.top) || 18);
        const caret = document.createElement('div');
        caret.className = 'cm-rc-item' + (coords.top < 20 ? ' below' : '');
        caret.style.left = Math.round(coords.left) + 'px';
        caret.style.top = Math.round(coords.top) + 'px';
        caret.style.height = Math.round(h) + 'px';
        caret.style.background = peer.color;
        caret.innerHTML = `<span class="cm-rc-flag" style="background:${peer.color};">${esc(peer.name)}</span>`;
        layer.appendChild(caret);
      } catch {}
    }
  }

  function scheduleRenderCursors() {
    if (rafCursorFrame) return;
    rafCursorFrame = requestAnimationFrame(() => {
      rafCursorFrame = null;
      renderAllRemoteCursors();
    });
  }

  cm.on('update', () => { if (remotePeers.size > 1) scheduleRenderCursors(); });
  cm.on('refresh', () => { if (remotePeers.size > 1) scheduleRenderCursors(); });

  function renderCollabBar() {
    const others = [...remotePeers.values()].filter(p => p.id !== myClientId);
    if (!others.length) { collabGroup.classList.remove('show'); collabGroup.innerHTML = ''; return; }
    collabGroup.classList.add('show');
    collabGroup.innerHTML = '';
    others.forEach(p => {
      const pill = document.createElement('span');
      pill.className = 'collab-avatar' + (p.typing ? ' typing' : '');
      pill.style.background = p.color;
      pill.title = `${p.name} (${p.role}) — tap to jump to their cursor`;
      pill.textContent = p.name.slice(0, 12);
      pill.onclick = () => { if (p.cursor && p.cursor.head) cm.scrollIntoView(p.cursor.head, 120); };
      collabGroup.appendChild(pill);
    });
  }

  function getMyDisplayName() {
    const saved = localStorage.getItem(NAME_KEY);
    if (saved && saved !== 'Host (Tablet)') return saved;
    if (!sessionMe.isHost && sessionMe.guestName) return sessionMe.guestName;
    const generated = 'Lotus User ' + (Math.floor(Math.random() * 90) + 10);
    try { localStorage.setItem(NAME_KEY, generated); } catch {}
    return generated;
  }

  function sendWs(obj) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); }

  function joinActiveFileRoom() {
    if (!currentProject || !currentFile || isBinary(currentFile)) {
      remotePeers.clear(); renderAllRemoteCursors(); renderCollabBar(); return;
    }
    remotePeers.clear(); chatMessages = []; chatTypingPeers.clear();
    renderAllRemoteCursors(); renderCollabBar();
    document.getElementById('chatHeadTitle').textContent = `Chat — ${currentFile.split('/').pop()}`;
    sendWs({ type: 'join', project: currentProject, file: currentFile, name: getMyDisplayName() });
  }

  function ensureCollabConnected() {
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) {
      if (ws.readyState === 1) joinActiveFileRoom();
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${proto}//${location.host}/ws/collab`);

    ws.onopen = () => joinActiveFileRoom();

    ws.onmessage = async (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }

      if (msg.type === 'init') {
        myClientId = msg.clientId;
        docRev = msg.rev || 1;
        remotePeers.clear();
        (msg.peers || []).forEach(p => remotePeers.set(p.id, p));
        chatMessages = Array.isArray(msg.chat) ? msg.chat : [];
        renderAllRemoteCursors();
        renderCollabBar();
        if (chatDrawer.classList.contains('open')) renderChatMessages();

        if (typeof msg.text === 'string' && cm.getValue() !== msg.text) {
          applyingRemote = true;
          const cur = cm.getCursor(), sc = cm.getScrollInfo();
          cm.setValue(msg.text); cm.setCursor(cur); cm.scrollTo(sc.left, sc.top);
          isDirty = false;
          applyingRemote = false;
        }
        return;
      }

      if (msg.type === 'presence') {
        remotePeers.clear();
        (msg.peers || []).forEach(p => remotePeers.set(p.id, p));
        scheduleRenderCursors();
        renderCollabBar();
        return;
      }

      if (msg.type === 'cursor') {
        const peer = remotePeers.get(msg.clientId) || { id: msg.clientId, name: msg.name, color: msg.color, role: 'editor' };
        peer.cursor = msg.cursor; peer.typing = Boolean(msg.typing);
        remotePeers.set(msg.clientId, peer);
        scheduleRenderCursors();
        renderCollabBar();
        return;
      }

      if (msg.type === 'chat' && msg.message) {
        chatMessages.push(msg.message);
        if (chatDrawer.classList.contains('open')) {
          renderChatMessages();
        } else if (msg.message.clientId !== myClientId) {
          chatUnread++;
          updateUnreadBadge();
          setStatus(`💬 ${msg.message.author}: ${msg.message.text.slice(0, 28)}`, '');
        }
        return;
      }

      if (msg.type === 'chat-typing') {
        if (msg.typing) chatTypingPeers.set(msg.clientId, msg.author);
        else chatTypingPeers.delete(msg.clientId);
        renderChatTypingBar();
        return;
      }

      if (msg.type === 'ack') { docRev = msg.rev; return; }

      if (msg.type === 'op' && Array.isArray(msg.changes)) {
        applyingRemote = true;
        try {
          cm.operation(() => {
            for (const ch of msg.changes) {
              cm.replaceRange(Array.isArray(ch.text) ? ch.text.join('\n') : String(ch.text || ''), ch.from, ch.to, '+collab');
            }
          });
          docRev = msg.rev; isDirty = false;
          scheduleRenderCursors();
          if (typeof msg.expectedLen === 'number' && cm.getValue().length !== msg.expectedLen) sendWs({ type: 'request-sync' });
        } finally { applyingRemote = false; }
        return;
      }

      if (msg.type === 'sync' && typeof msg.text === 'string') {
        docRev = msg.rev;
        if (cm.getValue() !== msg.text) {
          applyingRemote = true;
          const cur = cm.getCursor(), sc = cm.getScrollInfo();
          cm.setValue(msg.text); cm.setCursor(cur); cm.scrollTo(sc.left, sc.top);
          isDirty = false;
          applyingRemote = false;
        }
        if (msg.notice) setStatus(msg.notice, 'ok');
        scheduleRenderCursors();
        return;
      }

      if (msg.type === 'role-change') {
        sessionMe.role = msg.role;
        applyGuestRoleRestrictions();
        setStatus(`Host changed your access to ${msg.role}`, '');
        return;
      }

      if (msg.type === 'revoked') { (await window.lsAlert(msg.message || 'Access revoked by host.')); location.reload(); }
    };

    ws.onclose = () => {
      ws = null;
      remotePeers.clear(); renderAllRemoteCursors(); renderCollabBar();
      setTimeout(() => {
        if (!sessionMe.isHost || (sharesData.shares && sharesData.shares.length > 0)) ensureCollabConnected();
      }, 2200);
    };
  }

  cm.on('changes', (_, changeList) => {
    if (applyingRemote || !ws || ws.readyState !== 1) return;
    if (!currentProject || !currentFile || isBinary(currentFile)) return;
    if (!sessionMe.isHost && sessionMe.role === 'viewer') return;

    const filtered = changeList.filter(c => c.origin !== '+collab' && c.origin !== 'setValue');
    if (!filtered.length) return;

    sendWs({
      type: 'op',
      baseRev: docRev,
      changes: filtered.map(c => ({ from: { line: c.from.line, ch: c.from.ch }, to: { line: c.to.line, ch: c.to.ch }, text: c.text }))
    });

    const a = cm.getCursor('anchor'), h = cm.getCursor('head');
    sendWs({ type: 'cursor', typing: true, cursor: { anchor: { line: a.line, ch: a.ch }, head: { line: h.line, ch: h.ch } } });
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      const a2 = cm.getCursor('anchor'), h2 = cm.getCursor('head');
      sendWs({ type: 'cursor', typing: false, cursor: { anchor: { line: a2.line, ch: a2.ch }, head: { line: h2.line, ch: h2.ch } } });
    }, 1200);
  });

  cm.on('cursorActivity', () => {
    if (applyingRemote || !ws || ws.readyState !== 1) return;
    const a = cm.getCursor('anchor'), h = cm.getCursor('head');
    sendWs({ type: 'cursor', typing: false, cursor: { anchor: { line: a.line, ch: a.ch }, head: { line: h.line, ch: h.ch } } });
  });

  if (window.LSBus) {
    window.LSBus.on('file-opened', () => {
      if (ws && ws.readyState === 1) joinActiveFileRoom();
      else if (!sessionMe.isHost || (sharesData.shares && sharesData.shares.length > 0)) ensureCollabConnected();
    }, 40);
  }

  // =========================================================================
  // 7. GUEST SCOPED UI LOCKDOWN & SHORTCUTS
  // =========================================================================
  function applyGuestRoleRestrictions() {
    if (sessionMe.isHost) return;
    const isViewer = sessionMe.role === 'viewer';
    cm.setOption('readOnly', isViewer);
    const pill = document.getElementById('guestScopePill');
    if (pill) {
      const target = sessionMe.scope === 'project' ? sessionMe.project : (sessionMe.files[0] || sessionMe.project);
      pill.textContent = `${isViewer ? 'Viewing' : 'Live Editing'}: ${target.split('/').pop()}`;
    }
    ['edSaveBtn', 'edPendingBtn', 'toggleAiBtn', 'edHistoryBtn', 'edTikzBtn', 'edRefsBtn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = isViewer ? 'none' : '';
    });
  }

  async function initSessionMode() {
    try { const res = await fetch('/api/share/me'); if (res.ok) sessionMe = await res.json(); } catch {}
    if (sessionMe.isHost) {
      await refreshShares(false);
      if (sharesData.shares && sharesData.shares.length > 0) ensureCollabConnected();
      return;
    }

    ['homeOverlay', 'projectSelect', 'newProjectBtn', 'wifiShareBtn', 'genSettingsBtn', 'openSettingsBtn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.classList.remove('open'); el.style.display = 'none'; }
    });
    const bw = document.querySelector('.brand-wrap');
    if (bw) bw.style.pointerEvents = 'none';

    if (sessionMe.scope !== 'project') {
      ['newFileBtn', 'uploadFileBtn', 'importZipBtn', 'newFolderSideBtn', 'toggleSidebarBtn'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });
    }

    const header = document.querySelector('header');
    if (header && !document.getElementById('guestScopePill')) {
      const pill = document.createElement('span');
      pill.id = 'guestScopePill';
      pill.className = 'guest-scope-pill';
      header.insertBefore(pill, header.children[2] || null);
    }

    applyGuestRoleRestrictions();
    setTimeout(async () => {
      document.getElementById('homeOverlay')?.classList.remove('open');
      if (typeof loadProjects === 'function') await loadProjects(sessionMe.project);
      if (sessionMe.files && sessionMe.files[0]) { try { await openFile(sessionMe.files[0]); } catch {} }
      ensureCollabConnected();
    }, 180);
  }

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'w') { e.preventDefault(); openDocxModal(); }
    else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'v') { e.preventDefault(); openCollabHistory(); }
    else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
      if (document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault(); toggleChatDrawer();
      }
    } else if (e.key === 'Escape') {
      if (wifiModal.classList.contains('open')) wifiModal.classList.remove('open');
      else if (docxModal.classList.contains('open')) docxModal.classList.remove('open');
      else if (chModal.classList.contains('open')) chModal.classList.remove('open');
      else if (chatDrawer.classList.contains('open')) toggleChatDrawer(false);
    }
  }, true);

  const wfPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="workflow"]');
  if (wfPane && !document.getElementById('gsetWifiOpenBtn')) {
    const row = document.createElement('div');
    row.className = 'gset-item';
    row.innerHTML = `
      <div class="gset-label"><b>Scoped File Sharing &amp; Live Co-Edit</b><span>Share individual files with live cursors, contributor history &amp; chat</span></div>
      <div class="gset-ctrl"><button id="gsetWifiOpenBtn" class="ghost-btn" style="height:28px;font-size:11.5px;">Manage Shares</button></div>
    `;
    wfPane.appendChild(row);
    document.getElementById('gsetWifiOpenBtn').onclick = () => {
      document.getElementById('genSettingsModal')?.classList.remove('open');
      wifiBtn.click();
    };
  }

  initSessionMode();
})();
