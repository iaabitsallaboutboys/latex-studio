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

  let latestRoots = { project: null, recommended: null, roots: [], fragments: [] };

  function updateExplorerRootBadge(rootFile) {
    document.querySelectorAll('#fileList .file-root-badge').forEach(b => b.remove());
    if (!rootFile) return;
    const row = [...document.querySelectorAll('#fileList .file-item')].find(el => el.dataset.name === rootFile);
    if (!row) return;
    const delBtn = row.querySelector('.file-del');
    const badge = document.createElement('span');
    badge.className = 'file-root-badge';
    badge.title = 'Master file compiled by Tectonic';
    badge.textContent = 'ROOT';
    row.insertBefore(badge, delBtn || null);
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

      const roots = data.roots || [];
      const fragments = data.fragments || [];
      const recommended = data.recommended || roots[0] || fragments[0] || '';
      latestRoots = { project: proj, recommended, roots, fragments };

      const prefs = loadPrefs();
      const savedPref = prefs[proj];

      // Prioritize: 1) saved user root choice (if still a valid root), 2) auto-detected master root
      let chosen = recommended;
      if (savedPref && roots.includes(savedPref)) {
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
        updateExplorerRootBadge(chosen);
      }
    } catch {}
  }

  // Remember explicit user changes to mainFileSelect
  const mainSel = document.getElementById('mainFileSelect');
  if (mainSel) {
    mainSel.addEventListener('change', () => {
      if (!currentProject || !mainSel.value) return;
      const picked = mainSel.value;
      if (latestRoots.roots.includes(picked)) {
        savePref(currentProject, picked);
        updateExplorerRootBadge(picked);
        setStatus(`Root set: ${picked.split('/').pop()}`, 'ok');
      } else if (latestRoots.recommended) {
        setStatus(`Fragment — Compile will route to ${latestRoots.recommended.split('/').pop()}`, '');
      }
    });
  }

  // Wrap loadFiles() so every project switch / upload / zip import prioritizes the real root file
  const origLoadFiles9 = window.loadFiles;
  if (typeof origLoadFiles9 === 'function') {
    window.loadFiles = async function() {
      await origLoadFiles9();
      await syncSmartMainSelect();
    };
  }

  // Intercept /compile responses to reflect any server-side auto-root redirect cleanly
  const origFetch9 = window.fetch.bind(window);
  window.fetch = async function(input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const res = await origFetch9(input, init);
    if (url.includes('/api/projects/') && url.endsWith('/compile')) {
      try {
        const data = await res.clone().json();
        if (data && data.actualMainFile) {
          const sel = document.getElementById('mainFileSelect');
          if (sel && [...sel.options].some(o => o.value === data.actualMainFile)) {
            sel.value = data.actualMainFile;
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
      } catch {}
    }
    return res;
  };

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
