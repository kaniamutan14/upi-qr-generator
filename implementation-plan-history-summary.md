# Implementation Plan History Summary (v1 – v9)

This document summarizes all previous implementation plans (`v1` through `v9`) for **PayQR Studio**, consolidated alongside the latest active plan ([implementation-plan-v10-production-hardening.md](implementation-plan-v10-production-hardening.md)).

---

## v1 — Initial UPI QR Code Generator PWA
- **Goal:** Single-page, offline-first vanilla HTML/CSS/JS PWA (`index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `icons/`).
- **Key Decisions:** Dark theme with UPI Green (`#00B86B`) accent, thumb-friendly inputs/buttons, `qr-code-styling`, `localStorage` profile persistence (`payqr_profile`), WhatsApp sharing, and downloadable QR cards.

## v2 — PayQR Platform Transformation
- **Goal:** Upgrade into a multi-profile offline merchant payment suite (`payqr_platform_state` with automatic migration from legacy `payqr_profile`).
- **Key Features:**
  - First-time **Onboarding Wizard** modal.
  - **Multi-Profile Branding:** Custom swatches (UPI Green, PhonePe Purple, GPay Blue, Luxury Gold, Elegant Slate, custom hex) and 180×180 Canvas-compressed Base64 brand logos.
  - **Expandable Itemized Billing & Smart Catalog:** Qty × Price rows, locked auto-calculated total, item autocomplete popup, automatic price learning, and catalog management tab.
  - **Recent Invoices Ledger & Data Portability:** Daily/all-time volume metrics, Reopen & Duplicate, full JSON workspace backup/restore, and CSV accounting export.

## v3 & v4 — Astro Framework Migration & Execution
- **Goal:** Migrate the monolithic vanilla app into a modular static **Astro** + **Vite** project using `@vite-pwa/astro` for automated Workbox service worker precaching.
- **Architecture:** Decomposed UI into `MainLayout.astro`, `Header.astro`, `AccountBanner.astro`, `QrForm.astro`, `QrDisplay.astro`, `Footer.astro`, and modals (`OnboardingModal.astro`, `ProfileManagerModal.astro`, `LedgerModal.astro`, `BackupModal.astro`) with unified client logic in `src/scripts/app.js` and `src/styles/styles.css`.

## v5 & v6 — UI/UX Optimization, Emerald Slate Light Theme & Typography Scaling
- **Goal:** Modernize UI ergonomics for mobile touchscreens and readability.
- **Key Changes:**
  - Introduced **Emerald Slate Light Theme** (`:root`) as default alongside `[data-theme="dark"]` toggle and 4-preset root font scaling (`14px`–`20px`) inside `AccountBanner.astro`.
  - De-duplicated header navigation and decoupled Smart Catalog vs. Account Profile tabs.
  - Replaced `type="number"` with `inputmode="numeric"` / `inputmode="decimal"`, added focus auto-select (`select()`), non-intrusive empty typing until `blur`, `enterkeyhint="next"`, and mobile inline Qty/Price badges.
  - Added sorting (`newest`, `oldest`, `amount-desc`, `amount-asc`) and quick filter pills (`All`, `Today`, `This Month`, `> ₹500`) to Ledger.

## v7 — Mobile Optimization, WhatsApp Toggle & Client-Side URL Routing
- **Goal:** Improve mobile navigation, WhatsApp share customization, and prevent horizontal overflow at magnified text sizes.
- **Key Changes:**
  - **Hash Routing:** Synced modals with `#/profiles`, `#/catalog`, `#/ledger`, `#/backup`, and `#/onboarding` so mobile Back/Forward navigation and bookmarks work natively.
  - **WhatsApp Toggle:** Added persistent `#toggleWaInstructions` switch (`upi_wa_include_instructions`) and upgraded Direct Share / Gallery Scan guide text.
  - **Mobile Overflow Shield:** Wrapped long labels/titles, stacked logo upload & profile actions vertically on `<= 640px`, and enforced `overflow-x: clip` boundaries.

## v8 — Delivery Fee & Round Up Feature
- **Goal:** Add toggleable **Delivery Fee** (manual ₹ input) and **Round Up** (ceiling to next whole ₹1) across both lump-sum and itemized bills.
- **Key Changes:**
  - Added `#billAdjustmentsCard` (`#toggleDeliveryFee`, `#deliveryFeeInput`, `#toggleRoundUp`, `#roundUpDeltaBadge`, `#billBreakdownPreview`) in `QrForm.astro`.
  - Added paise-normalized ceiling calculation (`getBillCalculation`) with blank "Any Amount" guard (`baseSubtotal <= 0`).
  - Propagated final payable totals to UPI `am`, QR card/placard, WhatsApp itemized & lump-sum summaries, Ledger tags/Reopen, and CSV columns.

## v9 — Optional Customer Name (Internal Reference & Autocomplete)
- **Goal:** Add an optional `#customerNameInput` strictly for the bill creator's ledger tracking and recall.
- **Key Changes:**
  - Kept Customer Name **strictly internal** (excluded from `upi://pay` `tn`, QR card, PNG placard, and WhatsApp share text).
  - Added per-profile customer memory (`profile.customers`) with `#customerAutocompleteMenu`, Ledger card badge (`👤 <name>`), Ledger search filtering, Reopen & Duplicate restoration, and CSV `Customer Name` export.
