# Implementation Plan v13 — Always-Visible Itemized Breakdown

## Goal Description
Remove the **"+ Add Itemized Breakdown (Qty × Price)"** toggle button (`#toggleItemizedBtn` / `.itemized-toggle-wrapper`) from **PayQR Studio** and make `#itemizedSection` **always visible** by default with an initial blank Row `#1` ready for input—matching the exact layout currently shown after tapping that button—while keeping lump-sum and blank "Any Amount" billing working seamlessly whenever no item name/price is entered.

---

## User Review Required

> [!NOTE]
> **Behavior When Rows Are Empty / Cleared / Duplicated:**
> - On initial page load, **1 blank Row `#1`** is rendered inside `#itemizedSection` (identical to tapping the old toggle button). As long as Row `#1` has no item name or price, `#amountInput` remains **unlocked and editable** for lump-sum or "Any Amount" QRs.
> - Clicking **`Clear Items`** (or duplicating a lump-sum bill from Ledger) resets to **1 fresh blank Row `#1`** and unlocks `#amountInput`.
> - Adding an item from **Smart Catalog (`➕ Add`)** replaces a single untouched blank Row `#1` so the added catalog item becomes `#1` instead of leaving an empty Row `#1` above `#2`.

---

## Proposed Changes

### 1. Always-Visible Markup in Main Form
#### [MODIFY] `src/components/QrForm.astro`
- Remove `.itemized-toggle-wrapper` (`#toggleItemizedBtn`, `#toggleItemizedIcon`, `#toggleItemizedText`).
- Remove the `hidden` class from `<div id="itemizedSection" class="itemized-section">`.

---

### 2. Clean Up Toggle CSS
#### [MODIFY] `src/styles/styles.css`
- Remove obsolete `.itemized-toggle-wrapper`, `.btn-toggle-itemized`, `.btn-toggle-itemized:hover, .btn-toggle-itemized.active`, `#toggleItemizedIcon`, and `#itemizedSection:not(.hidden)` animation rules while preserving all `.itemized-section`, `.itemized-header`, `.item-row`, and mobile grid styles.

---

### 3. Always-On Initialization, Catalog & Ledger Duplicate Handling
#### [MODIFY] `src/scripts/app.js`
1. **Remove Toggle DOM Refs & Listener:** Remove `toggleItemizedBtn`, `toggleItemizedIcon`, and the `toggleItemizedBtn` click listener.
2. **Simplify `getBillCalculation`, `updateItemizedTotals` & `generateQR`:** Remove `!itemizedSection.classList.contains('hidden')` guards since `#itemizedSection` is always visible; itemized mode activates automatically whenever `hasMeaningfulItems` is `true`.
3. **Smart Catalog `➕ Add` (`renderCatalogList`):** Remove the `isHidden` reveal block and replace a single untouched blank Row `#1` before adding the catalog item.
4. **Clear Items & Initial Render:** Update `clearItemsBtn` to reset `itemizedRows = []` and call `addItemRow()`, and initialize `if (itemizedRows.length === 0) addItemRow();` on startup so Row `#1` is visible immediately.
5. **Ledger `Duplicate` Action:** Populate `itemizedRows` for itemized bills, or reset to 1 blank Row `#1` (`itemizedRows = []; addItemRow();`) while keeping `#amountInput` unlocked for lump-sum duplicates.

---

## Verification Plan

### Automated Syntax & Build Checks
1. `node --check src/scripts/app.js`
2. `$env:ASTRO_TELEMETRY_DISABLED='1'; npm run build`

### Mobile Browser Verification (`390x844` via `browser` subagent)
1. **Initial Load:** Confirm `#toggleItemizedBtn` is removed, `#itemizedSection` is visible immediately on load with Row `#1`, `#amountInput` is editable, and `scrollWidth <= innerWidth` across Light/Dark/XL (`20px`) font.
2. **Lump-Sum & Any-Amount:** Verify `₹250` lump-sum and blank Any-Amount QRs work with blank Row `#1`.
3. **Itemized & Catalog:** Add an item from Smart Catalog (verifying it fills `#1`), verify `#amountInput` locks, and verify `Clear Items` resets to blank Row `#1` and unlocks `#amountInput`.
4. **Ledger Duplicate:** Duplicate both itemized and lump-sum bills from Ledger with `0` console errors.
