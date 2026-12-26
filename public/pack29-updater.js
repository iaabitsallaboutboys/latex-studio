(() => {
  if (window.__pack29Installed) return;
  window.__pack29Installed = true;

  const FEED_KEY = 'ls_update_feed_v1';
  const esc = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const style = document.createElement('style');
  style.id = 'pack29Styles';
  style.textContent = `
    #p29Modal {
      position: fixed;
      inset: 0;
      z-index: 250;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(8, 11, 18, 0.66);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
    }
    [data-theme="light"] #p29Modal { background: rgba(15, 23, 42, 0.36); }
    #p29Modal.open { display: flex; }
    .p29-card {
      width: 440px;
      max-width: 100%;
      border-radius: 17px;
      background: rgba(18, 22, 34, 0.97);
      border: 1px solid rgba(255, 255, 255, 0.13);
      box-shadow: 0 28px 66px rgba(0, 0, 0, 0.62);
      color: var(--text);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      animation: lsMenuUnfurl 0.18s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    [data-theme="light"] .p29-card {
      background: rgba(255, 255, 255, 0.99);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 22px 54px rgba(15, 23, 42, 0.18);
    }
    .p29-head {
      padding: 14px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .p29-head h3 { margin: 0; font-size: 15px; display: flex; align-items: center; gap: 8px; }
    .p29-body {
      padding: 15px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 12.6px;
    }
    .p29-ver-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .p29-pill {
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--accent-soft, rgba(99, 102, 241, 0.16));
      color: var(--accent-hover, #818cf8);
      font-family: ui-monospace, monospace;
      font-size: 11.4px;
      font-weight: 600;
    }
    .p29-box {
      border: 1px solid var(--border);
      border-radius: 11px;
      background: var(--bg);
      padding: 11px 13px;
      line-height: 1.5;
      color: var(--muted);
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

        <button id="p29AdvToggle" type="button" class="p29-adv-toggle">&#9656; Advanced update options</button>
        <div id="p29AdvPanel" style="display:none;flex-direction:column;gap:8px;padding-top:2px;">
          <input id="p29FeedIn" style="width:100%;height:30px;font-size:11.5px;" placeholder="Default official update server" />
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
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
  let studioAppMode = 'termux';

  advToggle.onclick = () => {
    const open = advPanel.style.display === 'none';
    advPanel.style.display = open ? 'flex' : 'none';
    advToggle.innerHTML = open ? '&#9662; Hide advanced options' : '&#9656; Advanced update options';
  };

  async function loadCurrentVersion() {
    try {
      const r = await fetch('/api/studio/version');
      const d = await r.json();
      if (!d.ok) return;
      studioAppMode = d.appMode || 'termux';
      curVerEl.textContent = 'Version ' + (d.versionName || '1.0');
      const savedFeed = localStorage.getItem(FEED_KEY);
      if (savedFeed && !feedIn.value.trim()) feedIn.value = savedFeed;

      // Hide developer-only GitHub Sync buttons inside the Standalone APK
      if (studioAppMode === 'android') {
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
    resultBox.textContent = 'Running LaTeX engine self-test (checking Tectonic & offline cache)...';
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
          Offline cache: <b>${d.cachedFiles}</b> files · Format ready: <b>${d.hasFormats ? 'Yes' : 'First compile'}</b><br>
          SSL Certs: <b>${d.sslCertExists ? 'OK' : 'System'}</b>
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

  // Live Compile Progress Poller (replaces silent spinning during first-time package fetches)
  let progTimer = null;
  function startCompileProgressWatcher() {
    const compileBtn = document.getElementById('compileBtn');
    if (!compileBtn) return;
    const obs = new MutationObserver(() => {
      if (compileBtn.disabled) {
        if (progTimer) return;
        let ticks = 0;
        progTimer = setInterval(async () => {
          ticks++;
          if (!compileBtn.disabled) {
            clearInterval(progTimer);
            progTimer = null;
            return;
          }
          if (ticks < 2 || typeof currentProject === 'undefined' || !currentProject) return;
          try {
            const r = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/compile-progress`);
            const d = await r.json();
            if (d.active && d.progress && d.progress.phase && typeof setStatus === 'function') {
              setStatus(d.progress.phase, 'busy');
            }
          } catch {}
        }, 900);
      } else if (progTimer) {
        clearInterval(progTimer);
        progTimer = null;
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
        <div class="gset-label"><b>Software Updates &amp; Diagnostics</b><span>Check for new LaTeX Studio versions or test the offline engine</span></div>
        <button id="gsetUpdaterBtn" type="button" class="ghost-btn" style="height:30px;font-size:11.8px;">Software Update</button>
      `;
      wfPane.appendChild(row);
      document.getElementById('gsetUpdaterBtn').onclick = () => {
        document.getElementById('genSettingsModal')?.classList.remove('open');
        openUpdaterModal();
      };
    }
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(() => setTimeout(mountEntryPoints, 140), 98);
  } else {
    setTimeout(mountEntryPoints, 480);
  }
})();
