/**
 * LoTusX Studio PWA — Offline-First Service Worker
 * Precaches the complete app shell, CodeMirror 5, PDF.js, and the 1.8 MB
 * SwiftLaTeX pdfTeX WebAssembly binary so the studio launches and compiles
 * cleanly offline on iOS Safari, iPadOS, macOS, and Windows.
 *
 * Note: Cross-origin TeX Live package downloads are cached directly in
 * IndexedDB by the compiler worker rather than intercepted here, avoiding
 * WebKit/iOS Safari Service Worker + Worker sync-XHR edge cases.
 */
'use strict';

const CACHE_VERSION = 'lotusx-pwa-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './styles.css',
  './js/templates.js',
  './js/db.js',
  './js/zip.js',
  './js/compiler.js',
  './js/pdf-viewer.js',
  './js/app.js',
  './engine/pdftex-worker.js',
  './engine/swiftlatexpdftex.wasm',
  './vendor/codemirror.min.css',
  './vendor/codemirror.min.js',
  './vendor/stex.min.js',
  './vendor/matchbrackets.min.js',
  './vendor/foldcode.min.js',
  './vendor/foldgutter.min.css',
  './vendor/foldgutter.min.js',
  './vendor/pdf.min.js',
  './vendor/pdf.worker.min.js'
];

const OPTIONAL_PRECACHE_URLS = [
  '../icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      await cache.addAll(PRECACHE_URLS);
      await Promise.all(
        OPTIONAL_PRECACHE_URLS.map((url) =>
          fetch(url).then((res) => {
            if (res && res.ok) return cache.put(url, res);
          }).catch(() => {})
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Only intercept same-origin requests; leave cross-origin TeX Live fetches untouched
  if (url.origin !== self.location.origin) return;

  // Navigation: network-first with instant offline cache fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((cached) => cached || caches.match('./')))
    );
    return;
  }

  // Static app shell, vendor scripts, and WASM binary: cache-first with background refresh
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkPromise = fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => null);

      if (cached) {
        event.waitUntil(networkPromise);
        return cached;
      }
      return networkPromise.then((res) => res || new Response('Offline resource unavailable', { status: 503 }));
    })
  );
});
