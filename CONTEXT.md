# LaTeX Studio — Project Context
- Runs in Termux on Android (Node.js + Express 5 at http://localhost:3000).
- Uses Tectonic 0.17.0 with offline cache at ~/.cache/tectonic.
- Keep changes Termux-compatible and never edit user .tex files during compile.

## Automated QA & Agent Rules
- **Baseline:** `v1.1.3`.
- **UI Layout & Regression QA:** `.github/workflows/ui-qa.yml` runs `scripts/qa-layout-check.mjs` (Playwright Chromium across phone portrait/landscape, tablet landscape, and desktop) whenever `public/**`, `docs/app/**`, or `scripts/qa-layout-check.mjs` change (plus manual `workflow_dispatch`), uploading failure screenshots to `qa-artifacts/`.
- **Agent Guardrails:** Follow `AGENTS.md` and `.agents/rules/ui-guardrails.md` as the source of truth for mobile layout/modal viewport rules, dual-copy sync (`public/` ↔ `docs/app/`), and Android APK vs. Static Web parity.
