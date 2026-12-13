# Implementation Plan v12 — Ledger Bug Fixes & Feature Overhaul

## Goal Description
Fix all identified bugs in the Recent Invoices & Bill Ledger modal—including the mobile layout bug where the **Total Bills** metric card overflows off-screen—and upgrade the Ledger into a focused, resilient offline bill-tracking workspace for **PayQR Studio**. The top analytics bar displays **only Today's Volume and Today's Bills** (removing all-time cards), paired with **Today**, **This Week**, **This Month**, and **Custom Date Range** filters, a **Paid Only vs. All Non-Void** total/sort option, a **Search Field selector** (`All Fields`, `Customer Name`, `Item Name`, `Invoice #`, `Note / Amount`), and sequential biller **Invoice Numbers** (`INV-0001`), while preserving all privacy (`Customer Name` isolation), paise-rounding, and mobile-first (`390x844`) invariants.

---

## User Review Required

> [!NOTE]
> **Total Mode & Status Defaults (Configurable Live in Ledger):**
> - **Existing (legacy) ledger entries** without a `status` field normalize to `'paid'`.
> - **Newly generated QR invoices** default to `'pending'` (1-tap toggle to `'paid'` or `'void'`).
> - **Live Total Mode selector (`#ledgerTotalModeSelect`):** Defaults to **`All Non-Void`** (`pending` + `paid`, excluding `void`) and switches anytime to **`Paid Only`** (persisted in `localStorage`), updating `Today's Volume`, `Today's Bills`, and the filtered total immediately.

---

## Root Cause Analysis: "Total Bills Goes Out of Screen"

In `src/styles/styles.css`, `.revenue-analytics-bar` defined `grid-template-columns: repeat(3, 1fr);` without `minmax(0, 1fr)`, `.metric-card` lacked `min-width: 0; overflow: hidden;`, and `.metric-label` used `white-space: nowrap;`. On `390px` viewports (and Large/XL font scales), unwrapped labels expanded the first two columns past their share, pushing the third card (**Total Bills**) off the right edge.

Switching to a **2-column** Today-only bar (`Today's Volume` + `Today's Bills`) using `repeat(2, minmax(0, 1fr))`, `min-width: 0`, and wrapping-safe typography eliminates the overflow across all themes and font scales (`14px`–`20px`).

---

## Proposed Changes

### 1. Ledger Modal Markup & Controls
#### [MODIFY] `src/components/modals/LedgerModal.astro`
- Add `aria-labelledby="ledgerModalTitle"` on `#ledgerModal` and `id="ledgerModalTitle"` on the `<h2>`.
- Replace the 3-card all-time analytics bar with a **2-card Today analytics bar**:
  - `Today's Volume` (`#dailyRevenueText`)
  - `Today's Bills` (`#dailyBillsCount`)
- Inside `.ledger-controls-area`:
  - **Search row (`.ledger-search-row`):** `#ledgerSearchField` (`All Fields`, `Customer Name`, `Item Name`, `Invoice #`, `Note / Amount`) + `.ledger-search-wrap` (`#ledgerSearchInput` with dynamic placeholder + `#btnClearLedgerSearch`).
  - **Sort & Total Mode row (`.ledger-sort-row`):** `#ledgerSortSelect` (`newest`, `oldest`, `amount-desc`, `amount-asc`, `paid-first`, `pending-first`) + `#ledgerTotalModeSelect` (`non-void`: `Totals: All Non-Void`, `paid`: `Totals: Paid Only`).
  - **Quick Filters (`.ledger-quick-filters`):** Period pills (`All`, `Today`, `This Week`, `This Month`, `Date Range`) + Value/status/scope pills (`> ₹500`, `Pending`, `Paid`, `#btnLedgerScopeToggle`).
  - Collapsible `#ledgerDateRangeBar` with `From` (`#ledgerDateFrom`) and `To` (`#ledgerDateTo`) `<input type="date">` fields.
  - Dedicated `.ledger-toolbar-footer` with `#ledgerFilteredSummary`, `#ledgerQuotaNotice`, `#btnLedgerExportCsv`, and `#btnClearAllLedger`.
- Add `#btnResetLedgerFilters` and `#ledgerEmptyText` inside `#ledgerEmptyState`.

---

### 2. Responsive Layout & Overflow Fixes
#### [MODIFY] `src/styles/styles.css`
- **Fix Analytics Bar & Off-Screen Overflow:**
  - `.revenue-analytics-bar`: `grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%; max-width: 100%; box-sizing: border-box;`
  - `.metric-card`: `min-width: 0; overflow: hidden;`
  - `.metric-label`: `white-space: normal; line-height: 1.2; overflow-wrap: anywhere;`
  - `.metric-value`: `font-size: clamp(1rem, 4vw, 1.3rem); font-variant-numeric: tabular-nums; overflow-wrap: anywhere;`
