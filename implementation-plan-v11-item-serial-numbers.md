# Implementation Plan v11 — Item Serial Numbers

## Goal Description
Add dynamic, sequential **1-based serial numbers** (`1, 2, 3...`) to itemized bill entries in **PayQR Studio** so merchants and customers can immediately count items and reference specific line items across the form, WhatsApp receipt, Invoice Ledger, and CSV export. Serial numbers renumber automatically whenever rows are added, deleted, cleared, added from Smart Catalog, or reopened from the Ledger.

---

## Scope & Design Decisions

- **Behavior (Confirmed):** Dynamic 1-based sequential numbering (`1, 2, 3...`), recalculated on every `renderItemRows()` update (adding rows, deleting a row, clearing, Smart Catalog quick-add, or Ledger Reopen & Duplicate).
- **Primary Surfaces Included:**
  1. **Main Form Itemized Rows** (`src/components/QrForm.astro`, `src/scripts/app.js`, `src/styles/styles.css`):
     - **Desktop (`> 640px`):** Dedicated `#` header column (`.ih-sn`) and compact serial badge (`.item-sn-badge`) inline at the left of each item row.
     - **Mobile (`<= 640px`):** `.item-name-group` (`grid-column: 1 / -1`) pairs a crisp `#1`, `#2`, `#3` pill badge beside `.item-name-input` (`flex: 1; min-width: 0;`) so rows stay compact and never cause horizontal overflow even at XL (`20px`) text scale.
  2. **WhatsApp Receipt (`shareWhatsApp`):** Formats itemized lines as `1. 2x Coffee (@ ₹49.70) = ₹99.40`, `2. ...` instead of `• ...`.
  3. **Invoice Ledger & CSV Export (`renderLedger`, `btnExportCsv`):** Uses a shared `formatItemsSummary(items)` helper producing `1. 2x Coffee (@₹49.7); 2. ...` in both Ledger cards and CSV exports.
- **UI Note — Smart Catalog Modal:** Left unnumbered in this plan so inventory browsing focuses on alphabetical/learned catalog order; can be added trivially in `renderCatalogList` if desired before execution.

---

## Proposed Changes

### 1. Itemized Header Markup
#### [MODIFY] [QrForm.astro](src/components/QrForm.astro)
Add `<span class="ih-sn">#</span>` as the first column inside `.itemized-header`.

```diff
     <div class="itemized-header">
+      <span class="ih-sn">#</span>
       <span class="ih-name">Item Name</span>
       <span class="ih-qty">Qty</span>
       <span class="ih-price">Price (₹)</span>
       <span class="ih-total">Total</span>
       <span class="ih-act"></span>
     </div>
```

---

### 2. Responsive Desktop & Mobile Serial Badge Styling
#### [MODIFY] [styles.css](src/styles/styles.css)
- Add `.ih-sn`, `.item-name-group` (`display: contents` on desktop so `.item-sn-badge` and `.item-name-input` participate directly in the horizontal `.item-row` flex layout), and `.item-sn-badge` (`tabular-nums`).
- Slightly relax `.ih-name` / `.item-name-input` `min-width` (`110px` -> `95px`) to accommodate the `28px` `#` column comfortably on tablet/desktop widths.
- Under `@media (max-width: 640px)`, make `.item-name-group` span `grid-column: 1 / -1` as a horizontal flex row (`gap: 8px; min-width: 0;`) with `.item-sn-badge::before { content: '#'; opacity: 0.7; }` and `.item-name-input { flex: 1; min-width: 0; }`.

```css
/* Desktop additions near .itemized-header / .item-row */
.ih-sn { width: 28px; flex-shrink: 0; text-align: center; }
.ih-name { flex: 3; min-width: 95px; }

.item-row .item-name-group {
  display: contents;
}

.item-row .item-sn-badge {
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  flex-shrink: 0;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  font-size: 0.78rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}
```

```css
/* Inside @media (max-width: 640px) */
  .item-row .item-name-group {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-width: 0;
    margin-bottom: 4px;
  }

  .item-row .item-sn-badge {
    height: 44px;
    min-width: 36px;
    padding: 0 8px;
    border-radius: 10px;
    font-size: 0.82rem;
    color: var(--accent);
    border-color: var(--border);
  }

  .item-row .item-sn-badge::before {
    content: '#';
    opacity: 0.75;
    margin-right: 1px;
  }

  .item-row .item-name-input {
    flex: 1;
    min-width: 0 !important;
    width: auto !important;
    min-height: 44px;
    font-size: 0.94rem !important;
    margin-bottom: 0;
  }
```

---

### 3. Dynamic Row Numbering, Receipt & Ledger Formatting
#### [MODIFY] [app.js](src/scripts/app.js)
1. **Shared helper `formatItemsSummary(items)`:** Formats `items.map((i, idx) => `${idx + 1}. ${i.qty}x ${i.name} (@₹${i.price})`).join('; ')` for both `renderLedger` and CSV export (`btnExportCsv`).
2. **`renderItemRows`:** Pass `(row, idx)` (`const serialNo = idx + 1;`) and wrap `.item-sn-badge` + `.item-name-input` in `.item-name-group`, updating `aria-label="Item ${serialNo} name"`.
3. **`shareWhatsApp`:** Update `itemLines` mapping to `${idx + 1}. ${i.qty}x ${i.name} (@ ₹${formatInr(i.price)}) = ₹${formatInr(roundToTwo(i.qty * i.price))}`.

```diff
-    itemizedRows.forEach(row => {
+    itemizedRows.forEach((row, idx) => {
+      const serialNo = idx + 1;
       const rowDiv = document.createElement('div');
       rowDiv.className = 'item-row';
       rowDiv.id = `item_row_${row.id}`;
       rowDiv.innerHTML = `
-        <input type="text" class="item-name-input" name="item_name_${row.id}" aria-label="Item name" placeholder="Item Name (e.g. Latte)" value="${escapeHTML(row.name)}" enterkeyhint="next" autocomplete="off">
+        <div class="item-name-group">
+          <span class="item-sn-badge" title="Item #${serialNo}" aria-label="Item serial number ${serialNo}">${serialNo}</span>
+          <input type="text" class="item-name-input" name="item_name_${row.id}" aria-label="Item ${serialNo} name" placeholder="Item Name (e.g. Latte)" value="${escapeHTML(row.name)}" enterkeyhint="next" autocomplete="off">
+        </div>
```

---

## Verification Plan

### Automated Tests & Build
1. Run JS syntax check: `node --check src/scripts/app.js`.
2. Run production static build: `npm run build` and verify `dist/index.html` builds cleanly with zero Vite/Workbox warnings.

### Live Browser / Mobile PWA Verification (`390x844` + Desktop)
1. **Main Form Row Renumbering:** Add 3 items, verify `#1`, `#2`, `#3` badges appear next to the item inputs (and desktop `#` column aligns cleanly); delete item `#2` and verify remaining rows renumber dynamically to `#1`, `#2`.
2. **Autocomplete & Responsive Overflow Check:** Trigger item autocomplete on row `#2` and check `document.documentElement.scrollWidth <= window.innerWidth` across Light/Dark themes and Normal (`16px`) / XL (`20px`) text sizes.
3. **WhatsApp, Ledger, Reopen & CSV:** Generate an itemized QR, verify captured WhatsApp text lists `1. ...`, `2. ...`, verify Recent Invoices Ledger displays `1. ...; 2. ...`, verify **Reopen & Duplicate** restores rows `#1, #2`, and verify exported CSV contains numbered item summaries.
