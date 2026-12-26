(() => {
  if (window.__pack29Installed) return;
  window.__pack29Installed = true;

  const FEED_KEY = 'ls_update_feed_v1';
  const SETUP_SKIP_KEY = 'ls_engine_setup_skipped_v1';
  const esc = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const style = document.createElement('style');
  style.id = 'pack29Styles';
  style.textContent = `
    #p29Modal, #p29SetupModal {
      position: fixed;
      inset: 0;
      z-index: 255;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(8, 11, 18, 0.72);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
    }
    [data-theme="light"] #p29Modal,
    [data-theme="light"] #p29SetupModal { background: rgba(15, 23, 42, 0.42); }
    #p29Modal.open, #p29SetupModal.open { display: flex; }

    .p29-card {
      width: 470px;
      max-width: 100%;
      max-height: 92vh;
      border-radius: 18px;
      background: rgba(16, 20, 32, 0.98);
      border: 1px solid rgba(255, 255, 255, 0.13);
      box-shadow: 0 28px 70px rgba(0, 0, 0, 0.65);
      color: var(--text);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      animation: lsMenuUnfurl 0.18s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    [data-theme="light"] .p29-card {
      background: rgba(255, 255, 255, 0.99);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 22px 54px rgba(15, 23, 42, 0.2);
    }
    .p29-head {
      padding: 15px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .p29-head h3 { margin: 0; font-size: 15.2px; display: flex; align-items: center; gap: 8px; }
    .p29-body {
      padding: 15px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 12.5px;
      overflow-y: auto;
    }
    .p29-ver-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .p29-pill {
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--accent-soft, rgba(99, 102, 241, 0.16));
      color: var(--accent-hover, #818cf8);
      font-family: ui-monospace, monospace;
      font-size: 11.2px;
      font-weight: 600;
    }
    .p29-pill.ok { background: rgba(16, 185, 129, 0.16); color: #34d399; }
    [data-theme="light"] .p29-pill.ok { color: #047857; }
    .p29-pill.warn { background: rgba(245, 158, 11, 0.16); color: #fbbf24; }
    [data-theme="light"] .p29-pill.warn { color: #b45309; }

    .p29-box {
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--bg);
      padding: 11px 13px;
      line-height: 1.5;
      color: var(--muted);
    }
    .p29-kit-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .p29-kit-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 11px;
      border-radius: 11px;
      border: 1px solid var(--border);
      background: var(--bg);
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }
    .p29-kit-row.active {
      border-color: var(--accent, #6366f1);
      background: var(--accent-soft, rgba(99, 102, 241, 0.1));
    }
    .p29-kit-row.ready {
      border-color: rgba(16, 185, 129, 0.34);
    }
    .p29-kit-info {
      flex: 1;
      min-width: 0;
    }
    .p29-kit-info b { display: block; font-size: 12.6px; color: var(--text); }
    .p29-kit-info span { display: block; font-size: 11px; color: var(--muted); margin-top: 2px; }
    .p29-prog-track {
      width: 100%;
      height: 7px;
      border-radius: 999px;
      background: var(--panel-2);
      overflow: hidden;
    }
    .p29-prog-fill {
      height: 100%;
      width: 0%;
      border-radius: 999px;
      background: linear-gradient(90deg, #6366f1, #8b5cf6, #10b981);
      transition: width 0.3s ease;
    }
    .p29-adv-toggle {
      background: none !important;
      border: none !important;
      padding: 0 !important;
      color: var(--muted);
      font-size: 11.2px;
      cursor: pointer;
      text-align: left;
      width: fit-content;
    }
    .p29-adv-toggle:hover { color: var(--text); }
    .p29-foot {
      padding: 12px 18px;
      border-top: 1px solid var(--border);
      background: var(--panel);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. FIRST-TIME ENGINE READINESS & PACKAGE SETUP PANEL
  // =========================================================================
  const setupModal = document.createElement('div');
  setupModal.id = 'p29SetupModal';
  setupModal.innerHTML = `
    <div class="p29-card">
      <div class="p29-head">
        <h3>
          <svg class="ic" viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
          Prepare LaTeX Engine
        </h3>
        <button id="p29SetupCloseBtn" type="button" class="ghost-btn" style="height:28px;padding:0 9px;">&#10005;</button>
      </div>
      <div class="p29-body">
        <div class="p29-ver-line">
          <span id="p29StorageSummary" style="font-size:11.8px;color:var(--muted);">Scanning local TeX storage...</span>
          <span id="p29StorageBadge" class="p29-pill warn">Checking</span>
        </div>

        <div style="font-size:12px;color:var(--muted);line-height:1.45;">
          One-time setup downloads &amp; prepares your offline LaTeX packages now so compiling articles, Beamer slides, math proofs, and books takes only seconds afterwards.
        </div>

        <div id="p29KitList" class="p29-kit-list"></div>

        <div id="p29SetupProgWrap" style="display:none;flex-direction:column;gap:6px;">
          <div class="p29-ver-line" style="font-size:11.5px;">
            <span id="p29SetupPhase" style="color:var(--text);font-weight:500;">Preparing...</span>
            <b id="p29SetupPct" style="font-family:ui-monospace,monospace;">0%</b>
          </div>
          <div class="p29-prog-track"><div id="p29SetupFill" class="p29-prog-fill"></div></div>
        </div>

        <div id="p29SetupErr" style="display:none;color:var(--danger);font-size:11.6px;"></div>
      </div>
      <div class="p29-foot">
        <button id="p29SetupSkipBtn" type="button" class="ghost-btn" style="height:32px;">Later</button>
        <div style="display:flex;gap:8px;">
          <button id="p29SetupCancelBtn" type="button" class="ghost-btn" style="height:32px;display:none;">Cancel</button>
          <button id="p29SetupStartBtn" type="button" class="primary" style="height:32px;padding:0 16px;">Prepare Offline Engine</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(setupModal);

  const storageSummaryEl = document.getElementById('p29StorageSummary');
  const storageBadgeEl = document.getElementById('p29StorageBadge');
  const kitListEl = document.getElementById('p29KitList');
  const progWrapEl = document.getElementById('p29SetupProgWrap');
  const setupPhaseEl = document.getElementById('p29SetupPhase');
  const setupPctEl = document.getElementById('p29SetupPct');
  const setupFillEl = document.getElementById('p29SetupFill');
  const setupErrEl = document.getElementById('p29SetupErr');
  const setupStartBtn = document.getElementById('p29SetupStartBtn');
  const setupCancelBtn = document.getElementById('p29SetupCancelBtn');
  const setupSkipBtn = document.getElementById('p29SetupSkipBtn');

  let setupPollTimer = null;
  let lastSetupData = null;

  function renderSetupStatus(d) {
    lastSetupData = d;
    const allReady = (d.kits || []).every(k => k.ready);
    const fmtLabel = d.hasFormat ? 'Format Ready' : 'Format Pending';
    storageSummaryEl.textContent = `Local Cache: ${d.cachedFiles} files (${d.cacheSizeMb} MB) · ${fmtLabel}`;
    storageBadgeEl.textContent = allReady ? 'All Ready' : (d.needsSetup ? 'Setup Needed' : 'Core Ready');
    storageBadgeEl.className = 'p29-pill ' + (allReady ? 'ok' : (d.needsSetup ? 'warn' : 'ok'));

    const running = Boolean(d.setup?.running);
    const curId = d.setup?.currentKitId;

    // Preserve user checkbox selections if already rendered
    const prevChecked = new Map();
    kitListEl.querySelectorAll('input[type="checkbox"]').forEach(cb => prevChecked.set(cb.value, cb.checked));

    kitListEl.innerHTML = '';
    for (const k of (d.kits || [])) {
      const isCur = running && curId === k.id;
      const checked = prevChecked.has(k.id) ? prevChecked.get(k.id) : !k.ready;
      const badgeHtml = isCur
        ? '<span class="p29-pill">Preparing...</span>'
        : (k.ready
            ? '<span class="p29-pill ok">&#10003; Ready</span>'
            : '<span class="p29-pill warn">Pending</span>');

      const row = document.createElement('label');
      row.className = 'p29-kit-row' + (isCur ? ' active' : '') + (k.ready ? ' ready' : '');
      row.innerHTML = `
        <input type="checkbox" value="${esc(k.id)}" ${checked ? 'checked' : ''} ${(running || (k.required && !k.ready)) ? 'disabled' : ''} />
        <div class="p29-kit-info">
          <b>${esc(k.name)}</b>
          <span>${esc(k.desc)}</span>
        </div>
        ${badgeHtml}
      `;
      if (k.required && !k.ready) {
        row.querySelector('input').checked = true;
      }
      kitListEl.appendChild(row);
    }

    if (running || (d.setup?.percent > 0 && d.setup?.phase)) {
      progWrapEl.style.display = 'flex';
      setupPhaseEl.textContent = d.setup.phase || 'Preparing...';
      const pct = Math.max(0, Math.min(100, Number(d.setup.percent || 0)));
      setupPctEl.textContent = pct + '%';
      setupFillEl.style.width = pct + '%';
    } else {
      progWrapEl.style.display = 'none';
    }

    if (d.setup?.error) {
      setupErrEl.style.display = 'block';
      setupErrEl.textContent = d.setup.error;
    } else {
      setupErrEl.style.display = 'none';
    }

    setupStartBtn.disabled = running;
    setupCancelBtn.style.display = running ? 'inline-flex' : 'none';
    setupSkipBtn.textContent = allReady ? 'Done' : 'Later';
    setupStartBtn.textContent = running
      ? 'Preparing...'
      : (allReady ? 'Re-Verify All Kits' : 'Download & Prepare Selected');
  }

  async function pollSetupStatus(openIfNeeded = false) {
    try {
      const r = await fetch('/api/studio/setup-status');
      const d = await r.json();
      if (!r.ok || !d.ok) return null;
      renderSetupStatus(d);

      if (openIfNeeded && d.needsSetup && !sessionStorage.getItem(SETUP_SKIP_KEY)) {
        setupModal.classList.add('open');
      }

      if (d.setup?.running) {
        if (!setupPollTimer) {
          setupPollTimer = setInterval(() => pollSetupStatus(false), 600);
        }
      } else if (setupPollTimer) {
        clearInterval(setupPollTimer);
        setupPollTimer = null;
      }
      return d;
    } catch {
      return null;
    }
  }

  function openEngineSetup() {
    setupModal.classList.add('open');
    pollSetupStatus(false);
  }
  window.openEngineSetup = openEngineSetup;

  setupStartBtn.onclick = async () => {
    let kits = [...kitListEl.querySelectorAll('input[type="checkbox"]:checked')].map(cb => cb.value);
    if (!kits.length && lastSetupData) {
      kits = (lastSetupData.kits || []).map(k => k.id);
    }
    setupStartBtn.disabled = true;
    setupErrEl.style.display = 'none';
    progWrapEl.style.display = 'flex';
    setupPhaseEl.textContent = 'Starting engine preparation...';
    setupPctEl.textContent = '2%';
    setupFillEl.style.width = '2%';

    try {
      const r = await fetch('/api/studio/setup-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kits })
      });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Could not start setup');
      pollSetupStatus(false);
    } catch (err) {
      setupStartBtn.disabled = false;
      setupErrEl.style.display = 'block';
      setupErrEl.textContent = err.message;
    }
  };

  setupCancelBtn.onclick = async () => {
    try { await fetch('/api/studio/setup-cancel', { method: 'POST' }); } catch {}
    pollSetupStatus(false);
  };

  const closeSetupModal = () => {
    sessionStorage.setItem(SETUP_SKIP_KEY, '1');
    setupModal.classList.remove('open');
  };
  document.getElementById('p29SetupCloseBtn').onclick = closeSetupModal;
  setupSkipBtn.onclick = closeSetupModal;

  // =========================================================================
  // 2. SOFTWARE UPDATE MODAL (Clean Consumer UI)
  // =========================================================================
  const modal = document.createElement('div');
  modal.id = 'p29Modal';
  modal.innerHTML = `
    <div class="p29-card">
      <div class="p29-head">
        <h3>
          <svg class="ic" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Software Update
        </h3>
        <button id="p29CloseBtn" type="button" class="ghost-btn" style="height:28px;padding:0 9px;">&#10005;</button>
      </div>
      <div class="p29-body">
        <div class="p29-ver-line">
          <span style="font-weight:600;color:var(--text);">LaTeX Studio</span>
          <span id="p29CurVer" class="p29-pill">Version 1.0</span>
        </div>

        <div id="p29ResultBox" class="p29-box">
          Keep LaTeX Studio up to date with the latest features and speed improvements. All your projects and settings stay safe when updating.
        </div>

        <button id="p29AdvToggle" type="button" class="p29-adv-toggle">&#9656; Engine setup &amp; advanced options</button>
        <div id="p29AdvPanel" style="display:none;flex-direction:column;gap:8px;padding-top:2px;">
          <input id="p29FeedIn" style="width:100%;height:30px;font-size:11.5px;" placeholder="Default official update server" />
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="p29OpenSetupBtn" type="button" class="ghost-btn" style="height:29px;font-size:11.5px;">Prepare Offline Packages</button>
            <button id="p29LocalZipBtn" type="button" class="ghost-btn" style="height:29px;font-size:11.5px;">Install Local Update (.zip)</button>
            <button id="p29DiagBtn" type="button" class="ghost-btn" style="height:29px;font-size:11.5px;">Engine Health Check</button>
          </div>
        </div>

        <input id="p29ZipFile" type="file" accept=".zip" hidden />
      </div>
      <div class="p29-foot">
        <button id="p29ApkBtn" type="button" class="ghost-btn" style="height:32px;display:none;">Download Full APK</button>
        <div style="flex:1;"></div>
        <button id="p29InstallBtn" type="button" class="primary" style="height:32px;padding:0 15px;display:none;">Install Update</button>
        <button id="p29CheckBtn" type="button" class="primary" style="height:32px;padding:0 15px;">Check for Updates</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const curVerEl = document.getElementById('p29CurVer');
  const resultBox = document.getElementById('p29ResultBox');
  const advToggle = document.getElementById('p29AdvToggle');
  const advPanel = document.getElementById('p29AdvPanel');
  const feedIn = document.getElementById('p29FeedIn');
  const zipFileIn = document.getElementById('p29ZipFile');
  const checkBtn = document.getElementById('p29CheckBtn');
  const installBtn = document.getElementById('p29InstallBtn');
  const apkBtn = document.getElementById('p29ApkBtn');
  const localZipBtn = document.getElementById('p29LocalZipBtn');
  const diagBtn = document.getElementById('p29DiagBtn');

  let latestRemote = null;

  advToggle.onclick = () => {
    const open = advPanel.style.display === 'none';
    advPanel.style.display = open ? 'flex' : 'none';
    advToggle.innerHTML = open ? '&#9662; Hide advanced options' : '&#9656; Engine setup &amp; advanced options';
  };
  document.getElementById('p29OpenSetupBtn').onclick = () => {
    modal.classList.remove('open');
    openEngineSetup();
  };

  async function loadCurrentVersion() {
    try {
      const r = await fetch('/api/studio/version');
      const d = await r.json();
      if (!d.ok) return;
      curVerEl.textContent = 'Version ' + (d.versionName || '1.0');
      const savedFeed = localStorage.getItem(FEED_KEY);
      if (savedFeed && !feedIn.value.trim()) feedIn.value = savedFeed;

      // Hide developer-only GitHub Sync inside Standalone APK
      if ((d.appMode || 'termux') === 'android') {
        const hb = document.getElementById('homeGitSyncBtn');
        if (hb) hb.style.display = 'none';
        const gb = document.getElementById('gsetGitSyncBtn');
        if (gb && gb.parentElement) gb.parentElement.style.display = 'none';
      }
    } catch {}
  }

  function finishRestartFlow(msg) {
    resultBox.innerHTML = `<b style="color:var(--success);">&#10003; ${esc(msg)}</b><br>Your projects and settings remain untouched.`;
    if (window.AndroidBridge && typeof window.AndroidBridge.restartEngine === 'function') {
      setTimeout(() => window.AndroidBridge.restartEngine(), 900);
    } else {
      resultBox.innerHTML += '<br><span style="color:var(--warn);">Restart the app to load the new version.</span>';
    }
  }

  async function checkOnlineUpdate() {
    const feed = feedIn.value.trim();
    if (feed) localStorage.setItem(FEED_KEY, feed);
    else localStorage.removeItem(FEED_KEY);
    checkBtn.disabled = true;
    installBtn.style.display = 'none';
    apkBtn.style.display = 'none';
    latestRemote = null;
    resultBox.textContent = 'Checking for updates...';

    try {
      const r = await fetch('/api/studio/check-update' + (feed ? ('?feed=' + encodeURIComponent(feed)) : ''));
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Could not reach the update server.');
      if (!d.reachable) {
        resultBox.innerHTML = `<span style="color:var(--warn);">${esc(d.message)}</span>`;
        return;
      }
      latestRemote = d.remote;
      if (d.hasUpdate) {
        resultBox.innerHTML = `
          <b style="color:var(--success);">Update Available: Version ${esc(d.remote.versionName || '')}</b>
          <div style="margin-top:4px;">${esc(d.remote.notes || 'Performance improvements and bug fixes.')}</div>
        `;
        if (d.remote.bundleUrl) installBtn.style.display = 'inline-flex';
        if (d.remote.apkUrl) apkBtn.style.display = 'inline-flex';
      } else {
        resultBox.innerHTML = `<b style="color:var(--success);">&#10003; You're on the latest version!</b> (Version ${esc(d.current.versionName)})`;
      }
    } catch (err) {
      resultBox.innerHTML = `<span style="color:var(--danger);">Could not check for updates: ${esc(err.message)}</span>`;
    } finally {
      checkBtn.disabled = false;
    }
  }

  async function installOnlineUpdate() {
    if (!latestRemote || !latestRemote.bundleUrl) return;
    installBtn.disabled = true;
    checkBtn.disabled = true;
    resultBox.textContent = 'Downloading & installing update...';
    try {
      const r = await fetch('/api/studio/apply-update-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bundleUrl: latestRemote.bundleUrl })
      });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Update failed');
      finishRestartFlow(`Updated to Version ${d.meta?.versionName || ''}! Restarting...`);
    } catch (err) {
      resultBox.innerHTML = `<span style="color:var(--danger);">${esc(err.message)}</span>`;
    } finally {
      installBtn.disabled = false;
      checkBtn.disabled = false;
    }
  }

  async function runEngineDiag() {
    diagBtn.disabled = true;
    resultBox.textContent = 'Running LaTeX engine self-test...';
    try {
      const r = await fetch('/api/studio/diag?test=1');
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Diagnostic failed');
      const tc = d.testCompile;
      const okLine = tc && tc.ok
        ? `<b style="color:var(--success);">&#10003; Engine healthy!</b> Test PDF compiled in <b>${(tc.ms / 1000).toFixed(2)}s</b>.`
        : `<b style="color:var(--danger);">Test compile failed:</b> ${esc(tc ? (tc.stderr || tc.error || 'Unknown error') : 'Not run')}`;
      resultBox.innerHTML = `
        ${okLine}
        <div style="margin-top:6px;font-family:ui-monospace,monospace;font-size:11px;">
          Engine: ${esc(d.tectonicVersion || 'unknown')}<br>
          Offline cache: <b>${d.cachedFiles}</b> files (${d.cacheSizeMb} MB) · Format: <b>${d.hasFormats ? 'Ready' : 'Pending'}</b>
        </div>
      `;
    } catch (err) {
      resultBox.innerHTML = `<span style="color:var(--danger);">${esc(err.message)}</span>`;
    } finally {
      diagBtn.disabled = false;
    }
  }

  zipFileIn.addEventListener('change', async () => {
    const file = zipFileIn.files?.[0];
    zipFileIn.value = '';
    if (!file) return;
    localZipBtn.disabled = true;
    resultBox.textContent = `Applying ${file.name}...`;
    try {
      const fd = new FormData();
      fd.append('bundle', file);
      const r = await fetch('/api/studio/apply-update-zip', { method: 'POST', body: fd });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Update failed');
      finishRestartFlow(`Update applied (${d.updatedCount} files)! Restarting...`);
    } catch (err) {
      resultBox.innerHTML = `<span style="color:var(--danger);">${esc(err.message)}</span>`;
    } finally {
      localZipBtn.disabled = false;
    }
  });

  function openUpdaterModal() {
    modal.classList.add('open');
    loadCurrentVersion();
  }
  window.openStudioUpdater = openUpdaterModal;

  document.getElementById('p29CloseBtn').onclick = () => modal.classList.remove('open');
  modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('open'); };
  checkBtn.onclick = checkOnlineUpdate;
  installBtn.onclick = installOnlineUpdate;
  localZipBtn.onclick = () => zipFileIn.click();
  diagBtn.onclick = runEngineDiag;
  apkBtn.onclick = () => { if (latestRemote?.apkUrl) window.open(latestRemote.apkUrl, '_blank'); };

  // Non-flickering Live Compile Phase updater (feeds pack1-sync.js's single timer)
  let progTimer = null;
  function startCompileProgressWatcher() {
    const compileBtn = document.getElementById('compileBtn');
    if (!compileBtn) return;
    const obs = new MutationObserver(() => {
      if (compileBtn.disabled) {
        window.__lsCompilePhase = '';
        if (progTimer) return;
        let ticks = 0;
        progTimer = setInterval(async () => {
          ticks++;
          if (!compileBtn.disabled) {
            clearInterval(progTimer);
            progTimer = null;
            window.__lsCompilePhase = '';
            return;
          }
          if (ticks < 2 || typeof currentProject === 'undefined' || !currentProject) return;
          try {
            const r = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/compile-progress`);
            const d = await r.json();
            if (d.active && d.progress && d.progress.phase) {
              window.__lsCompilePhase = d.progress.phase.replace(/\.\.\.$/, '');
            }
          } catch {}
        }, 900);
      } else {
        if (progTimer) {
          clearInterval(progTimer);
          progTimer = null;
        }
        window.__lsCompilePhase = '';
      }
    });
    obs.observe(compileBtn, { attributes: true, attributeFilter: ['disabled'] });
  }

  function mountEntryPoints() {
    loadCurrentVersion();
    startCompileProgressWatcher();

    const homeAnchor = document.getElementById('homeGitSyncBtn') || document.getElementById('homeThemeBtn');
    if (homeAnchor && homeAnchor.parentNode && !document.getElementById('homeUpdaterBtn')) {
      const btn = document.createElement('button');
      btn.id = 'homeUpdaterBtn';
      btn.className = 'icon-btn';
      btn.title = 'Software Updates';
      btn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
      btn.onclick = openUpdaterModal;
      homeAnchor.parentNode.insertBefore(btn, homeAnchor);
    }

    const wfPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="workflow"]');
    if (wfPane && !document.getElementById('gsetUpdaterBtn')) {
      const row = document.createElement('div');
      row.style.cssText = 'border-top:1px solid var(--border);margin-top:8px;padding-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
      row.innerHTML = `
        <div class="gset-label"><b>Offline Engine &amp; Software Updates</b><span>Scan storage, prepare LaTeX kits, or check for app updates</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button id="gsetSetupBtn" type="button" class="ghost-btn" style="height:30px;font-size:11.8px;">Prepare Engine</button>
          <button id="gsetUpdaterBtn" type="button" class="ghost-btn" style="height:30px;font-size:11.8px;">Software Update</button>
        </div>
      `;
      wfPane.appendChild(row);
      document.getElementById('gsetSetupBtn').onclick = () => {
        document.getElementById('genSettingsModal')?.classList.remove('open');
        openEngineSetup();
      };
      document.getElementById('gsetUpdaterBtn').onclick = () => {
        document.getElementById('genSettingsModal')?.classList.remove('open');
        openUpdaterModal();
      };
    }

    // Automatically scan local TeX storage shortly after launch; open Setup Panel if needed
    setTimeout(() => pollSetupStatus(true), 650);
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(() => setTimeout(mountEntryPoints, 140), 98);
  } else {
    setTimeout(mountEntryPoints, 480);
  }
})();
