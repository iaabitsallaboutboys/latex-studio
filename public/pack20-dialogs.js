(() => {
  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  const style = document.createElement('style');
  style.textContent = `
    /* =====================================================================
       PACK 20: MODERN FROSTED-GLASS CONFIRM, PROMPT & ALERT DIALOGS
       ===================================================================== */
    :root {
      --p20-ease: cubic-bezier(0.22, 1, 0.36, 1);
      --p20-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    #lsDialogBackdrop {
      position: fixed;
      inset: 0;
      z-index: 260;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 18px;
      background: rgba(8, 11, 18, 0.64);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      opacity: 0;
      transition: opacity 0.16s var(--p20-ease);
    }
    [data-theme="light"] #lsDialogBackdrop {
      background: rgba(15, 23, 42, 0.38);
    }
    #lsDialogBackdrop.mounted { display: flex; }
    #lsDialogBackdrop.open { opacity: 1; }

    .p20-card {
      width: 420px;
      max-width: 100%;
      border-radius: 17px;
      padding: 20px 20px 16px;
      background: rgba(18, 22, 34, 0.96);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 26px 64px rgba(0, 0, 0, 0.62);
      display: flex;
      flex-direction: column;
      gap: 14px;
      transform: translateY(10px) scale(0.94);
      opacity: 0;
      transition: transform 0.22s var(--p20-spring), opacity 0.16s ease;
    }
    [data-theme="light"] .p20-card {
      background: rgba(255, 255, 255, 0.98);
      border-color: rgba(15, 23, 42, 0.11);
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.18), 0 2px 8px rgba(15, 23, 42, 0.06);
    }
    #lsDialogBackdrop.open .p20-card {
      transform: translateY(0) scale(1);
      opacity: 1;
    }
    #lsDialogBackdrop.closing .p20-card {
      transform: translateY(6px) scale(0.96);
      opacity: 0;
      transition: transform 0.13s var(--p20-ease), opacity 0.13s ease;
    }

    .p20-top {
      display: flex;
      align-items: flex-start;
      gap: 13px;
    }
    .p20-icon {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .p20-icon svg { width: 20px; height: 20px; stroke-width: 2; }
    .p20-icon.info {
      background: rgba(var(--accent-rgb), 0.16);
      color: var(--accent-hover);
      border: 1px solid rgba(var(--accent-rgb), 0.28);
    }
    .p20-icon.danger {
      background: rgba(239, 68, 68, 0.15);
      color: #f87171;
      border: 1px solid rgba(248, 113, 113, 0.3);
    }
    .p20-icon.warn {
      background: rgba(245, 158, 11, 0.15);
      color: #fbbf24;
      border: 1px solid rgba(251, 191, 36, 0.3);
    }
    [data-theme="light"] .p20-icon.info { background: var(--accent-light); color: var(--accent); border-color: var(--accent-light); }
    [data-theme="light"] .p20-icon.danger { background: #fef2f2; color: #dc2626; border-color: #fecaca; }
    [data-theme="light"] .p20-icon.warn { background: #fffbeb; color: #d97706; border-color: #fde68a; }

    .p20-text {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 5px;
      padding-top: 1px;
    }
    .p20-title {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: var(--text);
      letter-spacing: -0.01em;
      line-height: 1.25;
    }
    .p20-msg {
      margin: 0;
      font-size: 12.8px;
      color: var(--muted);
      line-height: 1.5;
      word-break: break-word;
    }
    .p20-quote {
      display: inline-block;
      padding: 0 6px;
      margin: 0 1px;
      border-radius: 6px;
      background: var(--panel-2);
      border: 1px solid var(--border);
      color: var(--text);
      font-weight: 600;
      font-size: 12.2px;
      max-width: 100%;
      vertical-align: baseline;
    }
    [data-theme="light"] .p20-quote {
      background: #f1f5f9;
      border-color: rgba(15, 23, 42, 0.1);
    }

    .p20-input-wrap {
      display: none;
      flex-direction: column;
      gap: 6px;
    }
    .p20-input-wrap.show { display: flex; }
    .p20-input {
      width: 100%;
      height: 38px;
      padding: 0 12px;
      border-radius: 10px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg);
      color: var(--text);
      font-family: inherit;
      font-size: 13.2px;
      outline: none;
      box-sizing: border-box;
      transition: border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .p20-input:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.18);
    }

    .p20-foot {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 2px;
    }
    .p20-btn {
      height: 34px;
      padding: 0 15px;
      border-radius: 9px;
      font-family: inherit;
      font-size: 12.6px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: transform 0.14s var(--p20-spring), background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.16s ease;
    }
    .p20-btn:active { transform: scale(0.95); }
    .p20-btn.cancel {
      background: var(--panel-2);
      border: 1px solid var(--border);
      color: var(--text);
    }
    .p20-btn.cancel:hover {
      background: var(--panel-3, var(--panel-2));
      border-color: var(--border-strong);
    }
    [data-theme="light"] .p20-btn.cancel {
      background: #f8fafc;
      border-color: rgba(15, 23, 42, 0.12);
    }
    [data-theme="light"] .p20-btn.cancel:hover { background: #f1f5f9; }
    .p20-btn.warn-soft {
      background: rgba(245, 158, 11, 0.14);
      border: 1px solid rgba(251, 191, 36, 0.36);
      color: #fde68a;
    }
    .p20-btn.warn-soft:hover {
      background: rgba(244, 63, 94, 0.16);
      border-color: rgba(251, 113, 133, 0.45);
      color: #fecdd3;
    }
    [data-theme="light"] .p20-btn.warn-soft {
      background: #fffbeb;
      border-color: rgba(217, 119, 6, 0.35);
      color: #b45309;
    }
    [data-theme="light"] .p20-btn.warn-soft:hover {
      background: #fff1f2;
      border-color: rgba(225, 29, 72, 0.35);
      color: #be123c;
    }

    .p20-btn.confirm {
      background: linear-gradient(135deg, var(--accent), var(--accent));
      border: 1px solid rgba(var(--accent-rgb), 0.4);
      color: #ffffff;
      box-shadow: 0 4px 14px rgba(var(--accent-rgb), 0.3);
    }
    .p20-btn.confirm:hover {
      box-shadow: 0 6px 18px rgba(var(--accent-rgb), 0.42);
      transform: translateY(-1px);
    }
    .p20-btn.danger {
      background: linear-gradient(135deg, #ef4444, #dc2626);
      border: 1px solid rgba(239, 68, 68, 0.45);
      color: #ffffff;
      box-shadow: 0 4px 14px rgba(239, 68, 68, 0.32);
    }
    .p20-btn.danger:hover {
      box-shadow: 0 6px 18px rgba(239, 68, 68, 0.46);
      transform: translateY(-1px);
    }
  `;
  document.head.appendChild(style);

  const ICONS = {
    trash: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    warn: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    restore: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    edit: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    folder: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>',
    info: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
  };

  const backdrop = document.createElement('div');
  backdrop.id = 'lsDialogBackdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.innerHTML = `
    <div class="p20-card">
      <div class="p20-top">
        <div id="p20Icon" class="p20-icon info"></div>
        <div class="p20-text">
          <h4 id="p20Title" class="p20-title">Confirm</h4>
          <p id="p20Msg" class="p20-msg"></p>
        </div>
      </div>
      <div id="p20InputWrap" class="p20-input-wrap">
        <input id="p20Input" class="p20-input" autocomplete="off" />
      </div>
      <div class="p20-foot">
        <button id="p20CancelBtn" type="button" class="p20-btn cancel">Cancel</button>
        <button id="p20AltBtn" type="button" class="p20-btn warn-soft" style="display:none;">Continue Without Saving</button>
        <button id="p20OkBtn" type="button" class="p20-btn confirm">Confirm</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const iconEl = document.getElementById('p20Icon');
  const titleEl = document.getElementById('p20Title');
  const msgEl = document.getElementById('p20Msg');
  const inputWrap = document.getElementById('p20InputWrap');
  const inputEl = document.getElementById('p20Input');
  const cancelBtn = document.getElementById('p20CancelBtn');
  const altBtn = document.getElementById('p20AltBtn');
  const okBtn = document.getElementById('p20OkBtn');

  function formatRichMessage(raw) {
    // Highlight quoted names ("Posi", "Beamer 16:9...") as subtle inline pills
    return esc(raw)
      .replace(/"([^"]{1,90})"/g, '<span class="p20-quote">$1</span>')
      .replace(/\n/g, '<br>');
  }

  function inferMeta(kind, msg) {
    const m = String(msg || '');
    const low = m.toLowerCase();

    if (kind === 'choice') {
      return {
        title: /\bunsaved\b/.test(low) ? 'Unsaved Changes' : 'Choose an Option',
        okText: 'Save & Continue',
        tone: 'warn',
        icon: ICONS.warn
      };
    }

    if (kind === 'confirm') {
      const isDanger = /\b(?:delete|remove|revoke|discard|clear|wipe|reset|cannot be undone|permanently)\b/.test(low);
      const isRestore = /\b(?:restore|revert|rollback)\b/.test(low);

      let title = 'Confirm Action';
      let okText = 'Confirm';
      if (/\bdelete\b.*\bproject\b/.test(low)) { title = 'Delete Project?'; okText = 'Delete Project'; }
      else if (/\bdelete\b.*\btemplate\b/.test(low)) { title = 'Delete Template?'; okText = 'Delete Template'; }
      else if (/\bdelete\b.*\bfolder\b/.test(low)) { title = 'Delete Folder?'; okText = 'Delete Folder'; }
      else if (/\bdelete\b.*\bsnippet\b/.test(low)) { title = 'Delete Snippet?'; okText = 'Delete Snippet'; }
      else if (/\bdelete\b.*\bfile\b/.test(low)) { title = 'Delete File?'; okText = 'Delete File'; }
      else if (/\bdelete\b/.test(low)) { title = 'Confirm Deletion'; okText = 'Delete'; }
      else if (/\brevoke\b/.test(low)) { title = 'Revoke Share Link?'; okText = 'Revoke'; }
      else if (isRestore) { title = 'Restore Version?'; okText = 'Restore'; }
      else if (/\bremove\b/.test(low)) { title = 'Remove Item?'; okText = 'Remove'; }
      else if (/\bdiscard\b|\bunsaved\b/.test(low)) { title = 'Discard Changes?'; okText = 'Discard'; }

      return {
        title,
        okText,
        tone: isDanger ? 'danger' : (isRestore ? 'warn' : 'info'),
        icon: isDanger ? ICONS.trash : (isRestore ? ICONS.restore : ICONS.info)
      };
    }

    if (kind === 'prompt') {
      let title = 'Enter Value';
      let okText = 'Continue';
      let icon = ICONS.edit;
      if (/\brename\b|\bmove\b/.test(low)) { title = 'Rename / Move'; okText = 'Rename'; }
      else if (/\bfolder\b|\bsubfolder\b/.test(low)) { title = 'Create New Folder'; okText = 'Create Folder'; icon = ICONS.folder; }
      else if (/\bnew file\b|\bfile name\b/.test(low)) { title = 'Create New File'; okText = 'Create File'; }
      else if (/\bproject name\b|\bnew project\b/.test(low)) { title = 'New Project Name'; okText = 'Create Project'; }
      else if (/\bdisplay name\b/.test(low)) { title = 'Display Name'; okText = 'Save Name'; }
      else if (/\bduplicate\b|\bcopy\b/.test(low)) { title = 'Duplicate'; okText = 'Duplicate'; }
      else if (/\bsnapshot\b|\blabel\b/.test(low)) { title = 'Save Checkpoint'; okText = 'Save'; }
      return { title, okText, tone: 'info', icon };
    }

    // Alert
    const isErr = /\b(?:fail|error|invalid|denied|revoked|could not|unable|not found)\b/.test(low);
    const isWarn = /\b(?:please|select|first|enter|missing|highlight|open a)\b/.test(low);
    return {
      title: isErr ? 'Action Failed' : (isWarn ? 'Heads Up' : 'Notice'),
      okText: 'Got it',
      tone: isErr ? 'danger' : (isWarn ? 'warn' : 'info'),
      icon: isErr ? ICONS.warn : (isWarn ? ICONS.warn : ICONS.info)
    };
  }

  // Queue dialogs cleanly if multiple fire back-to-back
  let queue = Promise.resolve();
  let activeResolver = null;

  function showDialog(kind, message, defaultVal = '', opts = {}) {
    const task = () => new Promise((resolve) => {
      const inferred = inferMeta(kind, message);
      const title = opts.title || inferred.title;
      const okText = opts.okText || inferred.okText;
      const tone = opts.tone || inferred.tone;
      const icon = opts.icon || inferred.icon;

      iconEl.className = 'p20-icon ' + tone;
      iconEl.innerHTML = icon;
      titleEl.textContent = title;
      msgEl.innerHTML = formatRichMessage(message);

      okBtn.textContent = okText;
      okBtn.className = 'p20-btn ' + (tone === 'danger' && kind === 'confirm' ? 'danger' : 'confirm');
      cancelBtn.style.display = kind === 'alert' ? 'none' : 'inline-flex';
      cancelBtn.textContent = opts.cancelText || 'Cancel';
      altBtn.style.display = kind === 'choice' ? 'inline-flex' : 'none';
      altBtn.textContent = opts.altText || 'Continue Without Saving';

      if (kind === 'prompt') {
        inputWrap.classList.add('show');
        inputEl.value = defaultVal !== undefined && defaultVal !== null ? String(defaultVal) : '';
        inputEl.placeholder = opts.placeholder || '';
      } else {
        inputWrap.classList.remove('show');
      }

      backdrop.classList.remove('closing');
      backdrop.classList.add('mounted');
      requestAnimationFrame(() => backdrop.classList.add('open'));

      const finish = (result) => {
        if (!activeResolver) return;
        activeResolver = null;
        window.removeEventListener('keydown', onKey, true);
        backdrop.classList.add('closing');
        backdrop.classList.remove('open');
        setTimeout(() => {
          backdrop.classList.remove('mounted', 'closing');
          resolve(result);
        }, 145);
      };

      activeResolver = finish;

      const onConfirm = () => finish(kind === 'prompt' ? inputEl.value : (kind === 'choice' ? 'ok' : (kind === 'confirm' ? true : undefined)));
      const onAlt = () => finish('alt');
      const onCancel = () => finish(kind === 'prompt' ? null : (kind === 'choice' ? 'cancel' : (kind === 'confirm' ? false : undefined)));

      okBtn.onclick = onConfirm;
      altBtn.onclick = onAlt;
      cancelBtn.onclick = onCancel;
      backdrop.onclick = (e) => { if (e.target === backdrop) onCancel(); };

      const onKey = (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          onCancel();
        } else if (e.key === 'Enter') {
          if (kind === 'prompt' || (document.activeElement !== cancelBtn && document.activeElement !== altBtn)) {
            e.preventDefault();
            e.stopImmediatePropagation();
            onConfirm();
          }
        }
      };
      window.addEventListener('keydown', onKey, true);

      setTimeout(() => {
        if (kind === 'prompt') {
          inputEl.focus();
          const val = inputEl.value;
          const dot = val.lastIndexOf('.');
          const slash = val.lastIndexOf('/');
          // Smart selection: when renaming a file like chapters/ch1.tex, highlight just "ch1"
          if (dot > slash + 1 && dot > 0) inputEl.setSelectionRange(slash + 1, dot);
          else inputEl.select();
        } else {
          (tone === 'danger' && kind === 'confirm' ? cancelBtn : okBtn).focus();
        }
      }, 45);
    });

    const next = queue.then(task, task);
    queue = next.then(() => {}, () => {});
    return next;
  }

  window.lsConfirm = (msg, opts) => showDialog('confirm', msg, '', opts);
  window.lsChoice = (msg, opts) => showDialog('choice', msg, '', opts);
  window.lsPrompt = (msg, defVal = '', opts) => showDialog('prompt', msg, defVal, opts);
  window.lsAlert = (msg, opts) => showDialog('alert', msg, '', opts);

  window.lsConfirmHomeExit = async function (dirty = false) {
    if (dirty) {
      const choice = await showDialog(
        'choice',
        'Save your work before leaving, or discard unsaved edits.',
        '',
        {
          title: 'You have unsaved changes. Return to Home Dashboard?',
          tone: 'warn',
          okText: 'Save & Go Home',
          altText: 'Discard & Go Home',
          cancelText: 'Cancel'
        }
      );
      if (choice === 'ok') return 'save';
      if (choice === 'alt') return 'discard';
      return 'cancel';
    }
    const ok = await showDialog(
      'confirm',
      'Leave the editor and return to your project dashboard?',
      '',
      {
        title: 'Return to Home Dashboard?',
        tone: 'info',
        okText: 'Go to Home',
        cancelText: 'Stay in Editor'
      }
    );
    return ok ? 'go' : 'cancel';
  };

  // Also catch any remaining direct window.alert calls seamlessly
  window.alert = (msg) => { window.lsAlert(msg); };
})();
