# Implementation Plan v10: Production Hardening, Security Fixes, Cloudflare Build Fix & Full Mobile PWA QA

## Goal Description
Bring **PayQR Studio** to production grade across security, dependencies, Cloudflare Pages CI/CD compatibility, codebase cleanliness, accessibility, and mobile PWA verification, and prepare a clean Pull Request against `main`:
1. **Resolve all 8 `npm audit` security vulnerabilities** (1 critical `cross-spawn`, 7 moderate across `astro`, `terser`, `glob`, and `minimatch`).
2. **Fix the Cloudflare Pages build failure from Dependabot PR #12** (`astro 7.3.3 -> 7.4.14` + `@vite-pwa/astro 1.2.0 -> 2.0.5`).
3. **Update all dependencies & remove unused packages/dead code** (`workbox-window`, dead DOM bindings in `app.js`, and optional workspace file cleanup pending user permission).
4. **Fix production bugs & accessibility/PWA notices** discovered during audit (hash deep-link rendering, deprecated PWA meta tag warning, form input labels/attributes, consistent 2-decimal currency formatting).
5. **Run exhaustive end-to-end mobile PWA QA (`390x844`)** clicking through every button, scrolling container, text-bounds check, horizontal-overflow check, and offline SW test, then push a branch and create a Pull Request.

---

## User Review Required

> [!WARNING]
> **Permission Required Before Deleting Any Files:**
> Per your workspace rules, I will **not** delete any files without your explicit confirmation. Please confirm when approving this plan whether you want me to delete:
> 1. `qa-screenshots/` (temporary screenshots captured during browser verification)
> 2. `archive_vanilla/` (legacy pre-Astro HTML/CSS/JS archive folder)
> *(Existing `implementation-plan-v*.md` files will be preserved untouched.)*

