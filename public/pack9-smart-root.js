(() => {
  const PREF_KEY = 'latex_project_root_prefs_v1';
  const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}'); } catch { return {}; } };
  const savePref = (proj, file) => {
    if (!proj || !file) return;
    const map = loadPrefs();
    map[proj] = file;
    localStorage.setItem(PREF_KEY, JSON.stringify(map));
  };

  const style = document.createElement('style');
  style.textContent = `
    .file-root-badge {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.05em;
      padding: 1px 5px;
      border-radius: 99px;
      background: rgba(52, 211, 153, 0.16);
      border: 1px solid rgba(52, 211, 153, 0.42);
      color: #6ee7b7;
      flex-shrink: 0;
    }
    [data-theme="light"] .file-root-badge {
      background: #d1fae5;
      border-color: #10b981;
      color: #065f46;
    }
  `;
  document.head.appendChild(style);

  let latestRoots = { project: null, recommended: null, autoRecommended: null, manualRoot: null, roots: [], fragments: [], standaloneRoots: [] };

  function updateExplorerRootBadge(rootFile) {
    document.querySelectorAll('#fileList .file-root-badge').forEach(b => b.remove());
    if (!rootFile) return;
    const row = [...document.querySelectorAll('#fileList .file-item')].find(el => el.dataset.name === rootFile);
    if (!row) return;
    const anchor = row.querySelector('.ft-more-btn, .ft-item-acts, .file-del');
    const badge = document.createElement('span');
    badge.className = 'file-root-badge';
    badge.title = 'Master file compiled by Tectonic';
    badge.textContent = 'ROOT';
    row.insertBefore(badge, anchor || null);
  }

  function applyRootResponse(proj, data, sel) {
    const roots = data.roots || [];
    const fragments = data.fragments || [];
    const standaloneRoots = Array.isArray(data.standaloneRoots) ? data.standaloneRoots : roots;
    const autoRecommended = data.autoRecommended || roots[0] || fragments[0] || '';
    const manualRoot = data.manualRoot || null;
    const recommended = data.recommended || autoRecommended;
    latestRoots = { project: proj, recommended, autoRecommended, manualRoot, roots, fragments, standaloneRoots };

    const prefs = loadPrefs();
    const savedPref = prefs[proj];

    // Prioritize: 1) server-persisted manual root, 2) saved localStorage choice (if valid root), 3) auto-detected master root
    let chosen = recommended;
    if (manualRoot && (roots.includes(manualRoot) || fragments.includes(manualRoot))) {
      chosen = manualRoot;
      savePref(proj, manualRoot);
    } else if (savedPref && roots.includes(savedPref)) {
      chosen = savedPref;
    } else if (!roots.length && savedPref && fragments.includes(savedPref)) {
      chosen = savedPref;
    }

    sel.innerHTML = '';
    if (roots.length) {
      const grp = document.createElement('optgroup');
      grp.label = 'Master / Compilable (.tex)';
      roots.forEach(f => {
        const opt = document.createElement('option');
        opt.value = f;
        opt.textContent = (f === recommended && roots.length > 1) ? `★ ${f}` : f;
        grp.appendChild(opt);
      });
      sel.appendChild(grp);
    }
    if (fragments.length) {
      const grp = document.createElement('optgroup');
      grp.label = 'Chapter Fragments (auto-routes to root)';
      fragments.forEach(f => {
        const opt = document.createElement('option');
        opt.value = f;
        opt.textContent = f;
        grp.appendChild(opt);
      });
      sel.appendChild(grp);
    }

    if (chosen) {
      sel.value = chosen;
      sel.title = `Master compile file: ${chosen}`;
      if (typeof sel._lsSyncBtn === 'function') sel._lsSyncBtn();
      updateExplorerRootBadge(chosen);
    }
    return chosen;
  }

  async function syncSmartMainSelect(forceProject = null) {
    const proj = forceProject || currentProject;
    const sel = document.getElementById('mainFileSelect');
    if (!proj || !sel) return;

    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(proj)}/root-tex`);
      if (!res.ok) return;
      const data = await res.json();
      if (proj !== currentProject) return;
      applyRootResponse(proj, data, sel);
    } catch {}
  }

  window.getProjectRootInfo = () => ({
    ...latestRoots,
    currentRoot: document.getElementById('mainFileSelect')?.value || latestRoots.recommended || ''
  });

  window.setProjectRootFile = async function(filePath, { resetAuto = false } = {}) {
    if (!currentProject) return false;
    if (!resetAuto && filePath) {
      const knownStandalone = Array.isArray(latestRoots.standaloneRoots) ? latestRoots.standaloneRoots : [];
      if (latestRoots.project === currentProject && knownStandalone.length && !knownStandalone.includes(filePath)) {
        const msg = `"${filePath}" has no \\documentclass declaration. Tectonic normally compiles a master root file that contains \\documentclass{...}. Set it as the compile root anyway?`;
        const ok = await (window.lsConfirm
          ? window.lsConfirm(msg, { title: 'Set Fragment as Root?', okText: 'Set as Root' })
          : confirm(msg));
        if (!ok) return false;
      }
    }

    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/root-tex`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rootFile: resetAuto ? null : filePath })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        if (window.lsAlert) await window.lsAlert(data.error || 'Could not update root file.');
        else alert(data.error || 'Could not update root file.');
        return false;
      }

      const prefs = loadPrefs();
      if (resetAuto) {
        delete prefs[currentProject];
        localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
      } else if (data.recommended) {
        savePref(currentProject, data.recommended);
      }

      await syncSmartMainSelect();
      window.dispatchEvent(new CustomEvent('ls:root-changed', {
        detail: { project: currentProject, rootFile: data.recommended }
      }));
      const shortName = (data.recommended || filePath || '').split('/').pop();
      setStatus(resetAuto ? `Root reset to auto (${shortName})` : `Root set: ${shortName}`, 'ok');
      return true;
    } catch {
      if (window.lsAlert) await window.lsAlert('Could not update root file.');
      return false;
    }
  };

  // Remember explicit user changes to mainFileSelect
  const mainSel = document.getElementById('mainFileSelect');
  if (mainSel) {
    mainSel.addEventListener('change', async () => {
      if (!currentProject || !mainSel.value) return;
      const picked = mainSel.value;
      const knownStandalone = Array.isArray(latestRoots.standaloneRoots) ? latestRoots.standaloneRoots : latestRoots.roots;
      if (knownStandalone.includes(picked) || latestRoots.roots.includes(picked)) {
        savePref(currentProject, picked);
        updateExplorerRootBadge(picked);
        try {
          await fetch(`/api/projects/${encodeURIComponent(currentProject)}/root-tex`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rootFile: picked })
          });
          latestRoots.manualRoot = picked;
          latestRoots.recommended = picked;
        } catch {}
        window.dispatchEvent(new CustomEvent('ls:root-changed', {
          detail: { project: currentProject, rootFile: picked }
        }));
        setStatus(`Root set: ${picked.split('/').pop()}`, 'ok');
      } else if (latestRoots.recommended) {
        setStatus(`Fragment — Compile will route to ${latestRoots.recommended.split('/').pop()}`, '');
      }
    });
  }

  // Refresh smart root dropdown after every project switch / upload / zip import
  if (window.LSBus) {
    window.LSBus.on('files-loaded', async () => {
      await syncSmartMainSelect();
    }, 10);

    // Reflect any server-side auto-root redirect cleanly after compile
    window.LSBus.on('after-compile', ({ data }) => {
      if (data && data.actualMainFile) {
        const sel = document.getElementById('mainFileSelect');
        if (sel && [...sel.options].some(o => o.value === data.actualMainFile)) {
          sel.value = data.actualMainFile;
          if (typeof sel._lsSyncBtn === 'function') sel._lsSyncBtn();
          savePref(currentProject, data.actualMainFile);
          updateExplorerRootBadge(data.actualMainFile);
        }
        if (data.autoSwitchedFrom && data.ok && !data.turbo) {
          const shortRoot = data.actualMainFile.split('/').pop();
          const secs = typeof data.durationMs === 'number' ? ` · ${(data.durationMs / 1000).toFixed(1)}s` : '';
          setTimeout(() => {
            const st = document.getElementById('statusText');
            if (st) st.textContent = `${shortRoot}${secs}`;
          }, 90);
        }
      }
    }, 10);
  }

  // Run once on initial page boot once project loads
  let tries = 0;
  const initTick = setInterval(() => {
    tries++;
    if (currentProject) {
      clearInterval(initTick);
      syncSmartMainSelect();
    } else if (tries > 50) {
      clearInterval(initTick);
    }
  }, 100);
})();
