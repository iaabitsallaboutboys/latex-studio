(() => {
  if (window.__lsPack32Loaded) return;
  window.__lsPack32Loaded = true;

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0;
  }

  function dispatchEscape() {
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Escape',
        code: 'Escape',
        keyCode: 27,
        which: 27,
        bubbles: true,
        cancelable: true
      }));
    } catch {}
  }

  // =========================================================================
  // 1. SMART ANDROID BACK BUTTON HANDLER
  // =========================================================================
  const POPOVER_SELECTORS = [
    '#lsCustomSelectMenu.open',
    '#p18CardMenu.open',
    '#p13FileMenu.open',
    '#lsEditorContextMenu.open',
    '#mobileOverflowMenu.open',
    '#ergExportMenu.open',
    '#ergHistMenu.open',
    '#aiModelPop.open',
    '#quickFilePop.open',
    '#turboPop.open',
    '#lsStatusPop.open',
    '#smartLintPop.open',
    '#lsNetPopover.open',
    '#diagPop.open',
    '#edOutlinePop.open',
    '#mathPreviewPop.open',
    '#p28ColorPop.open',
    '#layoutPopover.open',
    '#edFmtPop.open',
    '.ac-popup.open',
    '.bib-popup.open',
    '#refPeekCard.open',
    '.dg-insp.open'
  ];

  const MODAL_SELECTORS = [
    '#p30HelpModal.open',
    '#p29Modal.open',
    '#p29SetupModal.open',
    '#lsNetCompileModal.open',
    '#createStudioModal.open',
    '#backupModal.open',
    '#snippetMgrModal.open',
    '#smartTplModal.open',
    '#docxModal.open',
    '#wifiModal.open',
    '#collabHistModal.open',
    '#historyModalBg.open',
    '#tikzStudioModal.open',
    '#bookMergerModal.open',
    '#p28GitModal.open',
    '#refsModalBg.open',
    '#mfsModalBg.open',
    '#mathSuiteModal.open',
    '#genSettingsModal.open',
    '#newProjModal.open',
    '#aiSettingsModal.open',
    '.modal-bg.open',
    '.gtex-overlay.open'
  ];

  function closeModalElement(el) {
    if (!el) return;
    // Prefer clicking the modal's dedicated close/cancel button so internal state cleans up
    const closeBtn = el.querySelector(
      '#p30CloseBtn, #csCloseBtn, #bkCloseBtn, #docxCloseBtn, #cancelProjBtn, #cancelAiSetBtn, ' +
      '[id$="CloseBtn"], [id$="Close"], button[aria-label="Close"]'
    );
    if (closeBtn && isVisible(closeBtn)) {
      closeBtn.click();
    }
    if (el.classList.contains('open')) {
      dispatchEscape();
    }
    if (el.classList.contains('open')) {
      el.classList.remove('open');
    }
  }

  window.__lsHandleAndroidBack = function __lsHandleAndroidBack() {
    try {
      // (a1) Active custom confirm/prompt/alert/choice dialog (Pack 20)
      const dialogBg = document.getElementById('lsDialogBackdrop');
      if (dialogBg && (dialogBg.classList.contains('open') || dialogBg.classList.contains('mounted'))) {
        const cancelBtn = document.getElementById('p20CancelBtn');
        const okBtn = document.getElementById('p20OkBtn');
        if (cancelBtn && isVisible(cancelBtn)) cancelBtn.click();
        else if (okBtn && isVisible(okBtn)) okBtn.click();
        else dispatchEscape();
        return true;
      }

      // (a2) Full-screen Presentation Mode & its nested overlays (Pack 2)
      const presentOverlay = document.getElementById('presentOverlay');
      if (presentOverlay && presentOverlay.classList.contains('open')) {
        const blackout = presentOverlay.querySelector('.present-blackout.open');
        if (blackout) {
          blackout.classList.remove('open');
          return true;
        }
        dispatchEscape();
        return true;
      }

      // (a3) Open popovers, dropdown menus, context menus, autocomplete, peek cards
      let closedPopover = false;
      for (const sel of POPOVER_SELECTORS) {
        const nodes = document.querySelectorAll(sel);
        for (const el of nodes) {
          if (isVisible(el)) {
            el.classList.remove('open');
            closedPopover = true;
          }
        }
      }
      if (closedPopover) {
        document.querySelectorAll(
          '#aiModelPickerBtn.open, .ed-file-pill.open, .ls-sel-btn.open, .p18-more-btn.open, .p13-more-btn.open'
        ).forEach(btn => btn.classList.remove('open'));
        const mofBtn = document.getElementById('mobileOverflowBtn');
        if (mofBtn) mofBtn.setAttribute('aria-expanded', 'false');
        dispatchEscape();
        return true;
      }

      // (a4) Open modals (excluding #homeOverlay), topmost z-index first
      const openModals = [];
      const seen = new Set();
      for (const sel of MODAL_SELECTORS) {
        document.querySelectorAll(sel).forEach(el => {
          if (el.id === 'homeOverlay' || seen.has(el)) return;
          if (!isVisible(el)) return;
          seen.add(el);
          const z = parseInt(getComputedStyle(el).zIndex, 10) || 0;
          openModals.push({ el, z });
        });
      }
      if (openModals.length > 0) {
        openModals.sort((a, b) => b.z - a.z);
        closeModalElement(openModals[0].el);
        return true;
      }

      // Check whether Home Menu is open
      const homeEl = document.getElementById('homeOverlay');
      const homeIsOpen = Boolean(homeEl && homeEl.classList.contains('open') && isVisible(homeEl));

      // (a5) Editor bars, drawers, and sidebars (only while in Editor)
      if (!homeIsOpen) {
        const frBar = document.getElementById('frBar');
        if (frBar && frBar.classList.contains('open')) {
          const closeBtn = frBar.querySelector('#frCloseBtn, .fr-close');
          if (closeBtn) closeBtn.click();
          else frBar.classList.remove('open');
          return true;
        }

        const pdfSearch = document.getElementById('p28PdfSearchBar');
        if (pdfSearch && pdfSearch.classList.contains('open')) {
          const closeBtn = pdfSearch.querySelector('#p28PsClose');
          if (closeBtn) closeBtn.click();
          else pdfSearch.classList.remove('open');
          return true;
        }

        const logDrawer = document.getElementById('logDrawer');
        if (logDrawer && logDrawer.classList.contains('open')) {
          document.getElementById('closeLogsBtn')?.click();
          logDrawer.classList.remove('open');
          return true;
        }

        const chatDrawer = document.getElementById('collabChatDrawer');
        if (chatDrawer && chatDrawer.classList.contains('open')) {
          chatDrawer.classList.remove('open');
          return true;
        }

        const glossaryDrawer = document.getElementById('glossaryDrawer');
        if (glossaryDrawer && glossaryDrawer.classList.contains('open')) {
          glossaryDrawer.classList.remove('open');
          return true;
        }

        const thumbsDrawer = document.getElementById('pdfThumbsDrawer');
        if (thumbsDrawer && thumbsDrawer.classList.contains('open')) {
          thumbsDrawer.classList.remove('open');
          return true;
        }

        const aiSidebar = document.getElementById('aiSidebar');
        if (aiSidebar && !aiSidebar.classList.contains('hidden') && isVisible(aiSidebar)) {
          const closeAiBtn = document.getElementById('closeAiBtn');
          if (closeAiBtn) closeAiBtn.click();
          else aiSidebar.classList.add('hidden');
          return true;
        }

        const sidebar = document.getElementById('sidebar');
        if (sidebar && sidebar.classList.contains('peek')) {
          sidebar.classList.remove('peek');
          return true;
        }
        const sideBackdropVisible = Boolean(document.getElementById('lsSideBackdrop')?.classList.contains('show'));
        if (sidebar && !sidebar.classList.contains('collapsed') && (window.innerWidth <= 1023 || sideBackdropVisible)) {
          const pinBtn = document.getElementById('pinSideBtn');
          if (pinBtn) pinBtn.click();
          else sidebar.classList.add('collapsed');
          return true;
        }

        // (b) In Editor: safely check/save unsaved changes and return to Home Menu
        if (document.getElementById('guestScopePill') || (homeEl && homeEl.style.display === 'none')) {
          return false;
        }
        if (typeof window.openHome === 'function') {
          Promise.resolve(window.openHome()).catch(() => {});
          return true;
        }
        const brandWrap = document.querySelector('.brand-wrap');
        if (brandWrap) {
          brandWrap.click();
          return true;
        }
      }

      // (c) Already on Home Menu: let Android handle minimize/exit
      return false;
    } catch {
      return false;
    }
  };

  // =========================================================================
  // 2. NATIVE ANDROID SHARE SHEET BRIDGE FOR EXPORTS (.pdf, .docx, .zip)
  // =========================================================================
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = String(reader.result || '');
        const idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(new Error('Could not read file data for sharing'));
      reader.readAsDataURL(blob);
    });
  }

  function triggerBrowserDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  window.lsCanNativeShare = function lsCanNativeShare() {
    return Boolean(
      (window.AndroidBridge && (
        typeof window.AndroidBridge.shareBase64File === 'function' ||
        typeof window.AndroidBridge.shareUrlFile === 'function'
      )) ||
      (typeof navigator !== 'undefined' && typeof navigator.share === 'function')
    );
  };

  window.lsShareExportBlob = async function lsShareExportBlob(blob, fileName, mimeType) {
    if (!blob) throw new Error('No file data to share.');
    const safeName = String(fileName || 'latex_export.bin').trim() || 'latex_export.bin';
    const mime = mimeType || blob.type || 'application/octet-stream';

    if (window.AndroidBridge && typeof window.AndroidBridge.shareBase64File === 'function') {
      const b64 = await blobToBase64(blob);
      window.AndroidBridge.shareBase64File(safeName, mime, b64);
      return { ok: true, via: 'android-base64' };
    }

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File === 'function') {
      try {
        const file = new File([blob], safeName, { type: mime });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ title: safeName, files: [file] });
          return { ok: true, via: 'web-share' };
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return { ok: false, cancelled: true };
      }
    }

    triggerBrowserDownload(blob, safeName);
    return { ok: true, via: 'download-fallback' };
  };

  window.lsShareExportUrl = async function lsShareExportUrl(url, fileName, mimeType) {
    if (!url) throw new Error('Nothing to share yet.');
    const safeName = String(fileName || '').trim();
    const mime = mimeType || 'application/octet-stream';

    if (window.AndroidBridge && typeof window.AndroidBridge.shareUrlFile === 'function') {
      window.AndroidBridge.shareUrlFile(String(url), safeName, mime);
      return { ok: true, via: 'android-url' };
    }

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Export failed (HTTP ${res.status})`);
    const disp = res.headers.get('Content-Disposition') || '';
    const fnMatch = disp.match(/filename="?([^";]+)"?/i);
    const resolvedName = safeName || (fnMatch ? fnMatch[1] : 'latex_export.bin');
    const resolvedMime = mimeType || res.headers.get('Content-Type')?.split(';')[0] || 'application/octet-stream';
    const blob = await res.blob();
    return window.lsShareExportBlob(blob, resolvedName, resolvedMime);
  };
})();