> [!IMPORTANT]
> **Root Cause of Cloudflare Pages Failure in PR #12:**
> Inspecting `@vite-pwa/astro@2.0.5` (`dist/index.mjs`) and `astro@7.4.14` (`package.json`) revealed two causes:
> 1. **Breaking Export Change in `@vite-pwa/astro@2.0.5`:** v2.0.5 removed the default export and now exports only the named integration `export { AstroPWAIntegration }`. Existing [astro.config.mjs](file:///D:/kaniamutan/Desktop/gemini/upi-qr-generator/astro.config.mjs#L2) uses `import AstroPWA from '@vite-pwa/astro'`, causing the build to fail immediately.
> 2. **Node.js Engine Bump in `astro@7.4.14`:** `engines.node` increased from `>=22.12.0` (`7.3.3`) to `>=22.23.4` (`7.4.14`), with no `.node-version` / `.nvmrc` pinned in the repo for Cloudflare Pages.

---

## Open Questions

> [!NOTE]
> Please confirm these 2 items before execution:
> 1. **Cleanup Scope:** Should I delete `qa-screenshots/` and `archive_vanilla/`?
> 2. **Pull Request Workflow:** `gh` CLI is not installed in this environment. After committing and pushing the new branch (`feat/production-v2-1`) to `origin`, should I push the branch and provide the 1-click GitHub PR URL if no CLI auth is available (while PR #12 can be closed once this PR merges)?

---

## Proposed Changes

### Dependencies, Security & Cloudflare Build Fix

#### [MODIFY] [package.json](file:///D:/kaniamutan/Desktop/gemini/upi-qr-generator/package.json)
- Upgrade `astro` from `^7.3.3` to `^7.4.14` (fixes `GHSA-mh32-jxcr-mh9f`, `GHSA-r3h5-4585-7x3w`).
- Upgrade `@vite-pwa/astro` from `^1.2.0` to `^2.0.5` (switches to `@vite-pwa/workbox-build@^8.0.15`, eliminating `workbox-build` / `glob` / `minimatch` advisories).
- Remove unused `workbox-window` (`^7.4.1`) from `devDependencies` (not imported anywhere in `src/`, and `@vite-pwa/astro@2.0.5` bundles `@vite-pwa/workbox-window`).
- Keep `qr-code-styling` at `^1.9.2` (already at latest `1.9.2`).
- Add `"engines": { "node": ">=22.23.4" }`.
- Regenerate `package-lock.json` via clean `npm install` + `npm audit fix` so `cross-spawn` (critical) and `terser` (moderate) resolve cleanly (`0 vulnerabilities`).

#### [NEW] [.node-version](file:///D:/kaniamutan/Desktop/gemini/upi-qr-generator/.node-version)
- Pin `22.23.4` at the repository root so Cloudflare Pages automatically provisions a Node.js version satisfying `astro@7.4.14` (`>=22.23.4`) and `@vite-pwa/astro@2.0.5` (`>=22.14.0`).

#### [MODIFY] [astro.config.mjs](file:///D:/kaniamutan/Desktop/gemini/upi-qr-generator/astro.config.mjs)
Update the `@vite-pwa/astro` v2 named import:
```js
import { defineConfig } from 'astro/config';
import { AstroPWAIntegration as AstroPWA } from '@vite-pwa/astro';
```
Verify `workbox` options remain compatible with `@vite-pwa/astro@2.0.5` (`generateSW` + `globPatterns` + `build.format: 'file'`).

---

### PWA Meta, Accessibility & Form Attributes

#### [MODIFY] [MainLayout.astro](file:///D:/kaniamutan/Desktop/gemini/upi-qr-generator/src/layouts/MainLayout.astro)
- Add `<meta name="mobile-web-app-capable" content="yes">` alongside `<meta name="apple-mobile-web-app-capable" content="yes">` to clear the Chrome deprecation warning.

#### [MODIFY] [LedgerModal.astro](file:///D:/kaniamutan/Desktop/gemini/upi-qr-generator/src/components/modals/LedgerModal.astro)
- Add `aria-label="Filter bills"` and `name="ledgerSearch"` on `#ledgerSearchInput`.

#### [MODIFY] [ProfileManagerModal.astro](file:///D:/kaniamutan/Desktop/gemini/upi-qr-generator/src/components/modals/ProfileManagerModal.astro)
- Add `aria-label` and `name` attributes on `#catNewName` and `#catNewPrice` (and verify all other inputs in `QrForm.astro`, `OnboardingModal.astro`, `ProfileManagerModal.astro`, `BackupModal.astro` have accessible labels/`id`s).

---

### Bug Fixes, Currency Polish & Dead Code Removal

#### [MODIFY] [app.js](file:///D:/kaniamutan/Desktop/gemini/upi-qr-generator/src/scripts/app.js)
1. **Remove Dead Code:** Remove unused `activeProfileBtn`, `activeProfileLabel`, `btnOpenProfileManager` DOM lookups and their unreachable click handlers (replaced by `#activeAccountCard`).
2. **Fix Deep-Link / Refresh Modal Rendering (`handleHashRouting`):**
   - When routing to `#/profiles` or `#/catalog`, invoke `renderProfilesList()`, `loadProfileIntoEditor(getActiveProfile())`, and `renderCatalogList(getActiveProfile())` before opening `#profileManagerModal`.
   - When routing to `#/ledger`, invoke `renderLedger()` before opening `#ledgerModal`.
3. **Accessible Dynamic Inputs:** Add `name` and `aria-label` attributes on dynamically rendered `.item-name-input`, `.item-qty-input`, `.item-price-input`, and `.cat-price-edit` inputs to eliminate Chrome DevTools form-field notices.
4. **Consistent Currency Formatting (`formatInr`):**
   - Add a shared `formatInr(value)` helper (`toLocaleString('en-IN', { minimumFractionDigits: hasDecimals ? 2 : 0, maximumFractionDigits: 2 })`) so fractional rupee totals display cleanly as `₹142.30` / `₹40.20` / `₹99.40` (while whole numbers display cleanly as `₹183`) across breakdown preview, itemized totals, QR card, composite PNG placard, and WhatsApp receipt.

#### [MODIFY] [styles.css](file:///D:/kaniamutan/Desktop/gemini/upi-qr-generator/src/styles/styles.css)
- Audit and verify all text wrapping, button tap targets, modal scroll containers, and overflow boundaries so zero text clips outside containers on `390x844` (including `XL` font size `20px`) in both Light and Dark themes.

---

### Comprehensive End-to-End QA & Pull Request

- Check every button, form input, modal tab, autocomplete menu, toast notification, JSON backup/restore, CSV export, QR canvas & 2x placard export, WhatsApp share payload, Light/Dark theme toggle, `A-`/`A+` font scaling, URL hash navigation (`#/profiles`, `#/catalog`, `#/ledger`, `#/backup`, `#/onboarding`), and offline PWA Service Worker behavior (`setOffline` / network offline check in Chrome DevTools).
- Create a clean feature branch, commit changes, push to `origin`, and prepare/open the Pull Request (superseding PR #12).

---

## Verification Plan

### Automated Checks
```powershell
npm audit
node --check src/scripts/app.js
npm run build
```
- Confirm `npm audit` reports **0 vulnerabilities**.
- Confirm `npm run build` succeeds cleanly with `astro@7.4.14` and `@vite-pwa/astro@2.0.5`, generating `dist/index.html`, `dist/manifest.webmanifest`, and `dist/sw.js`.

### End-to-End Mobile PWA Browser Verification (`390x844`)
Using Chrome DevTools MCP (`390x844`, touch enabled):
1. **Console & Network:** 0 console errors, 0 deprecation/accessibility form issues, all assets HTTP 200, active SW (`sw.js`).
2. **Offline PWA Test:** Verify app reloads and functions offline via Service Worker cache.
3. **Every Interactive Control & Screen:**
   - Onboarding & JSON restore flow
   - Account switcher, Profile create/edit/delete, theme swatches/hex, logo upload/remove
   - Smart Catalog add/edit/add-to-bill/delete
   - Main form: Amount, Note, Customer Name (+ autocomplete), Itemized rows (+ item autocomplete), Delivery Fee toggle/input, Round Up toggle, Generate QR & Placard, Download QR, Share WhatsApp, WhatsApp steps toggle
   - Theme toggle (Light/Dark) and Font scale (`Small` to `XL`)
   - Ledger modal: analytics, search (customer/note/amount/item), sort, quick filter pills (`All`, `Today`, `This Month`, `> ₹500`), full-height scrolling with sticky title, Reopen & Duplicate, single Delete, Clear History
   - Backup modal: JSON download, JSON restore, CSV export
   - Deep-link refresh test (`#/ledger`, `#/profiles`, `#/catalog`, `#/backup`)
4. **Layout & Overflow Audit:** Programmatic check across every view and modal ensuring `document.documentElement.scrollWidth <= window.innerWidth` and no text/element extends outside its container bounds.
