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
       1. UNIFIED LIGHT LOTUS + TeX OPENING SPLASH (~2.5s on launch)
       ===================================================================== */
    .ls-splash {
      --ls-splash-dur: 2.35s;
      position: fixed;
      inset: 0;
      z-index: 9999;
      background:
        radial-gradient(ellipse 68% 54% at 50% 40%, rgba(var(--accent-rgb, 99, 102, 241), 0.13) 0%, transparent 72%),
        #f8fafc;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 14px;
      padding: 24px;
      overflow: hidden;
      cursor: pointer;
      user-select: none;
      -webkit-user-select: none;
      transition: opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1), transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .ls-splash.out {
      opacity: 0;
      transform: scale(1.028);
      pointer-events: none;
    }
    .ls-splash-glow {
      position: absolute;
      width: 380px;
      height: 380px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(var(--accent-rgb, 99, 102, 241), 0.28) 0%, rgba(139, 92, 246, 0.12) 44%, transparent 72%);
      filter: blur(28px);
      animation: lsGlowIn 1.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      pointer-events: none;
    }
    .ls-splash-ring {
      position: absolute;
      width: 170px;
      height: 170px;
      border-radius: 50%;
      border: 1px solid rgba(var(--accent-rgb, 99, 102, 241), 0.2);
      opacity: 0;
      pointer-events: none;
      animation: lsRingPulse 2.4s cubic-bezier(0.16, 1, 0.3, 1) 0.15s infinite;
    }

    .ls-splash-stage {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 4px;
    }
    .ls-sparkle {
      position: absolute;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--accent, #6366f1);
      box-shadow: 0 0 8px rgba(var(--accent-rgb, 99, 102, 241), 0.55);
      opacity: 0;
      pointer-events: none;
      animation: lsTwinkle 1.8s ease-in-out infinite;
    }
    .ls-sparkle.s1 { top: -8px; right: -16px; width: 5px; height: 5px; animation-delay: 0.25s; }
    .ls-sparkle.s2 { top: 18px; left: -24px; width: 6px; height: 6px; animation-delay: 0.7s; }
    .ls-sparkle.s3 { bottom: 6px; right: -22px; width: 4.5px; height: 4.5px; animation-delay: 1.1s; }

    .ls-splash-emblem {
      position: relative;
      width: 86px;
      height: 86px;
      border-radius: 24px;
      background: linear-gradient(145deg, var(--accent, #6366f1) 0%, #8b5cf6 62%, #ec4899 100%);
      box-shadow:
        0 0 0 1px rgba(255, 255, 255, 0.28) inset,
        0 10px 24px rgba(15, 23, 42, 0.16),
        0 20px 52px rgba(var(--accent-rgb, 99, 102, 241), 0.38);
      display: grid;
      place-items: center;
      overflow: hidden;
      opacity: 0;
      animation:
        lsLogoPop 0.68s cubic-bezier(0.16, 1, 0.3, 1) 0.04s forwards,
        lsLotusFloat 3.2s ease-in-out 0.72s infinite;
    }
    .ls-splash-emblem::after {
      content: "";
      position: absolute;
      inset: -25% -65%;
      background: linear-gradient(112deg, transparent 36%, rgba(255, 255, 255, 0.45) 50%, transparent 64%);
      transform: translateX(-85%);
      animation: lsSheen 1.05s cubic-bezier(0.22, 1, 0.36, 1) 0.38s forwards;
    }
    .ls-lotus-svg {
      width: 66px;
      height: 66px;
      overflow: visible;
      filter: drop-shadow(0 3px 8px rgba(15, 23, 42, 0.22));
    }
    .ls-petal {
      transform-box: view-box;
      transform-origin: 40px 54px;
      opacity: 0;
    }
    .ls-petal-center { animation: lsPetalCenter 0.75s cubic-bezier(0.2, 1.15, 0.36, 1) 0.14s forwards; }
    .ls-petal-il { animation: lsPetalInnerL 0.85s cubic-bezier(0.2, 1.12, 0.36, 1) 0.24s forwards; }
    .ls-petal-ir { animation: lsPetalInnerR 0.85s cubic-bezier(0.2, 1.12, 0.36, 1) 0.24s forwards; }
    .ls-petal-ol { animation: lsPetalOuterL 0.92s cubic-bezier(0.2, 1.1, 0.36, 1) 0.36s forwards; }
    .ls-petal-or { animation: lsPetalOuterR 0.92s cubic-bezier(0.2, 1.1, 0.36, 1) 0.36s forwards; }
    .ls-lotus-seed {
      transform-box: view-box;
      transform-origin: 40px 49px;
      opacity: 0;
      animation: lsSeedPop 0.55s cubic-bezier(0.16, 1.4, 0.36, 1) 0.42s forwards;
    }

    .ls-splash-tex-pill {
      position: absolute;
      bottom: -8px;
      left: 50%;
      transform: translateX(-50%) scale(0.7);
      padding: 2px 8px;
      border-radius: 999px;
      background: #ffffff;
      color: #312e81;
      border: 1.5px solid rgba(var(--accent-rgb, 99, 102, 241), 0.32);
      box-shadow: 0 6px 16px rgba(15, 23, 42, 0.14);
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.06em;
      line-height: 1.2;
      opacity: 0;
      animation: lsPillPop 0.45s cubic-bezier(0.16, 1.35, 0.36, 1) 0.46s forwards;
    }

    .ls-splash-title {
      position: relative;
      margin-top: 8px;
      font-size: 24px;
      font-weight: 760;
      letter-spacing: -0.03em;
      color: #0f172a;
      line-height: 1.15;
      opacity: 0;
      animation: lsTextRise 0.56s cubic-bezier(0.16, 1, 0.3, 1) 0.26s forwards;
    }

    .ls-splash-meta {
      position: relative;
      margin-top: -8px;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 12.2px;
      font-weight: 500;
      color: #475569;
      letter-spacing: 0.015em;
      opacity: 0;
      animation: lsTextRise 0.54s cubic-bezier(0.16, 1, 0.3, 1) 0.36s forwards;
    }

    .ls-splash-ver {
      display: inline-flex;
      align-items: center;
      padding: 1.5px 7px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.02em;
      color: var(--accent-dark, #4338ca);
      background: rgba(var(--accent-rgb, 99, 102, 241), 0.12);
      border: 1px solid rgba(var(--accent-rgb, 99, 102, 241), 0.28);
    }

    .ls-splash-tagline {
      position: relative;
      margin-top: 2px;
      font-size: 13px;
      font-weight: 450;
      color: #334155;
      text-align: center;
      max-width: 300px;
      line-height: 1.4;
      opacity: 0;
      animation: lsTextRise 0.56s cubic-bezier(0.16, 1, 0.3, 1) 0.48s forwards;
    }

    .ls-splash-bar {
      position: relative;
      width: 152px;
      height: 3.5px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.12);
      overflow: hidden;
      margin-top: 6px;
      opacity: 0;
      animation: lsTextRise 0.45s ease 0.44s forwards;
    }
    .ls-splash-bar::after {
      content: "";
      position: absolute;
      inset: 0;
      width: 100%;
      background: linear-gradient(90deg, var(--accent, #6366f1), #a855f7, #ec4899, #34d399);
      background-size: 200% 100%;
      transform-origin: left center;
      transform: scaleX(0);
      animation: lsBarFill var(--ls-splash-dur) cubic-bezier(0.22, 1, 0.36, 1) 0.14s forwards;
    }

    .ls-splash-status {
      position: relative;
      margin-top: -2px;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 11.5px;
      font-weight: 500;
      color: #64748b;
      letter-spacing: 0.015em;
      opacity: 0;
      animation: lsTextRise 0.5s ease 0.56s forwards;
    }
    .ls-splash-dot {
      width: 6.5px;
      height: 6.5px;
      border-radius: 50%;
      background: #34d399;
      box-shadow: 0 0 8px rgba(52, 211, 153, 0.8);
      animation: lsDotPulse 1.1s ease-in-out infinite;
    }

    .ls-splash-hint {
      position: absolute;
      bottom: max(20px, env(safe-area-inset-bottom, 20px));
      left: 50%;
      transform: translateX(-50%);
      font-size: 11px;
      font-weight: 500;
      color: rgba(71, 85, 105, 0.58);
      letter-spacing: 0.03em;
      opacity: 0;
      animation: lsTextRise 0.6s ease 0.9s forwards;
      pointer-events: none;
    }

    @keyframes lsGlowIn {
      0% { opacity: 0; transform: scale(0.58); }
      100% { opacity: 1; transform: scale(1.08); }
    }
    @keyframes lsRingPulse {
      0% { opacity: 0.55; transform: scale(0.76); }
      100% { opacity: 0; transform: scale(1.55); }
    }
    @keyframes lsLogoPop {
      0% { opacity: 0; transform: scale(0.74) translateY(12px); }
      100% { opacity: 1; transform: scale(1) translateY(0); }
    }
    @keyframes lsLotusFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-4px); }
    }
    @keyframes lsSheen {
      0% { transform: translateX(-85%); }
      100% { transform: translateX(90%); }
    }
    @keyframes lsPetalCenter {
      0% { opacity: 0; transform: scale(0.4) translateY(6px); }
      100% { opacity: 1; transform: scale(1) translateY(0); }
    }
    @keyframes lsPetalInnerL {
      0% { opacity: 0; transform: rotate(24deg) scale(0.5); }
      100% { opacity: 1; transform: rotate(0deg) scale(1); }
    }
    @keyframes lsPetalInnerR {
      0% { opacity: 0; transform: rotate(-24deg) scale(0.5); }
      100% { opacity: 1; transform: rotate(0deg) scale(1); }
    }
    @keyframes lsPetalOuterL {
      0% { opacity: 0; transform: rotate(46deg) scale(0.45); }
      100% { opacity: 1; transform: rotate(0deg) scale(1); }
    }
    @keyframes lsPetalOuterR {
      0% { opacity: 0; transform: rotate(-46deg) scale(0.45); }
      100% { opacity: 1; transform: rotate(0deg) scale(1); }
    }
    @keyframes lsSeedPop {
      0% { opacity: 0; transform: scale(0); }
      100% { opacity: 1; transform: scale(1); }
    }
    @keyframes lsPillPop {
      0% { opacity: 0; transform: translateX(-50%) scale(0.65) translateY(4px); }
      100% { opacity: 1; transform: translateX(-50%) scale(1) translateY(0); }
    }
    @keyframes lsTwinkle {
      0%, 100% { opacity: 0; transform: scale(0.45); }
      50% { opacity: 0.95; transform: scale(1.1); }
    }
    @keyframes lsDotPulse {
      0%, 100% { transform: scale(0.85); opacity: 0.7; }
      50% { transform: scale(1.2); opacity: 1; }
    }
    @keyframes lsTextRise {
      0% { opacity: 0; transform: translateY(8px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes lsBarFill {
      0% { transform: scaleX(0); }
      100% { transform: scaleX(1); }
    }

    @media (prefers-reduced-motion: reduce) {
      .ls-splash *,
      .ls-splash *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.12s !important;
      }
      .ls-petal,
      .ls-lotus-seed,
      .ls-splash-emblem,
      .ls-splash-tex-pill,
      .ls-splash-title,
      .ls-splash-meta,
      .ls-splash-tagline,
      .ls-splash-bar,
      .ls-splash-status {
        opacity: 1 !important;
      }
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
  // 1. PLAY UNIFIED LIGHT LOTUS + TeX SPLASH (~2.5s while app preloads)
  // =========================================================================
  function playSplash(force = false) {
    if (!force && !splashEnabled) return;
    if (document.querySelector('.ls-splash')) return;

    const visibleMs = 2500;
    const fadeMs = 420;
    const safetyMs = 4500;
    const barDur = '2.35s';

    const el = document.createElement('div');
    el.className = 'ls-splash';
    el.dataset.splashMode = force ? 'preview' : 'launch';
    el.dataset.splashMs = String(visibleMs);
    el.style.setProperty('--ls-splash-dur', barDur);
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `
      <div class="ls-splash-glow"></div>
      <div class="ls-splash-ring"></div>
      <div class="ls-splash-stage">
        <span class="ls-sparkle s1"></span>
        <span class="ls-sparkle s2"></span>
        <span class="ls-sparkle s3"></span>
        <div class="ls-splash-emblem">
          <svg class="ls-lotus-svg" viewBox="0 0 80 80" fill="none" aria-hidden="true">
            <path class="ls-petal ls-petal-ol" d="M40 54 C24 54 11 45 10 31 C22 30 33 38 40 54 Z" fill="rgba(255,255,255,0.68)"/>
            <path class="ls-petal ls-petal-or" d="M40 54 C56 54 69 45 70 31 C58 30 47 38 40 54 Z" fill="rgba(255,255,255,0.68)"/>
            <path class="ls-petal ls-petal-il" d="M40 54 C25 49 18 35 21 19 C32 23 39 36 40 54 Z" fill="rgba(255,255,255,0.88)"/>
            <path class="ls-petal ls-petal-ir" d="M40 54 C55 49 62 35 59 19 C48 23 41 36 40 54 Z" fill="rgba(255,255,255,0.88)"/>
            <path class="ls-petal ls-petal-center" d="M40 54 C30 42 30 24 40 12 C50 24 50 42 40 54 Z" fill="#ffffff"/>
            <path class="ls-lotus-seed" d="M40 43 L44 49 L40 55 L36 49 Z" fill="#fde68a"/>
          </svg>
        </div>
        <span class="ls-splash-tex-pill">TeX</span>
      </div>
      <div class="ls-splash-title">LoTusX Studio</div>
      <div class="ls-splash-meta">
        <span>by Lanzilotus</span>
        <span class="ls-splash-ver">v1.1.0</span>
      </div>
      <div class="ls-splash-tagline">Craft papers, slides &amp; diagrams &mdash; offline</div>
      <div class="ls-splash-bar"></div>
      <div class="ls-splash-status">
        <span class="ls-splash-dot"></span>
        <span class="ls-splash-status-txt">Blooming your workspace...</span>
      </div>
      <div class="ls-splash-hint">Tap anywhere to skip</div>
    `;
    document.body.appendChild(el);

    let done = false;
    let timerDone = false;
    let homeReady = Boolean(force || window.__lsHomeReady);
    let statusTimer = null;
    let autoTimer = null;
    let safetyTimer = null;

    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        dismiss();
      }
    };
    const onHomeReady = () => {
      homeReady = true;
      if (timerDone) dismiss();
    };
    const dismiss = () => {
      if (done) return;
      done = true;
      if (statusTimer) clearTimeout(statusTimer);
      if (autoTimer) clearTimeout(autoTimer);
      if (safetyTimer) clearTimeout(safetyTimer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('ls-home-ready', onHomeReady);
      el.classList.add('out');
      setTimeout(() => el.remove(), fadeMs + 20);
    };

    statusTimer = setTimeout(() => {
      const txt = el.querySelector('.ls-splash-status-txt');
      if (txt) txt.textContent = 'Ready to typeset';
    }, 1350);

    el.addEventListener('pointerdown', dismiss);
    window.addEventListener('keydown', onKey);
    if (!force && !homeReady) {
      window.addEventListener('ls-home-ready', onHomeReady);
    }
    autoTimer = setTimeout(() => {
      timerDone = true;
      if (homeReady) dismiss();
    }, visibleMs);
    if (!force) {
      safetyTimer = setTimeout(dismiss, safetyMs);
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
