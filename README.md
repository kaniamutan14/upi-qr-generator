# 📲 PayQR Studio — Offline-First Payment Suite & Merchant Placard Generator

A state-of-the-art, 100% client-side **Progressive Web App (PWA) and Merchant Studio** designed to generate branded UPI payment QR codes, manage multi-profile checkouts, itemize billing invoices, and track revenue analytics offline. Built with Astro, Vite, Workbox, and pure vanilla CSS/JS—no backends, no databases, and zero external tracking.

---

## 🌟 Key Features

- **🎨 Multi-Profile Merchant Studio & Custom Branding:** Create and switch between multiple business or checkout profiles. Customize each profile with curated theme color swatches (UPI Green, PhonePe Purple, GPay Blue, Luxury Gold, Elegant Slate, or custom hex) and upload central brand logos with automatic HTML5 Canvas compression and embedding.
- **📝 Always-Visible Itemized Billing, Serial Numbers & Smart Autocomplete:** Displays the itemized breakdown table directly on the form with sequential 1-based item serial numbers (`#1`, `#2`, ...) that renumber dynamically on edits, automatic grand total calculation, and amount locking (while keeping lump-sum and Any-Amount inputs editable whenever Row `#1` is blank). Features a responsive card grid layout for mobile screens and an intelligent autocomplete catalog memory bank that stores and recalls frequently billed items.
- **🚚 Toggleable Delivery Fee & Round Up:** Add a manual delivery fee and/or toggle **Round Up to Next ₹1** across both lump-sum and itemized bills, with live payable previews and itemized WhatsApp receipts.
- **👤 Internal Customer Name & Recall:** Optionally record a customer name strictly for your private Ledger, search filtering, Reopen & Duplicate, CSV export, and per-profile customer autocomplete—never exposed on the customer-facing QR, placard, or WhatsApp message.
- **📊 Today-Focused Invoice Ledger, Sequential Numbers & Quick Reissue:** Maintains a capped, quota-optimized local transaction ledger with **Today's Volume & Today's Bills** metrics, sequential biller **Invoice Numbers** (`INV-0001`), **Paid / Pending / Void** status tracking with **Non-Void vs. Paid Only** totals, composable **Today / This Week / This Month / Custom Date Range**, **Status**, **Custom ₹ Min/Max**, and **Store Scope** filters, targeted search (**All / Customer / Item / Invoice # / Note**), direct **View QR** (without duplicate logging), inline edit, **Reopen & Duplicate**, 5-second **Undo Delete**, and filtered CSV export.
- **🛡️ Enterprise Data Security & Portability:** Complete workspace backup import/export via JSON with runtime type normalization, DOM XSS escaping, and CSV accounting export protected against formula injection (DDE attacks).
- **⚡ 100% Offline-First Architecture:** Powered by `@vite-pwa/astro` and Workbox with local bundling of the QR styling engine. Installable directly onto Android and iOS home screens, loading instantaneously offline.
- **📤 Native WhatsApp & 2x Retina Placards:** Uses the **Web Share API** and Canvas API to export **2x HD resolution** composite PNG placards complete with payee details and scanning guides.
- **✨ Light & Dark Mode + Accessible Text Scaling:** Clean Emerald Slate Light theme (default) and Studio Dark theme (`#0a0a0f`), 4-step font scaling (`14px`–`20px`), URL hash modal routing, and safe-area mobile layout.

---

## 📱 Mobile PWA Preview

| Dark Mode + Delivery & Round Up | Generated QR & Placard | Customer Autocomplete |
| :---: | :---: | :---: |
| ![Dark Mode Breakdown](docs/screenshots/01-mobile-dark-breakdown.png) | ![Generated QR Placard](docs/screenshots/02-mobile-qr-placard.png) | ![Customer Autocomplete](docs/screenshots/07-mobile-customer-autocomplete.png) |

| Always-Visible Itemized Form | Light Mode XL + Itemized Bill | Numbered Itemized Breakdown | Ledger Light Mobile | Ledger Date Range (Dark) | Ledger XL Font (20px) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| ![Always-Visible Itemized Form](docs/screenshots/main-form-itemized-always-visible.png) | ![Light Mode XL Itemized](docs/screenshots/04-mobile-light-xl.png) | ![Item Serial Numbers](docs/screenshots/09-mobile-item-serial-numbers.png) | ![Ledger Mobile Light](docs/screenshots/ledger-mobile-light.png) | ![Ledger Date Range Dark](docs/screenshots/ledger-mobile-dark.png) | ![Ledger Mobile XL Font](docs/screenshots/ledger-mobile-xl-font.png) |

---

## 🛠️ Technology Stack

- **Application framework:** Astro (`^7.4.14`) and Vite, compiled to a static site
- **Styling & Layout:** Vanilla CSS3 (custom tokens, Flexbox/Grid, safe-area padding support)
- **Logic & Rendering:** Vanilla JavaScript (ES6+) and HTML5 Canvas API
- **QR Engine:** [`qr-code-styling`](https://github.com/kozakdenys/qr-code-styling), bundled with the app for offline QR generation
- **PWA Infrastructure:** `@vite-pwa/astro` (`^2.0.5`) generated manifest and Workbox service worker

---

## 🚀 Quick Start & Local Development

Node.js **22.23.4+** is required (pinned in `.node-version`).

1. **Clone the repository:**

   ```bash
   git clone https://github.com/kaniamutan14/upi-qr-generator && cd upi-qr-generator
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Run the development server:**

   ```bash
   npm run dev
   ```

4. **Create a production build:**

   ```bash
   npm run build
   npm run preview
   ```

5. **Open in your browser:**
   Navigate to `http://localhost:4321`. Production hosting should serve the generated `dist/` directory from the site root so PWA routes resolve correctly.

---

## 📜 Disclaimer & Privacy

PayQR is a local utility tool designed solely to format standard Indian UPI protocols (`upi://pay?pa=...`) into scannable QR code images and graphic placards. **PayQR is not a financial payment gateway or processor.** No funds, payment credentials, or personal identification metrics pass through any server or database.
