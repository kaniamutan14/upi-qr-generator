# PayQR Studio — Project Rules & Invariants

## Billing & Privacy Boundaries
- **Customer-facing fields:** `Note` (`#noteInput`), `Items`, `Delivery Fee`, and `Round Up` delta are customer-facing (encoded/displayed in `upi://pay`, QR placard DOM/canvas, WhatsApp receipt text, Ledger, and CSV).
- **Internal-only fields:** `Customer Name` (`#customerNameInput`) is strictly for the bill creator's memory (per-profile `customers` autocomplete, Ledger badge/search, CSV). NEVER include Customer Name in `upi://pay`, QR cards, downloaded PNG placards, or WhatsApp share messages.
- **Any-Amount & Paise Guards:** Keep Delivery Fee and Round Up inactive whenever base subtotal `<= 0` so blank "Any Amount" QRs never receive a numeric `am`. Compute Round Up in integer paise (`Math.round(preRoundTotal * 100)`) before `Math.ceil(paise / 100)`.

## Mobile-First UI & Scrolling
- Keep `document.documentElement.scrollWidth <= window.innerWidth` across Light/Dark themes, all font scales (`14px`–`20px`), and every modal on `390x844` mobile viewports.
- In full-height scrollable modals such as Ledger (`LedgerModal.astro`), keep only the title/close bar sticky (`.modal-ledger-sticky-top`) and let analytics, search, filters, and list items scroll together inside `.modal-ledger-card`.

## Build, PWA & Deployment Config
- `astro.config.mjs` uses `@vite-pwa/astro` v2+ named import `{ AstroPWAIntegration as AstroPWA }` and `generateSW:` (not default import or `workbox:`).
- Maintain `.node-version` (`22.23.4`+) and `package.json` `"engines.node"` matching Astro's minimum requirement so Cloudflare Pages builds succeed.
