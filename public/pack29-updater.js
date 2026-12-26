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
      width: 480px;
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
      padding: 14px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 12.4px;
    }
    .p29-meta-row {
      display: flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
    }
    .p29-pill {
      padding: 3px 9px;
      border-radius: 999px;
      background: var(--accent-soft, rgba(99, 102, 241, 0.16));
      color: var(--accent-hover, #818cf8);
      font-family: ui-monospace, monospace;
      font-size: 11px;
      font-weight: 600;
    }
    .p29-box {
      border: 1px solid var(--border);
      border-radius: 11px;
      background: var(--bg);
      padding: 10px 12px;
      line-height: 1.48;
      color: var(--muted);
    }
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
          LaTeX Studio Updates
        </h3>
        <button id="p29CloseBtn" type="button" class="ghost-btn" style="height:28px;padding:0 9px;">&#10005;</button>
      </div>
      <div class="p29-body">
        <div class="p29-meta-row">
          <span id="p29CurVer" class="p29-pill">v1.0.0</span>
          <span id="p29CurBuild" class="p29-pill">build –</span>
          <span id="p29CurMode" class="p29-pill">Local</span>
        </div>

        <div id="p29ResultBox" class="p29-box">
          Tap <b>Check Online</b> to look for new features, or pick an <code>app_bundle.zip</code> to update offline.
        </div>

        <div>
          <label for="p29FeedIn" style="display:block;font-size:11px;font-weight:600;color:var(--muted);margin-bottom:4px;">Update Feed (GitHub user/repo or update.json URL)</label>
          <input id="p29FeedIn" style="width:100%;height:31px;font-size:11.8px;" placeholder="iaabitsallaboutboys/latex-studio" />
        </div>

        <input id="p29ZipFile" type="file" accept=".zip" hidden />
      </div>
      <div class="p29-foot">
        <button id="p29LocalZipBtn" type="button" class="ghost-btn" style="height:32px;">Install from .zip</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button id="p29ApkBtn" type="button" class="ghost-btn" style="height:32px;display:none;">Download APK</button>
          <button id="p29InstallBtn" type="button" class="primary" style="height:32px;padding:0 14px;display:none;">Install Tiny Update</button>
          <button id="p29CheckBtn" type="button" class="primary" style="height:32px;padding:0 14px;">Check Online</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const curVerEl = document.getElementById('p29CurVer');
  const curBuildEl = document.getElementById('p29CurBuild');
  const curModeEl = document.getElementById('p29CurMode');
  const resultBox = document.getElementById('p29ResultBox');
  const feedIn = document.getElementById('p29FeedIn');
  const zipFileIn = document.getElementById('p29ZipFile');
  const checkBtn = document.getElementById('p29CheckBtn');
  const installBtn = document.getElementById('p29InstallBtn');
  const apkBtn = document.getElementById('p29ApkBtn');
  const localZipBtn = document.getElementById('p29LocalZipBtn');

  let latestRemote = null;

  async function loadCurrentVersion() {
    try {
      const r = await fetch('/api/studio/version');
      const d = await r.json();
      if (!d.ok) return;
      curVerEl.textContent = 'v' + (d.versionName || '1.0.0');
      curBuildEl.textContent = 'build ' + (d.bundleId || 'local');
      curModeEl.textContent = d.appMode === 'android' ? 'Standalone APK' : 'Termux Dev';
      if (!feedIn.value.trim()) {
        feedIn.value = localStorage.getItem(FEED_KEY) || d.defaultRepo || 'iaabitsallaboutboys/latex-studio';
      }
    } catch {}
  }

  function finishRestartFlow(msg) {
    resultBox.innerHTML = `<b style="color:var(--success);">&#10003; ${esc(msg)}</b><br>Your projects, settings, and snippets are untouched.`;
    if (window.AndroidBridge && typeof window.AndroidBridge.restartEngine === 'function') {
      setTimeout(() => window.AndroidBridge.restartEngine(), 900);
    } else {
      resultBox.innerHTML += '<br><span style="color:var(--warn);">Restart Termux server (or refresh page) to load the updated files.</span>';
    }
  }

  async function checkOnlineUpdate() {
    const feed = feedIn.value.trim();
    if (feed) localStorage.setItem(FEED_KEY, feed);
    checkBtn.disabled = true;
    installBtn.style.display = 'none';
    apkBtn.style.display = 'none';
    latestRemote = null;
    resultBox.textContent = 'Checking GitHub Releases for updates...';

    try {
      const r = await fetch('/api/studio/check-update?feed=' + encodeURIComponent(feed));
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Could not reach update feed');
      if (!d.reachable) {
        resultBox.innerHTML = `<span style="color:var(--warn);">${esc(d.message)}</span>`;
        return;
      }
      latestRemote = d.remote;
      if (d.hasUpdate) {
        resultBox.innerHTML = `
          <b style="color:var(--success);">New Update Available: v${esc(d.remote.versionName || '')}</b>
          <div style="margin-top:4px;">${esc(d.remote.notes || 'Bug fixes & improvements.')}</div>
          <div style="margin-top:4px;font-size:11px;opacity:0.85;">Build: ${esc(d.remote.bundleId || '')}</div>
        `;
        if (d.remote.bundleUrl) installBtn.style.display = 'inline-flex';
        if (d.remote.apkUrl) apkBtn.style.display = 'inline-flex';
      } else {
        resultBox.innerHTML = `<b style="color:var(--success);">&#10003; You're up to date!</b> (v${esc(d.current.versionName)} · ${esc(d.current.bundleId)})`;
        if (d.remote.apkUrl) apkBtn.style.display = 'inline-flex';
      }
    } catch (err) {
      resultBox.innerHTML = `<span style="color:var(--danger);">${esc(err.message)}</span>`;
    } finally {
      checkBtn.disabled = false;
    }
  }

  async function installOnlineUpdate() {
    if (!latestRemote || !latestRemote.bundleUrl) return;
    installBtn.disabled = true;
    checkBtn.disabled = true;
    resultBox.textContent = 'Downloading & applying tiny code update...';
    try {
      const r = await fetch('/api/studio/apply-update-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bundleUrl: latestRemote.bundleUrl })
      });
      const d = await r.json();
      if (!r.ok || !d.ok) throw new Error(d.error || 'Update failed');
      finishRestartFlow(`Updated to v${d.meta?.versionName || ''} (${d.updatedCount} files)! Restarting...`);
    } catch (err) {
      resultBox.innerHTML = `<span style="color:var(--danger);">${esc(err.message)}</span>`;
    } finally {
      installBtn.disabled = false;
      checkBtn.disabled = false;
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
      finishRestartFlow(`Applied ${file.name} (${d.updatedCount} files)! Restarting...`);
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
  apkBtn.onclick = () => {
    if (latestRemote?.apkUrl) window.open(latestRemote.apkUrl, '_blank');
  };

  function mountEntryPoints() {
    const homeAnchor = document.getElementById('homeGitSyncBtn') || document.getElementById('homeThemeBtn');
    if (homeAnchor && homeAnchor.parentNode && !document.getElementById('homeUpdaterBtn')) {
      const btn = document.createElement('button');
      btn.id = 'homeUpdaterBtn';
      btn.className = 'icon-btn';
      btn.title = 'Check for LaTeX Studio Updates';
      btn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
      btn.onclick = openUpdaterModal;
      homeAnchor.parentNode.insertBefore(btn, homeAnchor);
    }

    const wfPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="workflow"]');
    if (wfPane && !document.getElementById('gsetUpdaterBtn')) {
      const row = document.createElement('div');
      row.style.cssText = 'border-top:1px solid var(--border);margin-top:8px;padding-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
      row.innerHTML = `
        <div class="gset-label"><b>App Updates (In-App OTA)</b><span>Install tiny ~4 MB feature updates without reinstalling the APK</span></div>
        <button id="gsetUpdaterBtn" type="button" class="ghost-btn" style="height:30px;font-size:11.8px;">Check for Updates</button>
      `;
      wfPane.appendChild(row);
      document.getElementById('gsetUpdaterBtn').onclick = () => {
        document.getElementById('genSettingsModal')?.classList.remove('open');
        openUpdaterModal();
      };
    }
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(() => setTimeout(mountEntryPoints, 120), 95);
  } else {
    setTimeout(mountEntryPoints, 450);
  }
})();
