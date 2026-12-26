(() => {
  const style = document.createElement('style');
  style.textContent = `
    /* =====================================================================
       PACK 19: SMART ROOT AUTO-OPEN & CUTE FROSTED SCENE TRANSITIONS
       ===================================================================== */
    :root {
      --p19-ease: cubic-bezier(0.22, 1, 0.36, 1);
      --p19-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    /* Full-screen frosted transition veil */
    #p19StageOverlay {
      position: fixed;
      inset: 0;
      z-index: 220;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(11, 14, 20, 0.72);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.19s var(--p19-ease);
    }
    [data-theme="light"] #p19StageOverlay {
      background: rgba(241, 244, 250, 0.78);
    }
    #p19StageOverlay.active {
      opacity: 1;
      pointer-events: auto;
    }

    .p19-stage-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      padding: 20px 28px;
      border-radius: 18px;
      background: rgba(20, 24, 36, 0.92);
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.45);
      transform: translateY(10px) scale(0.92);
      opacity: 0;
      transition: transform 0.24s var(--p19-spring), opacity 0.18s ease;
      max-width: min(360px, 86vw);
      text-align: center;
    }
    [data-theme="light"] .p19-stage-card {
      background: rgba(255, 255, 255, 0.96);
      border-color: rgba(15, 23, 42, 0.1);
      box-shadow: 0 20px 50px rgba(15, 23, 42, 0.14), 0 2px 8px rgba(99, 102, 241, 0.08);
    }
    #p19StageOverlay.active .p19-stage-card {
      transform: translateY(0) scale(1);
      opacity: 1;
    }
    #p19StageOverlay.leaving .p19-stage-card {
      transform: translateY(-8px) scale(0.95);
      opacity: 0;
    }

    /* Animated TeX Squircle Badge + Orbital Ring */
    .p19-logo-wrap {
      position: relative;
      width: 50px;
      height: 50px;
      display: grid;
      place-items: center;
    }
    .p19-logo-ring {
      position: absolute;
      inset: -4px;
      border-radius: 16px;
      border: 2px solid transparent;
      border-top-color: #6366f1;
      border-right-color: #8b5cf6;
      animation: p19Spin 0.85s linear infinite;
    }
    @keyframes p19Spin {
      to { transform: rotate(360deg); }
    }
    .p19-logo-badge {
      width: 44px;
      height: 44px;
      border-radius: 13px;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: #ffffff;
      font-family: system-ui, -apple-system, sans-serif;
      font-weight: 800;
      font-size: 16px;
      letter-spacing: -0.02em;
      display: grid;
      place-items: center;
      box-shadow: 0 8px 22px rgba(99, 102, 241, 0.42);
      animation: p19Pop 0.34s var(--p19-spring) both;
    }
    @keyframes p19Pop {
      0%   { transform: scale(0.75) rotate(-8deg); }
      65%  { transform: scale(1.08) rotate(3deg); }
      100% { transform: scale(1) rotate(0deg); }
    }

    .p19-stage-title {
      font-size: 14.5px;
      font-weight: 700;
      color: var(--text);
      letter-spacing: -0.01em;
      max-width: 280px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .p19-stage-sub {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 99px;
      background: var(--accent-soft, rgba(99, 102, 241, 0.14));
      color: var(--accent-hover, #6366f1);
      font-size: 11.5px;
      font-weight: 600;
      font-family: "JetBrains Mono", Menlo, monospace;
    }
    [data-theme="light"] .p19-stage-sub {
      background: #eef2ff;
      color: #4338ca;
    }

    /* Clicked Project Card tactile launch bounce */
    @keyframes p19CardLaunch {
      0%   { transform: scale(1); }
      45%  { transform: scale(0.965); }
      100% { transform: scale(1.015); }
    }
    body.smooth-motion .proj-card.p19-launching,
    body.smooth-motion .proj-row.p19-launching {
      animation: p19CardLaunch 0.22s var(--p19-spring) both !important;
      border-color: var(--accent, #6366f1) !important;
    }

    /* Smooth Home Dashboard & Workspace Entrance */
    @keyframes p19HomeGlideIn {
      from { opacity: 0; transform: scale(0.985) translateY(8px); }
      to   { opacity: 1; transform: scale(1) translateY(0); }
    }
    body.smooth-motion #homeOverlay.open.p19-home-enter {
      animation: p19HomeGlideIn 0.26s var(--p19-ease) both;
    }

    @keyframes p19EditorGlideIn {
      from { opacity: 0.45; transform: scale(0.992) translateY(5px); }
      to   { opacity: 1; transform: scale(1) translateY(0); }
    }
    body.smooth-motion main.p19-ws-enter,
    body.smooth-motion #workspace.p19-ws-enter {
      animation: p19EditorGlideIn 0.26s var(--p19-ease) both;
    }
  `;
  document.head.appendChild(style);

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const motionOn = () => document.body.classList.contains('smooth-motion');
  const isGuestMode = () => Boolean(document.getElementById('guestScopePill'));
  const humanize = (s) => String(s || '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

  // =========================================================================
  // 1. FROSTED STAGE OVERLAY CONTROLLER
  // =========================================================================
  const stageOverlay = document.createElement('div');
  stageOverlay.id = 'p19StageOverlay';
  stageOverlay.innerHTML = `
    <div class="p19-stage-card">
      <div class="p19-logo-wrap">
        <div class="p19-logo-ring"></div>
        <div class="p19-logo-badge">TeX</div>
      </div>
      <div id="p19StageTitle" class="p19-stage-title">LaTeX Studio</div>
      <div id="p19StageSub" class="p19-stage-sub">Loading...</div>
    </div>
  `;
  document.body.appendChild(stageOverlay);

  let stageSafetyTimer = null;
  function showStage(title, sub) {
    if (!motionOn()) return;
    clearTimeout(stageSafetyTimer);
    document.getElementById('p19StageTitle').textContent = title || 'LaTeX Studio';
    document.getElementById('p19StageSub').textContent = sub || 'Opening...';

    // Re-trigger cute emblem pop
    const badge = stageOverlay.querySelector('.p19-logo-badge');
    if (badge) {
      badge.style.animation = 'none';
      void badge.offsetWidth;
      badge.style.animation = '';
    }

    stageOverlay.classList.remove('leaving');
    stageOverlay.classList.add('active');
    stageSafetyTimer = setTimeout(hideStage, 1500);
  }

  function hideStage() {
    clearTimeout(stageSafetyTimer);
    if (!stageOverlay.classList.contains('active')) return;
    stageOverlay.classList.add('leaving');
    stageOverlay.classList.remove('active');
    setTimeout(() => stageOverlay.classList.remove('leaving'), 220);
  }

  function pulseWorkspaceEnter() {
    if (!motionOn()) return;
    const ws = document.querySelector('main, #workspace');
    if (!ws) return;
    ws.classList.remove('p19-ws-enter');
    void ws.offsetWidth;
    ws.classList.add('p19-ws-enter');
    setTimeout(() => ws.classList.remove('p19-ws-enter'), 320);
  }

  function pulseHomeEnter() {
    if (!motionOn()) return;
    const home = document.getElementById('homeOverlay');
    if (!home) return;
    home.classList.remove('p19-home-enter');
    void home.offsetWidth;
    home.classList.add('p19-home-enter');
    setTimeout(() => home.classList.remove('p19-home-enter'), 340);
  }

  // =========================================================================
  // 2. SMART MASTER ROOT FILE LOOKUP & INTERCEPTOR
  // =========================================================================
  let rootMapCache = {}; // projectName -> rootFile
  let activeRootRedirect = null; // { project, rootFile, expires }

  async function refreshRootMap() {
    if (isGuestMode()) return rootMapCache;
    try {
      const res = await fetch('/api/home/enrich');
      if (res.ok) {
        const data = await res.json();
        for (const [k, v] of Object.entries(data || {})) {
          if (v && v.rootFile) rootMapCache[k] = v.rootFile;
        }
      }
    } catch {}
    return rootMapCache;
  }

  async function resolveRootFileForProject(projName) {
    if (!projName) return '';
    if (rootMapCache[projName]) return rootMapCache[projName];
    await refreshRootMap();
    if (rootMapCache[projName]) return rootMapCache[projName];
    try {
      const r = await fetch(`/api/projects/${encodeURIComponent(projName)}/root-tex`);
      if (r.ok) {
        const d = await r.json();
        if (d && d.recommended) {
          rootMapCache[projName] = d.recommended;
          return d.recommended;
        }
      }
    } catch {}
    return '';
  }

  function syncMainFileDropdown(rootFile) {
    const sel = document.getElementById('mainFileSelect');
    if (!sel || !rootFile) return;
    const hasOpt = [...sel.options].some(o => o.value === rootFile);
    if (hasOpt && sel.value !== rootFile) {
      sel.value = rootFile;
      if (sel._lsSyncBtn) sel._lsSyncBtn();
    }
  }

  // Intercept openFile() cleanly during a project open so the root file opens directly (no flash of abstract.tex!)
  function hookOpenFileAndLoadProjects() {
    if (typeof window.openFile === 'function' && !window.openFile._p19Wrapped) {
      const origOpenFile = window.openFile;
      const wrappedOpen = async function(requestedName) {
        if (
          activeRootRedirect &&
          !isGuestMode() &&
          Date.now() < activeRootRedirect.expires &&
          typeof currentProject !== 'undefined' &&
          currentProject === activeRootRedirect.project &&
          activeRootRedirect.rootFile
        ) {
          const targetRoot = activeRootRedirect.rootFile;
          activeRootRedirect = null;
          syncMainFileDropdown(targetRoot);
          try {
            return await origOpenFile.call(this, targetRoot);
          } catch {
            return await origOpenFile.call(this, requestedName);
          }
        }
        return await origOpenFile.apply(this, arguments);
      };
      wrappedOpen._p19Wrapped = true;
      window.openFile = wrappedOpen;
    }

    if (typeof window.loadProjects === 'function' && !window.loadProjects._p19Wrapped) {
      const origLoadProjects = window.loadProjects;
      const wrappedLP = async function(preferredProject) {
        const prevProj = typeof currentProject !== 'undefined' ? currentProject : '';
        if (preferredProject && !isGuestMode() && preferredProject !== prevProj) {
          const rf = rootMapCache[preferredProject];
          if (rf && !activeRootRedirect) {
            activeRootRedirect = { project: preferredProject, rootFile: rf, expires: Date.now() + 3000 };
          }
        }
        const out = await origLoadProjects.apply(this, arguments);

        // Safety net: ensure root file is open if project changed and rootFile wasn't cached beforehand
        if (!isGuestMode() && typeof currentProject !== 'undefined' && currentProject && currentProject !== prevProj) {
          const rf = await resolveRootFileForProject(currentProject);
          if (rf && typeof currentFile !== 'undefined' && currentFile !== rf) {
            syncMainFileDropdown(rf);
            try { await window.openFile(rf); } catch {}
          }
        }
        return out;
      };
      wrappedLP._p19Wrapped = true;
      window.loadProjects = wrappedLP;
    }
  }

  // =========================================================================
  // 3. CLICK INTERCEPTORS (Project Cards, Project Dropdown, TeX Logo, Back Btn)
  // =========================================================================
  let navBusy = false;

  // A. Clicking a Project Card / Row on Home Dashboard
  const homeBody = document.getElementById('homeBody');
  if (homeBody) {
    homeBody.addEventListener('click', async (e) => {
      if (isGuestMode()) return;
      const card = e.target.closest('.proj-card, .proj-row');
      if (!card || card._p19Bypass) return;
      // Ignore clicks on ⋯ overflow button, pin star, or any inner action button
      if (e.target.closest('.proj-actions, .p18-more-btn, .p18-pin-pill, button')) return;

      e.preventDefault();
      e.stopImmediatePropagation();
      if (navBusy) return;
      navBusy = true;

      const rawName = card.dataset.rawName || card.querySelector('.proj-name')?.textContent.trim() || '';
      const prettyName = humanize(rawName) || 'Opening Project';

      try {
        card.classList.add('p19-launching');
        const rootFile = await resolveRootFileForProject(rawName);

        showStage(prettyName, rootFile ? `Opening ${rootFile}` : 'Opening workspace...');
        if (rootFile) {
          activeRootRedirect = { project: rawName, rootFile, expires: Date.now() + 3200 };
        }

        if (motionOn()) await sleep(155);

        // Trigger the card's native click handler smoothly behind the frosted veil
        card._p19Bypass = true;
        card.click();
        card._p19Bypass = false;

        // Wait briefly for project files + root file to load, then double-check root file is open
        await sleep(motionOn() ? 190 : 80);
        if (rootFile && typeof currentProject !== 'undefined' && currentProject === rawName && typeof currentFile !== 'undefined' && currentFile !== rootFile) {
          activeRootRedirect = null;
          syncMainFileDropdown(rootFile);
          try { await window.openFile(rootFile); } catch {}
        }

        if (typeof cm !== 'undefined') cm.refresh();
        pulseWorkspaceEnter();
      } finally {
        card.classList.remove('p19-launching');
        hideStage();
        navBusy = false;
      }
    }, true);
  }

  // B. Switching Project via Top Bar #projectSelect Dropdown
  const projSelect = document.getElementById('projectSelect');
  if (projSelect) {
    projSelect.addEventListener('change', async () => {
      if (isGuestMode() || navBusy) return;
      const nextProj = projSelect.value;
      if (!nextProj) return;

      const rootFile = await resolveRootFileForProject(nextProj);
      if (rootFile) {
        activeRootRedirect = { project: nextProj, rootFile, expires: Date.now() + 3200 };
      }
      showStage(humanize(nextProj), rootFile ? `Opening ${rootFile}` : 'Switching project...');

      setTimeout(async () => {
        if (rootFile && typeof currentProject !== 'undefined' && currentProject === nextProj && typeof currentFile !== 'undefined' && currentFile !== rootFile) {
          activeRootRedirect = null;
          syncMainFileDropdown(rootFile);
          try { await window.openFile(rootFile); } catch {}
        }
        if (typeof cm !== 'undefined') cm.refresh();
        pulseWorkspaceEnter();
        hideStage();
      }, motionOn() ? 320 : 120);
    }, true);
  }

  // C. Clicking the Home TeX Logo in the Editor Header -> Cute Transition to Home Dashboard
  const header = document.querySelector('header');
  if (header) {
    header.addEventListener('click', async (e) => {
      if (isGuestMode()) return;
      const brandTrigger = e.target.closest('.brand-wrap, #brandWrap, #homeBtn, .brand-logo, .logo-badge');
      if (!brandTrigger || brandTrigger._p19Bypass) return;
      // Only intercept if we're currently in the Editor (Home Dashboard isn't already open)
      const homeEl = document.getElementById('homeOverlay');
      if (!homeEl || homeEl.classList.contains('open')) return;

      e.preventDefault();
      e.stopImmediatePropagation();
      if (navBusy) return;
      navBusy = true;

      try {
        showStage('LaTeX Studio', 'Your Projects');
        if (motionOn()) await sleep(150);

        brandTrigger._p19Bypass = true;
        brandTrigger.click();
        brandTrigger._p19Bypass = false;

        pulseHomeEnter();
        if (motionOn()) await sleep(130);
      } finally {
        hideStage();
        navBusy = false;
      }
    }, true);
  }

  // D. Clicking "Back to Editor →" inside Home Dashboard -> Smooth Glide Back to Editor
  const homeOverlay = document.getElementById('homeOverlay');
  if (homeOverlay) {
    homeOverlay.addEventListener('click', async (e) => {
      const btn = e.target.closest('button');
      if (!btn || btn._p19Bypass) return;
      const isBackBtn = /backToEditor|closeHome|homeClose|homeBack/i.test(btn.id || '')
        || /back to editor/i.test(btn.textContent || '');
      if (!isBackBtn) return;

      e.preventDefault();
      e.stopImmediatePropagation();
      if (navBusy) return;
      navBusy = true;

      try {
        const curFileShort = (typeof currentFile !== 'undefined' && currentFile)
          ? currentFile.split('/').pop()
          : 'Editor';
        const curProjPretty = (typeof currentProject !== 'undefined' && currentProject)
          ? humanize(currentProject)
          : 'Returning to Editor';

        showStage(curProjPretty, `Returning to ${curFileShort}`);
        if (motionOn()) await sleep(140);

        btn._p19Bypass = true;
        btn.click();
        btn._p19Bypass = false;

        if (typeof cm !== 'undefined') cm.refresh();
        pulseWorkspaceEnter();
        if (motionOn()) await sleep(110);
      } finally {
        hideStage();
        navBusy = false;
      }
    }, true);
  }

  // Initialize cleanly after all earlier packs mount
  setTimeout(() => {
    hookOpenFileAndLoadProjects();
    refreshRootMap();
  }, 220);
})();
