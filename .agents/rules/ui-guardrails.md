---
trigger: glob
globs: public/**, docs/app/**, android/**
---

# LoTusX Studio UI & Platform Guardrails

When modifying files under `public/**`, `docs/app/**`, or `android/**`, strictly follow these rules:

- **Dual-Copy Sync:** Mirror every Studio frontend UI/JS edit identically to BOTH `public/` (Android APK/local server) and `docs/app/` (GitHub Pages web app). Run `node scripts/sync-web-app.js` after editing `public/` (it preserves `docs/app/web-api-shim.js`, `docs/app/engine/`, and `docs/app/vendor/pdf-lib.min.js`).
- **Platform Parity & Explicit Differences (Android APK vs. Static Web):**
  - Android APK / Local Node Server uses native **Tectonic** (XeTeX + TeX Live), native `.synctex.gz` SyncTeX, native Android splash/Share Sheet, and local LAN **Wi-Fi Share**—never break or strip these native features.
  - Static GitHub Pages Web (`docs/app/`) uses **SwiftLaTeX WebAssembly (`pdfTeX`)** with no Node.js LAN backend—never ship dead backend-only buttons in static web mode; detect static web mode and provide clear messaging + client-side fallbacks (e.g., `Export .zip` for sharing, PDF text-layer jump for SyncTeX).
- **Modal & Viewport Rules:**
  - Every modal/drawer must use `display: flex; flex-direction: column; max-height: calc(100dvh - 16px); max-width: calc(100vw - 16px);` with `flex-shrink: 0` headers/tabs/footers and `flex: 1 1 auto; min-height: 0; overflow-y: auto;` bodies.
  - Keep mobile modal headers to 2 rows max (Title + `?`/`X` on Row 1; horizontally scrollable `nowrap` tabs on Row 2).
- **Header & Navigation Rules:**
  - Keep `<header>` zoom-proof (spilling secondary controls into `#mobileOverflowMenu` rather than clipping `Compile` or `✦ AI`).
  - Register every new modal/drawer with the mobile Back-button/`popstate` stack.
  - Never hardcode device-specific copy (`"tablet"`, `"Host (Tablet)"` — use `"this device"`, `"Lotus User 1"`).
- **Verification Rule:**
  - Always run `node --check` on every edited `.js` file.
  - Do NOT run local Playwright/screenshot loops inside agent sessions (rely on GitHub Actions QA).
