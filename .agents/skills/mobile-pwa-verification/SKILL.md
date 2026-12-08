---
name: mobile-pwa-verification
description: >-
  Builds PayQR Studio, serves the static dist/ bundle reliably on Windows without astro preview self-daemon exit,
  and runs mobile PWA (390x844) verification via Chrome DevTools MCP including offline service worker checks.
---

# Mobile PWA Verification Runbook

Use this skill when testing PayQR Studio in a real browser or before creating a release PR.

## Steps

1. **Syntax & Production Build**
   - Verify JS syntax: `node --check src/scripts/app.js`
   - Run static build: `npm run build`
   - Confirm `dist/index.html`, `dist/manifest.webmanifest`, and `dist/sw.js` are emitted with 0 Vite/Workbox deprecation warnings.

2. **Serve `dist/` Reliably on Windows**
   - Do **not** rely on `astro preview` as a managed background task on Windows (it self-daemonizes and exits the parent process, tearing down its child listener).
   - Start a lightweight foreground Node static server bound to `127.0.0.1:4321` serving `dist/` (with `.webmanifest`, `.js`, `.css`, `.png`, `.svg`, `.ico` MIME types) as an `IsDaemon: true` background task.
   - Kill the daemon task cleanly via `manage_task` once browser checks finish.

3. **Mobile PWA Checks (`390x844`, Chrome DevTools MCP)**
   - Emulate `390x844` mobile viewport (`deviceScaleFactor: 2`, touch enabled).
   - Note for automated `fill()`: focus the field before typing if `select()` runs on focus (`10ms` timeout) so the first character is not overwritten.
   - Verify **PWA & Offline**: `manifest.webmanifest` returns `200`, `sw.js` reaches `activated` state, and offline emulation (`networkConditions: "Offline"`) reloads and generates QRs with `0` console errors.
   - Verify **Layout & Scrolling**: assert `document.documentElement.scrollWidth <= window.innerWidth` across Light/Dark themes, Normal (`16px`) and XL (`20px`) font sizes, all modals, and Ledger vertical scrolling.
   - Verify **Core Flows**: Onboarding, Lump-sum + Itemized + Delivery Fee + Round Up math, Creator-only Customer Name isolation (absent from UPI URI, QR placard, WhatsApp share), Ledger filters/reopen, Profile switching, and JSON/CSV export.

4. **Screenshots**
   - Save screenshots to `docs/screenshots/` (or copy to the artifact directory for walkthroughs) and update `README.md` previews instead of discarding useful captures.
