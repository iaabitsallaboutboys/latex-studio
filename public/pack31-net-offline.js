(() => {
  if (window.__pack31Installed) return;
  window.__pack31Installed = true;

  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const style = document.createElement('style');
  style.id = 'pack31NetOfflineStyles';
  style.textContent = `
    /* =====================================================================
       PACK 31: TOP-BAR ONLINE / OFFLINE INDICATOR & SMART COMPILE POPUP
       ===================================================================== */
    .ls-net-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      height: 26px;
      padding: 0 7px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--panel-2);
      color: var(--text);
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.01em;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease, transform 0.14s ease;
    }
    .ls-net-pill:hover {
      background: var(--panel-3);
      border-color: var(--accent);
      transform: translateY(-0.5px);
    }
    .ls-net-pill:active { transform: scale(0.97); }
    .ls-net-pill .ls-net-ico {
      width: 12px;
      height: 12px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .ls-net-pill .ls-net-ico svg {
      width: 12px;
      height: 12px;
      stroke: currentColor;
      fill: none;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .ls-net-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      flex-shrink: 0;
      transition: background-color 0.2s ease, box-shadow 0.2s ease;
    }
    .ls-net-pill.online {
      border-color: rgba(16, 185, 129, 0.34);
      background: rgba(16, 185, 129, 0.1);
      color: #6ee7b7;
    }
    .ls-net-pill.online .ls-net-dot {
      background: #10b981;
      box-shadow: 0 0 6px rgba(16, 185, 129, 0.72);
    }
    .ls-net-pill.offline {
      border-color: rgba(239, 68, 68, 0.44);
      background: rgba(239, 68, 68, 0.12);
      color: #fca5a5;
    }
    .ls-net-pill.offline .ls-net-dot {
      background: #ef4444;
      box-shadow: 0 0 6px rgba(239, 68, 68, 0.7);
    }
    .ls-net-pill.checking .ls-net-dot {
      background: var(--accent-hover);
      animation: lsNetPulse 1s ease-in-out infinite;
    }
    @keyframes lsNetPulse {
      0%, 100% { opacity: 0.4; transform: scale(0.85); }
      50%      { opacity: 1; transform: scale(1.15); }
    }
    [data-theme="light"] .ls-net-pill.online {
      background: rgba(16, 185, 129, 0.11);
      border-color: rgba(5, 150, 105, 0.28);
      color: #047857;
    }
    [data-theme="light"] .ls-net-pill.offline {
      background: rgba(239, 68, 68, 0.12);
      border-color: rgba(220, 38, 38, 0.34);
      color: #b91c1c;
    }
    @media (max-width: 767px) {
      #lsNetPill {
        height: 30px;
        padding: 0 6px;
        gap: 3px;
      }
      #lsNetPill .ls-net-lbl { display: none; }
    }

    /* Frosted Connectivity Popover */
    #lsNetPopover {
      position: fixed;
      z-index: 265;
      width: 286px;
      max-width: calc(100vw - 16px);
      padding: 13px 14px;
      border-radius: 15px;
      background: rgba(18, 22, 34, 0.94);
      backdrop-filter: blur(20px) saturate(160%);
      -webkit-backdrop-filter: blur(20px) saturate(160%);
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.56), 0 0 0 1px rgba(var(--accent-rgb), 0.12);
      color: var(--text);
      display: none;
      flex-direction: column;
      gap: 10px;
      font-size: 12px;
    }
    [data-theme="light"] #lsNetPopover {
      background: rgba(255, 255, 255, 0.96);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 18px 44px rgba(15, 23, 42, 0.16);
    }
    #lsNetPopover.open {
      display: flex;
      animation: lsNetPopIn 0.17s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    @keyframes lsNetPopIn {
      from { opacity: 0; transform: translateY(-6px) scale(0.95); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    .ls-net-pop-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .ls-net-pop-title {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 13px;
      font-weight: 700;
    }
    .ls-net-pop-meta {
      font-size: 10.6px;
      color: var(--faint, var(--muted));
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .ls-net-pop-desc {
      margin: 0;
      line-height: 1.48;
      color: var(--muted);
      font-size: 11.8px;
    }
    .ls-net-pop-acts {
      display: flex;
      align-items: center;
      gap: 7px;
      padding-top: 4px;
      border-top: 1px solid var(--border);
    }

    /* Smart Online-Needed Compile Modal */
    #lsNetCompileModal {
      position: fixed;
      inset: 0;
      z-index: 280;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 8px;
      background: rgba(8, 11, 18, 0.68);
      backdrop-filter: blur(11px);
      -webkit-backdrop-filter: blur(11px);
    }
    [data-theme="light"] #lsNetCompileModal {
      background: rgba(15, 23, 42, 0.38);
    }
    #lsNetCompileModal.open { display: flex; }

    .ls-nc-card {
      width: 458px;
      max-width: calc(100vw - 16px);
      max-height: calc(100dvh - 16px);
      border-radius: 18px;
      background: rgba(17, 21, 34, 0.98);
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 28px 68px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(245, 158, 11, 0.18);
      color: var(--text);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      animation: lsNetPopIn 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    [data-theme="light"] .ls-nc-card {
      background: rgba(255, 255, 255, 0.99);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 24px 56px rgba(15, 23, 42, 0.2);
    }
    .ls-nc-head {
      padding: 14px 16px 12px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 11px;
      flex-shrink: 0;
    }
    .ls-nc-icon {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.24), rgba(234, 88, 12, 0.18));
      border: 1px solid rgba(245, 158, 11, 0.38);
      color: #fbbf24;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    [data-theme="light"] .ls-nc-icon {
      background: rgba(245, 158, 11, 0.14);
      color: #b45309;
    }
    .ls-nc-head-txt { flex: 1; min-width: 0; }
    .ls-nc-head-txt h3 { margin: 0; font-size: 15px; line-height: 1.25; }
    .ls-nc-head-txt p { margin: 3px 0 0; font-size: 11.4px; color: var(--muted); }
    .ls-nc-body {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 12.5px;
      line-height: 1.52;
      color: var(--muted);
    }
    .ls-nc-chips-wrap {
      display: none;
      flex-direction: column;
      gap: 6px;
    }
    .ls-nc-chips-lbl {
      font-size: 10.6px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--faint, var(--muted));
    }
    .ls-nc-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .ls-nc-chip {
      padding: 3px 9px;
      border-radius: 8px;
      background: var(--bg);
      border: 1px solid var(--border-strong);
      color: var(--text);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11.4px;
      font-weight: 600;
    }
    .ls-nc-live-banner {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 9px 11px;
      border-radius: 11px;
      border: 1px solid rgba(245, 158, 11, 0.34);
      background: rgba(245, 158, 11, 0.1);
      color: #fcd34d;
      font-size: 11.8px;
      font-weight: 500;
      transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
    }
    [data-theme="light"] .ls-nc-live-banner {
      color: #92400e;
      background: rgba(245, 158, 11, 0.12);
    }
    .ls-nc-live-banner.ready {
      border-color: rgba(16, 185, 129, 0.42);
      background: rgba(16, 185, 129, 0.12);
      color: #6ee7b7;
    }
    [data-theme="light"] .ls-nc-live-banner.ready {
      color: #065f46;
      background: rgba(16, 185, 129, 0.12);
    }
    .ls-nc-foot {
      padding: 10px 16px;
      border-top: 1px solid var(--border);
      background: var(--panel);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }
    .ls-nc-foot-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
  `;
  document.head.appendChild(style);

  // =========================================================================
  // 1. LIVE ONLINE / OFFLINE STATE MANAGER
  // =========================================================================
  let netState = {
    online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
    checking: false,
    checkedAt: 0,
    latencyMs: null
  };
  let periodicTimer = null;
  let modalWatchTimer = null;

  const pillRefs = [];

  const WIFI_ON_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>';
  const WIFI_OFF_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>';

  function syncPillsUi() {
    const browserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const isOffline = browserOffline || (!netState.checking && !netState.online);
    const cls = netState.checking ? 'checking' : (isOffline ? 'offline' : 'online');
    const lbl = isOffline ? 'Offline' : 'Online';
    const title = isOffline
      ? 'Offline — Tap to manage Offline Engine & Cache'
      : 'Online — Tap to manage Offline Engine & Cache';
    for (const el of pillRefs) {
      if (!el) continue;
      el.classList.remove('online', 'offline', 'checking');
      el.classList.add(cls);
      el.title = title;
      el.setAttribute('aria-label', title);
      el.style.display = 'inline-flex';
      const ico = el.querySelector('.ls-net-ico');
      if (ico) ico.innerHTML = isOffline ? WIFI_OFF_SVG : WIFI_ON_SVG;
      const span = el.querySelector('.ls-net-lbl');
      if (span) span.textContent = lbl;
    }
    renderPopoverContent();
    syncModalLiveBanner();
  }

  async function probeNetwork(fresh = false) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      netState = { online: false, checking: false, checkedAt: Date.now(), latencyMs: null };
      syncPillsUi();
      return false;
    }
    netState.checking = true;
    syncPillsUi();
    try {
      const url = '/api/net-status' + (fresh ? '?fresh=1' : '');
      const { ok, data } = typeof window.lsFetchJson === 'function'
        ? await window.lsFetchJson(url)
        : await fetch(url).then(async r => ({ ok: r.ok, data: await r.json().catch(() => ({})) }));
      if (ok && data && typeof data.online === 'boolean') {
        netState = {
          online: data.online,
          checking: false,
          checkedAt: data.checkedAt || Date.now(),
          latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : null
        };
      } else {
        netState = {
          online: typeof navigator !== 'undefined' ? navigator.onLine !== false : false,
          checking: false,
          checkedAt: Date.now(),
          latencyMs: null
        };
      }
    } catch {
      netState = { online: false, checking: false, checkedAt: Date.now(), latencyMs: null };
    }
    syncPillsUi();
    return netState.online;
  }

  function makeNetPill(id) {
    const btn = document.createElement('button');
    btn.id = id;
    btn.type = 'button';
    btn.className = 'ls-net-pill online';
    btn.setAttribute('aria-live', 'polite');
    btn.innerHTML = `<span class="ls-net-dot"></span><span class="ls-net-ico">${WIFI_ON_SVG}</span><span class="ls-net-lbl">Online</span>`;
    btn.onclick = (e) => {
      e.stopPropagation();
      if (typeof window.openEngineSetup === 'function') {
        window.openEngineSetup();
      } else if (typeof window.__lsOpenWebStarterModal === 'function') {
        window.__lsOpenWebStarterModal();
      } else {
        toggleNetPopover(btn);
      }
    };
    pillRefs.push(btn);
    return btn;
  }

  // =========================================================================
  // 2. FROSTED CONNECTIVITY POPOVER
  // =========================================================================
  const popover = document.createElement('div');
  popover.id = 'lsNetPopover';
  popover.innerHTML = `
    <div class="ls-net-pop-head">
      <div class="ls-net-pop-title">
        <span id="lsNetPopDot" class="ls-net-dot"></span>
        <span id="lsNetPopTitle">Online</span>
      </div>
      <span id="lsNetPopMeta" class="ls-net-pop-meta"></span>
    </div>
    <p id="lsNetPopDesc" class="ls-net-pop-desc"></p>
    <div class="ls-net-pop-acts">
      <button id="lsNetRecheckBtn" type="button" class="ghost-btn" style="height:27px;font-size:11.4px;padding:0 10px;">Recheck</button>
      <button id="lsNetKitsBtn" type="button" class="ghost-btn" style="height:27px;font-size:11.4px;padding:0 10px;">Offline LaTeX Kits</button>
    </div>
  `;
  document.body.appendChild(popover);

  function renderPopoverContent() {
    const dot = document.getElementById('lsNetPopDot');
    const title = document.getElementById('lsNetPopTitle');
    const meta = document.getElementById('lsNetPopMeta');
    const desc = document.getElementById('lsNetPopDesc');
    const kitsBtn = document.getElementById('lsNetKitsBtn');
    if (!dot || !title || !desc) return;

    if (netState.online) {
      dot.style.background = '#10b981';
      dot.style.boxShadow = '0 0 8px rgba(16, 185, 129, 0.7)';
      title.textContent = 'Connected (Online)';
      meta.textContent = netState.latencyMs ? `${netState.latencyMs} ms` : 'Reachable';
      desc.textContent = 'Any missing LaTeX packages will download automatically once and stay cached for offline compiling.';
    } else {
      dot.style.background = '#f59e0b';
      dot.style.boxShadow = '0 0 8px rgba(245, 158, 11, 0.65)';
      title.textContent = 'Offline Mode';
      meta.textContent = 'No internet';
      desc.textContent = 'Already-cached LaTeX packages compile offline normally. Connect briefly only if a document needs new packs.';
    }
    if (kitsBtn) {
      kitsBtn.style.display = typeof window.openEngineSetup === 'function' ? 'inline-flex' : 'none';
    }
  }

  function closeNetPopover() {
    popover.classList.remove('open');
  }

  function toggleNetPopover(anchor) {
    if (popover.classList.contains('open')) {
      closeNetPopover();
      return;
    }
    renderPopoverContent();
    popover.classList.add('open');
    const pw = popover.offsetWidth || 286;
    const ph = popover.offsetHeight || 140;
    const r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : null;
    if (r && r.width > 0 && r.height > 0) {
      const left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 10));
      const top = (r.bottom + ph + 10 > window.innerHeight) ? Math.max(8, r.top - ph - 8) : r.bottom + 8;
      popover.style.left = left + 'px';
      popover.style.top = top + 'px';
    } else {
      const hdr = document.querySelector('header');
      const hdrBottom = hdr ? hdr.getBoundingClientRect().bottom : 50;
      popover.style.left = Math.max(8, window.innerWidth - pw - 10) + 'px';
      popover.style.top = Math.max(8, Math.min(window.innerHeight - ph - 10, Math.round(hdrBottom + 6))) + 'px';
    }
  }

  document.getElementById('lsNetRecheckBtn').onclick = async () => {
    const btn = document.getElementById('lsNetRecheckBtn');
    btn.disabled = true;
    btn.textContent = 'Checking...';
    try {
      await probeNetwork(true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Recheck';
    }
  };
  document.getElementById('lsNetKitsBtn').onclick = () => {
    closeNetPopover();
    if (typeof window.openEngineSetup === 'function') window.openEngineSetup();
  };

  document.addEventListener('click', (e) => {
    if (popover.classList.contains('open') && !popover.contains(e.target) && !e.target.closest?.('.ls-net-pill')) {
      closeNetPopover();
    }
  });
  window.addEventListener('resize', closeNetPopover);

  // =========================================================================
  // 3. SMART ONLINE-NEEDED COMPILE MODAL
  // =========================================================================
  const modal = document.createElement('div');
  modal.id = 'lsNetCompileModal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="ls-nc-card">
      <div class="ls-nc-head">
        <div class="ls-nc-icon" aria-hidden="true">
          <svg class="ic" style="width:20px;height:20px;" viewBox="0 0 24 24">
            <path d="M22.61 16.95A5 5 0 0 0 18 10h-1.26a8 8 0 0 0-7.05-6M5 5a8 8 0 0 0 4 15h9a5 5 0 0 0 1.7-.3"/>
            <line x1="1" y1="1" x2="23" y2="23"/>
          </svg>
        </div>
        <div class="ls-nc-head-txt">
          <h3>Internet Needed to Download Packs</h3>
          <p>One-time download — cached on your device for offline use afterward</p>
        </div>
        <button id="lsNcCloseBtn" type="button" class="icon-btn" title="Dismiss">&#10005;</button>
      </div>
      <div class="ls-nc-body">
        <div id="lsNcDesc"></div>
        <div id="lsNcChipsWrap" class="ls-nc-chips-wrap">
          <div class="ls-nc-chips-lbl">Missing LaTeX Pack(s) Needed</div>
          <div id="lsNcChips" class="ls-nc-chips"></div>
        </div>
        <div id="lsNcLiveBanner" class="ls-nc-live-banner">
          <span class="ls-net-dot" style="background:#f59e0b;"></span>
          <span id="lsNcLiveText">Currently offline — connect to Wi-Fi or mobile data, then retry.</span>
        </div>
      </div>
      <div class="ls-nc-foot">
        <button id="lsNcLogBtn" type="button" class="ghost-btn" style="height:32px;font-size:12px;">View Log</button>
        <div class="ls-nc-foot-right">
          <button id="lsNcDismissBtn" type="button" class="ghost-btn" style="height:32px;font-size:12px;">Later</button>
          <button id="lsNcRetryBtn" type="button" class="primary" style="height:32px;padding:0 15px;font-size:12.2px;">Retry Compile</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  let lastNeedsOnlineData = null;

  function nudgeNetCard() {
    const card = modal.querySelector('.ls-nc-card');
    if (!card) return;
    card.style.transition = 'transform 0.1s ease, border-color 0.15s ease';
    card.style.transform = 'translateX(-4px)';
    setTimeout(() => { card.style.transform = 'translateX(4px)'; }, 80);
    setTimeout(() => { card.style.transform = 'translateX(-2px)'; }, 160);
    setTimeout(() => { card.style.transform = ''; }, 240);
  }

  function syncModalLiveBanner() {
    if (!modal.classList.contains('open')) return;
    const banner = document.getElementById('lsNcLiveBanner');
    const txt = document.getElementById('lsNcLiveText');
    const dot = banner?.querySelector('.ls-net-dot');
    const retryBtn = document.getElementById('lsNcRetryBtn');
    if (!banner || !txt) return;
    if (netState.online) {
      banner.classList.add('ready');
      if (dot) dot.style.background = '#10b981';
      txt.textContent = 'Back online! Tap Retry Compile to download the missing pack(s) once.';
      if (retryBtn) retryBtn.textContent = 'Download & Compile';
    } else {
      banner.classList.remove('ready');
      if (dot) dot.style.background = '#f59e0b';
      txt.textContent = 'Currently offline — connect to Wi-Fi or mobile data, then tap Retry Compile.';
      if (retryBtn) retryBtn.textContent = 'Retry Compile';
    }
  }

  function closeNeedsOnlineModal(userDeferred = true) {
    modal.classList.remove('open');
    if (modalWatchTimer) {
      clearInterval(modalWatchTimer);
      modalWatchTimer = null;
    }
    if (userDeferred && lastNeedsOnlineData && typeof window.__lsUpdateLiveStatus === 'function') {
      const resources = Array.isArray(lastNeedsOnlineData.missingResources) && lastNeedsOnlineData.missingResources.length
        ? lastNeedsOnlineData.missingResources
        : (Array.isArray(lastNeedsOnlineData.missingPackages) ? lastNeedsOnlineData.missingPackages : []);
      window.__lsUpdateLiveStatus({
        needsOnline: true,
        missingResources: resources.filter(Boolean),
        offlineReason: String(lastNeedsOnlineData.offlineReason || '').trim(),
        dismissedByUser: true
      });
    }
  }

  function openNeedsOnlineModal(data) {
    lastNeedsOnlineData = data || lastNeedsOnlineData || {};
    const d = lastNeedsOnlineData;
    const descEl = document.getElementById('lsNcDesc');
    const chipsWrap = document.getElementById('lsNcChipsWrap');
    const chipsEl = document.getElementById('lsNcChips');
    const resources = (Array.isArray(d?.missingResources) && d.missingResources.length
      ? d.missingResources
      : (Array.isArray(d?.missingPackages) ? d.missingPackages : [])
    ).filter(Boolean);
    const offlineReason = String(d?.offlineReason || '').trim();
    const browserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const isTrulyOffline = browserOffline || d?.isTrulyOffline === true || (!netState.online && !/timed out|timeout|http\s*[45]/i.test(offlineReason));

    if (isTrulyOffline) {
      netState.online = false;
      syncPillsUi();
      descEl.textContent = (offlineReason ? offlineReason + ' ' : '') +
        'Connect to the internet once and tap Retry Compile to download them — after that, this project will compile completely offline.';
    } else {
      descEl.textContent = (offlineReason ? offlineReason + ' ' : 'Unable to reach the TeX Live CDN right now. ') +
        'Tap Retry Compile to try again — any files already downloaded remain cached on this device.';
    }

    if (resources.length) {
      chipsWrap.style.display = 'flex';
      chipsEl.innerHTML = resources.map(r => `<span class="ls-nc-chip">${esc(r)}</span>`).join('');
    } else {
      chipsWrap.style.display = 'none';
      chipsEl.innerHTML = '';
    }

    if (typeof window.__lsUpdateLiveStatus === 'function') {
      window.__lsUpdateLiveStatus({
        needsOnline: true,
        missingResources: resources,
        offlineReason,
        dismissedByUser: false
      });
    }

    modal.classList.add('open');
    syncModalLiveBanner();

    if (modalWatchTimer) clearInterval(modalWatchTimer);
    modalWatchTimer = setInterval(() => {
      if (!modal.classList.contains('open') || document.hidden) return;
      if (!netState.online) probeNetwork(true);
    }, 4000);
  }
  window.openMissingPackagesPrompt = () => openNeedsOnlineModal(lastNeedsOnlineData);

  document.getElementById('lsNcCloseBtn').onclick = () => closeNeedsOnlineModal(true);
  document.getElementById('lsNcDismissBtn').onclick = () => closeNeedsOnlineModal(true);
  // Never dismiss missing-packages prompt on accidental backdrop tap — require explicit button
  modal.addEventListener('click', (e) => { if (e.target === modal) nudgeNetCard(); });
  document.getElementById('lsNcLogBtn').onclick = () => {
    closeNeedsOnlineModal(true);
    document.getElementById('logDrawer')?.classList.add('open');
  };
  document.getElementById('lsNcRetryBtn').onclick = async () => {
    closeNeedsOnlineModal(false);
    await probeNetwork(true);
    if (typeof window.saveAndCompile === 'function') {
      window.saveAndCompile(false);
    }
  };
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (modal.classList.contains('open')) { e.preventDefault(); e.stopImmediatePropagation(); nudgeNetCard(); }
      else if (popover.classList.contains('open')) closeNetPopover();
    }
  }, true);

  // Strictly gate popup: ONLY when compile failed specifically because missing TeX packs require internet
  if (window.LSBus && typeof window.LSBus.on === 'function') {
    window.LSBus.on('after-compile', ({ data }) => {
      if (data && data.ok === false && !data.cancelled && data.needsOnline === true) {
        openNeedsOnlineModal(data);
      }
    }, 35);
  }

  // Instant browser online/offline sync
  window.addEventListener('online', () => { probeNetwork(true); });
  window.addEventListener('offline', () => {
    netState = { online: false, checking: false, checkedAt: Date.now(), latencyMs: null };
    syncPillsUi();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) probeNetwork(false);
  });

  // =========================================================================
  // 4. MOUNT PILLS IN EDITOR HEADER & HOME TOPBAR
  // =========================================================================
  function mountNetIndicators() {
    const header = document.querySelector('header');
    if (header && !document.getElementById('lsNetPill')) {
      const pill = makeNetPill('lsNetPill');
      const toolbarRight = header.querySelector('.toolbar-right');
      const toggleSide = document.getElementById('toggleSideBtn');
      const overflowBtn = document.getElementById('mobileOverflowBtn');
      if (toolbarRight) {
        if (toggleSide && toggleSide.parentNode === toolbarRight) {
          toolbarRight.insertBefore(pill, toggleSide);
        } else if (overflowBtn && overflowBtn.parentNode === toolbarRight) {
          toolbarRight.insertBefore(pill, overflowBtn);
        } else {
          toolbarRight.appendChild(pill);
        }
      } else {
        const spacer = header.querySelector('.spacer');
        if (spacer) header.insertBefore(pill, spacer);
        else header.appendChild(pill);
      }
    }

    const mountHomePill = () => {
      if (document.getElementById('lsHomeNetPill')) return;
      const homeAnchor = document.getElementById('homeUpdaterBtn')
        || document.getElementById('homeGitSyncBtn')
        || document.getElementById('homeThemeBtn');
      if (homeAnchor && homeAnchor.parentNode) {
        const homePill = makeNetPill('lsHomeNetPill');
        homeAnchor.parentNode.insertBefore(homePill, homeAnchor);
      }
    };
    mountHomePill();
    // Retry once shortly after in case Pack 28/29 mounted home buttons slightly later
    setTimeout(() => { mountHomePill(); syncPillsUi(); }, 350);

    syncPillsUi();
    probeNetwork(false);

    if (!periodicTimer) {
      periodicTimer = setInterval(() => {
        if (!document.hidden) probeNetwork(false);
      }, 45000);
    }
  }

  window.lsNetStatus = {
    isOnline: () => Boolean(netState.online),
    recheck: (fresh = true) => probeNetwork(fresh),
    showNeedsOnlineModal: openNeedsOnlineModal,
    openPopover: (anchor) => {
      if (popover.classList.contains('open')) closeNetPopover();
      else toggleNetPopover(anchor);
    }
  };

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(() => setTimeout(mountNetIndicators, 160), 99);
  } else {
    setTimeout(mountNetIndicators, 500);
  }
})();
