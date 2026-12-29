#!/usr/bin/env node
/**
 * LoTusX Studio — Automated Mobile/Tablet/Desktop Layout & Regression Auditor
 *
 * Serves docs/app/ (default) or public/ (via --public / --dir=public / positional arg)
 * using Node's built-in http module on an ephemeral localhost port, then audits
 * layout geometry, adaptive header behavior, modal/drawer bounds, runtime health,
 * and static web mode fallbacks across 4 viewports using Playwright Chromium.
 *
 * Usage:
 *   node scripts/qa-layout-check.mjs            # Audits docs/app/
 *   node scripts/qa-layout-check.mjs --public   # Audits public/
 *   node scripts/qa-layout-check.mjs --dir=public
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const ARTIFACTS_DIR = path.join(REPO_ROOT, 'qa-artifacts');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.pdf': 'application/pdf',
  '.tex': 'text/plain; charset=utf-8',
  '.zip': 'application/zip',
};

const VIEWPORTS = [
  { name: 'phone-portrait', width: 390, height: 844 },
  { name: 'phone-landscape', width: 844, height: 390 },
  { name: 'tablet-landscape', width: 1024, height: 640 },
  { name: 'desktop', width: 1440, height: 900 },
];

const BENIGN_ERROR_RE =
  /Failed to fetch|ERR_INTERNET_DISCONNECTED|ERR_CONNECTION_REFUSED|net::ERR_|ServiceWorker|sw\.js|favicon\.ico|fonts\.googleapis|fonts\.gstatic|api\.github\.com|\/api\/(health|net|update)|404 \(Not Found\)/i;

const MODALS_TO_AUDIT = [
  {
    slug: 'create-import',
    label: 'Create or Import Project',
    triggers: ['#newProjectBtn', '#homeNewProjBtn'],
    container: '#createStudioModal',
    card: '.cstudio-modal',
    close: '#cstudioCloseBtn',
    headers: ['.cstudio-head', '.cstudio-tabs'],
    body: '.cstudio-body',
    firstInput: '#csTplName',
  },
  {
    slug: 'general-settings',
    label: 'General Settings',
    triggers: ['#genSettingsBtn'],
    container: '#genSettingsModal',
    card: '.gset-modal',
    close: '#gsetCloseBtn',
    headers: ['.gset-head', '.gset-tabs'],
    body: '.gset-body',
  },
  {
    slug: 'tikz-studio',
    label: 'TikZ Visual Studio',
    triggers: ['#edTikzBtn'],
    container: '#tikzStudioModal',
    card: '.tz-modal',
    close: '#tzCloseBtn',
    headers: ['.tz-head-top', '.tz-tabs'],
    body: '.tz-pane.active',
  },
  {
    slug: 'math-research',
    label: 'Math Research Tools',
    triggers: ['#edResearchBtn'],
    container: '#mathSuiteModal',
    card: '.ms-modal',
    close: '#msCloseBtn',
    headers: ['.ms-head-top', '.ms-tabs'],
    body: '.ms-pane.active',
  },
  {
    slug: 'version-history',
    label: 'Version History',
    triggers: ['#edHistoryBtn'],
    container: '#historyModalBg',
    card: '.hist-modal',
    close: '#histCloseBtn',
    headers: ['.hist-head'],
    body: '.hist-body',
    firstInput: '#snapLabelInput',
  },
  {
    slug: 'export-word',
    label: 'Export to Word',
    triggers: ['#exportDocxBtn'],
    container: '#docxModal',
    card: '.p14-modal',
    close: '#docxCloseBtn',
    headers: ['.p14-head'],
    body: '.p14-body',
  },
  {
    slug: 'compiler-logs',
    label: 'Compiler Logs',
    triggers: ['#logsBtn'],
    container: '#logDrawer',
    card: '#logDrawer',
    close: '#closeLogsBtn',
    headers: ['.log-head'],
    body: '#logBody',
  },
];

function resolveServeDir(argv) {
  let target = 'docs/app';
  for (const arg of argv) {
    if (arg === '--public') {
      target = 'public';
    } else if (arg.startsWith('--dir=')) {
      target = arg.slice('--dir='.length);
    } else if (!arg.startsWith('-')) {
      target = arg;
    }
  }
  const abs = path.resolve(REPO_ROOT, target);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) {
    throw new Error(`Target directory does not exist: ${abs}`);
  }
  return { abs, rel: path.relative(REPO_ROOT, abs) || '.', isStaticWeb: target.replace(/\\/g, '/').includes('docs/app') };
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const rawUrl = (req.url || '/').split('?')[0].split('#')[0];
        const decoded = decodeURIComponent(rawUrl);
        let filePath = path.resolve(rootDir, '.' + decoded);

        if (filePath !== rootDir && !filePath.startsWith(rootDir + path.sep)) {
          res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Forbidden');
          return;
        }

        if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
          filePath = path.join(filePath, 'index.html');
        }

        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(String(err));
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function rectToObj(r) {
  if (!r) return null;
  return {
    left: Math.round(r.left * 10) / 10,
    top: Math.round(r.top * 10) / 10,
    right: Math.round(r.right * 10) / 10,
    bottom: Math.round(r.bottom * 10) / 10,
    width: Math.round(r.width * 10) / 10,
    height: Math.round(r.height * 10) / 10,
  };
}

const failures = [];

async function recordFailure(page, viewportName, checkSlug, message, details = null) {
  const safeSlug = checkSlug.toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
  const screenshotName = `${viewportName}-${safeSlug}.png`;
  const screenshotPath = path.join(ARTIFACTS_DIR, screenshotName);

  try {
    fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
    if (page && !page.isClosed()) {
      await page.screenshot({ path: screenshotPath, fullPage: false });
    }
  } catch (ssErr) {
    console.error(`[WARN] Failed to save screenshot ${screenshotPath}: ${ssErr.message}`);
  }

  const entry = {
    viewport: viewportName,
    check: checkSlug,
    message,
    details,
    screenshot: path.relative(REPO_ROOT, screenshotPath),
  };
  failures.push(entry);

  console.error(`\n[FAIL] [${viewportName}] ${checkSlug}: ${message}`);
  if (details) {
    console.error(`       Details: ${JSON.stringify(details)}`);
  }
  console.error(`       Screenshot: ${entry.screenshot}`);
}

async function dismissSplashAndModals(page) {
  await page.evaluate(() => {
    const splash = document.getElementById('lsBootSplash');
    document.documentElement.classList.remove('ls-booting');
    if (splash) {
      splash.classList.add('out');
      try { splash.remove(); } catch {}
    }
    window.__lsSplashDone = true;

    const p29Skip = document.getElementById('p29SetupSkipBtn');
    const p29Close = document.getElementById('p29SetupCloseBtn');
    const p29Modal = document.getElementById('p29SetupModal');
    if (p29Modal && p29Modal.classList.contains('open')) {
      (p29Skip || p29Close)?.click();
    }

    const spenClose = document.getElementById('spenCloseBtn');
    const spenModal = document.getElementById('spenModalBg');
    if (spenModal && spenModal.classList.contains('open')) {
      spenClose?.click();
    }
  });
}

async function checkHorizontalOverflow(page, viewportName, stage) {
  const result = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  if (result.scrollWidth > result.innerWidth + 1) {
    await recordFailure(
      page,
      viewportName,
      `overflow-${stage}`,
      `Horizontal overflow detected (${result.scrollWidth}px > ${result.innerWidth}px + 1px)`,
      { selector: 'document.documentElement', ...result }
    );
  }
}

async function auditViewport(browser, baseUrl, viewport, isStaticWeb) {
  const { name, width, height } = viewport;
  console.log(`\n=== Auditing ${name} (${width}x${height}) ===`);

  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  const runtimeErrors = [];

  page.on('pageerror', (err) => {
    const msg = err?.stack || err?.message || String(err);
    if (!BENIGN_ERROR_RE.test(msg)) {
      runtimeErrors.push({ type: 'pageerror', message: msg });
    }
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!BENIGN_ERROR_RE.test(text)) {
        runtimeErrors.push({ type: 'console.error', message: text });
      }
    }
  });

  await context.addInitScript(() => {
    try {
      localStorage.setItem('latex_splash_enabled_v1', '0');
      localStorage.setItem('lotusx_splash_visited_v1', '1');
    } catch {}
  });

  try {
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForSelector('#homeOverlay', { timeout: 15000 });
    await page.waitForTimeout(450);
    await dismissSplashAndModals(page);
    await page.waitForTimeout(250);

    // Wait up to 10s for project cards/rows to render on Home
    try {
      await page.waitForSelector('#homeBody .proj-card, #homeBody .proj-row', { timeout: 10000 });
    } catch {
      await recordFailure(
        page,
        name,
        'home-projects-missing',
        'No project cards/rows appeared in #homeBody within 10s',
        { selector: '#homeBody .proj-card, #homeBody .proj-row' }
      );
    }

    // (b1) Zero Horizontal Page Overflow (Home)
    await checkHorizontalOverflow(page, name, 'home');

    // (c) Home Dashboard Check
    const homeAudit = await page.evaluate((vp) => {
      const isVisible = (el) => {
        if (!el) return false;
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const overlay = document.getElementById('homeOverlay');
      const topbar = document.querySelector('.home-topbar');
      const firstCard = document.querySelector('#homeBody .proj-card, #homeBody .proj-row');
      const bodyText = document.body.innerText || '';
      const roundRect = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          left: Math.round(r.left * 10) / 10,
          top: Math.round(r.top * 10) / 10,
          right: Math.round(r.right * 10) / 10,
          bottom: Math.round(r.bottom * 10) / 10,
          width: Math.round(r.width * 10) / 10,
          height: Math.round(r.height * 10) / 10,
        };
      };
      return {
        overlayVisible: isVisible(overlay),
        topbarRect: roundRect(topbar),
        firstCardVisible: isVisible(firstCard),
        firstCardRect: roundRect(firstCard),
        hasTabletCopy: /on your tablet/i.test(bodyText),
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        isPhone: Math.min(vp.width, vp.height) <= 480,
      };
    }, viewport);

    if (!homeAudit.overlayVisible) {
      await recordFailure(page, name, 'home-overlay-hidden', '#homeOverlay is not visible on startup', {
        selector: '#homeOverlay',
      });
    }

    if (homeAudit.isPhone && homeAudit.topbarRect && homeAudit.topbarRect.height > height * 0.35) {
      await recordFailure(
        page,
        name,
        'home-topbar-height',
        `.home-topbar consumes more than 35% of phone viewport height (${homeAudit.topbarRect.height}px > ${Math.round(height * 0.35)}px)`,
        { selector: '.home-topbar', rect: homeAudit.topbarRect, viewport: { width, height } }
      );
    }

    if (homeAudit.firstCardRect) {
      if (
        !homeAudit.firstCardVisible ||
        homeAudit.firstCardRect.left < -1 ||
        homeAudit.firstCardRect.right > homeAudit.innerWidth + 2
      ) {
        await recordFailure(
          page,
          name,
          'home-card-bounds',
          'First project card/row is hidden or overflows horizontally on Home',
          { selector: '#homeBody .proj-card, #homeBody .proj-row', rect: homeAudit.firstCardRect, innerWidth: homeAudit.innerWidth }
        );
      }
    }

    if (homeAudit.hasTabletCopy) {
      await recordFailure(
        page,
        name,
        'home-tablet-copy',
        'Hardcoded phrase "on your tablet" found in visible Home text',
        { selector: 'document.body.innerText' }
      );
    }

    // Open a project into Editor View
    const clickedProject = await page.evaluate(() => {
      const card = document.querySelector('#homeBody .proj-card, #homeBody .proj-row');
      if (!card) return false;
      card.click();
      return true;
    });

    if (clickedProject) {
      try {
        await page.waitForFunction(() => {
          const ov = document.getElementById('homeOverlay');
          if (!ov) return true;
          const st = getComputedStyle(ov);
          return st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0 || !ov.classList.contains('open');
        }, { timeout: 8000 });
      } catch {
        // Fallback: check if homeOverlay still covers editor
        const stillShown = await page.evaluate(() => {
          const ov = document.getElementById('homeOverlay');
          if (!ov) return false;
          const st = getComputedStyle(ov);
          return st.display !== 'none' && st.visibility !== 'hidden' && parseFloat(st.opacity) > 0;
        });
        if (stillShown) {
          await recordFailure(
            page,
            name,
            'editor-open',
            'Clicking first project card did not hide #homeOverlay',
            { selector: '#homeOverlay' }
          );
        }
      }
      await page.waitForTimeout(350);
      await dismissSplashAndModals(page);
      await page.waitForTimeout(150);
    }

    // (b2) Zero Horizontal Page Overflow (Editor)
    await checkHorizontalOverflow(page, name, 'editor');

    // (d) Adaptive Header Check (Editor View)
    const headerAudit = await page.evaluate(() => {
      const measure = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return { selector: sel, exists: false, visible: false, rect: null };
        const st = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const visible =
          st.display !== 'none' &&
          st.visibility !== 'hidden' &&
          parseFloat(st.opacity) !== 0 &&
          r.width > 0 &&
          r.height > 0;
        return {
          selector: sel,
          exists: true,
          visible,
          inHeader: !!el.closest('header'),
          rect: {
            left: Math.round(r.left * 10) / 10,
            top: Math.round(r.top * 10) / 10,
            right: Math.round(r.right * 10) / 10,
            bottom: Math.round(r.bottom * 10) / 10,
            width: Math.round(r.width * 10) / 10,
            height: Math.round(r.height * 10) / 10,
          },
        };
      };
      return {
        innerWidth: window.innerWidth,
        compileBtn: measure('#compileBtn'),
        cancelCompileBtn: measure('#cancelCompileBtn'),
        statusPill: measure('#statusPill'),
        mobileViewSwitchBar: measure('#mobileViewSwitchBar'),
        mobileOverflowBtn: measure('#mobileOverflowBtn'),
        toggleAiBtn: measure('#toggleAiBtn'),
      };
    });

    const overlaps = (a, b) => {
      if (!a || !b) return false;
      const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      return ix > 1 && iy > 1;
    };

    const assertInHeaderX = async (info, checkSlug, required = false) => {
      if (!info.visible) {
        if (required) {
          await recordFailure(page, name, checkSlug, `${info.selector} is not visible in Editor header`, info);
        }
        return;
      }
      if (info.rect.left < -1 || info.rect.right > headerAudit.innerWidth + 1) {
        await recordFailure(
          page,
          name,
          checkSlug,
          `${info.selector} clips outside [0, ${headerAudit.innerWidth}]`,
          { selector: info.selector, rect: info.rect, innerWidth: headerAudit.innerWidth }
        );
      }
    };

    await assertInHeaderX(headerAudit.compileBtn, 'header-compile-bounds', true);
    await assertInHeaderX(headerAudit.mobileViewSwitchBar, 'header-viewswitch-bounds', false);
    await assertInHeaderX(headerAudit.mobileOverflowBtn, 'header-overflow-bounds', false);
    if (headerAudit.toggleAiBtn.visible && headerAudit.toggleAiBtn.inHeader) {
      await assertInHeaderX(headerAudit.toggleAiBtn, 'header-ai-bounds', false);
    }

    if (
      headerAudit.compileBtn.visible &&
      headerAudit.statusPill.visible &&
      overlaps(headerAudit.compileBtn.rect, headerAudit.statusPill.rect)
    ) {
      await recordFailure(
        page,
        name,
        'header-compile-status-overlap',
        '#compileBtn overlaps #statusPill',
        { compileBtn: headerAudit.compileBtn.rect, statusPill: headerAudit.statusPill.rect }
      );
    }

    if (
      headerAudit.cancelCompileBtn.visible &&
      headerAudit.statusPill.visible &&
      overlaps(headerAudit.cancelCompileBtn.rect, headerAudit.statusPill.rect)
    ) {
      await recordFailure(
        page,
        name,
        'header-cancel-status-overlap',
        '#cancelCompileBtn overlaps #statusPill',
        { cancelCompileBtn: headerAudit.cancelCompileBtn.rect, statusPill: headerAudit.statusPill.rect }
      );
    }

    // (e) Modal & Drawer Geometry Audit
    for (const m of MODALS_TO_AUDIT) {
      const opened = await page.evaluate((triggers) => {
        for (const sel of triggers) {
          const el = document.querySelector(sel);
          if (el) {
            el.click();
            return sel;
          }
        }
        return null;
      }, m.triggers);

      if (!opened) {
        await recordFailure(
          page,
          name,
          `modal-${m.slug}-trigger`,
          `Could not find trigger button for "${m.label}"`,
          { triggers: m.triggers }
        );
        continue;
      }

      await page.waitForTimeout(260);

      const audit = await page.evaluate((cfg) => {
        const isVisible = (el) => {
          if (!el) return false;
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const rr = (el) => {
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return {
            left: Math.round(r.left * 10) / 10,
            top: Math.round(r.top * 10) / 10,
            right: Math.round(r.right * 10) / 10,
            bottom: Math.round(r.bottom * 10) / 10,
            width: Math.round(r.width * 10) / 10,
            height: Math.round(r.height * 10) / 10,
          };
        };

        const cardEl = document.querySelector(cfg.card);
        const closeEl = document.querySelector(cfg.close);
        const bodyEl = document.querySelector(cfg.body);
        const inputEl = cfg.firstInput ? document.querySelector(cfg.firstInput) : null;
        const headers = cfg.headers.map((sel) => {
          const el = document.querySelector(sel);
          return { selector: sel, visible: isVisible(el), rect: rr(el) };
        });

        return {
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight,
          cardVisible: isVisible(cardEl),
          cardRect: rr(cardEl),
          closeVisible: isVisible(closeEl),
          closeRect: rr(closeEl),
          bodyVisible: isVisible(bodyEl),
          bodyRect: rr(bodyEl),
          inputVisible: isVisible(inputEl),
          inputRect: rr(inputEl),
          headers,
        };
      }, m);

      if (!audit.cardVisible || !audit.cardRect) {
        await recordFailure(
          page,
          name,
          `modal-${m.slug}-not-visible`,
          `Modal/drawer "${m.label}" did not become visible after clicking ${opened}`,
          { selector: m.card, trigger: opened }
        );
      } else {
        const cr = audit.cardRect;
        if (cr.left < -2 || cr.top < -2 || cr.right > audit.innerWidth + 2 || cr.bottom > audit.innerHeight + 2) {
          await recordFailure(
            page,
            name,
            `modal-${m.slug}-bounds`,
            `Modal/drawer "${m.label}" exceeds viewport bounds`,
            { selector: m.card, rect: cr, viewport: { width: audit.innerWidth, height: audit.innerHeight } }
          );
        }

        if (!audit.closeVisible || !audit.closeRect) {
          await recordFailure(
            page,
            name,
            `modal-${m.slug}-close-hidden`,
            `Close button for "${m.label}" is not visible`,
            { selector: m.close }
          );
        } else {
          const xr = audit.closeRect;
          if (xr.left < -2 || xr.top < -2 || xr.right > audit.innerWidth + 2 || xr.bottom > audit.innerHeight + 2) {
            await recordFailure(
              page,
              name,
              `modal-${m.slug}-close-bounds`,
              `Close button for "${m.label}" is outside viewport bounds`,
              { selector: m.close, rect: xr, viewport: { width: audit.innerWidth, height: audit.innerHeight } }
            );
          }
        }

        for (const h of audit.headers) {
          if (!h.visible || !h.rect) continue;
          if (h.rect.height < 26) {
            await recordFailure(
              page,
              name,
              `modal-${m.slug}-header-crushed`,
              `Header/tab row ${h.selector} in "${m.label}" is vertically crushed (${h.rect.height}px < 26px)`,
              { selector: h.selector, rect: h.rect }
            );
          }
          if (audit.bodyVisible && audit.bodyRect && h.rect.bottom > audit.bodyRect.top + 2) {
            await recordFailure(
              page,
              name,
              `modal-${m.slug}-header-overlap-body`,
              `Header/tab row ${h.selector} overlaps body ${m.body} in "${m.label}"`,
              { header: { selector: h.selector, rect: h.rect }, body: { selector: m.body, rect: audit.bodyRect } }
            );
          }
          if (audit.inputVisible && audit.inputRect && h.rect.bottom > audit.inputRect.top + 2) {
            await recordFailure(
              page,
              name,
              `modal-${m.slug}-header-overlap-input`,
              `Header/tab row ${h.selector} overlaps input ${m.firstInput} in "${m.label}"`,
              { header: { selector: h.selector, rect: h.rect }, input: { selector: m.firstInput, rect: audit.inputRect } }
            );
          }
        }
      }

      // Close modal cleanly
      await page.evaluate((closeSel) => {
        document.querySelector(closeSel)?.click();
      }, m.close);
      await page.waitForTimeout(180);
    }

    // (f) Static Web Mode Guard (docs/app only)
    if (isStaticWeb) {
      const openedShare = await page.evaluate(() => {
        const btn = document.getElementById('wifiShareBtn');
        if (!btn) return false;
        btn.click();
        return true;
      });

      if (!openedShare) {
        await recordFailure(
          page,
          name,
          'web-mode-wifi-trigger',
          '#wifiShareBtn not found when checking static web mode fallback',
          { selector: '#wifiShareBtn' }
        );
      } else {
        await page.waitForTimeout(300);
        const shareAudit = await page.evaluate(() => {
          const isVisible = (el) => {
            if (!el) return false;
            const st = getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          };
          const modal = document.getElementById('wifiModal');
          const body = document.getElementById('wifiBody');
          const zipBtn = document.getElementById('shWebExportZipBtn');
          const text = body ? body.innerText || '' : '';
          const badQrBtn = document.querySelector('#wifiModal #createShareBtn, #wifiModal #wifiQrCanvas');
          return {
            modalVisible: isVisible(modal),
            bodyText: text.slice(0, 400),
            hasNotice: /Android APK|Desktop|LAN Wi-Fi Share Requires Local Server/i.test(text),
            zipBtnVisible: isVisible(zipBtn),
            zipBtnDisabled: zipBtn ? !!zipBtn.disabled : true,
            hasBrokenLanControl: !!badQrBtn && isVisible(badQrBtn),
          };
        });

        if (!shareAudit.modalVisible || !shareAudit.hasNotice || !shareAudit.zipBtnVisible || shareAudit.zipBtnDisabled || shareAudit.hasBrokenLanControl) {
          await recordFailure(
            page,
            name,
            'web-mode-wifi-guard',
            'Static web mode Wi-Fi Share modal did not show APK/Desktop notice + enabled .zip export fallback',
            shareAudit
          );
        }

        await page.evaluate(() => document.getElementById('wifiCloseBtn')?.click());
        await page.waitForTimeout(150);
      }
    }

    // (g) Pass B Regression Checks: 3-dots menu, Files toggle move, mandatory Home confirm, rapid toggles
    const passBCheck = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const isVis = (el) => {
        if (!el) return false;
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const issues = [];

      // Ensure Editor is visible (close Home if open)
      const homeEl = document.getElementById('homeOverlay');
      if (homeEl && homeEl.classList.contains('open')) {
        homeEl.classList.remove('open');
        await wait(120);
      }

      // 1. Files toggle (#toggleSideBtn) must NOT be adjacent to Home logo (.brand-wrap) on mobile/tablet
      const brand = document.querySelector('header .brand-wrap');
      const toggleSide = document.getElementById('toggleSideBtn');
      if (window.innerWidth <= 1024 && isVis(brand) && isVis(toggleSide)) {
        const br = brand.getBoundingClientRect();
        const tr = toggleSide.getBoundingClientRect();
        if (tr.left - br.right <= 40) {
          issues.push(`#toggleSideBtn too close to .brand-wrap (gap=${Math.round(tr.left - br.right)}px)`);
        }
      }

      // 2. Overflow menu (⋯) checks
      const ovBtn = document.getElementById('mobileOverflowBtn');
      const ovMenu = document.getElementById('mobileOverflowMenu');
      if (isVis(ovBtn) && ovMenu) {
        ovBtn.click();
        await wait(140);
        if (!ovMenu.classList.contains('open')) {
          issues.push('#mobileOverflowMenu failed to open on click');
        } else {
          const menuText = ovMenu.innerText || '';
          if (/Network Status/i.test(menuText)) {
            issues.push('Dead "Network Status" row still present inside #mobileOverflowMenu');
          }
          if (ovMenu.querySelector('#mofMainFileSel')) {
            issues.push('Raw <select id="mofMainFileSel"> still present inside #mobileOverflowMenu');
          }
          const mainBtn = ovMenu.querySelector('#mofMainFileBtn');
          if (mainBtn && isVis(mainBtn)) {
            mainBtn.click();
            await wait(80);
            const mainList = ovMenu.querySelector('#mofMainFileList');
            if (!mainList || !mainList.classList.contains('open')) {
              issues.push('#mofMainFileList did not expand when clicking #mofMainFileBtn');
            } else {
              const lr = mainList.getBoundingClientRect();
              if (lr.right > window.innerWidth + 2 || lr.left < -2) {
                issues.push(`#mofMainFileList clipped horizontally (${Math.round(lr.left)}..${Math.round(lr.right)})`);
              }
            }
          }
          const histItem = [...ovMenu.querySelectorAll('.mof-item')].find((b) => /Version History/i.test(b.textContent || ''));
          if (histItem) {
            histItem.click();
            await wait(180);
            const histBg = document.getElementById('historyModalBg');
            if (!histBg || !histBg.classList.contains('open')) {
              issues.push('Clicking "Version History" in #mobileOverflowMenu did not open #historyModalBg');
            } else {
              document.getElementById('histCloseBtn')?.click();
              await wait(120);
            }
          } else {
            ovBtn.click();
            await wait(80);
          }
        }
      }

      // 3. Mandatory Home-exit confirmation on clicking .brand-wrap
      if (brand && isVis(brand)) {
        brand.click();
        await wait(220);
        const dlg = document.getElementById('lsDialogBackdrop');
        const homeNowOpen = homeEl && homeEl.classList.contains('open');
        if (homeNowOpen) {
          issues.push('Clicking .brand-wrap silently returned to Home without confirmation modal');
        } else if (!dlg || !dlg.classList.contains('open')) {
          issues.push('Clicking .brand-wrap did not open #lsDialogBackdrop confirmation modal');
        } else {
          dlg.querySelector('.p20-btn.cancel')?.click();
          await wait(220);
          if (homeEl && homeEl.classList.contains('open')) {
            issues.push('Clicking "Stay in Editor" unexpectedly opened Home');
          }
        }
      }

      // 4. Rapid Code <-> Split <-> PDF + Split Swap + Light/Dark + PDF zoom + Home Refresh
      const modeBtns = ['focus', 'split', 'pdf', 'focus'];
      for (const m of modeBtns) {
        const b = document.querySelector(`#lsViewSwitcher button[data-layout="${m}"], #mobileViewSwitchBar button[data-layout="${m}"]`);
        if (b) b.click();
        await wait(60);
      }
      if (typeof window.__lsToggleSplitSwap === 'function') {
        window.__lsToggleSplitSwap();
        await wait(50);
        window.__lsToggleSplitSwap();
        await wait(50);
      }
      const themeBtn = document.getElementById('themeToggleBtn');
      if (themeBtn) {
        themeBtn.click(); await wait(60);
        themeBtn.click(); await wait(60);
      }
      document.getElementById('zoomInBtn')?.click(); await wait(40);
      document.getElementById('zoomOutBtn')?.click(); await wait(40);
      const refreshBtn = document.getElementById('homeRefreshBtn');
      if (refreshBtn) {
        refreshBtn.click();
        await wait(120);
      }

      // Ensure no pointer-blocking overlays left open
      const stuckOpen = [...document.querySelectorAll('#mobileOverflowMenu.open, #lsDialogBackdrop.open, #historyModalBg.open, #lsNetPopover.open')];
      if (stuckOpen.length > 0) {
        issues.push(`Stuck open overlay(s) after interactions: ${stuckOpen.map((e) => e.id).join(', ')}`);
      }
      return issues;
    });

    if (passBCheck.length > 0) {
      await recordFailure(
        page,
        name,
        'pass-b-interactions',
        passBCheck.join('; '),
        passBCheck
      );
    }

    // (a) Runtime Health
    if (runtimeErrors.length > 0) {
      await recordFailure(
        page,
        name,
        'runtime-errors',
        `Detected ${runtimeErrors.length} uncaught pageerror/console error(s)`,
        runtimeErrors
      );
    }

    console.log(`=== Finished ${name} ===`);
  } finally {
    await context.close();
  }
}

async function main() {
  const { abs: serveDir, rel: serveRel, isStaticWeb } = resolveServeDir(process.argv.slice(2));
  console.log(`LoTusX Studio QA Layout Check — serving ${serveRel} (staticWeb=${isStaticWeb})`);

  const { server, port } = await startStaticServer(serveDir);
  const baseUrl = `http://127.0.0.1:${port}/`;
  let browser;

  try {
    browser = await chromium.launch({ headless: true });
    for (const vp of VIEWPORTS) {
      await auditViewport(browser, baseUrl, vp, isStaticWeb);
    }
  } finally {
    if (browser) await browser.close();
    await new Promise((res) => server.close(res));
  }

  console.log('\n================ QA SUMMARY ================');
  if (failures.length === 0) {
    console.log(`PASS: All layout & regression checks passed across ${VIEWPORTS.length} viewports.`);
    process.exit(0);
  } else {
    console.error(`FAIL: ${failures.length} check(s) failed across ${VIEWPORTS.length} viewports.`);
    for (const f of failures) {
      console.error(`  - [${f.viewport}] ${f.check}: ${f.message} (${f.screenshot})`);
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[FATAL] QA layout check crashed:', err);
  process.exit(1);
});
