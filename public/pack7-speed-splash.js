(() => {
  const FAST_KEY = 'latex_fast_compile_v1';
  const SPLASH_KEY = 'latex_splash_enabled_v1';
  const SPLASH_SHOWN_KEY = 'latex_splash_seen_session_v1';

  let fastMode = localStorage.getItem(FAST_KEY) !== '0'; // ON by default
  let splashEnabled = localStorage.getItem(SPLASH_KEY) !== '0';
  let forceFullNext = false;

  const style = document.createElement('style');
  style.textContent = `
    /* =====================================================================
       1. SLEEK OPENING SPLASH ANIMATION
       ===================================================================== */
    .ls-splash {
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: #08090e;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      overflow: hidden;
      cursor: pointer;
      transition: opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1), transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
    }
    [data-theme="light"] .ls-splash { background: #f8fafc; }
    .ls-splash.out {
      opacity: 0;
      transform: scale(1.03);
      pointer-events: none;
    }
    .ls-splash-glow {
      position: absolute;
      width: 340px;
      height: 340px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(99, 102, 241, 0.34) 0%, rgba(139, 92, 246, 0.16) 42%, transparent 72%);
      filter: blur(22px);
      animation: lsGlowIn 1.1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      pointer-events: none;
    }
    .ls-splash-logo {
      position: relative;
      width: 74px;
      height: 74px;
      border-radius: 20px;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      box-shadow:
        0 0 0 1px rgba(255, 255, 255, 0.24) inset,
        0 18px 44px rgba(99, 102, 241, 0.48);
      display: grid;
      place-items: center;
      font-size: 27px;
      font-weight: 800;
      color: #fff;
      letter-spacing: -1px;
      overflow: hidden;
      opacity: 0;
      animation: lsLogoPop 0.62s cubic-bezier(0.16, 1, 0.3, 1) 0.05s forwards;
    }
    .ls-splash-logo::after {
      content: "";
      position: absolute;
      inset: -20% -60%;
      background: linear-gradient(110deg, transparent 35%, rgba(255, 255, 255, 0.42) 50%, transparent 65%);
      transform: translateX(-80%);
      animation: lsSheen 0.85s ease 0.28s forwards;
    }
    .ls-splash-title {
      position: relative;
      font-size: 21px;
      font-weight: 680;
      letter-spacing: -0.025em;
      color: #f1f5f9;
      opacity: 0;
      animation: lsTextRise 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.18s forwards;
    }
    [data-theme="light"] .ls-splash-title { color: #0f172a; }
    .ls-splash-sub {
      position: relative;
      margin-top: -10px;
      font-size: 12px;
      color: #8b95ad;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      opacity: 0;
      animation: lsTextRise 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.28s forwards;
    }
    .ls-splash-bar {
      position: relative;
      width: 112px;
      height: 3px;
      border-radius: 99px;
      background: rgba(255, 255, 255, 0.08);
      overflow: hidden;
      margin-top: 4px;
      opacity: 0;
      animation: lsTextRise 0.4s ease 0.22s forwards;
    }
    [data-theme="light"] .ls-splash-bar { background: rgba(15, 23, 42, 0.1); }
    .ls-splash-bar::after {
      content: "";
      position: absolute;
      inset: 0;
      width: 100%;
      background: linear-gradient(90deg, #6366f1, #a78bfa, #34d399);
      transform-origin: left center;
      transform: scaleX(0);
      animation: lsBarFill 0.82s cubic-bezier(0.22, 1, 0.36, 1) 0.16s forwards;
    }

    @keyframes lsGlowIn {
      0% { opacity: 0; transform: scale(0.55); }
      100% { opacity: 1; transform: scale(1.1); }
    }
    @keyframes lsLogoPop {
      0% { opacity: 0; transform: scale(0.76) translateY(10px); }
      100% { opacity: 1; transform: scale(1) translateY(0); }
    }
    @keyframes lsSheen {
      0% { transform: translateX(-80%); }
      100% { transform: translateX(85%); }
    }
    @keyframes lsTextRise {
      0% { opacity: 0; transform: translateY(7px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes lsBarFill {
      0% { transform: scaleX(0); }
      100% { transform: scaleX(1); }
    }

    /* =====================================================================
       2. TURBO FAST-COMPILE BUTTON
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

  // =========================================================================
  // 1. PLAY OPENING SPLASH ANIMATION (Fresh Open Only + Skippable)
  // =========================================================================
  function playSplash(force = false) {
    if (!force && (!splashEnabled || sessionStorage.getItem(SPLASH_SHOWN_KEY))) return;
    sessionStorage.setItem(SPLASH_SHOWN_KEY, '1');

    const el = document.createElement('div');
    el.className = 'ls-splash';
    el.innerHTML = `
      <div class="ls-splash-glow"></div>
      <div class="ls-splash-logo">TeX</div>
      <div class="ls-splash-title">LaTeX Studio</div>
      <div class="ls-splash-sub">Local Engine</div>
      <div class="ls-splash-bar"></div>
    `;
    document.body.appendChild(el);

    let done = false;
    const dismiss = () => {
      if (done) return;
      done = true;
      el.classList.add('out');
      setTimeout(() => el.remove(), 440);
    };
    el.addEventListener('pointerdown', dismiss);
    setTimeout(dismiss, 1080);
  }
  playSplash(false);

  // Add Splash toggle + Preview button to General Settings -> Appearance
  const appPane = document.querySelector('#genSettingsModal .gset-pane[data-pane="appearance"]');
  if (appPane) {
    const row = document.createElement('div');
    row.className = 'gset-item';
    row.innerHTML = `
      <div class="gset-label"><b>Opening Animation</b><span>Show sleek TeX intro animation on fresh app launch</span></div>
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
    cleanBtn.title = 'Delete cached .aux/.bbl/.toc files if a build gets stuck';
    cleanBtn.textContent = 'Clean Aux';
    cleanBtn.onclick = async () => {
      if (!currentProject) return;
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/clean`, { method: 'POST' });
      const data = await res.json();
      setStatus(`Cleaned ${data.removed || 0} cache files`, 'ok');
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

  // Coordinate Ctrl+Shift+Enter / Full Build with Pack 21 Turbo Compile (no flag/status races!)
  const origFetch = window.fetch.bind(window);
  window.fetch = async function(input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.includes('/api/projects/') && url.endsWith('/compile') && init && typeof init.body === 'string') {
      try {
        const payload = JSON.parse(init.body);
        if (forceFullNext) {
          payload.forceFull = true;
          payload.compileMode = 'full';
          payload.fast = false;
          forceFullNext = false;
        } else if (!payload.compileMode) {
          payload.fast = fastMode;
        }
        init = { ...init, body: JSON.stringify(payload) };
      } catch {}

      const res = await origFetch(input, init);
      try {
        const data = await res.clone().json();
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
      } catch {}
      return res;
    }
    return origFetch(input, init);
  };
})();