- **Preserve Sticky Title Bar Invariant:** Keep only `.modal-ledger-sticky-top` sticky inside `.modal-ledger-card`, with `overflow-y: auto; overflow-x: hidden; max-width: 100%;` and `min-width: 0` on inner flex/grid containers.
- **New Component Styles:** `.ledger-search-row`, `.ledger-field-select`, `.ledger-search-wrap`, `.btn-clear-search`, `.ledger-sort-row` (`repeat(2, minmax(0, 1fr))`), `.ledger-date-range-bar` (`repeat(2, minmax(0, 1fr))`), `.ledger-toolbar-footer`, `.ledger-filtered-summary`, `.ledger-quota-notice`, `.btn-ledger-export`, `.lh-inv-num`, status badges/toggles, `.ledger-item--void`, `.ledger-edit-panel`, mobile `.ledger-actions`, and `.toast-action-btn` for Undo.

---

### 3. Ledger Logic, Bug Fixes & Features
#### [MODIFY] `src/scripts/app.js`
1. **Schema, Sequential Invoice Numbers & Normalization:** Collision-safe internal IDs (`'inv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)`), sequential biller `invoiceNumber` (`INV-0001`, `INV-0002`, ...) backed by `platformState.nextInvoiceSeq` (with chronological backfill for legacy entries, searchable in Ledger, displayed as `.lh-inv-num` in `.ledger-header-line`), and backward-compatible `status` (`'paid'` for legacy entries, `'pending'` for new entries).
2. **Local Date Helpers & Period Filtering:** Replace `toISOString()` UTC filtering with `getLocalDateKey(ts)`, `getLocalWeekStartKey(date)`, and `getLocalMonthKey(ts)`. Support `Today`, `This Week`, `This Month`, and `Date Range` (`#ledgerDateFrom`..`#ledgerDateTo`).
3. **Total Mode (`All Non-Void` vs. `Paid Only`), Status Sorting & Targeted Search:** Persist `ledgerTotalMode` in `localStorage`; apply `isBillIncludedInTotal(log)` to `Today's Volume`, `Today's Bills`, and `#ledgerFilteredSummary`; add `paid-first` / `pending-first` sorting; filter by `#ledgerSearchField` (`all`, `customer`, `item`, `invoice`, `note`); fix `> ₹500` (`> 500`); add `Pending`/`Paid` and `All Stores`/`This Store` filters; show `#ledgerQuotaNotice` at `>= 300`; distinguish empty ledger vs. empty filter results; reset filters on `#btnOpenLedger`.
4. **Shared QR Placard Renderer (`renderQRPlacard`) & Direct `📲 View QR`:** Display/reshare a past invoice's QR & WhatsApp receipt without logging a duplicate bill and without exposing `customerName`.
5. **Safe Reopen & Duplicate, Inline Edit, Status Toggle & Undo Delete:** Persist switched profile on duplicate, hide stale `#qrSection`, inline edit `customerName`/`note`/`status`, 1-tap `Paid`/`Pending` toggle, clickable customer badge filter, and 5-second Undo toast on single-row delete.
6. **Shared CSV Export (`exportLedgerToCsv`):** Reusable helper for both in-ledger filtered/all export and Backup modal full export, including `Invoice No.` (`INV-0001`), splitting ISO `Date` and `Time`, adding `Status`, and formatting amounts to 2 decimals.
7. **Performance & Accessibility:** Event delegation on `#ledgerList`, 150ms debounced search, `#btnClearLedgerSearch`, `aria-labelledby`, and `Escape` modal close.

---

## Verification Plan

### Automated Syntax & Build Checks
1. `node --check src/scripts/app.js`
2. `npm run build`

### Mobile & Desktop Browser Verification (`mobile-pwa-verification` runbook)
Serve `dist/` on `127.0.0.1:4321` and inspect with Chrome DevTools MCP (`390x844`, `deviceScaleFactor: 2`, touch enabled):
1. **Today Analytics Bar Overflow & Font Scale Check:** Verify `document.documentElement.scrollWidth <= window.innerWidth` and confirm both `Today's Volume` and `Today's Bills` cards fit inside `.revenue-analytics-bar` across Light/Dark themes and `14px`–`20px` font scales (with no All-Time cards shown).
2. **Period, Range, Total Mode & Targeted Search:** Verify local-date `Today`, `This Week`, `This Month`, `Date Range` (`From` / `To`), strict `> 500` threshold, switching `#ledgerTotalModeSelect` (`All Non-Void` vs. `Paid Only`), `Paid First` / `Pending First` sorting, and `#ledgerSearchField` (`Customer Name`, `Item Name`, `Invoice #`).
3. **Invoice Number, Any-Amount, Status, View QR, Edit, Duplicate & Undo Delete:** Verify sequential `INV-0001` badges, `"Any Amount"` display, `📲 View QR` without duplicate logging or `customerName` leakage, inline editing, customer badge click-to-filter, and Undo delete toast.
4. **CSV Export & Offline PWA:** Verify in-ledger filtered/all CSV export and offline service worker reload with 0 console errors.
