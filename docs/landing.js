(() => {
  'use strict';

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canHoverFine =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* -------------------------------------------------------------------------
     1. Sticky Header Scroll State
     ------------------------------------------------------------------------- */
  const header = document.getElementById('site-header');
  if (header) {
    const syncHeader = () => {
      header.classList.toggle('scrolled', window.scrollY > 12);
    };
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
  }

  /* -------------------------------------------------------------------------
     2. Mobile Navigation Toggle
     ------------------------------------------------------------------------- */
  const navToggle = document.getElementById('nav-toggle');
  const navPanel = document.getElementById('mobile-nav');
  if (navToggle && navPanel) {
    const setNavOpen = (open) => {
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      navPanel.classList.toggle('is-open', open);
      navPanel.hidden = !open;
    };

    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      setNavOpen(!isOpen);
    });

    navPanel.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setNavOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setNavOpen(false);
        navToggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 760 && navToggle.getAttribute('aria-expanded') === 'true') {
        setNavOpen(false);
      }
    }, { passive: true });
  }

  /* -------------------------------------------------------------------------
     3. Hero Center Logo 3D Pointer Micro-Motion (GPU-composited)
     ------------------------------------------------------------------------- */
  const emblemStage = document.getElementById('hero-emblem-stage');
  const emblemTilt = document.getElementById('hero-emblem-tilt');
  if (emblemStage && emblemTilt && !prefersReducedMotion && canHoverFine) {
    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let active = false;

    const applyTilt = () => {
      rafId = 0;
      if (!active) {
        emblemTilt.style.transform = '';
        emblemStage.style.setProperty('--tilt-gx', '50%');
        emblemStage.style.setProperty('--tilt-gy', '50%');
        return;
      }
      const maxDeg = 10;
      const rotY = (targetX * maxDeg).toFixed(2);
      const rotX = (-targetY * maxDeg).toFixed(2);
      const gx = (50 + targetX * 26).toFixed(1);
      const gy = (50 + targetY * 26).toFixed(1);

      emblemTilt.style.transform =
        `perspective(820px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.035, 1.035, 1)`;
      emblemStage.style.setProperty('--tilt-gx', `${gx}%`);
      emblemStage.style.setProperty('--tilt-gy', `${gy}%`);
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(applyTilt);
    };

    emblemStage.addEventListener('pointermove', (e) => {
      const rect = emblemStage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));
      active = true;
      emblemStage.classList.add('is-tilting');
      schedule();
    }, { passive: true });

    emblemStage.addEventListener('pointerleave', () => {
      active = false;
      targetX = 0;
      targetY = 0;
      emblemStage.classList.remove('is-tilting');
      schedule();
    });
  }

  /* -------------------------------------------------------------------------
     4. Scroll-Reveal Observer
     ------------------------------------------------------------------------- */
  const revealItems = document.querySelectorAll('.reveal');
  if (revealItems.length) {
    if ('IntersectionObserver' in window && !prefersReducedMotion) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });

      revealItems.forEach((el) => observer.observe(el));
    } else {
      revealItems.forEach((el) => el.classList.add('is-visible'));
    }
  }

  /* -------------------------------------------------------------------------
     5. Interactive Studio Workspace Preview Switcher
     ------------------------------------------------------------------------- */
  const previewTabs = document.querySelectorAll('.preview-tab');
  const previewPanels = document.querySelectorAll('.preview-panel');
  const previewFilename = document.getElementById('studio-filename');
  const previewBadge = document.getElementById('studio-status-badge');

  const metaByMode = {
    article: { file: 'main.tex', badge: 'Live PDF · SyncTeX' },
    beamer: { file: 'slides.tex', badge: 'Beamer 16:9 · Offline' },
    tikz: { file: 'diagram.tex', badge: 'TikZ Visual Studio' }
  };

  if (previewTabs.length && previewPanels.length) {
    const activateTab = (targetMode) => {
      previewTabs.forEach((tab) => {
        const isActive = tab.dataset.previewTab === targetMode;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        tab.tabIndex = isActive ? 0 : -1;
      });

      previewPanels.forEach((panel) => {
        const isActive = panel.dataset.previewPanel === targetMode;
        panel.classList.toggle('is-active', isActive);
        panel.hidden = !isActive;
      });

      const meta = metaByMode[targetMode];
      if (meta) {
        if (previewFilename) previewFilename.textContent = meta.file;
        if (previewBadge) previewBadge.textContent = meta.badge;
      }
    };

    previewTabs.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        activateTab(tab.dataset.previewTab);
      });

      tab.addEventListener('keydown', (e) => {
        let nextIndex = -1;
        if (e.key === 'ArrowRight') nextIndex = (index + 1) % previewTabs.length;
        else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + previewTabs.length) % previewTabs.length;
        else if (e.key === 'Home') nextIndex = 0;
        else if (e.key === 'End') nextIndex = previewTabs.length - 1;
        if (nextIndex !== -1) {
          e.preventDefault();
          const nextTab = previewTabs[nextIndex];
          activateTab(nextTab.dataset.previewTab);
          nextTab.focus();
        }
      });
    });
  }
})();
