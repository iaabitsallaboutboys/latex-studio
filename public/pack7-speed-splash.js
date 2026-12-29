(() => {
  const FAST_KEY = 'latex_fast_compile_v1';
  const SPLASH_KEY = 'latex_splash_enabled_v1';
  const FIRST_VISIT_KEY = 'lotusx_splash_visited_v1';

  let fastMode = localStorage.getItem(FAST_KEY) !== '0'; // ON by default
  let splashEnabled = localStorage.getItem(SPLASH_KEY) !== '0';
  let forceFullNext = false;

  const style = document.createElement('style');
  style.textContent = `
    /* =====================================================================
       TURBO FAST-COMPILE BUTTON
       ===================================================================== */
    button.fast-btn {
      height: 28px;
      padding: 0 7px;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: var(--muted);
      font-size: 11.5px;
      gap: 3px;
    }
    button.fast-btn:hover { background: var(--panel-3); color: var(--text); }
    button.fast-btn.on {
      background: rgba(251, 191, 36, 0.16);
      color: #fcd34d;
    }
    [data-theme="light"] button.fast-btn.on {
      background: #fef3c7;
      color: #b45309;
    }
  `;
  document.head.appendChild(style);

  const SPLASH_INNER_HTML = `
    <div class="ls-splash-center" aria-hidden="true">
      <div class="ls-splash-halo"></div>
      <div class="ls-splash-ring"></div>
      <div class="ls-splash-float">
        <div class="ls-splash-card">
          <svg class="ls-splash-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" aria-hidden="true">
            <defs>
              <linearGradient id="lsSpBgGradPrev" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#6366F1"/>
                <stop offset="62%" stop-color="#8B5CF6"/>
                <stop offset="100%" stop-color="#EC4899"/>
              </linearGradient>
              <linearGradient id="lsSpGlossGradPrev" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.22"/>
                <stop offset="48%" stop-color="#FFFFFF" stop-opacity="0.04"/>
                <stop offset="100%" stop-color="#000000" stop-opacity="0.08"/>
              </linearGradient>
            </defs>
            <rect x="8" y="8" width="496" height="496" rx="136" fill="url(#lsSpBgGradPrev)"/>
            <rect x="8" y="8" width="496" height="496" rx="136" fill="url(#lsSpGlossGradPrev)"/>
            <rect x="10" y="10" width="492" height="492" rx="134" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="4"/>
            <g transform="translate(52, 40) scale(5.1)">
              <path class="ls-petal ls-petal-ol" d="M40 54 C24 54 11 45 10 31 C22 30 33 38 40 54 Z" fill="rgba(255,255,255,0.68)"/>
              <path class="ls-petal ls-petal-or" d="M40 54 C56 54 69 45 70 31 C58 30 47 38 40 54 Z" fill="rgba(255,255,255,0.68)"/>
              <path class="ls-petal ls-petal-il" d="M40 54 C25 49 18 35 21 19 C32 23 39 36 40 54 Z" fill="rgba(255,255,255,0.88)"/>
              <path class="ls-petal ls-petal-ir" d="M40 54 C55 49 62 35 59 19 C48 23 41 36 40 54 Z" fill="rgba(255,255,255,0.88)"/>
              <path class="ls-petal ls-petal-center" d="M40 54 C30 42 30 24 40 12 C50 24 50 42 40 54 Z" fill="#FFFFFF"/>
              <path class="ls-lotus-seed" d="M40 43 L44 49 L40 55 L36 49 Z" fill="#FDE68A"/>
            </g>
            <g>
              <rect x="148" y="346" width="216" height="86" rx="43" fill="#FFFFFF" stroke="#6366F1" stroke-opacity="0.3" stroke-width="5"/>
              <text x="256" y="408" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="56" font-weight="800" letter-spacing="2" fill="#312E81">TeX</text>
            </g>
          </svg>
          <div class="ls-splash-sheen"></div>
        </div>
      </div>
    </div>
    <div class="ls-splash-lower">
      <div class="ls-splash-title">LoTusX Studio</div>
      <div class="ls-splash-meta">
        <span>by Lanzilotus</span>
        <span class="ls-splash-ver">v1.1.3</span>
      </div>
      <div class="ls-splash-bar"></div>
      <div class="ls-splash-status">
        <span class="ls-splash-dot"></span>
        <span class="ls-splash-status-txt">Blooming your workspace...</span>
      </div>
    </div>
    <div class="ls-splash-hint">Tap anywhere to skip</div>
  `;

  function notifyAndroidReady() {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.onWebAppReady === 'function') {
        window.AndroidBridge.onWebAppReady();
      }
    } catch (_) {}
  }

  // =========================================================================
  // 1. SEAMLESS LIGHT LOTUS + TeX SPLASH (Single unified stage)
  // =========================================================================
  function playSplash(force = false) {
    if (window.__lsBootSplashFailsafe) {
      clearTimeout(window.__lsBootSplashFailsafe);
      window.__lsBootSplashFailsafe = null;
    }

    const existingBoot = !force ? document.getElementById('lsBootSplash') : null;
    if (force && document.querySelector('.ls-splash')) return;

    const isAndroidWebView = Boolean(
      window.AndroidBridge && typeof window.AndroidBridge.onWebAppReady === 'function'
    );
    const fadeMs = 320;
    const minMs = 2500;
    const maxMs = 4000;

    // On Android APK, native splash IS the single seamless splash screen — never stack a second HTML splash
    if (!force && isAndroidWebView) {
      if (existingBoot) existingBoot.remove();
      document.documentElement.classList.remove('ls-booting');
      window.__lsSplashDone = true;
      window.dispatchEvent(new CustomEvent('ls-splash-done'));
      notifyAndroidReady();
      return;
    }

    let el = existingBoot;
    if (!force && !splashEnabled) {
      // Opening animation disabled by user: still keep #lsBootSplash until Home mounts so dark Editor never flashes
      if (!el) {
        document.documentElement.classList.remove('ls-booting');
        window.__lsSplashDone = true;
        window.dispatchEvent(new CustomEvent('ls-splash-done'));
        notifyAndroidReady();
        return;
      }
      notifyAndroidReady();
      const finishFast = () => {
        if (el.dataset.lsDismissed) return;
        el.dataset.lsDismissed = '1';
        window.removeEventListener('ls-home-thumbs-ready', finishFast);
        window.removeEventListener('ls-home-ready', finishFast);
        clearTimeout(fastGuard);
        document.documentElement.classList.remove('ls-booting');
        el.classList.add('out');
        setTimeout(() => {
          el.remove();
          window.__lsSplashDone = true;
          window.dispatchEvent(new CustomEvent('ls-splash-done'));
        }, fadeMs + 20);
      };
      const fastGuard = setTimeout(finishFast, 1500);
      if (window.__lsHomeThumbsReady || window.__lsHomeReady) finishFast();
      else {
        window.addEventListener('ls-home-thumbs-ready', finishFast, { once: true });
        window.addEventListener('ls-home-ready', finishFast, { once: true });
      }
      return;
    }

    if (!el) {
      el = document.createElement('div');
      el.className = 'ls-splash' + (force ? ' ls-splash-preview' : ' ls-splash-boot');
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.innerHTML = SPLASH_INNER_HTML;
      document.body.appendChild(el);
    }

    const nowTs = (window.performance && performance.now) ? performance.now() : Date.now();
    const startTs = (!force && typeof window.__lsSplashStartTs === 'number') ? window.__lsSplashStartTs : nowTs;
    const elapsed = Math.max(0, nowTs - startTs);

    const statusTxt = el.querySelector('.ls-splash-status-txt');
    if (statusTxt) statusTxt.textContent = 'Blooming your workspace...';

    const remainingMinMs = Math.max(0, minMs - elapsed);
    const remainingMaxMs = Math.max(0, maxMs - elapsed);
    const readyCopyDelay = 1350;
    el.dataset.splashMode = force ? 'preview' : 'launch';
    el.dataset.splashMs = String(minMs);
    el.style.setProperty('--ls-splash-dur', '2.5s');
    if (!force) notifyAndroidReady();

    let done = false;
    let minTimerDone = remainingMinMs === 0;
    let thumbsReady = Boolean(force || window.__lsHomeThumbsReady);
    let statusTimer = null;
    let minTimer = null;
    let maxTimer = null;

    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        dismiss(true);
      }
    };
    const onThumbsReady = () => {
      thumbsReady = true;
      if (minTimerDone) dismiss(false);
    };
    const dismiss = (fromUser = false) => {
      if (done) return;
      if (fromUser && !force && !thumbsReady) {
        const homeEl = document.getElementById('homeOverlay');
        if (homeEl) homeEl.classList.add('open');
      }
      done = true;
      if (statusTimer) clearTimeout(statusTimer);
      if (minTimer) clearTimeout(minTimer);
      if (maxTimer) clearTimeout(maxTimer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('ls-home-thumbs-ready', onThumbsReady);
      document.documentElement.classList.remove('ls-booting');
      el.classList.add('out');
      setTimeout(() => {
        el.remove();
        if (!force) {
          window.__lsSplashDone = true;
          window.dispatchEvent(new CustomEvent('ls-splash-done'));
        }
      }, fadeMs + 20);
    };

    statusTimer = setTimeout(() => {
      const txt = el.querySelector('.ls-splash-status-txt');
      if (txt) txt.textContent = 'Ready to typeset';
    }, Math.max(0, readyCopyDelay - (force ? 0 : Math.min(elapsed, readyCopyDelay))));

    el.addEventListener('pointerdown', () => dismiss(true));
    window.addEventListener('keydown', onKey);
    if (!force && !thumbsReady) {
      window.addEventListener('ls-home-thumbs-ready', onThumbsReady);
    }
    if (remainingMinMs === 0) {
      if (thumbsReady) dismiss(false);
    } else {
      minTimer = setTimeout(() => {
        minTimerDone = true;
        if (thumbsReady) dismiss(false);
      }, remainingMinMs);
    }
    if (!force) {
      maxTimer = setTimeout(() => dismiss(false), remainingMaxMs);
    }
  }
  playSplash(false);

  // Add Splash toggle + Preview button to General Settings -> Appearance
  const appPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="appearance"]');
  if (appPane) {
    const row = document.createElement('div');
    row.className = 'gset-item';
    row.innerHTML = `
      <div class="gset-label"><b>Opening Animation</b><span>Show animated lotus intro on app launch</span></div>
      <div class="gset-ctrl">
        <button id="previewSplashBtn" class="ghost-btn" style="height:26px;font-size:11.5px;">Preview</button>
        <input id="setSplashEnabled" type="checkbox" />
      </div>
    `;
    appPane.appendChild(row);
    const chk = document.getElementById('setSplashEnabled');
    chk.checked = splashEnabled;
    chk.addEventListener('change', (e) => {
      splashEnabled = e.target.checked;
      localStorage.setItem(SPLASH_KEY, splashEnabled ? '1' : '0');
    });
    window.addEventListener('ls-backup-restored', () => {
      splashEnabled = localStorage.getItem(SPLASH_KEY) !== '0';
      chk.checked = splashEnabled;
    });
    document.getElementById('previewSplashBtn').onclick = () => playSplash(true);
  }

  // =========================================================================
  // 2. TURBO FAST-COMPILE TOGGLE, FULL BUILD SHORTCUT & CLEAN AUX
  // =========================================================================
  const compileBtn = document.getElementById('compileBtn');
  const fastBtn = document.createElement('button');
  fastBtn.id = 'fastCompileBtn';
  fastBtn.className = 'fast-btn';
  fastBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg><span>Fast</span>';
  if (compileBtn && compileBtn.parentNode) {
    compileBtn.parentNode.insertBefore(fastBtn, compileBtn.nextSibling);
  }

  function syncFastUi() {
    fastBtn.classList.toggle('on', fastMode);
    fastBtn.title = fastMode
      ? 'Fast 1-Pass Compile ON (2-4x faster). Press Ctrl+Shift+Enter for a Full multi-pass build.'
      : 'Full Multi-Pass Compile ON (updates TOC, refs & BibTeX). Tap to enable Fast 1-Pass mode.';
  }
  fastBtn.onclick = () => {
    fastMode = !fastMode;
    localStorage.setItem(FAST_KEY, fastMode ? '1' : '0');
    syncFastUi();
    setStatus(fastMode ? 'Fast 1-Pass ON' : 'Full Multi-Pass ON', fastMode ? 'ok' : '');
  };
  syncFastUi();

  // Add "Full Build" & "Clean Aux" buttons inside Logs Drawer header
  const fixErrorBtn = document.getElementById('fixErrorBtn');
  if (fixErrorBtn && fixErrorBtn.parentNode) {
    const fullBtn = document.createElement('button');
    fullBtn.id = 'fullCompileBtn';
    fullBtn.className = 'ghost-btn';
    fullBtn.style.cssText = 'height:24px;padding:0 8px;font-size:11.5px;';
    fullBtn.title = 'Run full multi-pass build + BibTeX (Ctrl+Shift+Enter)';
    fullBtn.textContent = 'Full Build';
    fullBtn.onclick = () => {
      forceFullNext = true;
      window.saveAndCompile(false);
    };

    const cleanBtn = document.createElement('button');
    cleanBtn.id = 'cleanAuxBtn';
    cleanBtn.className = 'ghost-btn';
    cleanBtn.style.cssText = 'height:24px;padding:0 8px;font-size:11.5px;';
    cleanBtn.title = 'Delete cached aux, draft background & TikZ sandbox files';
    cleanBtn.textContent = 'Clean Aux';
    cleanBtn.onclick = async () => {
      if (!currentProject) return;
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/clear-caches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aux: true, draftBg: true, tikz: true })
      });
      const data = await res.json();
      const kb = data.freedBytes ? ` (${data.freedBytes < 1024 ? data.freedBytes + ' B' : (data.freedBytes / 1024).toFixed(1) + ' KB'})` : '';
      setStatus(`Cleaned ${data.removedFiles || 0} cache files${kb}`, 'ok');
    };

    fixErrorBtn.parentNode.insertBefore(cleanBtn, fixErrorBtn);
    fixErrorBtn.parentNode.insertBefore(fullBtn, cleanBtn);
  }

  // Ctrl+Shift+Enter -> Force Full Multi-Pass Build (updates TOC / citations / page numbers)
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      forceFullNext = true;
      if (compileBtn && !compileBtn.disabled) window.saveAndCompile(false);
    }
  }, true);

  // Coordinate Ctrl+Shift+Enter / Full Build with Pack 21 Turbo Compile via LSBus (no flag/status races!)
  if (window.LSBus) {
    window.LSBus.intercept('before-compile', (payload) => {
      if (forceFullNext) {
        payload.forceFull = true;
        payload.compileMode = 'full';
        payload.fast = false;
        forceFullNext = false;
      } else if (!payload.compileMode) {
        payload.fast = fastMode;
      }
      return payload;
    }, 20);

    window.LSBus.on('after-compile', ({ data }) => {
      // Let Pack 21 format the status badge whenever turbo metadata is present
      if (data && data.ok && !data.turbo && typeof data.durationMs === 'number') {
        const secs = (data.durationMs / 1000).toFixed(1);
        const tag = data.mode === 'fast' ? 'Fast' : 'Full';
        const errCnt = Array.isArray(data.diagnostics) ? data.diagnostics.filter(d => d.severity === 'error').length : 0;
        if (!errCnt) {
          setTimeout(() => {
            const st = document.getElementById('statusText');
            if (st && /compiled/i.test(st.textContent)) st.textContent = `${tag} · ${secs}s`;
          }, 60);
        }
      }
    }, 20);
  }
})();
