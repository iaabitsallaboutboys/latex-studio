(() => {
  const PIN_KEY = 'latex_pinned_projects_v1';
  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  const loadPins = () => {
    try { const a = JSON.parse(localStorage.getItem(PIN_KEY) || '[]'); return new Set(Array.isArray(a) ? a : []); }
    catch { return new Set(); }
  };
  const savePins = (set) => {
    try { localStorage.setItem(PIN_KEY, JSON.stringify([...set])); } catch {}
  };

  let pinnedSet = loadPins();
  let activeFilter = 'All';
  let enrichCache = {};
  let savedTemplates = [];
  let shelfExpanded = false;

  const style = document.createElement('style');
  style.textContent = `
    /* =====================================================================
       PACK 18: HOME DASHBOARD POLISH (Cards, ⋯ Overflow, Filters, Templates)
       ===================================================================== */
    :root {
      --p18-ease: cubic-bezier(0.22, 1, 0.36, 1);
      --p18-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    @keyframes p18CardIn {
      from { opacity: 0; transform: translateY(10px) scale(0.985); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes p18MenuPop {
      from { opacity: 0; transform: translateY(-6px) scale(0.95); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* 1. Filter Strip & My Templates Toggle */
    .p18-filter-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin: 0;
      padding: 10px 22px 8px;
      border-bottom: 1px solid var(--border);
      background: var(--panel);
    }
    .p18-chips {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .p18-chip {
      height: 28px;
      padding: 0 11px;
      border-radius: 99px;
      border: 1px solid var(--border);
      background: var(--panel);
      color: var(--muted);
      font-size: 12px;
      font-weight: 500;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      cursor: pointer;
      transition: background-color 0.16s var(--p18-ease), border-color 0.16s var(--p18-ease), color 0.16s ease, transform 0.14s var(--p18-spring);
    }
    .p18-chip:hover {
      color: var(--text);
      border-color: var(--border-strong);
      transform: translateY(-1px);
    }
    .p18-chip.active {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent-hover);
      font-weight: 600;
    }
    [data-theme="light"] .p18-chip {
      background: #ffffff;
      border-color: rgba(15, 23, 42, 0.1);
    }
    [data-theme="light"] .p18-chip.active {
      background: var(--accent-light);
      border-color: var(--accent);
      color: var(--accent-dark);
    }
    .p18-chip-cnt {
      font-size: 10.5px;
      opacity: 0.72;
      font-variant-numeric: tabular-nums;
    }

    /* 2. Elevated Project Cards & Subtle Active State (Replaces Loud Purple Border) */
    #homeBody .proj-card {
      position: relative;
      border-radius: 13px !important;
      border: 1px solid var(--border) !important;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);
      transition: transform 0.22s var(--p18-ease), box-shadow 0.22s var(--p18-ease), border-color 0.22s ease !important;
      animation: p18CardIn 0.26s var(--p18-ease) both;
      animation-delay: var(--p18-delay, 0ms);
    }
    [data-theme="light"] #homeBody .proj-card {
      background: #ffffff;
      border-color: rgba(15, 23, 42, 0.1) !important;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.045);
    }
    #homeBody .proj-card:hover {
      transform: translateY(-4px);
      border-color: rgba(var(--accent-rgb), 0.42) !important;
      box-shadow: 0 14px 32px rgba(15, 23, 42, 0.16);
    }
    [data-theme="light"] #homeBody .proj-card:hover {
      box-shadow: 0 14px 32px rgba(15, 23, 42, 0.10), 0 2px 6px rgba(var(--accent-rgb), 0.08);
    }
    #homeBody .proj-card.active,
    #homeBody .proj-card.current,
    #homeBody .proj-card.p18-is-current {
      border-color: rgba(var(--accent-rgb), 0.48) !important;
      box-shadow: 0 0 0 1px rgba(var(--accent-rgb), 0.18), 0 8px 24px rgba(var(--accent-rgb), 0.13) !important;
    }

    /* Gentle thumbnail zoom on hover */
    #homeBody .proj-card .proj-thumb,
    #homeBody .proj-card .proj-preview {
      overflow: hidden;
      position: relative;
      z-index: 1;
      isolation: isolate;
    }
    #homeBody .proj-card .proj-thumb canvas,
    #homeBody .proj-card .proj-thumb img,
    #homeBody .proj-card .proj-preview canvas,
    #homeBody .proj-card .proj-preview img,
    #homeBody .proj-card .proj-thumb .proj-thumb-skeleton,
    #homeBody .proj-card .proj-thumb .proj-empty-paper {
      z-index: 1;
    }
    #homeBody .proj-card .proj-badge {
      position: absolute;
      z-index: 10;
      pointer-events: none;
    }
    #homeBody .proj-card .card-pending-tag {
      position: relative;
      z-index: 10;
      pointer-events: none;
    }
    #homeBody .proj-card .proj-thumb canvas,
    #homeBody .proj-card .proj-thumb img,
    #homeBody .proj-card .proj-preview canvas,
    #homeBody .proj-card .proj-preview img,
    #homeBody .proj-card .proj-empty-paper .proj-paper-sheet,
    #homeBody .proj-card .proj-thumb-skeleton .proj-skel-sheet {
      transition: transform 0.34s var(--p18-ease), border-color 0.22s ease, box-shadow 0.22s ease;
    }
    #homeBody .proj-card:hover .proj-thumb canvas,
    #homeBody .proj-card:hover .proj-thumb img,
    #homeBody .proj-card:hover .proj-preview canvas,
    #homeBody .proj-card:hover .proj-preview img {
      transform: scale(1.038);
    }
    #homeBody .proj-card:hover .proj-empty-paper .proj-paper-sheet {
      transform: translateY(-2px) scale(1.03);
      border-color: rgba(var(--accent-rgb), 0.36);
      box-shadow: 0 12px 26px rgba(15, 23, 42, 0.24);
    }
    [data-theme="light"] #homeBody .proj-card:hover .proj-empty-paper .proj-paper-sheet {
      border-color: rgba(var(--accent-rgb), 0.28);
      box-shadow: 0 10px 22px rgba(var(--accent-rgb), 0.12);
    }

    /* Status Corner Badges (Current + Pin Star) */
    .p18-corner-pills {
      position: absolute;
      top: 9px;
      left: 9px;
      z-index: 10;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      pointer-events: none;
    }
    .p18-cur-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      height: 21px;
      padding: 0 8px;
      border-radius: 99px;
      background: rgba(15, 23, 42, 0.78);
      backdrop-filter: blur(8px);
      color: #ffffff;
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.01em;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.22);
    }
    .p18-cur-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #34d399;
      box-shadow: 0 0 6px #34d399;
    }
    .p18-pin-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: rgba(245, 158, 11, 0.92);
      color: #ffffff;
      font-size: 11px;
      box-shadow: 0 2px 8px rgba(245, 158, 11, 0.35);
      pointer-events: auto;
      cursor: pointer;
      border: none;
      padding: 0;
      transition: transform 0.16s var(--p18-spring);
    }
    .p18-pin-pill:hover { transform: scale(1.12); }

    /* Color-Coded Type Badges */
    .p18-badge-thesis {
      background: rgba(var(--accent-rgb), 0.9) !important;
      color: #ffffff !important;
    }
    .p18-badge-beamer {
      background: rgba(217, 119, 6, 0.92) !important;
      color: #ffffff !important;
    }
    .p18-badge-article {
      background: rgba(5, 150, 105, 0.9) !important;
      color: #ffffff !important;
    }
    .p18-badge-report,
    .p18-badge-book {
      background: rgba(2, 132, 199, 0.9) !important;
      color: #ffffff !important;
    }
    .p18-badge-worksheet {
      background: rgba(225, 29, 72, 0.88) !important;
      color: #ffffff !important;
    }

    /* 3. Collapse 5 Inline Action Buttons into One Clean ⋯ Button -> Full-Width Titles! */
    #homeBody .proj-card .proj-actions > button:not(.p18-more-btn),
    #homeBody .proj-row .proj-actions > button:not(.p18-more-btn) {
      display: none !important;
    }
    #homeBody .proj-card .proj-actions,
    #homeBody .proj-row .proj-actions {
      gap: 0 !important;
      flex-shrink: 0 !important;
    }
    .p18-more-btn {
      width: 28px !important;
      height: 28px !important;
      padding: 0 !important;
      border-radius: 8px !important;
      border: 1px solid transparent !important;
      background: transparent !important;
      color: var(--muted) !important;
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease, transform 0.14s var(--p18-spring) !important;
    }
    .p18-more-btn:hover,
    .p18-more-btn.open {
      background: var(--panel-2) !important;
      border-color: var(--border-strong) !important;
      color: var(--text) !important;
    }
    .p18-more-btn:active { transform: scale(0.9); }

    /* Keep real .proj-name intact for scripts while showing full humanized title */
    .p18-raw-hidden {
      display: none !important;
    }
    .p18-pretty-name {
      flex: 1;
      min-width: 0;
      font-weight: 650;
      font-size: 13.8px;
      color: var(--text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      letter-spacing: -0.01em;
    }
    #homeBody .proj-card.p18-filtered-out,
    #homeBody .proj-row.p18-filtered-out {
      display: none !important;
    }

    /* 4. Frosted Floating ⋯ Card Menu */
    .p18-card-menu {
      position: fixed;
      z-index: 150;
      min-width: 210px;
      padding: 5px;
      border-radius: 11px;
      background: rgba(16, 20, 30, 0.97);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--border-strong);
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.56);
      display: none;
      flex-direction: column;
      gap: 2px;
    }
    [data-theme="light"] .p18-card-menu {
      background: rgba(255, 255, 255, 0.98);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 14px 38px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.05);
    }
    .p18-card-menu.open {
      display: flex;
      animation: p18MenuPop 0.17s var(--p18-spring) both;
    }
    .p18-mi {
      width: 100%;
      padding: 7px 10px;
      border: none;
      border-radius: 7px;
      background: transparent;
      color: var(--text);
      font-family: inherit;
      font-size: 12.2px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 9px;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.13s ease, transform 0.14s var(--p18-spring), color 0.13s ease;
    }
    .p18-mi:hover {
      background: var(--accent-soft);
      transform: translateX(2px);
    }
    .p18-mi.danger { color: #ef4444; }
    .p18-mi.danger:hover { background: rgba(239, 68, 68, 0.12); }
    .p18-mdiv { height: 1px; background: var(--border); margin: 3px 6px; }

    /* 5. Collapsible Reusable Templates Shelf below Projects */
    .p18-tpl-shelf {
      margin: 0 22px 14px;
      max-height: 36vh;
      overflow-y: auto;
      padding: 14px 16px;
      border-radius: 13px;
      border: 1px solid var(--border);
      background: var(--panel);
      display: none;
      flex-direction: column;
      gap: 11px;
      animation: p18CardIn 0.22s var(--p18-ease) both;
    }
    [data-theme="light"] .p18-tpl-shelf {
      background: #ffffff;
      border-color: rgba(15, 23, 42, 0.09);
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }
    .p18-tpl-shelf.open { display: flex; }
    .p18-tpl-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .p18-tpl-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
      gap: 10px;
    }
    .p18-tpl-card {
      padding: 11px 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--bg);
      display: flex;
      flex-direction: column;
      gap: 6px;
      transition: transform 0.18s var(--p18-ease), border-color 0.16s ease, box-shadow 0.18s ease;
    }
    .p18-tpl-card:hover {
      transform: translateY(-2px);
      border-color: var(--accent);
      box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
    }
    .p18-tpl-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .p18-tpl-tag {
      font-size: 10px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 99px;
      background: var(--accent-soft);
      color: var(--accent-hover);
    }
    [data-theme="light"] .p18-tpl-tag { color: var(--accent-dark); }
  `;
  document.head.appendChild(style);

  // Floating ⋯ Card Menu on document.body
  const cardMenu = document.createElement('div');
  cardMenu.id = 'p18CardMenu';
  cardMenu.className = 'p18-card-menu';
  document.body.appendChild(cardMenu);

  let activeMoreBtn = null;
  function closeCardMenu() {
    cardMenu.classList.remove('open');
    if (activeMoreBtn) activeMoreBtn.classList.remove('open');
    activeMoreBtn = null;
  }
  document.addEventListener('click', (e) => {
    if (cardMenu.classList.contains('open') && !cardMenu.contains(e.target) && !e.target.closest('.p18-more-btn')) {
      closeCardMenu();
    }
  });
  window.addEventListener('resize', closeCardMenu);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCardMenu(); }, true);

  function humanizeName(raw) {
    return String(raw || '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function findBadgeEl(card) {
    return card.querySelector('.proj-badge, .proj-type, .proj-tag, .thumb-badge, .badge')
      || [...card.querySelectorAll('span, div')].find(el => {
        if (el.children.length > 0 || el.closest('.proj-empty-paper, .proj-thumb-skeleton')) return false;
        const t = el.textContent.trim();
        return /^(LaTeX|Beamer|Article|Thesis|Report|Book|Worksheet)$/i.test(t);
      })
      || null;
  }

  function findSubtitleEl(card) {
    return card.querySelector('.proj-sub, .proj-subtitle, .proj-desc, .proj-title-sub')
      || [...card.querySelectorAll('div, p, span')].find(el => {
        if (el.children.length > 0 || el.classList.contains('proj-name') || el.classList.contains('p18-pretty-name')) return false;
        const t = el.textContent.trim();
        return t && !/^\d+\s+files?$/i.test(t) && !/\bago\b|just now/i.test(t) && !/^(LaTeX|Beamer|Article|Thesis|Report|Book|Worksheet|Current)$/i.test(t) && el.closest('.proj-meta, .proj-info, .proj-foot, .proj-card') && !el.closest('.proj-thumb, .proj-preview, .proj-actions, .proj-empty-paper, .proj-thumb-skeleton');
      })
      || null;
  }

  function openCardOverflowMenu(card, rawName, anchorOrPoint, triggerBtn = null) {
    const resolvedBtn = triggerBtn || (anchorOrPoint && typeof anchorOrPoint.getBoundingClientRect === 'function' ? anchorOrPoint : null);
    if (resolvedBtn && activeMoreBtn === resolvedBtn && cardMenu.classList.contains('open')) {
      closeCardMenu();
      return;
    }
    closeCardMenu();
    activeMoreBtn = resolvedBtn;
    if (resolvedBtn) resolvedBtn.classList.add('open');

    const isPinned = pinnedSet.has(rawName);
    const origBtns = [...card.querySelectorAll('.proj-actions > button:not(.p18-more-btn)')];

    const items = [];
    let deleteBtn = null;

    // 1. Pin / Unpin always first
    items.push({
      label: isPinned ? 'Unpin from Top' : 'Pin to Top',
      icon: '<svg class="ic ic-sm" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
      onClick: () => {
        if (pinnedSet.has(rawName)) pinnedSet.delete(rawName);
        else pinnedSet.add(rawName);
        savePins(pinnedSet);
        enhanceHomeDashboard();
      }
    });

    // 2. Map every existing action button cleanly without breaking its native handler
    for (const b of origBtns) {
      const ttl = (b.title || b.getAttribute('aria-label') || '').trim();
      const low = ttl.toLowerCase();
      const svgHtml = b.querySelector('svg')?.outerHTML || '';

      if (/del|trash|remove/.test(low) || b.classList.contains('danger') || b.classList.contains('del')) {
        deleteBtn = { label: 'Delete Project', icon: svgHtml, btn: b };
      } else if (b.classList.contains('save-tpl-btn') || /template/.test(low)) {
        items.push({ label: 'Save as Smart Template', icon: svgHtml, btn: b });
      } else if (/dup|copy|clone/.test(low)) {
        items.push({ label: 'Duplicate Project', icon: svgHtml, btn: b });
      } else if (/ren|edit/.test(low)) {
        items.push({ label: 'Rename Project', icon: svgHtml, btn: b });
      } else if (/zip|down|export/.test(low)) {
        items.push({ label: 'Download .zip', icon: svgHtml, btn: b });
        items.push({
          label: 'Share .zip',
          icon: '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
          onClick: async () => {
            if (typeof window.lsShareExportUrl === 'function') {
              try {
                if (typeof setStatus === 'function') setStatus('Packing .zip to share...', 'busy');
                await window.lsShareExportUrl(`/api/projects/${encodeURIComponent(rawName)}/export-zip`, `${rawName}.zip`, 'application/zip');
                if (typeof setStatus === 'function') setStatus('Ready', 'ok');
              } catch (err) {
                if (typeof setStatus === 'function') setStatus('Share failed', 'err');
                if (window.lsAlert) window.lsAlert(err?.message || 'Could not share .zip', { title: 'Share Failed' });
              }
            } else {
              b.click();
            }
          }
        });
      } else if (ttl) {
        items.push({ label: ttl, icon: svgHtml, btn: b });
      }
    }

    cardMenu.innerHTML = '';
    for (const it of items) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'p18-mi';
      row.innerHTML = `${it.icon}<span>${esc(it.label)}</span>`;
      row.onclick = (e) => {
        e.stopPropagation();
        closeCardMenu();
        if (it.onClick) it.onClick();
        else if (it.btn) it.btn.click();
      };
      cardMenu.appendChild(row);
    }

    if (deleteBtn) {
      const div = document.createElement('div');
      div.className = 'p18-mdiv';
      cardMenu.appendChild(div);
      const delRow = document.createElement('button');
      delRow.type = 'button';
      delRow.className = 'p18-mi danger';
      delRow.innerHTML = `${deleteBtn.icon}<span>${esc(deleteBtn.label)}</span>`;
      delRow.onclick = (e) => {
        e.stopPropagation();
        closeCardMenu();
        deleteBtn.btn.click();
      };
      cardMenu.appendChild(delRow);
    }

    const isPoint = anchorOrPoint && typeof anchorOrPoint.getBoundingClientRect !== 'function' && typeof anchorOrPoint.x === 'number';
    const r = isPoint
      ? { left: anchorOrPoint.x, right: anchorOrPoint.x, top: anchorOrPoint.y, bottom: anchorOrPoint.y }
      : anchorOrPoint.getBoundingClientRect();
    cardMenu.classList.add('open');
    const mw = cardMenu.offsetWidth || 210;
    const mh = cardMenu.offsetHeight || 200;
    const left = isPoint
      ? Math.max(8, Math.min(r.left, window.innerWidth - mw - 10))
      : Math.max(8, Math.min(r.right - mw, window.innerWidth - mw - 10));
    const top = (window.innerHeight - r.bottom < mh + 12 && r.top > mh + 12)
      ? Math.max(8, r.top - mh - (isPoint ? 2 : 6))
      : Math.min(window.innerHeight - mh - 8, r.bottom + (isPoint ? 2 : 6));
    cardMenu.style.left = left + 'px';
    cardMenu.style.top = top + 'px';
  }

  // Filter Bar + Collapsible My Templates Shelf
  let filterBar = null;
  let tplShelf = null;

  function ensureHomeChrome() {
    const homeBody = document.getElementById('homeBody');
    if (!homeBody || !homeBody.parentNode) return;

    if (!filterBar) {
      filterBar = document.createElement('div');
      filterBar.id = 'p18FilterBar';
      filterBar.className = 'p18-filter-bar';
      filterBar.innerHTML = `
        <div id="p18Chips" class="p18-chips"></div>
        <div style="display:flex;align-items:center;gap:6px;">
          <button id="p18TplToggleBtn" type="button" class="p18-chip">
            <svg class="ic ic-sm" style="width:13px;height:13px;" viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
            <span>My Templates</span>
            <span id="p18TplCnt" class="p18-chip-cnt">0</span>
          </button>
        </div>
      `;
      homeBody.parentNode.insertBefore(filterBar, homeBody);

      document.getElementById('p18TplToggleBtn').onclick = async () => {
        shelfExpanded = !shelfExpanded;
        document.getElementById('p18TplToggleBtn').classList.toggle('active', shelfExpanded);
        if (shelfExpanded) await fetchAndRenderTemplatesShelf();
        if (tplShelf) tplShelf.classList.toggle('open', shelfExpanded);
      };
    }

    if (!tplShelf) {
      tplShelf = document.createElement('div');
      tplShelf.id = 'p18TplShelf';
      tplShelf.className = 'p18-tpl-shelf';
      homeBody.parentNode.insertBefore(tplShelf, homeBody.nextSibling);
    }
  }

  async function fetchAndRenderTemplatesShelf() {
    try {
      const res = await fetch('/api/templates');
      if (res.ok) savedTemplates = await res.json();
    } catch {}
    const cntEl = document.getElementById('p18TplCnt');
    if (cntEl) cntEl.textContent = String(savedTemplates.length);
    if (!tplShelf) return;

    const cardsHtml = savedTemplates.length
      ? savedTemplates.map(t => `
          <div class="p18-tpl-card" data-tid="${esc(t.id)}" data-tname="${esc(t.name)}">
            <div class="p18-tpl-card-top">
              <b style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(t.name)}</b>
              <span class="p18-tpl-tag">${esc(t.category || 'Template')}</span>
            </div>
            <div style="font-size:11.2px;color:var(--muted);line-height:1.4;flex:1;">${esc(t.description || 'Writing-free reusable LaTeX skeleton.')}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:2px;">
              <span style="font-size:10.5px;color:var(--faint);">${t.fileCount || 1} clean files</span>
              <button type="button" class="primary p18-use-tpl-btn" style="height:25px;font-size:11px;padding:0 10px;">Use Template</button>
            </div>
          </div>
        `).join('')
      : `<div style="font-size:12px;color:var(--muted);padding:6px 2px;">No saved reusable templates yet. Open any project's <b>⋯</b> menu → <b>Save as Smart Template</b>, or tap <b>Scan Projects</b> to auto-create clean writing-free templates.</div>`;

    tplShelf.innerHTML = `
      <div class="p18-tpl-head">
        <div style="display:flex;align-items:center;gap:8px;">
          <b style="font-size:13px;">My Reusable Templates</b>
          <span style="font-size:11.5px;color:var(--muted);">Preambles &amp; layouts saved with all writings stripped</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button id="p18ScanTplBtn" type="button" class="ghost-btn" style="height:27px;font-size:11.5px;">&#10024; Scan Projects</button>
        </div>
      </div>
      <div class="p18-tpl-grid">${cardsHtml}</div>
    `;

    const scanBtn = document.getElementById('p18ScanTplBtn');
    if (scanBtn) {
      scanBtn.onclick = () => {
        document.getElementById('homeNewProjBtn')?.click();
        setTimeout(() => {
          document.getElementById('myTplTabBtn')?.click();
          setTimeout(() => document.getElementById('scanProjectsForTplBtn')?.click(), 140);
        }, 120);
      };
    }

    tplShelf.querySelectorAll('.p18-use-tpl-btn').forEach(btn => {
      btn.onclick = async () => {
        const card = btn.closest('.p18-tpl-card');
        const tid = card.dataset.tid;
        const tname = card.dataset.tname;
        const projName = (await window.lsPrompt(`New project name using "${tname}":`, tname.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 28)));
        if (!projName || !projName.trim()) return;
        btn.disabled = true;
        try {
          const res = await fetch(`/api/templates/${encodeURIComponent(tid)}/instantiate`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: projName.trim() })
          });
          const d = await res.json();
          if (!res.ok || d.error) throw new Error(d.error || 'Creation failed');
          document.getElementById('homeOverlay')?.classList.remove('open');
          if (typeof loadProjects === 'function') await loadProjects(d.name);
          if (d.mainFile && typeof openFile === 'function') { try { await openFile(d.mainFile); } catch {} }
          if (typeof setStatus === 'function') setStatus(`Created ${d.name}`, 'ok');
        } catch (err) {
          (await window.lsAlert(err.message));
        } finally {
          btn.disabled = false;
        }
      };
    });
  }

  let enhancing = false;
  function enhanceHomeDashboard() {
    if (enhancing) return;
    const homeBody = document.getElementById('homeBody');
    if (!homeBody) return;
    enhancing = true;

    try {
      ensureHomeChrome();
      const cards = [...homeBody.querySelectorAll('.proj-card, .proj-row')];
      if (!cards.length) { enhancing = false; return; }

      const counts = { All: cards.length, Pinned: 0 };
      const activeProj = typeof currentProject !== 'undefined' ? currentProject : '';

      // 1. Decorate each card with enriched metadata, pretty title, corner pills, and ⋯ overflow button
      cards.forEach((card) => {
        const nameEl = card.querySelector('.proj-name');
        if (!nameEl) return;
        const rawName = card.dataset.rawName || nameEl.textContent.trim();
        card.dataset.rawName = rawName;

        const meta = card.dataset.p18Enriched === '1'
          ? {
              badge: card.dataset.p18Badge || '',
              docTitle: card.dataset.p18Title || '',
              rootFile: card.dataset.p18Root || ''
            }
          : (enrichCache[rawName] || null);
        const isCurrent = Boolean(activeProj && rawName === activeProj);
        const isPinned = pinnedSet.has(rawName);
        card.classList.toggle('p18-is-current', isCurrent);

        // Pretty full-width title without breaking Pack 13's .proj-name lookup
        nameEl.classList.add('p18-raw-hidden');
        let pretty = card.querySelector('.p18-pretty-name');
        if (!pretty) {
          pretty = document.createElement('div');
          pretty.className = 'p18-pretty-name';
          nameEl.parentNode.insertBefore(pretty, nameEl.nextSibling);
        }
        const prettyTxt = humanizeName(rawName);
        pretty.textContent = prettyTxt;
        pretty.title = prettyTxt;

        // Accurate Badge + Color Coding
        const badgeEl = findBadgeEl(card);
        const finalBadge = (meta && meta.badge) ? meta.badge : (badgeEl ? badgeEl.textContent.trim() : 'LaTeX');
        card.dataset.p18Type = finalBadge;
        if (badgeEl) {
          badgeEl.textContent = finalBadge;
          badgeEl.classList.remove('p18-badge-thesis', 'p18-badge-beamer', 'p18-badge-article', 'p18-badge-report', 'p18-badge-book', 'p18-badge-worksheet');
          const cls = 'p18-badge-' + finalBadge.toLowerCase();
          if (['p18-badge-thesis', 'p18-badge-beamer', 'p18-badge-article', 'p18-badge-report', 'p18-badge-book', 'p18-badge-worksheet'].includes(cls)) {
            badgeEl.classList.add(cls);
          }
        }

        // Accurate Document Title Subtitle (fixes abstract.tex -> On the Graded Structures of Leavitt Algebras!)
        if (meta && meta.docTitle) {
          const subEl = findSubtitleEl(card);
          if (subEl) {
            const curSub = subEl.textContent.trim();
            if (!curSub || /\.tex$/i.test(curSub) || curSub === meta.rootFile || curSub === 'abstract.tex') {
              subEl.textContent = meta.docTitle;
              subEl.title = meta.docTitle;
            }
          }
        }

        // Corner Current & Pin Pills on Gallery Cards
        const thumbHost = card.querySelector('.proj-thumb, .proj-preview') || (card.classList.contains('proj-card') ? card : null);
        if (thumbHost && card.classList.contains('proj-card')) {
          let corner = thumbHost.querySelector('.p18-corner-pills');
          if (!corner) {
            corner = document.createElement('div');
            corner.className = 'p18-corner-pills';
            thumbHost.appendChild(corner);
          }
          corner.innerHTML = '';
          if (isPinned) {
            const pBtn = document.createElement('button');
            pBtn.type = 'button';
            pBtn.className = 'p18-pin-pill';
            pBtn.title = 'Pinned project (tap to unpin)';
            pBtn.innerHTML = '&#9733;';
            pBtn.onclick = (e) => {
              e.stopPropagation();
              pinnedSet.delete(rawName);
              savePins(pinnedSet);
              enhanceHomeDashboard();
            };
            corner.appendChild(pBtn);
          }
          if (isCurrent) {
            const cPill = document.createElement('span');
            cPill.className = 'p18-cur-pill';
            cPill.innerHTML = '<span class="p18-cur-dot"></span>Current';
            corner.appendChild(cPill);
          }
        }

        // Replace 5 inline action buttons with single clean ⋯ overflow trigger
        const actions = card.querySelector('.proj-actions');
        if (actions && !actions.querySelector('.p18-more-btn')) {
          const moreBtn = document.createElement('button');
          moreBtn.type = 'button';
          moreBtn.className = 'p18-more-btn';
          moreBtn.title = 'Project options';
          moreBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="19" cy="12" r="1.7" fill="currentColor"/></svg>';
          moreBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            openCardOverflowMenu(card, rawName, moreBtn, moreBtn);
          };
          actions.appendChild(moreBtn);
        }

        if (isPinned) counts.Pinned++;
        counts[finalBadge] = (counts[finalBadge] || 0) + 1;
      });

      // 2. Float Pinned Projects to the Front Cleanly (preserving relative order)
      const pinnedCards = cards.filter(c => pinnedSet.has(c.dataset.rawName));
      if (pinnedCards.length && pinnedCards.length < cards.length) {
        const firstUnpinned = cards.find(c => !pinnedSet.has(c.dataset.rawName));
        for (const pc of pinnedCards) {
          if (
            firstUnpinned &&
            pc.parentNode &&
            pc.parentNode === firstUnpinned.parentNode &&
            (pc.compareDocumentPosition(firstUnpinned) & Node.DOCUMENT_POSITION_PRECEDING)
          ) {
            firstUnpinned.parentNode.insertBefore(pc, firstUnpinned);
          }
        }
      }

      // 3. Apply Active Category Filter + Staggered Entrance Delay
      const ordered = [...homeBody.querySelectorAll('.proj-card, .proj-row')];
      let visIdx = 0;
      for (const c of ordered) {
        const type = c.dataset.p18Type || 'LaTeX';
        const isPin = pinnedSet.has(c.dataset.rawName);
        const show = activeFilter === 'All'
          || (activeFilter === 'Pinned' && isPin)
          || activeFilter === type;
        c.classList.toggle('p18-filtered-out', !show);
        if (show) {
          c.style.setProperty('--p18-delay', `${Math.min(visIdx * 28, 220)}ms`);
          visIdx++;
        }
      }

      // 4. Render Dynamic Filter Chips
      const chipsWrap = document.getElementById('p18Chips');
      if (chipsWrap) {
        const chipOrder = ['All'];
        if (counts.Pinned > 0) chipOrder.push('Pinned');
        for (const t of ['Thesis', 'Beamer', 'Article', 'Report', 'Book', 'Worksheet', 'LaTeX']) {
          if (counts[t] > 0) chipOrder.push(t);
        }
        if (!chipOrder.includes(activeFilter)) activeFilter = 'All';

        chipsWrap.innerHTML = chipOrder.map(lbl => `
          <button type="button" class="p18-chip ${activeFilter === lbl ? 'active' : ''}" data-f="${esc(lbl)}">
            ${lbl === 'Pinned' ? '&#9733; ' : ''}<span>${esc(lbl)}</span>
            <span class="p18-chip-cnt">${counts[lbl] || 0}</span>
          </button>
        `).join('');

        chipsWrap.querySelectorAll('.p18-chip').forEach(ch => {
          ch.onclick = () => {
            activeFilter = ch.dataset.f;
            enhanceHomeDashboard();
          };
        });
      }
    } finally {
      enhancing = false;
    }
  }

  async function refreshEnrichment(force = false) {
    const body = document.getElementById('homeBody');
    const alreadyEnriched = Boolean(body && body.querySelector('[data-p18-enriched="1"]'));
    if (force || !alreadyEnriched) {
      try {
        const res = await fetch('/api/home/enrich');
        if (res.ok) enrichCache = await res.json();
      } catch {}
    }
    enhanceHomeDashboard();
    fetchAndRenderTemplatesShelf();
  }
  window.__lsRefreshHomeEnrichment = refreshEnrichment;

  // Observe #homeBody re-renders (run 1 frame after Pack 13 attaches .save-tpl-btn!)
  const homeBody = document.getElementById('homeBody');
  if (homeBody) {
    new MutationObserver(() => {
      if (enhancing) return;
      requestAnimationFrame(() => enhanceHomeDashboard());
    }).observe(homeBody, { childList: true });

    // Right-click on any Home project card / row opens the frosted options menu at pointer
    homeBody.addEventListener('contextmenu', (e) => {
      const card = e.target.closest?.('.proj-card, .proj-row');
      if (!card || !homeBody.contains(card) || e.shiftKey) return;
      const rawName = card.dataset.rawName || card.querySelector('.proj-name')?.textContent?.trim();
      if (!rawName) return;
      e.preventDefault();
      e.stopPropagation();
      openCardOverflowMenu(card, rawName, { x: e.clientX, y: e.clientY }, null);
    });
  }

  // Re-fetch fresh metadata whenever the Home Dashboard opens
  const homeOverlay = document.getElementById('homeOverlay');
  if (homeOverlay) {
    new MutationObserver(() => {
      if (homeOverlay.classList.contains('open')) refreshEnrichment();
      else closeCardMenu();
    }).observe(homeOverlay, { attributes: true, attributeFilter: ['class'] });
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(refreshEnrichment, 70);
  } else {
    setTimeout(refreshEnrichment, 240);
  }
})();
