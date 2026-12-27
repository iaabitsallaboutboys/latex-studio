(() => {
  const MODE_KEY = 'latex_compile_mode_v2';
  const ENG_KEY = 'latex_compile_engine_v2';
  const OFFLINE_KEY = 'latex_turbo_offline_cache_v1';
  const COMPAT_KEY = 'latex_turbo_auto_compat_v1';

  let compileMode = localStorage.getItem(MODE_KEY) || 'smart'; // 'smart' | 'draft' | 'full'
  if (!['smart', 'draft', 'full'].includes(compileMode)) compileMode = 'smart';
  let enginePref = localStorage.getItem(ENG_KEY) || 'auto'; // 'auto' | 'pdflatex' | 'tectonic'
  let offlineCache = localStorage.getItem(OFFLINE_KEY) !== '0';
  let autoCompat = localStorage.getItem(COMPAT_KEY) !== '0';
  let nextForceFull = false;
  let lastTurbo = null;

  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const fmtTime = (ms) => {
    const n = Number(ms) || 0;
    if (n < 100) return `${n}ms`;
    return `${(n / 1000).toFixed(n < 1000 ? 2 : 1)}s`;
  };

  const style = document.createElement('style');
  style.textContent = `
    .tb-legacy-hidden { display: none !important; }

    #turboModeBtn {
      display: inline-flex !important;
      align-items: center;
      gap: 4px;
      height: 28px;
      padding: 0 9px !important;
      border-radius: 7px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text);
      font-size: 11.8px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease, transform 0.14s cubic-bezier(0.34,1.56,0.64,1);
    }
    #turboModeBtn:hover { background: var(--panel-2); }
    #turboModeBtn.mode-smart { color: var(--accent-hover, #6366f1); }
    #turboModeBtn.mode-draft {
      background: rgba(245, 158, 11, 0.14);
      border-color: rgba(245, 158, 11, 0.36);
      color: #d97706;
    }
    [data-theme="dark"] #turboModeBtn.mode-draft { color: #fbbf24; }
    #turboModeBtn.mode-full {
      background: rgba(16, 185, 129, 0.14);
      border-color: rgba(16, 185, 129, 0.35);
      color: #059669;
    }
    [data-theme="dark"] #turboModeBtn.mode-full { color: #34d399; }

    #turboPop {
      position: fixed;
      z-index: 165;
      width: 336px;
      max-width: calc(100vw - 20px);
      max-height: calc(100vh - 76px);
      overflow-y: auto;
      overflow-x: hidden;
      box-sizing: border-box;
      padding: 13px 14px;
      border-radius: 14px;
      background: rgba(16, 20, 30, 0.97);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--border-strong);
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.58);
      display: none;
      flex-direction: column;
      gap: 10px;
      font-size: 12px;
      color: var(--text);
    }
    [data-theme="light"] #turboPop {
      background: rgba(255, 255, 255, 0.98);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 18px 44px rgba(15, 23, 42, 0.16);
    }
    #turboPop.open {
      display: flex;
      animation: lsMenuUnfurl 0.17s cubic-bezier(0.34,1.56,0.64,1) both;
    }

    #turboPop .tb-modes {
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: 100%;
    }
    #turboPop .tb-mode-card {
      width: 100% !important;
      height: auto !important;
      min-height: 0 !important;
      padding: 9px 11px !important;
      margin: 0 !important;
      border-radius: 10px !important;
      border: 1px solid var(--border) !important;
      background: var(--bg) !important;
      color: var(--text) !important;
      display: flex !important;
      align-items: flex-start !important;
      justify-content: flex-start !important;
      gap: 10px !important;
      text-align: left !important;
      white-space: normal !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
      flex-shrink: 0 !important;
      cursor: pointer;
      transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.14s cubic-bezier(0.34,1.56,0.64,1);
    }
    #turboPop .tb-mode-card:hover {
      border-color: var(--border-strong) !important;
      background: var(--panel-2) !important;
    }
    #turboPop .tb-mode-card.active {
      border-color: var(--accent, #6366f1) !important;
      background: var(--accent-soft, rgba(99, 102, 241, 0.13)) !important;
    }
    #turboPop .tb-mode-card > span {
      flex-shrink: 0;
      line-height: 1.2;
      margin-top: 1px;
    }
    #turboPop .tb-mode-card > div {
      flex: 1 1 auto;
      min-width: 0;
      white-space: normal !important;
      word-break: break-word;
    }
    #turboPop .tb-mode-card b {
      display: block;
      font-size: 12.3px;
      font-weight: 650;
      color: var(--text);
      line-height: 1.3;
      white-space: normal !important;
    }
    #turboPop .tb-mode-card > div > span {
      display: block;
      font-size: 10.9px;
      color: var(--muted);
      line-height: 1.4;
      margin-top: 2px;
      white-space: normal !important;
    }

    #turboPop .tb-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    #turboPop .tb-mcard {
      padding: 6px 5px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      text-align: center;
    }
    #turboPop .tb-mcard b { display: block; font-size: 13.5px; font-variant-numeric: tabular-nums; color: var(--text); }
    #turboPop .tb-mcard span { font-size: 10px; color: var(--muted); }

    #turboPop .tb-eng-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11.5px;
      color: var(--muted);
    }
    #turboPop .tb-eng-pills { display: inline-flex; gap: 4px; }
    #turboPop .tb-epill {
      height: 25px !important;
      padding: 0 8px !important;
      border-radius: 7px !important;
      border: 1px solid var(--border) !important;
      background: var(--bg) !important;
      color: var(--muted) !important;
      font-size: 10.8px !important;
      font-weight: 600 !important;
      cursor: pointer;
    }
    #turboPop .tb-epill.active {
      background: var(--accent-soft, rgba(99, 102, 241, 0.15)) !important;
      border-color: var(--accent, #6366f1) !important;
      color: var(--accent-hover, #6366f1) !important;
    }
    #turboPop .tb-epill:disabled { opacity: 0.4; cursor: not-allowed; }

    #turboPop .tb-opt {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 11.6px;
      color: var(--text);
      cursor: pointer;
    }
    #turboPop .tb-opt > span { flex: 1; min-width: 0; line-height: 1.35; }
    #turboPop .tb-opt small { display: block; font-size: 10.3px; color: var(--muted); margin-top: 1px; }
    #turboPop .tb-opt input[type="checkbox"] {
      -webkit-appearance: none;
      appearance: none;
      position: relative;
      width: 34px;
      height: 20px;
      border-radius: 99px;
      background: var(--panel-3, rgba(148, 163, 184, 0.3));
      border: 1px solid var(--border-strong);
      cursor: pointer;
      outline: none;
      flex-shrink: 0;
      transition: background-color 0.18s ease, border-color 0.18s ease;
    }
    #turboPop .tb-opt input[type="checkbox"]::before {
      content: "";
      position: absolute;
      top: 2px;
      left: 2px;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
      transition: transform 0.22s cubic-bezier(0.34,1.56,0.64,1);
    }
    #turboPop .tb-opt input[type="checkbox"]:checked {
      background: var(--accent, #6366f1);
      border-color: var(--accent, #6366f1);
    }
    #turboPop .tb-opt input[type="checkbox"]:checked::before {
      transform: translateX(14px);
    }

    #turboPop #tbForceFullBtn {
      width: 100% !important;
      height: 32px !important;
      flex-shrink: 0 !important;
    }
    #turboPop .tb-hist { display: flex; flex-wrap: wrap; gap: 4px; }
    #turboPop .tb-chip {
      font-family: monospace;
      font-size: 10.2px;
      padding: 2px 6px;
      border-radius: 6px;
      background: var(--panel-2);
      border: 1px solid var(--border);
      color: var(--muted);
    }
  `;
  document.head.appendChild(style);

  // Unified Compile Mode Pill
  const modeBtn = document.createElement('button');
  modeBtn.id = 'turboModeBtn';
  modeBtn.type = 'button';
  modeBtn.title = 'Compile Speed & Mode (Smart / Quick Draft / Final Full)';

  function updateModePill() {
    modeBtn.className = `mode-${compileMode}`;
    if (compileMode === 'draft') {
      modeBtn.innerHTML = '<span>&#128640; Draft</span><svg class="ic" style="width:11px;height:11px;opacity:.7;" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>';
    } else if (compileMode === 'full') {
      modeBtn.innerHTML = '<span>&#10024; Full</span><svg class="ic" style="width:11px;height:11px;opacity:.7;" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>';
    } else {
      modeBtn.innerHTML = '<span>&#9889; Smart</span><svg class="ic" style="width:11px;height:11px;opacity:.7;" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>';
    }
  }

  function mountUnifiedModePill() {
    if (document.getElementById('turboModeBtn')) return;
    const compileBtn = document.getElementById('compileBtn');
    const segGroup = compileBtn?.closest('.seg-group') || compileBtn?.parentElement;
    if (!segGroup) return;

    // Hide the confusing legacy "Fast" button inside the compile cluster (kept in DOM for backwards compatibility)
    const btns = [...segGroup.querySelectorAll('button')];
    const legacyFast = btns.find(b => b !== compileBtn && /\bfast\b/i.test((b.textContent || '') + ' ' + (b.id || '')));
    if (legacyFast) {
      legacyFast.classList.add('tb-legacy-hidden');
      segGroup.insertBefore(modeBtn, legacyFast);
    } else if (compileBtn && compileBtn.nextSibling) {
      segGroup.insertBefore(modeBtn, compileBtn.nextSibling);
    } else {
      segGroup.appendChild(modeBtn);
    }
    updateModePill();
  }

  // Inject unified compileMode + enginePref + live speed badge via LSBus
  if (window.LSBus) {
    window.LSBus.intercept('before-compile', (parsed) => {
      parsed.activeFile = typeof currentFile !== 'undefined' ? currentFile : '';
      parsed.compileMode = nextForceFull ? 'full' : compileMode;
      parsed.enginePref = enginePref;
      parsed.offlineCache = offlineCache;
      parsed.autoCompat = autoCompat;
      parsed.fast = (parsed.compileMode !== 'full');
      if (nextForceFull) parsed.forceFull = true;
      nextForceFull = false;
      return parsed;
    }, 10);

    window.LSBus.on('after-compile', ({ data }) => {
      if (data && data.turbo) {
        lastTurbo = data.turbo;
        if (typeof window.__lsUpdateLiveStatus === 'function') {
          window.__lsUpdateLiveStatus({ turbo: data.turbo });
        }
        if (!data.ok || data.cancelled || data.needsOnline) return;
        const extra = data.turbo.downloadedPkgs > 0
          ? `+${data.turbo.downloadedPkgs} pkgs`
          : (data.turbo.passes ? `${data.turbo.passes}p` : data.turbo.modeLabel);
        const badge = data.turbo.cacheHit
          ? `⚡ ${fmtTime(data.turbo.durationMs)} · Cached`
          : `⚡ ${fmtTime(data.turbo.durationMs)} · ${data.turbo.modeLabel}`;
        setTimeout(() => {
          const stTxt = document.getElementById('statusText');
          if (stTxt && !/error|fail|offline|internet|missing|setup|cancel/i.test(stTxt.textContent || '')) {
            stTxt.textContent = badge;
            const sp = document.getElementById('statusPill');
            if (sp) sp.title = `${badge} (${extra}) — tap for live status & details`;
          }
        }, 90);
      }
    }, 30);
  }

  // Auto-upgrade to Final Full before exporting or sharing PDF/Word if user was in Quick Draft
  document.addEventListener('click', (e) => {
    const expAct = e.target.closest?.('#ergExportMenu [data-act="pdf"], #ergExportMenu [data-act="docx"], #ergExportMenu [data-share="pdf"], #ergExportMenu [data-share="docx"], #docxRunBtn, #docxShareBtn');
    if (expAct && compileMode === 'draft') {
      compileMode = 'smart';
      localStorage.setItem(MODE_KEY, 'smart');
      updateModePill();
      nextForceFull = true;
    }
  }, true);

  // Unified Frosted Popover (opened ONLY by clicking ⚡ Smart ▾ compile mode toggle)
  const pop = document.createElement('div');
  pop.id = 'turboPop';
  document.body.appendChild(pop);

  let turboPopSeq = 0;
  async function openTurboPop(anchor) {
    if (pop.classList.contains('open')) { turboPopSeq++; pop.classList.remove('open'); return; }
    document.getElementById('lsStatusPop')?.classList.remove('open');
    document.getElementById('statusPill')?.setAttribute('aria-expanded', 'false');
    document.getElementById('lsNetPopover')?.classList.remove('open');
    document.getElementById('lsWasmPopover')?.classList.remove('open');
    const mySeq = ++turboPopSeq;
    let info = null;
    if (typeof currentProject !== 'undefined' && currentProject) {
      try {
        const r = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/turbo-stats`);
        if (r.ok) info = await r.json();
      } catch {}
    }
    if (mySeq !== turboPopSeq) return;

    const caps = info?.caps || {};
    const st = info?.stats || { lastMs: lastTurbo?.durationMs || 0, avgMs: 0, cacheHits: 0, recent: [] };
    const recentHtml = (st.recent || []).slice(0, 4).map(x => `<span class="tb-chip">${fmtTime(x.ms)} · ${esc(x.mode)}${x.dl ? ` (+${x.dl}dl)` : (x.passes ? ` (${x.passes}p)` : '')}</span>`).join('')
      || '<span style="color:var(--faint);font-size:10.8px;">Compile once to benchmark.</span>';

    pop.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <b style="font-size:13px;">&#9889; Compile Mode</b>
        <span style="font-size:10.5px;color:${info?.warmBundleCache ? 'var(--success)' : 'var(--muted)'};">
          ${info?.warmBundleCache ? '● Offline Ready' : 'Online'}
        </span>
      </div>

      <div class="tb-modes">
        <button type="button" class="tb-mode-card ${compileMode === 'smart' ? 'active' : ''}" data-m="smart">
          <span style="font-size:15px;">&#9889;</span>
          <div>
            <b>Smart (Recommended)</b>
            <span>Instant cache on no-change · auto 1-pass on text edits · auto multi-pass when headings or refs change.</span>
          </div>
        </button>
        <button type="button" class="tb-mode-card ${compileMode === 'draft' ? 'active' : ''}" data-m="draft">
          <span style="font-size:15px;">&#128640;</span>
          <div>
            <b>Quick Draft</b>
            <span>Compiles only your active chapter &amp; collapses Beamer overlays into handout slides for rapid editing.</span>
          </div>
        </button>
        <button type="button" class="tb-mode-card ${compileMode === 'full' ? 'active' : ''}" data-m="full">
          <span style="font-size:15px;">&#10024;</span>
          <div>
            <b>Final Full</b>
            <span>Clean multi-pass build of all chapters, overlays, TOC, and citations.</span>
          </div>
        </button>
      </div>

      ${caps.hasPdflatex ? `<div class="tb-eng-row">
        <span>Engine:</span>
        <div class="tb-eng-pills">
          <button type="button" class="tb-epill ${enginePref === 'auto' ? 'active' : ''}" data-e="auto">Auto</button>
          <button type="button" class="tb-epill ${enginePref === 'pdflatex' ? 'active' : ''}" data-e="pdflatex">pdfLaTeX</button>
          <button type="button" class="tb-epill ${enginePref === 'tectonic' ? 'active' : ''}" data-e="tectonic">Tectonic</button>
        </div>
      </div>` : ''}

      <div class="tb-metrics">
        <div class="tb-mcard"><b>${st.lastMs ? fmtTime(st.lastMs) : '–'}</b><span>Last Build</span></div>
        <div class="tb-mcard"><b>${st.avgMs ? fmtTime(st.avgMs) : '–'}</b><span>Average</span></div>
        <div class="tb-mcard"><b>${st.cacheHits || 0}</b><span>Instant Hits</span></div>
      </div>

      <label class="tb-opt">
        <span>Offline Package Cache<small>Skip network checks once project packages are cached</small></span>
        <input id="tbOptOffline" type="checkbox" ${offlineCache ? 'checked' : ''} style="accent-color:var(--accent);" />
      </label>
      <label class="tb-opt">
        <span>Auto-Adapt Prism / LuaLaTeX<small>Fixes bidi=basic, subfolder images &amp; flattened paths</small></span>
        <input id="tbOptCompat" type="checkbox" ${autoCompat ? 'checked' : ''} style="accent-color:var(--accent);" />
      </label>

      ${(st.lastCompatFixes && st.lastCompatFixes.length) ? `<div style="padding:6px 8px;border-radius:8px;background:var(--accent-soft);border:1px solid rgba(99,102,241,0.28);font-size:10.5px;line-height:1.4;max-height:74px;overflow-y:auto;"><b>Auto-Adapted:</b><br>${st.lastCompatFixes.map(x => '• ' + esc(x)).join('<br>')}</div>` : ''}

      <div class="tb-hist">${recentHtml}</div>

      <button id="tbForceFullBtn" type="button" class="primary" style="height:30px;font-size:12px;">&#8635; Force Clean Full Rebuild</button>
    `;

    pop.querySelectorAll('.tb-mode-card').forEach(btn => {
      btn.onclick = () => {
        const nextMode = btn.dataset.m;
        const changed = nextMode !== compileMode;
        compileMode = nextMode;
        localStorage.setItem(MODE_KEY, compileMode);
        updateModePill();
        pop.classList.remove('open');
        if (changed && typeof window.saveAndCompile === 'function') window.saveAndCompile(false);
      };
    });

    pop.querySelectorAll('.tb-epill').forEach(btn => {
      btn.onclick = () => {
        if (btn.disabled) return;
        enginePref = btn.dataset.e;
        localStorage.setItem(ENG_KEY, enginePref);
        pop.classList.remove('open');
        if (typeof window.saveAndCompile === 'function') window.saveAndCompile(false);
      };
    });

    document.getElementById('tbOptOffline').onchange = (e) => {
      offlineCache = e.target.checked;
      localStorage.setItem(OFFLINE_KEY, offlineCache ? '1' : '0');
    };
    document.getElementById('tbOptCompat').onchange = (e) => {
      autoCompat = e.target.checked;
      localStorage.setItem(COMPAT_KEY, autoCompat ? '1' : '0');
    };
    document.getElementById('tbForceFullBtn').onclick = async () => {
      pop.classList.remove('open');
      nextForceFull = true;
      if (typeof currentProject !== 'undefined' && currentProject) {
        await fetch(`/api/projects/${encodeURIComponent(currentProject)}/turbo-clear-cache`, { method: 'POST' }).catch(() => {});
      }
      if (typeof window.saveAndCompile === 'function') window.saveAndCompile(false);
    };

    const r = anchor.getBoundingClientRect();
    pop.classList.add('open');
    const pw = pop.offsetWidth || 336;
    pop.style.top = (r.bottom + 7) + 'px';
    pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 10)) + 'px';
  }

  modeBtn.onclick = (e) => { e.stopPropagation(); openTurboPop(modeBtn); };
  document.addEventListener('click', (e) => {
    if (pop.classList.contains('open') && !pop.contains(e.target) && !e.target.closest?.('#turboModeBtn')) {
      pop.classList.remove('open');
    }
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') pop.classList.remove('open'); }, true);

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(mountUnifiedModePill, 25);
  } else {
    setTimeout(mountUnifiedModePill, 220);
  }
})();
