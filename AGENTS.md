# LoTusX Studio — Agent Guardrails

These permanent rules apply to every session working in `lotusxstudio/lotusxstudio.github.io`:

1. **Dual-Copy Sync (`public/` ↔ `docs/app/`):**
   - Mirror every Studio frontend UI/JS edit identically to BOTH `public/` (Android APK / local Node server) and `docs/app/` (GitHub Pages static web app).
   - Prefer editing `public/` and running `node scripts/sync-web-app.js` (which preserves `docs/app/web-api-shim.js`, `docs/app/engine/`, and `docs/app/vendor/pdf-lib.min.js`).

2. **Platform Parity & Explicit Differences (Android APK vs. Static Web):**
   - **Android APK / Local Node.js Server (`public/` + `server.js`):** Uses native **Tectonic** (XeTeX + TeX Live), native `.synctex.gz` SyncTeX, native Android splash/Share Sheet, and local LAN **Wi-Fi Share** (`/api/shares`). NEVER break or strip these native features.
   - **Static GitHub Pages Web (`docs/app/`):** Uses **SwiftLaTeX WebAssembly (`pdfTeX`)** with no Node.js LAN backend. NEVER ship dead backend-only buttons in static web mode; detect static web mode (`window.__lsWebDownload || sharesData.webMode`) and provide clear messaging + client-side fallbacks (e.g., `Export Project (.zip)` for sharing, PDF text-layer jump for SyncTeX).

3. **Modal & Viewport Rules:**
   - Every modal/drawer must use:
     - `display: flex; flex-direction: column; max-height: calc(100dvh - 16px); max-width: calc(100vw - 16px);`
     - `flex-shrink: 0` headers, tab bars, and footers
     - `flex: 1 1 auto; min-height: 0; overflow-y: auto;` scrollable body
   - Keep mobile modal headers to **2 rows max**: Title + `?`/`X` on Row 1; horizontally scrollable `nowrap` tabs on Row 2.

4. **Header, Navigation & Copy Rules:**
   - Keep `<header>` zoom-proof: never let `Compile`, the View Switcher, or `✦ AI` clip off-screen. Spill secondary controls progressively into `#mobileOverflowMenu` (`⋯`) via the `ResizeObserver` adaptive header in `public/pack11-portrait.js`.
   - Register every new modal or drawer with the mobile Back-button/`popstate` stack.
   - Never hardcode device-specific copy (e.g., `"tablet"`, `"Host (Tablet)"`). Use neutral copy such as `"this device"` or `"Lotus User 1"`.

5. **Verification Rule:**
   - Always run `node --check` on every edited `.js` file in `public/`, `docs/app/`, and root.
   - Do **NOT** launch local Playwright, Puppeteer, or headless browser screenshot scripts inside agent sessions (rely on GitHub Actions QA).
