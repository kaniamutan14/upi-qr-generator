import QRCodeStyling from 'qr-code-styling';
import { registerSW } from 'virtual:pwa-register';
import {
  UPI_GALLERY_LIMIT,
  roundToTwo,
  formatInr,
  parseInvoiceSeq,
  normalizePaymentMode,
  normalizeSplitCap,
  resolvePaymentMode,
  computeSplitPlan
} from './billingUtils.js';

if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  registerSW({ immediate: true });
}

// ============================================
// PayQR Studio — Offline-First Payment Platform
// Main Application Logic
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // ---- DOM References: Main Form & QR Display ----
  const nameInput = document.getElementById('nameInput');
  const upiInput = document.getElementById('upiInput');
  const amountInput = document.getElementById('amountInput');
  const noteInput = document.getElementById('noteInput');
  const customerNameInput = document.getElementById('customerNameInput');
  const customerAutocompleteMenu = document.getElementById('customerAutocompleteMenu');
  const customerAutocompleteList = document.getElementById('customerAutocompleteList');
  const generateBtn = document.getElementById('generateBtn');
  const generateBtnText = document.getElementById('generateBtnText');
  const qrForm = document.getElementById('qrForm');
  const qrSection = document.getElementById('qrSection');
  const qrSingleView = document.getElementById('qrSingleView');
  const qrHighAmountBanner = document.getElementById('qrHighAmountBanner');
  const qrContainer = document.getElementById('qrContainer');
  const qrInner = document.getElementById('qrInner');
  const qrNameLabel = document.getElementById('qrNameLabel');
  const qrUpiLabel = document.getElementById('qrUpiLabel');
  const qrCardAmount = document.getElementById('qrCardAmount');
  const qrCardNote = document.getElementById('qrCardNote');
  const qrAmountText = document.getElementById('qrAmountText');
  const qrPayeeText = document.getElementById('qrPayeeText');
  const whatsappBtn = document.getElementById('whatsappBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const downloadBtnText = document.getElementById('downloadBtnText');
  const saveProfileCheck = document.getElementById('saveProfileCheck');

  // ---- DOM References: UPI ID Only & Split Plan Views ----
  const upiOnlyView = document.getElementById('upiOnlyView');
  const upiOnlyAutoBadge = document.getElementById('upiOnlyAutoBadge');
  const upiOnlyName = document.getElementById('upiOnlyName');
  const upiOnlyAmount = document.getElementById('upiOnlyAmount');
  const upiOnlyNote = document.getElementById('upiOnlyNote');
  const upiOnlyIdValue = document.getElementById('upiOnlyIdValue');
  const copyUpiIdBtn = document.getElementById('copyUpiIdBtn');
  const upiOnlyMessagePreview = document.getElementById('upiOnlyMessagePreview');
  const upiOnlyWhatsappBtn = document.getElementById('upiOnlyWhatsappBtn');
  const copyUpiAmountBtn = document.getElementById('copyUpiAmountBtn');
  const copyUpiMessageBtn = document.getElementById('copyUpiMessageBtn');

  const splitPlanView = document.getElementById('splitPlanView');
  const splitSummaryCapBadge = document.getElementById('splitSummaryCapBadge');
  const splitSummaryMeta = document.getElementById('splitSummaryMeta');
  const copySplitSummaryBtn = document.getElementById('copySplitSummaryBtn');
  const splitPartsContainer = document.getElementById('splitPartsContainer');

  // ---- DOM References: Top Navigation & Switcher ----
  const btnOpenLedger = document.getElementById('btnOpenLedger');
  const btnOpenBackup = document.getElementById('btnOpenBackup');

  // ---- DOM References: Itemized Billing & Autocomplete ----
  const itemizedSection = document.getElementById('itemizedSection');
  const itemRowsContainer = document.getElementById('itemRowsContainer');
  const addItemRowBtn = document.getElementById('addItemRowBtn');
  const clearItemsBtn = document.getElementById('clearItemsBtn');
  const computedTotalText = document.getElementById('computedTotalText');
  const amountLockHint = document.getElementById('amountLockHint');
  const autocompleteMenu = document.getElementById('autocompleteMenu');
  const autocompleteList = document.getElementById('autocompleteList');

  // ---- DOM References: Bill Adjustments & QR Mode Controls ----
  const toggleDeliveryFee = document.getElementById('toggleDeliveryFee');
  const deliveryFeeInputWrapper = document.getElementById('deliveryFeeInputWrapper');
  const deliveryFeeInput = document.getElementById('deliveryFeeInput');
  const toggleRoundUp = document.getElementById('toggleRoundUp');
  const roundUpDeltaBadge = document.getElementById('roundUpDeltaBadge');
  const billBreakdownPreview = document.getElementById('billBreakdownPreview');
  const breakdownSubtotalText = document.getElementById('breakdownSubtotalText');
  const breakdownDeliveryRow = document.getElementById('breakdownDeliveryRow');
  const breakdownDeliveryText = document.getElementById('breakdownDeliveryText');
  const breakdownRoundUpRow = document.getElementById('breakdownRoundUpRow');
  const breakdownRoundUpText = document.getElementById('breakdownRoundUpText');
  const breakdownTotalText = document.getElementById('breakdownTotalText');
  const toggleQrEnabled = document.getElementById('toggleQrEnabled');
  const qrModeHintBadge = document.getElementById('qrModeHintBadge');
  const highAmountNotice = document.getElementById('highAmountNotice');
  const splitCapRow = document.getElementById('splitCapRow');
  const highAmountSplitHint = document.getElementById('highAmountSplitHint');

  // ---- DOM References: Modals & Dialogs ----
  const onboardingModal = document.getElementById('onboardingModal');
  const onboardingForm = document.getElementById('onboardingForm');
  const onboardLabel = document.getElementById('onboardLabel');
  const onboardName = document.getElementById('onboardName');
  const onboardUpi = document.getElementById('onboardUpi');
  const onboardSwatches = document.getElementById('onboardSwatches');
  const onboardLogoInput = document.getElementById('onboardLogoInput');

  const profileManagerModal = document.getElementById('profileManagerModal');
  const profilesList = document.getElementById('profilesList');
  const btnCreateNewProfile = document.getElementById('btnCreateNewProfile');
  const profileEditForm = document.getElementById('profileEditForm');
  const profId = document.getElementById('profId');
  const profLabel = document.getElementById('profLabel');
  const profName = document.getElementById('profName');
  const profUpi = document.getElementById('profUpi');
  const profEditSwatches = document.getElementById('profEditSwatches');
  const profThemeHex = document.getElementById('profThemeHex');
  const profLogoInput = document.getElementById('profLogoInput');
  const profLogoPreview = document.getElementById('profLogoPreview');
  const profLogoPlaceholder = document.getElementById('profLogoPlaceholder');
  const btnRemoveLogo = document.getElementById('btnRemoveLogo');
  const btnDeleteProf = document.getElementById('btnDeleteProf');
  const catalogProfileBadge = document.getElementById('catalogProfileBadge');
  const addItemForm = document.getElementById('addItemForm');
  const catNewName = document.getElementById('catNewName');
  const catNewPrice = document.getElementById('catNewPrice');
  const catalogList = document.getElementById('catalogList');

  const ledgerModal = document.getElementById('ledgerModal');
  const dailyRevenueLabel = document.getElementById('dailyRevenueLabel');
  const dailyRevenueText = document.getElementById('dailyRevenueText');
  const dailyBillsLabel = document.getElementById('dailyBillsLabel');
  const dailyBillsCount = document.getElementById('dailyBillsCount');
  const ledgerSearchField = document.getElementById('ledgerSearchField');
  const ledgerSearchInput = document.getElementById('ledgerSearchInput');
  const btnClearLedgerSearch = document.getElementById('btnClearLedgerSearch');
  const ledgerSortSelect = document.getElementById('ledgerSortSelect');
  const ledgerTotalModeSelect = document.getElementById('ledgerTotalModeSelect');
  const btnLedgerScopeToggle = document.getElementById('btnLedgerScopeToggle');
  const ledgerDateRangeBar = document.getElementById('ledgerDateRangeBar');
  const ledgerDateFrom = document.getElementById('ledgerDateFrom');
  const ledgerDateTo = document.getElementById('ledgerDateTo');
  const btnLedgerAmountFilter = document.getElementById('btnLedgerAmountFilter');
  const ledgerAmountRangeBar = document.getElementById('ledgerAmountRangeBar');
  const ledgerMinAmount = document.getElementById('ledgerMinAmount');
  const ledgerMaxAmount = document.getElementById('ledgerMaxAmount');
  const ledgerFilteredSummary = document.getElementById('ledgerFilteredSummary');
  const ledgerQuotaNotice = document.getElementById('ledgerQuotaNotice');
  const btnLedgerExportCsv = document.getElementById('btnLedgerExportCsv');
  const btnClearAllLedger = document.getElementById('btnClearAllLedger');
  const ledgerList = document.getElementById('ledgerList');
  const ledgerEmptyState = document.getElementById('ledgerEmptyState');
  const ledgerEmptyText = document.getElementById('ledgerEmptyText');
  const btnResetLedgerFilters = document.getElementById('btnResetLedgerFilters');

  const backupModal = document.getElementById('backupModal');
  const btnDownloadJson = document.getElementById('btnDownloadJson');
  const btnUploadJson = document.getElementById('btnUploadJson');
  const btnExportCsv = document.getElementById('btnExportCsv');

  // ---- Constants ----
  const STATE_KEY = 'payqr_platform_state';
  const LEGACY_KEY = 'payqr_profile';
  const QR_ENABLED_KEY = 'payqr_qr_enabled';
  const SPLIT_CAP_KEY = 'payqr_split_cap';
  const UPI_REGEX = /^[\w.\-]+@[\w.\-]+$/;
  const MAX_LEDGER_ENTRIES = 350;

  // ---- State Machine ----
  let currentQR = null;
  let currentData = { items: [], paymentMode: 'qr', splitParts: [], splitCap: 1999 };
  let currentOutputMode = 'qr';
  let currentSplitInstances = [];
  let activeLedgerEntryId = null;
  let highAmountModeOverride = null; // null | 'upi-only' | 'split' | 'qr' (per-bill only)
  let activeSplitCap = normalizeSplitCap(localStorage.getItem(SPLIT_CAP_KEY));
  let itemizedRows = []; // Array of { id, name, qty, price }
  let activeAutocompleteRowId = null;

  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);

  const safeText = (value, fallback = '', maxLength = 500) => {
    if (typeof value !== 'string') return fallback;
    return value.slice(0, maxLength);
  };

  /** Format itemized rows with 1-based sequential serial numbers for Ledger & CSV display. */
  const formatItemsSummary = (items) => {
    return items.map((i, idx) => `${idx + 1}. ${i.qty}x ${i.name} (@₹${i.price})`).join('; ');
  };

  const formatLocalDateKey = (dateInput) => {
    const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(dt.getTime())) return '';
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const formatLocalWeekStartKey = (dateInput = new Date()) => {
    const dt = dateInput instanceof Date ? new Date(dateInput.getTime()) : new Date(dateInput);
    if (Number.isNaN(dt.getTime())) return '';
    const offset = (dt.getDay() + 6) % 7; // Monday start
    dt.setDate(dt.getDate() - offset);
    return formatLocalDateKey(dt);
  };

  const formatLocalMonthKey = (dateInput) => {
    const key = formatLocalDateKey(dateInput);
    return key ? key.slice(0, 7) : '';
  };

  const formatInvoiceNumber = (seq) => `INV-${String(Math.max(1, Math.floor(Number(seq) || 1))).padStart(4, '0')}`;

  const normalizeLedgerStatus = (status, fallback = 'paid') => {
    return ['paid', 'pending', 'void'].includes(status) ? status : fallback;
  };

  const safeAmount = (value, fallback = 0) => {
    const amount = Number(value);
    return Number.isFinite(amount) && amount >= 0 && amount <= 500000 ? amount : fallback;
  };

  const safeThemeColor = (value) => /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#00B86B';
  const safeLogoDataUri = (value) => /^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(value || '') ? value : null;

  const normalizeCustomerMap = (rawCustomers) => {
    const customers = {};
    if (rawCustomers && typeof rawCustomers === 'object' && !Array.isArray(rawCustomers)) {
      Object.entries(rawCustomers).slice(0, 500).forEach(([rawCust, rawMeta]) => {
        const custName = safeText(rawCust, '', 120).trim();
        if (custName) {
          customers[custName] = {
            count: Math.max(1, Math.floor(safeAmount(rawMeta?.count, 1))),
            lastUsed: Number.isFinite(Number(rawMeta?.lastUsed)) ? Number(rawMeta.lastUsed) : 0
          };
        }
      });
    }
    return customers;
  };

  const normalizePlatformState = (rawState) => {
    const rawProfiles = Array.isArray(rawState?.profiles) ? rawState.profiles : [];
    const usedIds = new Set();
    const profiles = rawProfiles.map((rawProfile, index) => {
      if (!rawProfile || typeof rawProfile !== 'object') return null;
      const name = safeText(rawProfile.name, '', 120).trim();
      const upiId = safeText(rawProfile.upiId, '', 160).trim().toLowerCase();
      if (!name || !UPI_REGEX.test(upiId)) return null;

      let id = safeText(rawProfile.id, `prof_restored_${index}`, 120).trim() || `prof_restored_${index}`;
      while (usedIds.has(id)) id = `${id}_${index}`;
      usedIds.add(id);

      const catalog = {};
      if (rawProfile.catalog && typeof rawProfile.catalog === 'object' && !Array.isArray(rawProfile.catalog)) {
        Object.entries(rawProfile.catalog).slice(0, 500).forEach(([rawName, rawItem]) => {
          const itemName = safeText(rawName, '', 120).trim();
          if (itemName) catalog[itemName] = {
            price: safeAmount(rawItem?.price),
            count: Math.max(0, Math.floor(safeAmount(rawItem?.count)))
          };
        });
      }

      return {
        id,
        label: safeText(rawProfile.label, 'Store Checkout', 120).trim() || 'Store Checkout',
        name,
        upiId,
        themeColor: safeThemeColor(rawProfile.themeColor),
        logoDataUri: safeLogoDataUri(rawProfile.logoDataUri),
        customers: normalizeCustomerMap(rawProfile.customers),
        catalog
      };
    }).filter(Boolean);

    const profileIds = new Set(profiles.map(profile => profile.id));
    const ledger = (Array.isArray(rawState?.ledger) ? rawState.ledger : []).slice(0, MAX_LEDGER_ENTRIES).map((entry, index) => {
      const items = (Array.isArray(entry?.items) ? entry.items : []).slice(0, 100).map(item => ({
        name: safeText(item?.name, 'Item', 120).trim() || 'Item',
        qty: Math.max(0.001, safeAmount(item?.qty, 1)),
        price: safeAmount(item?.price)
      }));
      const rawInvNum = safeText(entry?.invoiceNumber, '', 32).trim().toUpperCase();
      const paymentMode = normalizePaymentMode(entry?.paymentMode, 'qr');
      const splitCap = paymentMode === 'split' ? normalizeSplitCap(entry?.splitCap) : null;
      const splitParts = paymentMode === 'split' && Array.isArray(entry?.splitParts)
        ? entry.splitParts.slice(0, 250).map((part, pIdx) => ({
            partNumber: Math.max(1, Math.floor(Number(part?.partNumber || pIdx + 1))),
            totalParts: Math.max(1, Math.floor(Number(part?.totalParts || entry.splitParts.length))),
            amount: safeAmount(part?.amount),
            deliveryFee: safeAmount(part?.deliveryFee, 0),
            roundUpDelta: safeAmount(part?.roundUpDelta, 0),
            items: (Array.isArray(part?.items) ? part.items : []).slice(0, 100).map(it => ({
              name: safeText(it?.name, 'Item', 120).trim() || 'Item',
              qty: Math.max(0.001, safeAmount(it?.qty, 1)),
              price: safeAmount(it?.price),
              ...(it?.isSplitShare ? { isSplitShare: true, shareAmount: safeAmount(it?.shareAmount, safeAmount(it?.price)) } : {})
            }))
          }))
        : [];
      return {
        id: safeText(entry?.id, `inv_restored_${index}`, 120),
        invoiceNumber: /^INV-\d+$/i.test(rawInvNum) ? rawInvNum : '',
        status: normalizeLedgerStatus(entry?.status, 'paid'),
        timestamp: Number.isFinite(Number(entry?.timestamp)) ? Number(entry.timestamp) : Date.now(),
        profileId: safeText(entry?.profileId, '', 120),
        profileName: safeText(entry?.profileName, 'Store Checkout', 120),
        payeeName: safeText(entry?.payeeName, '', 120),
        upiId: safeText(entry?.upiId, '', 160),
        baseAmount: safeAmount(entry?.baseAmount, safeAmount(entry?.amount)),
        deliveryFee: safeAmount(entry?.deliveryFee, 0),
        roundUpEnabled: Boolean(entry?.roundUpEnabled || safeAmount(entry?.roundUpDelta, 0) > 0),
        roundUpDelta: safeAmount(entry?.roundUpDelta, 0),
        amount: safeAmount(entry?.amount),
        customerName: safeText(entry?.customerName, '', 120).trim(),
        note: safeText(entry?.note, '', 500),
        paymentMode,
        splitCap,
        splitParts,
        items
      };
    });

    let maxSeq = ledger.reduce((max, entry) => Math.max(max, parseInvoiceSeq(entry.invoiceNumber)), 0);
    const missingEntries = ledger
      .map((entry, idx) => ({ entry, idx }))
      .filter(({ entry }) => !entry.invoiceNumber)
      .sort((a, b) => (a.entry.timestamp - b.entry.timestamp) || (b.idx - a.idx));

    missingEntries.forEach(({ entry }) => {
      maxSeq += 1;
      entry.invoiceNumber = formatInvoiceNumber(maxSeq);
    });

    const rawNextSeq = Math.floor(Number(rawState?.nextInvoiceSeq || 0));
    const nextInvoiceSeq = Math.max(maxSeq + 1, Number.isFinite(rawNextSeq) ? rawNextSeq : 1, 1);

    const requestedActiveId = safeText(rawState?.activeProfileId, '', 120);
    return {
      activeProfileId: profileIds.has(requestedActiveId) ? requestedActiveId : (profiles[0]?.id || 'prof_init'),
      nextInvoiceSeq,
      profiles,
      ledger
    };
  };

  const defaultPlatformState = {
    activeProfileId: 'prof_init',
    nextInvoiceSeq: 1,
    profiles: [],
    ledger: []
  };

  let platformState = JSON.parse(JSON.stringify(defaultPlatformState));

  // ============================================
  // Image Canvas Compression Helper
  // ============================================
  const compressImageToDataURL = (file, maxDim = 180) => {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        return resolve(null);
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/png', 0.85));
        };
        img.onerror = () => resolve(null);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  };

  // ============================================
  // Platform Storage & Migration Engine
  // ============================================

  const savePlatformState = () => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(platformState));
    } catch (e) {
      console.warn('Failed to save platform state to localStorage (likely quota exceeded):', e);
    }
  };

  const loadPlatformState = () => {
    try {
      const saved = localStorage.getItem(STATE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.profiles)) {
          platformState = normalizePlatformState(parsed);
        }
      } else {
        // Check for backwards-compatible legacy migration
        const legacy = localStorage.getItem(LEGACY_KEY);
        if (legacy) {
          try {
            const oldProf = JSON.parse(legacy);
            if (oldProf.name && oldProf.upiId) {
              const defaultId = 'prof_' + Date.now();
              platformState.activeProfileId = defaultId;
              platformState.profiles = [{
                id: defaultId,
                label: 'Main Profile',
                name: oldProf.name,
                upiId: oldProf.upiId,
                themeColor: '#00B86B',
                logoDataUri: null,
                catalog: {},
        customers: {}
              }];
              savePlatformState();
              localStorage.removeItem(LEGACY_KEY);
            }
          } catch (e) {
            console.warn('Error parsing legacy profile during migration:', e);
          }
        }
      }
    } catch (e) {
      console.warn('Error loading platform state:', e);
    }

    // Check if zero profiles exist -> Trigger First-Time Onboarding
    if (!platformState.profiles || platformState.profiles.length === 0) {
      openModal(onboardingModal);
    } else {
      applyActiveProfileToUI();
    }
  };

  const getActiveProfile = () => {
    if (!platformState.profiles.length) return null;
    return platformState.profiles.find(p => p.id === platformState.activeProfileId) || platformState.profiles[0];
  };

  const applyActiveProfileToUI = () => {
    const prof = getActiveProfile();
    if (!prof) return;

    platformState.activeProfileId = prof.id;
    if (nameInput) nameInput.value = prof.name || '';
    if (upiInput) upiInput.value = prof.upiId || '';
    if (saveProfileCheck) saveProfileCheck.checked = true;

    // Update Active Account Banner Card on Main Form
    const aabName = document.getElementById('aabNameDisplay');
    const aabUpi = document.getElementById('aabUpiDisplay');
    const aabTag = document.getElementById('aabTagDisplay');
    const aabAvatar = document.getElementById('aabAvatarDisplay');
    if (aabName) aabName.textContent = prof.name || 'Merchant Account';
    if (aabUpi) aabUpi.textContent = prof.upiId || 'upi@bank';
    if (aabTag) aabTag.textContent = prof.label || 'Active';
    if (aabAvatar) {
      const logoDataUri = safeLogoDataUri(prof.logoDataUri);
      if (logoDataUri) {
        aabAvatar.innerHTML = `<img src="${escapeHTML(logoDataUri)}" alt="Logo">`;
      } else {
        aabAvatar.innerHTML = '🏦';
      }
    }

    // Apply curated CSS theme custom property
    const color = prof.themeColor || '#00B86B';
    document.documentElement.style.setProperty('--accent', color);
  };

  // ============================================
  // Toast Notification Helper
  // ============================================
  let toastTimer = null;
  let toastHideTimer = null;
  let activeToastAction = null;
  const showToast = (message, options = {}) => {
    const toast = document.getElementById('payqrToast');
    const msgEl = document.getElementById('toastMessage');
    const actionBtn = document.getElementById('toastActionBtn');
    if (!toast || !msgEl) return;

    msgEl.textContent = message;
    if (toastTimer) clearTimeout(toastTimer);
    if (toastHideTimer) clearTimeout(toastHideTimer);

    if (actionBtn) {
      if (options.actionLabel && typeof options.onAction === 'function') {
        activeToastAction = options.onAction;
        actionBtn.textContent = options.actionLabel;
        actionBtn.classList.remove('hidden');
        actionBtn.onclick = () => {
          const fn = activeToastAction;
          activeToastAction = null;
          if (toastTimer) clearTimeout(toastTimer);
          toast.classList.add('hidden');
          actionBtn.classList.add('hidden');
          if (fn) fn();
        };
      } else {
        activeToastAction = null;
        actionBtn.classList.add('hidden');
        actionBtn.onclick = null;
      }
    }

    toast.classList.remove('hidden', 'fadeOut');
    const duration = Number(options.duration) > 0 ? Number(options.duration) : 3200;
    toastTimer = setTimeout(() => {
      toast.classList.add('fadeOut');
      toastHideTimer = setTimeout(() => {
        toast.classList.add('hidden');
        if (actionBtn) actionBtn.classList.add('hidden');
        activeToastAction = null;
      }, 260);
    }, duration);
  };

  // ============================================
  // Animated Modal & URL Hash Routing Architecture Helpers
  // ============================================
  const modalHashEndMap = {
    'profileManagerModal': '#/profiles',
    'ledgerModal': '#/ledger',
    'backupModal': '#/backup',
    'onboardingModal': '#/onboarding'
  };

  const openModal = (modalEl, skipHash = false) => {
    if (!modalEl) return;
    const card = modalEl.querySelector('.modal-card');
    if (card) card.classList.remove('animate-out');
    modalEl.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    if (!skipHash && modalEl.id) {
      let targetHash = modalHashEndMap[modalEl.id];
      if (modalEl.id === 'profileManagerModal') {
        const catTab = document.getElementById('tabCatalog');
        if (catTab && !catTab.classList.contains('hidden')) {
          targetHash = '#/catalog';
        }
      }
      if (targetHash && window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  };

  const closeModal = (modalEl, skipHash = false) => {
    if (!modalEl || modalEl.classList.contains('hidden')) return;
    document.body.style.overflow = '';
    const card = modalEl.querySelector('.modal-card');
    if (card) {
      card.classList.add('animate-out');
      setTimeout(() => {
        modalEl.classList.add('hidden');
        card.classList.remove('animate-out');
      }, 160);
    } else {
      modalEl.classList.add('hidden');
    }

    if (!skipHash && window.location.hash && window.location.hash.startsWith('#/')) {
      window.location.hash = '';
    }
  };

  const closeOtherModals = (keepId) => {
    document.querySelectorAll('.modal-backdrop').forEach(modal => {
      if (modal.id !== keepId && !modal.classList.contains('hidden')) {
        modal.classList.add('hidden');
      }
    });
  };

  const handleHashRouting = () => {
    const hash = window.location.hash;
    if (!hash || hash === '#' || hash === '#/') {
      document.querySelectorAll('.modal-backdrop').forEach(modal => {
        if (!modal.classList.contains('hidden')) closeModal(modal, true);
      });
      return;
    }

    if (hash === '#/profiles' || hash === '#/catalog') {
      closeOtherModals('profileManagerModal');
      const modal = document.getElementById('profileManagerModal');
      if (modal) {
        const activeProf = getActiveProfile();
        renderProfilesList();
        loadProfileIntoEditor(activeProf);
        renderCatalogList(activeProf);
        const isCatalog = (hash === '#/catalog');
        modal.querySelectorAll('.tab-btn').forEach(tb => tb.classList.remove('active', 'hidden'));
        modal.querySelectorAll('.tab-content').forEach(tc => tc.classList.add('hidden'));
        const profBtn = modal.querySelector('[data-tab="tabProfiles"]');
        const catBtn = modal.querySelector('[data-tab="tabCatalog"]');
        const profTab = document.getElementById('tabProfiles');
        const catTab = document.getElementById('tabCatalog');
        if (isCatalog) {
          if (profBtn) profBtn.classList.add('hidden');
          if (catBtn) catBtn.classList.add('active');
          if (catTab) catTab.classList.remove('hidden');
        } else {
          if (catBtn) catBtn.classList.add('hidden');
          if (profBtn) profBtn.classList.add('active');
          if (profTab) profTab.classList.remove('hidden');
        }
        if (modal.classList.contains('hidden')) {
          openModal(modal, true);
        }
      }
    } else if (hash === '#/ledger') {
      closeOtherModals('ledgerModal');
      const modal = document.getElementById('ledgerModal');
      if (modal) {
        renderLedger();
        if (modal.classList.contains('hidden')) openModal(modal, true);
      }
    } else if (hash === '#/backup') {
      closeOtherModals('backupModal');
      const modal = document.getElementById('backupModal');
      if (modal && modal.classList.contains('hidden')) openModal(modal, true);
    } else if (hash === '#/onboarding') {
      closeOtherModals('onboardingModal');
      const modal = document.getElementById('onboardingModal');
      if (modal && modal.classList.contains('hidden')) openModal(modal, true);
    }
  };

  window.addEventListener('hashchange', handleHashRouting);

  document.querySelectorAll('.btn-close-modal').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const modal = e.target.closest('.modal-backdrop');
      closeModal(modal);
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop && backdrop.id !== 'onboardingModal') {
        closeModal(backdrop);
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (autocompleteMenu && !autocompleteMenu.classList.contains('hidden')) {
      closeAutocompletePopup();
      return;
    }
    if (customerAutocompleteMenu && !customerAutocompleteMenu.classList.contains('hidden')) {
      closeCustomerAutocomplete();
      return;
    }
    const openModals = Array.from(document.querySelectorAll('.modal-backdrop:not(.hidden)'));
    const topModal = openModals[openModals.length - 1];
    if (topModal && !(topModal.id === 'onboardingModal' && platformState.profiles.length === 0)) {
      closeModal(topModal);
    }
  });

  // Tab switching inside modals
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const parent = btn.closest('.modal-card');
      parent.querySelectorAll('.tab-btn').forEach(tb => tb.classList.remove('active'));
      parent.querySelectorAll('.tab-content').forEach(tc => tc.classList.add('hidden'));
      
      btn.classList.add('active');
      const targetId = btn.getAttribute('data-tab');
      const targetEl = parent.querySelector(`#${targetId}`);
      if (targetEl) targetEl.classList.remove('hidden');

      const modalBackdrop = btn.closest('.modal-backdrop');
      if (modalBackdrop && modalBackdrop.id === 'profileManagerModal') {
        if (targetId === 'tabCatalog' && window.location.hash !== '#/catalog') {
          window.location.hash = '#/catalog';
        } else if (targetId === 'tabProfiles' && window.location.hash !== '#/profiles') {
          window.location.hash = '#/profiles';
        }
      }
    });
  });

  // Swatch selection helper
  const setupSwatchPicker = (container) => {
    if (!container) return;
    container.querySelectorAll('.theme-swatch').forEach(swatch => {
      swatch.addEventListener('click', () => {
        container.querySelectorAll('.theme-swatch').forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');
        const color = swatch.getAttribute('data-color');
        const hexInput = container.querySelector('.color-picker-input');
        if (hexInput && color) hexInput.value = color;
      });
    });
  };

  setupSwatchPicker(onboardSwatches);
  setupSwatchPicker(profEditSwatches);

  if (profThemeHex) {
    profThemeHex.addEventListener('input', () => {
      if (profEditSwatches) {
        profEditSwatches.querySelectorAll('.theme-swatch').forEach(s => s.classList.remove('active'));
      }
    });
  }

  // ============================================
  // Onboarding Setup Workflow
  // ============================================
  if (onboardingForm) {
    onboardingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const label = onboardLabel.value.trim() || 'Store Checkout';
      const name = onboardName.value.trim();
      const upi = onboardUpi.value.trim().toLowerCase();

      if (!name || !upi || !UPI_REGEX.test(upi)) {
        alert('Please provide a valid Payee Name and UPI ID (e.g., name@paytm or phone@upi).');
        return;
      }

      let chosenColor = '#00B86B';
      const activeSwatch = onboardSwatches.querySelector('.theme-swatch.active');
      if (activeSwatch) chosenColor = activeSwatch.getAttribute('data-color');

      let logoData = null;
      if (onboardLogoInput.files && onboardLogoInput.files[0]) {
        logoData = await compressImageToDataURL(onboardLogoInput.files[0], 180);
      }

      const profId = 'prof_' + Date.now();
      const newProf = {
        id: profId,
        label: label,
        name: name,
        upiId: upi,
        themeColor: chosenColor,
        logoDataUri: logoData,
        catalog: {},
        customers: {}
      };

      platformState.profiles.push(newProf);
      platformState.activeProfileId = profId;
      savePlatformState();
      applyActiveProfileToUI();
      closeModal(onboardingModal);
      showToast('🚀 Studio launched with ' + label + ' profile!');
    });
  }

  // ============================================
  // Profile Manager & Smart Catalog Logic
  // ============================================
  const renderProfilesList = () => {
    if (!profilesList) return;
    profilesList.innerHTML = '';

    platformState.profiles.forEach(prof => {
      const li = document.createElement('li');
      li.className = `profile-list-item ${prof.id === platformState.activeProfileId ? 'selected' : ''}`;
      li.innerHTML = `
        <div class="pli-info">
          <span class="pli-label">
            <span class="profile-dot" style="background-color: ${safeThemeColor(prof.themeColor)}; box-shadow: 0 0 6px ${safeThemeColor(prof.themeColor)};"></span>
            ${escapeHTML(prof.label || 'Unnamed Profile')}
          </span>
          <span class="pli-upi">${escapeHTML(prof.name)} (${escapeHTML(prof.upiId)})</span>
        </div>
      `;
      li.addEventListener('click', () => {
        const changed = platformState.activeProfileId !== prof.id;
        platformState.activeProfileId = prof.id;
        savePlatformState();
        applyActiveProfileToUI();
        renderProfilesList();
        loadProfileIntoEditor(prof);
        if (changed) showToast(`✓ Switched active profile to ${prof.label || 'profile'}`);
      });
      profilesList.appendChild(li);
    });
  };

  const loadProfileIntoEditor = (prof) => {
    profId.value = prof ? prof.id : '';
    profLabel.value = prof ? prof.label : 'Store Checkout';
    profName.value = prof ? prof.name : '';
    profUpi.value = prof ? prof.upiId : '';
    
    document.getElementById('profileEditTitle').textContent = prof ? `Edit Profile: ${prof.label}` : 'Create Brand New Profile';

    // Reset swatches
    const color = prof ? (prof.themeColor || '#00B86B') : '#00B86B';
    if (profThemeHex) profThemeHex.value = color;
    if (profEditSwatches) {
      let matched = false;
      profEditSwatches.querySelectorAll('.theme-swatch').forEach(s => {
        if (s.getAttribute('data-color').toLowerCase() === color.toLowerCase()) {
          s.classList.add('active');
          matched = true;
        } else {
          s.classList.remove('active');
        }
      });
    }

    // Logo display
    if (prof && prof.logoDataUri) {
      profLogoPreview.src = prof.logoDataUri;
      profLogoPreview.classList.remove('hidden');
      profLogoPlaceholder.classList.add('hidden');
      btnRemoveLogo.classList.remove('hidden');
    } else {
      profLogoPreview.src = '';
      profLogoPreview.classList.add('hidden');
      profLogoPlaceholder.classList.remove('hidden');
      btnRemoveLogo.classList.add('hidden');
    }
    if (profLogoInput) profLogoInput.value = '';

    // Delete button visibility
    if (prof && platformState.profiles.length > 1) {
      btnDeleteProf.classList.remove('hidden');
    } else {
      btnDeleteProf.classList.add('hidden');
    }

    // Also load catalog for this profile
    if (prof) {
      catalogProfileBadge.textContent = prof.label;
      renderCatalogList(prof);
    }
  };

  if (btnCreateNewProfile) {
    btnCreateNewProfile.addEventListener('click', () => {
      loadProfileIntoEditor(null);
      profLabel.focus();
    });
  }

  if (btnRemoveLogo) {
    btnRemoveLogo.addEventListener('click', () => {
      profLogoPreview.src = '';
      profLogoPreview.classList.add('hidden');
      profLogoPlaceholder.classList.remove('hidden');
      btnRemoveLogo.classList.add('hidden');
      if (profLogoInput) profLogoInput.value = '';
    });
  }

  if (profileEditForm) {
    profileEditForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const label = profLabel.value.trim() || 'Store Checkout';
      const name = profName.value.trim();
      const upi = profUpi.value.trim().toLowerCase();

      if (!name || !upi || !UPI_REGEX.test(upi)) {
        alert('Please enter a valid Payee Name and UPI ID.');
        return;
      }

      let color = profThemeHex ? profThemeHex.value : '#00B86B';
      if (profEditSwatches) {
        const activeSwatch = profEditSwatches.querySelector('.theme-swatch.active');
        if (activeSwatch) color = activeSwatch.getAttribute('data-color');
      }

      // Check logo modification
      let logoData = null;
      if (profLogoPreview && !profLogoPreview.classList.contains('hidden')) {
        logoData = profLogoPreview.src;
      }
      if (profLogoInput && profLogoInput.files && profLogoInput.files[0]) {
        logoData = await compressImageToDataURL(profLogoInput.files[0], 180);
      }

      const currentId = profId.value;
      if (currentId) {
        // Update existing profile
        const idx = platformState.profiles.findIndex(p => p.id === currentId);
        if (idx !== -1) {
          platformState.profiles[idx].label = label;
          platformState.profiles[idx].name = name;
          platformState.profiles[idx].upiId = upi;
          platformState.profiles[idx].themeColor = color;
          platformState.profiles[idx].logoDataUri = logoData;
          if (!platformState.profiles[idx].catalog) platformState.profiles[idx].catalog = {};
        }
        if (platformState.activeProfileId === currentId) {
          applyActiveProfileToUI();
        }
      } else {
        // Create brand new profile
        const newId = 'prof_' + Date.now();
        const newProf = {
          id: newId,
          label: label,
          name: name,
          upiId: upi,
          themeColor: color,
          logoDataUri: logoData,
          catalog: {},
        customers: {}
        };
        platformState.profiles.push(newProf);
        platformState.activeProfileId = newId;
        applyActiveProfileToUI();
      }

      savePlatformState();
      renderProfilesList();
      showToast('✓ Profile settings saved successfully!');
    });
  }

  if (btnDeleteProf) {
    btnDeleteProf.addEventListener('click', () => {
      const delId = profId.value;
      if (!delId || platformState.profiles.length <= 1) return;
      if (confirm('Are you certain you want to delete this profile?')) {
        platformState.profiles = platformState.profiles.filter(p => p.id !== delId);
        if (platformState.activeProfileId === delId) {
          platformState.activeProfileId = platformState.profiles[0].id;
          applyActiveProfileToUI();
        }
        savePlatformState();
        renderProfilesList();
        loadProfileIntoEditor(getActiveProfile());
      }
    });
  }

  // --- Smart Catalog Management ---
  const renderCatalogList = (prof) => {
    if (!catalogList || !prof || !prof.catalog) return;
    catalogList.innerHTML = '';

    const keys = Object.keys(prof.catalog);
    if (keys.length === 0) {
      catalogList.innerHTML = `<li class="empty-state-msg">No items remembered yet for this profile. Items will learn automatically when generating bills!</li>`;
      return;
    }

    keys.forEach(key => {
      const itemData = prof.catalog[key];
      const li = document.createElement('li');
      li.className = 'catalog-item-row';
      li.innerHTML = `
        <span class="cat-item-name">${escapeHTML(key)}</span>
        <div style="display:flex; gap:8px; align-items:center;">
          <button type="button" class="btn-add-to-bill" title="Add directly to current itemized bill">➕ Add</button>
          <input type="text" inputmode="decimal" class="cat-price-edit" name="cat_price_${escapeHTML(key)}" aria-label="Default price for ${escapeHTML(key)}" value="${safeAmount(itemData.price)}" placeholder="0" autocomplete="off">
          <button type="button" class="btn-delete-small">🗑️</button>
        </div>
      `;

      // Add directly to current bill
      const addBtn = li.querySelector('.btn-add-to-bill');
      if (addBtn) {
        addBtn.addEventListener('click', () => {
          if (itemizedRows.length === 1 && !itemizedRows[0].name.trim() && !(itemizedRows[0].price > 0)) {
            itemizedRows = [];
          }
          itemizedRows.push({
            id: Date.now() + Math.floor(Math.random() * 1000),
            name: key,
            qty: 1,
            price: itemData.price || 0
          });
          if (typeof renderItemRows === 'function') renderItemRows();
          showToast(`✓ Added 1x "${key}" (@₹${itemData.price || 0}) to bill!`);
        });
      }

      // Inline price edit
      const priceInput = li.querySelector('.cat-price-edit');
      priceInput.addEventListener('change', () => {
        const val = parseFloat(priceInput.value);
        if (!isNaN(val) && val >= 0) {
          prof.catalog[key].price = val;
          savePlatformState();
        }
      });

      // Delete item
      li.querySelector('.btn-delete-small').addEventListener('click', () => {
        delete prof.catalog[key];
        savePlatformState();
        renderCatalogList(prof);
      });

      catalogList.appendChild(li);
    });
  };

  if (addItemForm) {
    addItemForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const prof = getActiveProfile();
      if (!prof) return;
      if (!prof.catalog) prof.catalog = {};

      const name = catNewName.value.trim();
      const price = parseFloat(catNewPrice.value) || 0;
      if (!name) return;

      prof.catalog[name] = { price: price, count: 1 };
      savePlatformState();
      catNewName.value = '';
      catNewPrice.value = '';
      renderCatalogList(prof);
    });
  }

  // Account banner navigation bindings

  const activeAccountCard = document.getElementById('activeAccountCard');
  if (activeAccountCard) {
    activeAccountCard.addEventListener('click', () => {
      renderProfilesList();
      loadProfileIntoEditor(getActiveProfile());
      if (profileManagerModal) {
        profileManagerModal.querySelectorAll('.tab-btn').forEach(tb => tb.classList.remove('active', 'hidden'));
        profileManagerModal.querySelectorAll('.tab-content').forEach(tc => tc.classList.add('hidden'));
        
        const profBtn = profileManagerModal.querySelector('[data-tab="tabProfiles"]');
        const catBtn = profileManagerModal.querySelector('[data-tab="tabCatalog"]');
        const profTab = document.getElementById('tabProfiles');
        if (profBtn) profBtn.classList.add('active');
        if (catBtn) catBtn.classList.add('hidden'); // De-duplicate: hide catalog tab when in account profile settings
        if (profTab) profTab.classList.remove('hidden');

        openModal(profileManagerModal);
      }
    });
  }

  // ---- 1-Click Smart Catalog Access ----
  const openSmartCatalogModal = () => {
    renderProfilesList();
    const prof = getActiveProfile();
    loadProfileIntoEditor(prof);
    renderCatalogList(prof);

    if (profileManagerModal) {
      profileManagerModal.querySelectorAll('.tab-btn').forEach(tb => tb.classList.remove('active', 'hidden'));
      profileManagerModal.querySelectorAll('.tab-content').forEach(tc => tc.classList.add('hidden'));
      
      const profBtn = profileManagerModal.querySelector('[data-tab="tabProfiles"]');
      const catBtn = profileManagerModal.querySelector('[data-tab="tabCatalog"]');
      const catTab = document.getElementById('tabCatalog');
      if (profBtn) profBtn.classList.add('hidden'); // De-duplicate: hide profile settings when browsing item catalog
      if (catBtn) catBtn.classList.add('active');
      if (catTab) catTab.classList.remove('hidden');

      openModal(profileManagerModal);
    }
  };

  const btnOpenCatalogNav = document.getElementById('btnOpenCatalogNav');
  if (btnOpenCatalogNav) btnOpenCatalogNav.addEventListener('click', openSmartCatalogModal);

  const btnOpenCatalogQuick = document.getElementById('btnOpenCatalogQuick');
  if (btnOpenCatalogQuick) btnOpenCatalogQuick.addEventListener('click', openSmartCatalogModal);

  // ============================================
  // Expandable Itemized Billing & Smart Autocomplete
  // ============================================

  const getBillCalculation = () => {
    const hasMeaningfulItems = itemizedRows.some(r => r.name.trim() || r.price > 0);
    const isItemizedActive = Boolean(hasMeaningfulItems);

    const itemsSubtotal = roundToTwo(itemizedRows.reduce((sum, row) => {
      return sum + roundToTwo((row.qty || 0) * (row.price || 0));
    }, 0));

    const baseSubtotal = isItemizedActive
      ? itemsSubtotal
      : roundToTwo(parseFloat(amountInput ? amountInput.value.trim() : '') || 0);

    const deliveryEnabled = Boolean(toggleDeliveryFee && toggleDeliveryFee.checked);
    const rawDeliveryFee = deliveryEnabled && deliveryFeeInput
      ? roundToTwo(parseFloat(deliveryFeeInput.value.trim()) || 0)
      : 0;
    const roundUpEnabled = Boolean(toggleRoundUp && toggleRoundUp.checked);

    if (baseSubtotal <= 0) {
      return {
        isItemizedActive,
        baseSubtotal: 0,
        deliveryEnabled,
        rawDeliveryFee,
        deliveryFee: 0,
        preRoundTotal: 0,
        roundUpEnabled,
        roundUpDelta: 0,
        finalTotal: 0
      };
    }

    const deliveryFee = rawDeliveryFee > 0 ? rawDeliveryFee : 0;
    const preRoundTotal = roundToTwo(baseSubtotal + deliveryFee);
    const preRoundPaise = Math.round(preRoundTotal * 100);
    const finalTotal = (roundUpEnabled && preRoundPaise > 0)
      ? Math.ceil(preRoundPaise / 100)
      : preRoundTotal;
    const roundUpDelta = roundToTwo(finalTotal - preRoundTotal);

    return {
      isItemizedActive,
      baseSubtotal,
      deliveryEnabled,
      rawDeliveryFee,
      deliveryFee,
      preRoundTotal,
      roundUpEnabled,
      roundUpDelta,
      finalTotal
    };
  };

  const getActiveItems = () => itemizedRows
    .filter(r => r.name.trim() || r.price > 0)
    .map(r => ({ name: r.name.trim() || 'Item', qty: r.qty || 1, price: r.price || 0 }));

  const getCurrentEffectiveMode = (calc = getBillCalculation()) => {
    const qrPrefEnabled = toggleQrEnabled ? toggleQrEnabled.checked : (localStorage.getItem(QR_ENABLED_KEY) !== 'false');
    return resolvePaymentMode({
      finalTotal: calc.finalTotal,
      qrPrefEnabled,
      highAmountOverride: highAmountModeOverride
    });
  };

  const getGenerateButtonDefaultLabel = (mode = getCurrentEffectiveMode()) => {
    if (mode === 'upi-only') return 'Create UPI Payment Message';
    if (mode === 'split') return 'Generate Split QR Plan';
    return 'Generate QR & Placard';
  };

  const syncSplitCapButtonsUI = () => {
    document.querySelectorAll('[data-split-cap], [data-split-view-cap]').forEach(btn => {
      const btnCap = Number(btn.getAttribute('data-split-cap') || btn.getAttribute('data-split-view-cap'));
      const isActive = btnCap === activeSplitCap;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  };

  const updateBillSummaryUI = () => {
    const calc = getBillCalculation();

    if (deliveryFeeInputWrapper) {
      deliveryFeeInputWrapper.classList.toggle('hidden', !calc.deliveryEnabled);
    }

    if (roundUpDeltaBadge) {
      if (calc.roundUpEnabled && calc.baseSubtotal > 0 && calc.roundUpDelta > 0) {
        roundUpDeltaBadge.textContent = `+₹${calc.roundUpDelta.toFixed(2)}`;
        roundUpDeltaBadge.classList.remove('hidden');
      } else {
        roundUpDeltaBadge.classList.add('hidden');
      }
    }

    const showBreakdown = calc.baseSubtotal > 0 && (calc.deliveryFee > 0 || calc.roundUpDelta > 0);
    if (billBreakdownPreview) {
      billBreakdownPreview.classList.toggle('hidden', !showBreakdown);
    }

    if (showBreakdown) {
      if (breakdownSubtotalText) breakdownSubtotalText.textContent = `₹${formatInr(calc.baseSubtotal)}`;
      if (breakdownDeliveryRow && breakdownDeliveryText) {
        breakdownDeliveryRow.classList.toggle('hidden', calc.deliveryFee <= 0);
        breakdownDeliveryText.textContent = `+₹${formatInr(calc.deliveryFee)}`;
      }
      if (breakdownRoundUpRow && breakdownRoundUpText) {
        breakdownRoundUpRow.classList.toggle('hidden', calc.roundUpDelta <= 0);
        breakdownRoundUpText.textContent = `+₹${calc.roundUpDelta.toFixed(2)}`;
      }
      if (breakdownTotalText) breakdownTotalText.textContent = `₹${formatInr(calc.finalTotal)}`;
    }

    // Reset per-bill override when amount drops back within the ₹2,000 gallery QR cap
    const isHighAmount = calc.finalTotal > UPI_GALLERY_LIMIT;
    if (!isHighAmount && highAmountModeOverride !== null) {
      highAmountModeOverride = null;
    }

    const effectiveMode = getCurrentEffectiveMode(calc);

    if (highAmountNotice) {
      highAmountNotice.classList.toggle('hidden', !isHighAmount);
      if (isHighAmount) {
        highAmountNotice.querySelectorAll('.mode-seg-btn[data-high-mode]').forEach(btn => {
          const isActive = btn.getAttribute('data-high-mode') === effectiveMode;
          btn.classList.toggle('active', isActive);
          btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
        if (splitCapRow) {
          splitCapRow.classList.toggle('hidden', effectiveMode !== 'split');
        }
        syncSplitCapButtonsUI();
        if (highAmountSplitHint) {
          if (effectiveMode === 'split') {
            const previewParts = computeSplitPlan(calc, getActiveItems(), activeSplitCap);
            highAmountSplitHint.textContent = `→ Will split ₹${formatInr(calc.finalTotal)} into ${previewParts.length} QR payment${previewParts.length === 1 ? '' : 's'} (≤ ₹${formatInr(activeSplitCap)} each)`;
            highAmountSplitHint.classList.remove('hidden');
          } else if (effectiveMode === 'qr') {
            highAmountSplitHint.textContent = '→ Single QR enabled. Ask customer to scan live with camera (gallery upload stops at ₹2,000).';
            highAmountSplitHint.classList.remove('hidden');
          } else {
            highAmountSplitHint.textContent = '';
            highAmountSplitHint.classList.add('hidden');
          }
        }
      }
    }

    if (qrModeHintBadge) {
      if (effectiveMode === 'upi-only') {
        qrModeHintBadge.textContent = isHighAmount ? 'Auto: UPI ID' : 'UPI ID Only';
        qrModeHintBadge.className = `qr-mode-hint-badge${isHighAmount ? ' qr-mode-hint-badge--warn' : ''}`;
      } else if (effectiveMode === 'split') {
        qrModeHintBadge.textContent = `Split ≤ ₹${formatInr(activeSplitCap)}`;
        qrModeHintBadge.className = 'qr-mode-hint-badge qr-mode-hint-badge--split';
      } else if (isHighAmount) {
        qrModeHintBadge.textContent = 'Live Scan QR';
        qrModeHintBadge.className = 'qr-mode-hint-badge qr-mode-hint-badge--warn';
      } else {
        qrModeHintBadge.className = 'qr-mode-hint-badge hidden';
      }
    }

    if (generateBtnText && generateBtn && !generateBtn.classList.contains('loading') && !generateBtn.classList.contains('success')) {
      generateBtnText.textContent = getGenerateButtonDefaultLabel(effectiveMode);
    }
  };

  const updateItemizedTotals = () => {
    let grandTotal = 0;
    itemizedRows.forEach(row => {
      const rawTot = (row.qty || 0) * (row.price || 0);
      const rowTot = Math.round(rawTot * 100) / 100;
      grandTotal += rowTot;
      const rowEl = document.getElementById(`item_row_${row.id}`);
      if (rowEl) {
        rowEl.querySelector('.item-row-total').textContent = `₹${formatInr(rowTot)}`;
      }
    });
    grandTotal = Math.round(grandTotal * 100) / 100;

    if (computedTotalText) {
      computedTotalText.textContent = `₹${formatInr(grandTotal)}`;
    }

    // Check if there are meaningful itemized entries
    const hasItems = itemizedRows.some(r => r.name.trim() || r.price > 0);
    if (hasItems) {
      amountInput.value = grandTotal > 0 ? grandTotal : '';
      amountInput.readOnly = true;
      if (amountLockHint) amountLockHint.classList.remove('hidden');
    } else {
      amountInput.readOnly = false;
      if (amountLockHint) amountLockHint.classList.add('hidden');
    }
    updateBillSummaryUI();
  };

  const closeCustomerAutocomplete = () => {
    if (customerAutocompleteMenu) customerAutocompleteMenu.classList.add('hidden');
  };

  const getCustomerSuggestions = (prof) => {
    const map = new Map();
    if (prof && prof.customers && typeof prof.customers === 'object') {
      Object.entries(prof.customers).forEach(([custName, meta]) => {
        const clean = custName.trim();
        if (clean) {
          map.set(clean.toLowerCase(), {
            name: clean,
            count: Math.max(1, Number(meta?.count || 1)),
            lastUsed: Number(meta?.lastUsed || 0)
          });
        }
      });
    }
    (platformState.ledger || []).forEach(entry => {
      if (prof && entry.profileId && entry.profileId !== prof.id) return;
      const clean = (entry.customerName || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { name: clean, count: 1, lastUsed: Number(entry.timestamp || 0) });
      } else if (Number(entry.timestamp || 0) > existing.lastUsed) {
        existing.lastUsed = Number(entry.timestamp || 0);
      }
    });
    return Array.from(map.values()).sort((a, b) => (b.lastUsed - a.lastUsed) || (b.count - a.count));
  };

  const showCustomerAutocomplete = (query = '') => {
    if (!customerAutocompleteMenu || !customerAutocompleteList) return;
    const prof = getActiveProfile();
    const q = query.toLowerCase().trim();
    const candidates = getCustomerSuggestions(prof);
    const matches = q
      ? candidates.filter(c => c.name.toLowerCase().includes(q)).slice(0, 8)
      : candidates.slice(0, 5);

    if (matches.length === 0) {
      closeCustomerAutocomplete();
      return;
    }

    customerAutocompleteList.innerHTML = '';
    matches.forEach(entry => {
      const div = document.createElement('div');
      div.className = 'autocomplete-item';
      const countLabel = entry.count === 1 ? '1 bill' : `${entry.count} bills`;
      div.innerHTML = `
        <span>👤 ${escapeHTML(entry.name)}</span>
        <span class="autocomplete-price-tag">${escapeHTML(countLabel)}</span>
      `;
      div.addEventListener('click', (e) => {
        e.stopPropagation();
        if (customerNameInput) customerNameInput.value = entry.name;
        closeCustomerAutocomplete();
      });
      customerAutocompleteList.appendChild(div);
    });

    customerAutocompleteMenu.classList.remove('hidden');
  };

  const closeAutocompletePopup = () => {
    if (autocompleteMenu) autocompleteMenu.classList.add('hidden');
    activeAutocompleteRowId = null;
  };

  const showAutocompleteSuggestions = (rowId, query, inputEl) => {
    const prof = getActiveProfile();
    if (!prof || !prof.catalog || !autocompleteMenu || !autocompleteList) return;
    
    const matches = Object.keys(prof.catalog).filter(k => k.toLowerCase().includes(query.toLowerCase().trim()));
    if (matches.length === 0 || query.trim() === '') {
      closeAutocompletePopup();
      return;
    }

    activeAutocompleteRowId = rowId;
    autocompleteList.innerHTML = '';
    matches.slice(0, 8).forEach(matchKey => {
      const itemData = prof.catalog[matchKey];
      const div = document.createElement('div');
      div.className = 'autocomplete-item';
      div.innerHTML = `
        <span>${escapeHTML(matchKey)}</span>
        <span class="autocomplete-price-tag">₹${safeAmount(itemData.price)}</span>
      `;
      div.addEventListener('click', (e) => {
        e.stopPropagation();
        const row = itemizedRows.find(r => r.id === rowId);
        if (row) {
          row.name = matchKey;
          row.price = itemData.price || 0;
          const rowEl = document.getElementById(`item_row_${rowId}`);
          if (rowEl) {
            rowEl.querySelector('.item-name-input').value = row.name;
            rowEl.querySelector('.item-price-input').value = row.price;
          }
          updateItemizedTotals();
        }
        closeAutocompletePopup();
      });
      autocompleteList.appendChild(div);
    });

    // Position relative inside itemized section
    const secRect = itemizedSection.getBoundingClientRect();
    const inpRect = inputEl.getBoundingClientRect();
    autocompleteMenu.style.top = `${inpRect.bottom - secRect.top + 4}px`;
    autocompleteMenu.style.left = '16px';
    autocompleteMenu.style.right = '16px';
    autocompleteMenu.classList.remove('hidden');
  };

  const renderItemRows = () => {
    if (!itemRowsContainer) return;
    itemRowsContainer.innerHTML = '';

    itemizedRows.forEach((row, idx) => {
      const serialNo = idx + 1;
      const rowDiv = document.createElement('div');
      rowDiv.className = 'item-row';
      rowDiv.id = `item_row_${row.id}`;
      rowDiv.innerHTML = `
        <div class="item-name-group">
          <span class="item-sn-badge" title="Item #${serialNo}" aria-label="Item serial number ${serialNo}">${serialNo}</span>
          <input type="text" class="item-name-input" name="item_name_${row.id}" aria-label="Item ${serialNo} name" placeholder="Item Name (e.g. Latte)" value="${escapeHTML(row.name)}" enterkeyhint="next" autocomplete="off">
        </div>
        <div class="item-qty-wrapper" data-label="Qty">
          <input type="text" inputmode="decimal" class="item-qty-input" name="item_qty_${row.id}" aria-label="Item quantity" value="${safeAmount(row.qty, 1)}" placeholder="1" enterkeyhint="next" autocomplete="off">
        </div>
        <div class="item-price-wrapper" data-label="Price (₹)">
          <input type="text" inputmode="decimal" class="item-price-input" name="item_price_${row.id}" aria-label="Item price" placeholder="0" value="${safeAmount(row.price) || ''}" enterkeyhint="next" autocomplete="off">
        </div>
        <span class="item-row-total">₹0</span>
        <button type="button" class="btn-del-row" title="Delete Row">×</button>
      `;

      const nameInp = rowDiv.querySelector('.item-name-input');
      const qtyInp = rowDiv.querySelector('.item-qty-input');
      const priceInp = rowDiv.querySelector('.item-price-input');
      const delBtn = rowDiv.querySelector('.btn-del-row');

      // Auto-select text on focus so user doesn't have to manually backspace default values on mobile touchscreens
      [nameInp, qtyInp, priceInp].forEach(inp => {
        inp.addEventListener('focus', function() {
          setTimeout(() => { this.select(); }, 10);
          this.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });

      nameInp.addEventListener('input', (e) => {
        row.name = e.target.value;
        showAutocompleteSuggestions(row.id, row.name, nameInp);
        updateItemizedTotals();
      });
      nameInp.addEventListener('focus', () => {
        if (row.name.trim()) showAutocompleteSuggestions(row.id, row.name, nameInp);
      });

      qtyInp.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        row.qty = val === '' ? 0 : (parseFloat(val) || 0);
        updateItemizedTotals();
      });
      qtyInp.addEventListener('blur', (e) => {
        if (e.target.value.trim() === '' || isNaN(parseFloat(e.target.value)) || row.qty <= 0) {
          row.qty = 1;
          e.target.value = '1';
          updateItemizedTotals();
        }
      });

      priceInp.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        row.price = val === '' ? 0 : (parseFloat(val) || 0);
        updateItemizedTotals();
      });
      priceInp.addEventListener('blur', (e) => {
        if (row.price === 0 && e.target.value.trim() === '') {
          e.target.value = '';
        } else {
          e.target.value = safeAmount(row.price);
        }
      });

      delBtn.addEventListener('click', () => {
        const wasLocked = Boolean(amountInput && amountInput.readOnly);
        itemizedRows = itemizedRows.filter(r => r.id !== row.id);
        if (wasLocked && !itemizedRows.some(r => r.name.trim() || r.price > 0)) {
          amountInput.value = '';
        }
        renderItemRows();
        updateItemizedTotals();
      });

      itemRowsContainer.appendChild(rowDiv);
    });

    updateItemizedTotals();
  };

  const addItemRow = (customName = '', customQty = 1, customPrice = 0) => {
    const newId = Date.now() + Math.floor(Math.random() * 1000);
    itemizedRows.push({
      id: newId,
      name: customName,
      qty: customQty,
      price: customPrice
    });
    renderItemRows();
  };

  if (addItemRowBtn) {
    addItemRowBtn.addEventListener('click', () => addItemRow());
  }
  if (clearItemsBtn) {
    clearItemsBtn.addEventListener('click', () => {
      const wasLocked = Boolean(amountInput && amountInput.readOnly);
      itemizedRows = [];
      if (wasLocked) amountInput.value = '';
      addItemRow();
      closeAutocompletePopup();
    });
  }

  document.addEventListener('click', (e) => {
    if (autocompleteMenu && !e.target.closest('.autocomplete-menu') && !e.target.closest('.item-name-input')) {
      closeAutocompletePopup();
    }
    if (customerAutocompleteMenu && !e.target.closest('#customerNameGroup')) {
      closeCustomerAutocomplete();
    }
  });

  // ============================================
  // Input Validation & Error Display
  // ============================================

  const showError = (groupId, errorId, message) => {
    const group = document.getElementById(groupId);
    const error = document.getElementById(errorId);
    if (group) group.classList.add('error');
    if (error) error.textContent = message;
  };

  const clearError = (groupId) => {
    const group = document.getElementById(groupId);
    if (group) group.classList.remove('error');
  };

  const clearAllErrors = () => {
    document.querySelectorAll('.input-group').forEach(g => g.classList.remove('error'));
  };

  const validate = () => {
    let isValid = true;
    clearAllErrors();

    const name = nameInput.value.trim();
    if (!name || name.length < 2) {
      showError('nameGroup', 'nameError', 'Please enter a payee name (2+ characters)');
      isValid = false;
    }

    const upiId = upiInput.value.trim().toLowerCase();
    if (!upiId || !UPI_REGEX.test(upiId)) {
      showError('upiGroup', 'upiError', 'Enter a valid UPI ID (e.g. merchant@icici)');
      isValid = false;
    }

    const amount = amountInput.value.trim();
    if (amount) {
      const num = parseFloat(amount);
      if (isNaN(num) || num <= 0 || num > 500000) {
        showError('amountGroup', 'amountError', 'Enter a valid amount between ₹1 and ₹5,00,000');
        isValid = false;
      }
    }

    const calc = getBillCalculation();
    if (calc.deliveryEnabled && (calc.rawDeliveryFee > 500000 || calc.finalTotal > 500000)) {
      showError('amountGroup', 'amountError', 'Total payable amount (including delivery & round up) cannot exceed ₹5,00,000');
      isValid = false;
    }

    return isValid;
  };

  // ============================================
  // QR Code & Placard Generation
  // ============================================

  const syncCustomerToProfile = (prof, customerName) => {
    const clean = (customerName || '').trim();
    if (!prof || !clean) return;
    if (!prof.customers || typeof prof.customers !== 'object') prof.customers = {};
    const existingCustKey = Object.keys(prof.customers).find(k => k.toLowerCase() === clean.toLowerCase());
    const storeKey = existingCustKey || clean;
    const prevMeta = prof.customers[storeKey] || { count: 0, lastUsed: 0 };
    if (existingCustKey || Object.keys(prof.customers).length < 500) {
      prof.customers[storeKey] = {
        count: Math.max(0, Number(prevMeta.count || 0)) + 1,
        lastUsed: Date.now()
      };
    }
    const idx = platformState.profiles.findIndex(p => p.id === prof.id);
    if (idx !== -1) platformState.profiles[idx].customers = prof.customers;
  };

  // ============================================
  // Accessible Copy-to-Clipboard Utility
  // (follows Modern Web Guidance copy-button pattern)
  // ============================================
  const copyTimers = new WeakMap();
  let lastCopyAnnouncement = '';

  const legacyCopy = (text) => {
    const previousFocus = document.activeElement;
    const field = Object.assign(document.createElement('textarea'), { value: text });
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
    document.body.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } finally {
      field.remove();
      previousFocus?.focus?.({ preventScroll: true });
    }
  };

  const reportCopyResult = (buttonEl, ok, okLabel = 'Copied', failLabel = 'Copy failed') => {
    if (!buttonEl) return;
    const tip = buttonEl.nextElementSibling && buttonEl.nextElementSibling.matches('.copy-tip')
      ? buttonEl.nextElementSibling
      : null;
    clearTimeout(copyTimers.get(buttonEl));
    buttonEl.removeAttribute('data-copied');
    buttonEl.removeAttribute('data-failed');

    let message = ok ? okLabel : failLabel;
    if (message === lastCopyAnnouncement) message += '\u00A0';
    lastCopyAnnouncement = message;

    if (tip) tip.textContent = '';
    void buttonEl.offsetWidth;
    buttonEl.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    if (tip) {
      requestAnimationFrame(() => { tip.textContent = message; });
    }
    copyTimers.set(buttonEl, setTimeout(() => {
      buttonEl.removeAttribute('data-copied');
      buttonEl.removeAttribute('data-failed');
      if (tip) tip.textContent = '';
    }, 2000));
  };

  const copyTextWithFeedback = async (text, buttonEl, okLabel = 'Copied') => {
    const cleanText = String(text ?? '').trim();
    if (!cleanText) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(cleanText);
      } else if (!legacyCopy(cleanText)) {
        throw new Error('Copy failed');
      }
      reportCopyResult(buttonEl, true, okLabel);
      navigator.vibrate?.(10);
      return true;
    } catch {
      const ok = legacyCopy(cleanText);
      reportCopyResult(buttonEl, ok, okLabel, 'Copy failed');
      return ok;
    }
  };

  // ============================================
  // Shared UPI URL, QR & WhatsApp Message Builders
  // ============================================

  const buildUpiUrl = ({ upiId, name, amount = 0, note = '' }) => {
    const numericAmount = parseFloat(amount || 0);
    const hasFixedAmount = Number.isFinite(numericAmount) && numericAmount > 0;
    let url = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(name)}&cu=INR`;
    if (hasFixedAmount) url += `&am=${numericAmount.toFixed(2)}`;
    if (note) url += `&tn=${encodeURIComponent(note)}`;
    return url;
  };

  const shouldIncludeWaInstructions = () => {
    return toggleWaInstructions
      ? toggleWaInstructions.checked
      : (localStorage.getItem('upi_wa_include_instructions') !== 'false');
  };

  const buildQrInstructionsBlock = () => {
    if (!shouldIncludeWaInstructions()) return '';
    return `\n\n📲 *How to Pay from This Phone:*\n\n*Method 1: Direct Share (Fastest)* ⚡\n1️⃣ Tap the image above for full screen.\n2️⃣ Tap the three dots (⠇) at the top right.\n3️⃣ Tap 'Share' from the menu.\n4️⃣ Select your preferred UPI app (GPay, PhonePe, Paytm, etc.) to pay!\n\n*Method 2: Scan via Gallery* 🖼️\n1️⃣ Save/download this picture to your Gallery.\n2️⃣ Open your preferred UPI app (GPay / PhonePe / Paytm / BHIM).\n3️⃣ Tap 'Scan QR' on the home screen.\n4️⃣ Tap the 'Gallery' / 'Upload from Photos' icon and select this picture!`;
  };

  const buildUpiOnlyInstructionsBlock = (amountText) => {
    if (!shouldIncludeWaInstructions()) return '';
    const amountStep = amountText && amountText !== 'any amount' ? `Enter *${amountText}* and complete payment.` : 'Enter the amount and complete payment.';
    return `\n\n📲 *How to Pay via UPI ID:*\n1️⃣ Copy the UPI ID above.\n2️⃣ Open GPay, PhonePe, Paytm or BHIM.\n3️⃣ Tap *Pay UPI ID / Send to UPI ID* and paste it.\n4️⃣ Confirm payee name, then ${amountStep}`;
  };

  const formatSplitItemLine = (item, idx) => {
    if (item.isSplitShare) {
      return `${idx + 1}. ${item.name} = ₹${formatInr(item.shareAmount ?? item.price)}`;
    }
    return `${idx + 1}. ${item.qty}x ${item.name} (@ ₹${formatInr(item.price)}) = ₹${formatInr(roundToTwo(item.qty * item.price))}`;
  };

  const buildItemsBlock = ({ baseAmount = 0, deliveryFee = 0, roundUpDelta = 0, amount = 0, items = [] }, heading = 'Bill Summary') => {
    const hasDelivery = Number(deliveryFee || 0) > 0;
    const hasRoundUp = Number(roundUpDelta || 0) > 0;
    const hasAdjustments = hasDelivery || hasRoundUp;

    if (items && items.length > 0) {
      const itemLines = items.map((i, idx) => formatSplitItemLine(i, idx)).join('\n');
      const adjustmentLines = hasAdjustments
        ? `\n• Subtotal: ₹${formatInr(baseAmount || 0)}` +
          (hasDelivery ? `\n• 🚚 Delivery Fee: ₹${formatInr(deliveryFee)}` : '') +
          (hasRoundUp ? `\n• 🪙 Round Up: +₹${Number(roundUpDelta).toFixed(2)}` : '')
        : '';
      return `\n\n📋 *${heading === 'Bill Summary' ? 'Itemized Bill Summary' : heading}:*\n${itemLines}${adjustmentLines}` +
        `\n-----------------------------\n*Grand Total: ₹${formatInr(amount || 0)}*`;
    }
    if (hasAdjustments) {
      return `\n\n📋 *${heading}:*\n• Bill Amount: ₹${formatInr(baseAmount || 0)}` +
        (hasDelivery ? `\n• 🚚 Delivery Fee: ₹${formatInr(deliveryFee)}` : '') +
        (hasRoundUp ? `\n• 🪙 Round Up: +₹${Number(roundUpDelta).toFixed(2)}` : '') +
        `\n-----------------------------\n*Grand Total: ₹${formatInr(amount || 0)}*`;
    }
    return '';
  };

  /** Build customer-facing text-only UPI payment message (NEVER includes customerName). */
  const buildUpiOnlyMessage = (data) => {
    const { name, upiId, amount, note } = data;
    const hasFixed = parseFloat(amount || 0) > 0;
    const amountText = hasFixed ? `₹${formatInr(amount)}` : 'any amount';
    const noteText = note && note.trim() ? `\n📝 *Note:* ${note.trim()}` : '';
    const itemsBlock = buildItemsBlock(data);
    const instructionBlock = buildUpiOnlyInstructionsBlock(amountText);
    return `💰 Pay ${amountText} to ${name}\nUPI ID: ${upiId}${noteText}${itemsBlock}${instructionBlock}`;
  };

  /** Build customer-facing split summary overview (NEVER includes customerName). */
  const buildSplitSummaryMessage = (data) => {
    const { name, upiId, amount, note, splitParts = [], splitCap = 1999 } = data;
    const noteText = note && note.trim() ? `\n📝 *Note:* ${note.trim()}` : '';
    const partLines = splitParts.map(part => {
      const descParts = [];
      if (part.items && part.items.length > 0) {
        descParts.push(part.items.map(i => i.isSplitShare ? i.name : `${i.qty}x ${i.name}`).join(', '));
      }
      if ((part.deliveryFee || 0) > 0) descParts.push(`Delivery ₹${formatInr(part.deliveryFee)}`);
      if ((part.roundUpDelta || 0) > 0) descParts.push(`Round Up +₹${Number(part.roundUpDelta).toFixed(2)}`);
      const detail = descParts.length > 0 ? ` — ${descParts.join(' + ')}` : '';
      return `• *Part ${part.partNumber}/${part.totalParts}:* ₹${formatInr(part.amount)}${detail}`;
    }).join('\n');

    return `✂️ *Split Payment Plan (${splitParts.length} parts, ≤ ₹${formatInr(splitCap)} each)*\n` +
      `💰 Total: ₹${formatInr(amount || 0)} to ${name}\n` +
      `UPI ID: ${upiId}${noteText}\n\n${partLines}\n\n` +
      `I will share each QR code one by one so every payment works smoothly in your UPI app.`;
  };

  /** Build customer-facing WhatsApp message for one split QR part (NEVER includes customerName). */
  const buildSplitPartMessage = (data, part) => {
    const { name, note } = data;
    const noteText = note && note.trim() ? `\n📝 *Note:* ${note.trim()}` : '';
    const lines = [];
    if (part.items && part.items.length > 0) {
      part.items.forEach((it, idx) => lines.push(formatSplitItemLine(it, idx)));
    }
    if ((part.deliveryFee || 0) > 0) lines.push(`• 🚚 Delivery Fee: ₹${formatInr(part.deliveryFee)}`);
    if ((part.roundUpDelta || 0) > 0) lines.push(`• 🪙 Round Up: +₹${Number(part.roundUpDelta).toFixed(2)}`);
    const detailBlock = lines.length > 0
      ? `\n\n📋 *Included in Part ${part.partNumber}/${part.totalParts}:*\n${lines.join('\n')}`
      : '';
    const instructionBlock = buildQrInstructionsBlock();
    return `💰 *Part ${part.partNumber} of ${part.totalParts}* — Pay ₹${formatInr(part.amount)} to ${name}${noteText}${detailBlock}\n\n(Total Bill: ₹${formatInr(data.amount || 0)})${instructionBlock}`;
  };

  const createStyledQR = (upiUrl, themeColor, logoDataUri) => {
    const themeCol = safeThemeColor(themeColor);
    const logoUri = safeLogoDataUri(logoDataUri);
    return new QRCodeStyling({
      width: 260,
      height: 260,
      type: 'canvas',
      data: upiUrl,
      image: logoUri,
      imageOptions: {
        crossOrigin: 'anonymous',
        margin: 6,
        imageSize: 0.35
      },
      dotsOptions: {
        color: '#1a1a2e',
        type: 'rounded'
      },
      backgroundOptions: {
        color: '#ffffff'
      },
      cornersSquareOptions: {
        color: themeCol,
        type: 'extra-rounded'
      },
      cornersDotOptions: {
        color: themeCol,
        type: 'dot'
      },
      qrOptions: {
        errorCorrectionLevel: 'Q'
      }
    });
  };

  const setActiveOutputView = (mode) => {
    currentOutputMode = mode;
    if (qrSingleView) qrSingleView.classList.toggle('hidden', mode !== 'qr');
    if (upiOnlyView) upiOnlyView.classList.toggle('hidden', mode !== 'upi-only');
    if (splitPlanView) splitPlanView.classList.toggle('hidden', mode !== 'split');
  };

  const finishGenerateFeedback = (mode, options) => {
    const delay = options.showButtonFeedback ? 350 : 60;
    setTimeout(() => {
      qrSection.classList.add('visible');
      if (options.scroll !== false) {
        setTimeout(() => {
          qrSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }

      if (options.showButtonFeedback && generateBtn && generateBtnText) {
        generateBtn.classList.remove('loading');
        generateBtn.classList.add('success');
        generateBtnText.textContent = mode === 'upi-only'
          ? '✓ UPI Message Ready!'
          : (mode === 'split' ? '✓ Split QR Plan Ready!' : '✓ Placard Generated!');

        setTimeout(() => {
          generateBtn.classList.remove('success');
          generateBtnText.textContent = getGenerateButtonDefaultLabel();
        }, 2500);
      }
    }, delay);
  };

  // ============================================
  // Composite Canvas (Placard Export for Single & Split QRs)
  // ============================================

  const buildPlacardCanvas = (qrCanvas, placardData, extra = {}) => {
    if (!qrCanvas) return null;

    const activeProf = getActiveProfile() || {};
    const themeCol = safeThemeColor(placardData.themeColor || activeProf.themeColor || '#00B86B');
    const name = placardData.name || 'Merchant Payment';
    const upiId = placardData.upiId || '';
    const hasNote = Boolean(placardData.note && placardData.note.trim());
    const partBadge = extra.partBadge || '';
    const hasBadge = Boolean(partBadge);

    const totalWidth = 360;
    const badgeOffset = hasBadge ? 34 : 0;
    const headerHeight = (hasNote ? 148 : 120) + badgeOffset;
    const qrSectionHeight = 290;
    const bottomSectionHeight = 190;
    const totalHeight = headerHeight + qrSectionHeight + bottomSectionHeight;
    const padding = 40;
    const scale = 2;

    const canvas = document.createElement('canvas');
    canvas.width = totalWidth * scale;
    canvas.height = totalHeight * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, totalWidth, totalHeight);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (hasBadge) {
      ctx.font = '700 12px Inter, system-ui, -apple-system, sans-serif';
      const pillW = Math.min(totalWidth - 48, ctx.measureText(partBadge).width + 26);
      const pillX = (totalWidth - pillW) / 2;
      const pillY = 14;
      ctx.fillStyle = themeCol;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, 24, 12);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(partBadge, totalWidth / 2, pillY + 12.5);
    }

    // Header
    ctx.fillStyle = '#1a1a2e';
    ctx.font = '700 20px Inter, system-ui, -apple-system, sans-serif';
    ctx.fillText(name, totalWidth / 2, 36 + badgeOffset);

    ctx.fillStyle = '#6b6b80';
    ctx.font = '500 14px Inter, system-ui, -apple-system, sans-serif';
    ctx.fillText(upiId, totalWidth / 2, 62 + badgeOffset);

    const hasAmount = placardData.amount && parseFloat(placardData.amount) > 0;
    const amountStr = hasAmount ? `Amount: ₹${formatInr(placardData.amount)}` : 'Amount: Any Amount';
    ctx.fillStyle = hasAmount ? '#00965e' : '#4a4a5a';
    ctx.font = hasAmount ? '700 17px Inter, system-ui, -apple-system, sans-serif' : '600 15px Inter, system-ui, -apple-system, sans-serif';
    ctx.fillText(amountStr, totalWidth / 2, 90 + badgeOffset);

    if (hasNote) {
      ctx.fillStyle = '#555568';
      ctx.font = '500 13px Inter, system-ui, -apple-system, sans-serif';
      let noteText = `📝 Note: ${placardData.note.trim()}`;
      if (ctx.measureText(noteText).width > totalWidth - 48) {
        while (noteText.length > 0 && ctx.measureText(noteText + '...').width > totalWidth - 48) {
          noteText = noteText.slice(0, -1);
        }
        noteText += '...';
      }
      ctx.fillText(noteText, totalWidth / 2, 118 + badgeOffset);
    }

    ctx.strokeStyle = '#e8e8ee';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padding, headerHeight);
    ctx.lineTo(totalWidth - padding, headerHeight);
    ctx.stroke();

    const qrDrawW = Math.min(260, qrCanvas.width);
    const qrDrawH = Math.min(260, qrCanvas.height);
    const qrX = (totalWidth - qrDrawW) / 2;
    const qrY = headerHeight + 15;
    ctx.drawImage(qrCanvas, qrX, qrY, qrDrawW, qrDrawH);

    const bottomDivY = qrY + qrDrawH + 15;
    ctx.beginPath();
    ctx.moveTo(padding, bottomDivY);
    ctx.lineTo(totalWidth - padding, bottomDivY);
    ctx.stroke();

    ctx.fillStyle = '#1a1a2e';
    ctx.font = '700 15px Inter, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('📲 Scan this QR code to pay', totalWidth / 2, bottomDivY + 26);

    const drawStep = (y, numberText, stepText) => {
      const circleX = padding + 10;
      ctx.fillStyle = themeCol;
      ctx.beginPath();
      ctx.arc(circleX, y, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px Inter, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(numberText, circleX, y + 1);

      ctx.fillStyle = '#333344';
      ctx.font = '500 12.5px Inter, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(stepText, circleX + 18, y + 1);
    };

    drawStep(bottomDivY + 58, '1', 'Open any UPI app (GPay, PhonePe, Paytm)');
    drawStep(bottomDivY + 88, '2', 'Tap Scan QR and scan this image');

    const subDivY = bottomDivY + 114;
    ctx.strokeStyle = '#f0f0f5';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, subDivY);
    ctx.lineTo(totalWidth - padding, subDivY);
    ctx.stroke();

    ctx.fillStyle = themeCol;
    ctx.font = '700 13px Inter, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('📱 Received on WhatsApp?', totalWidth / 2, subDivY + 22);

    ctx.fillStyle = '#555568';
    ctx.font = '500 11.5px Inter, system-ui, -apple-system, sans-serif';
    ctx.fillText('Long press image → Tap Share → Select your UPI app', totalWidth / 2, subDivY + 42);

    return canvas;
  };

  const getCompositeCanvas = () => {
    const qrCanvas = qrInner ? qrInner.querySelector('canvas') : null;
    return buildPlacardCanvas(qrCanvas, currentData);
  };

  const shareQrCanvasOnWhatsApp = async ({ canvas, qrInstance, filename, title, shareText, fallbackText, buttonEl }) => {
    try {
      if (canvas && navigator.canShare && navigator.share) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (blob) {
          const file = new File([blob], filename, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ title, text: shareText, files: [file] });
            return;
          }
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.warn('Web Share API fallback:', err);
    }

    if (canvas) {
      try {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (blob) {
          if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          }
          const link = document.createElement('a');
          link.download = filename;
          link.href = URL.createObjectURL(blob);
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 2000);
        }
      } catch (err) {
        console.warn('Clipboard/download fallback error:', err);
      }
    } else if (qrInstance) {
      qrInstance.download({ name: filename.replace(/\.png$/i, ''), extension: 'png' });
    }

    if (buttonEl) {
      const btnSpan = buttonEl.querySelector('span');
      const origText = btnSpan ? btnSpan.textContent : 'Share on WhatsApp';
      if (btnSpan) btnSpan.textContent = '✓ Image Copied! Paste in WhatsApp';
      buttonEl.classList.add('success');
      setTimeout(() => {
        if (btnSpan) btnSpan.textContent = origText;
        buttonEl.classList.remove('success');
      }, 4000);
    }

    window.open(`https://wa.me/?text=${encodeURIComponent(fallbackText)}`, '_blank');
  };

  // ============================================
  // Render Views: Single QR, UPI ID Only & Split Plan
  // ============================================

  const refreshUpiOnlyPreview = () => {
    if (!upiOnlyMessagePreview || currentOutputMode !== 'upi-only') return;
    upiOnlyMessagePreview.textContent = buildUpiOnlyMessage(currentData);
  };

  const renderUpiOnlyView = (payload, options = {}) => {
    const {
      name,
      upiId,
      baseAmount = 0,
      deliveryFee = 0,
      roundUpEnabled = false,
      roundUpDelta = 0,
      amount = '',
      note = '',
      items = [],
      themeColor = '#00B86B',
      logoDataUri = null
    } = payload;

    const numericAmount = parseFloat(amount || 0);
    const hasFixedAmount = Number.isFinite(numericAmount) && numericAmount > 0;

    currentQR = null;
    currentSplitInstances = [];
    currentData = {
      name,
      upiId,
      baseAmount,
      deliveryFee,
      roundUpEnabled,
      roundUpDelta,
      amount: hasFixedAmount ? String(roundToTwo(numericAmount)) : '',
      note,
      themeColor: safeThemeColor(themeColor),
      logoDataUri: safeLogoDataUri(logoDataUri),
      items: Array.isArray(items) ? items : [],
      paymentMode: 'upi-only',
      splitCap: null,
      splitParts: []
    };

    if (upiOnlyAutoBadge) {
      upiOnlyAutoBadge.classList.toggle('hidden', !(numericAmount > UPI_GALLERY_LIMIT));
    }
    if (upiOnlyName) upiOnlyName.textContent = name;
    if (upiOnlyAmount) {
      upiOnlyAmount.textContent = hasFixedAmount ? `₹${formatInr(numericAmount)}` : 'Any Amount';
    }
    if (upiOnlyNote) {
      if (note && note.trim()) {
        upiOnlyNote.textContent = `📝 Note: ${note.trim()}`;
        upiOnlyNote.classList.remove('hidden');
      } else {
        upiOnlyNote.textContent = '';
        upiOnlyNote.classList.add('hidden');
      }
    }
    if (upiOnlyIdValue) upiOnlyIdValue.textContent = upiId;
    if (copyUpiAmountBtn && copyUpiAmountBtn.parentElement) {
      copyUpiAmountBtn.parentElement.classList.toggle('hidden', !hasFixedAmount);
    }

    setActiveOutputView('upi-only');
    refreshUpiOnlyPreview();
    finishGenerateFeedback('upi-only', options);
  };

  const renderSplitPlanView = (payload, options = {}) => {
    const {
      name,
      upiId,
      baseAmount = 0,
      deliveryFee = 0,
      roundUpEnabled = false,
      roundUpDelta = 0,
      amount = '',
      note = '',
      items = [],
      themeColor = '#00B86B',
      logoDataUri = null
    } = payload;

    const numericAmount = roundToTwo(parseFloat(amount || 0));
    const cap = normalizeSplitCap(payload.splitCap ?? activeSplitCap);
    activeSplitCap = cap;

    const parts = Array.isArray(payload.splitParts) && payload.splitParts.length > 0
      ? payload.splitParts.map((part, idx, arr) => ({
          ...part,
          partNumber: part.partNumber || idx + 1,
          totalParts: part.totalParts || arr.length
        }))
      : computeSplitPlan(
          { baseSubtotal: baseAmount, deliveryFee, roundUpDelta, finalTotal: numericAmount },
          items,
          cap
        );

    currentQR = null;
    currentSplitInstances = [];
    currentData = {
      name,
      upiId,
      baseAmount,
      deliveryFee,
      roundUpEnabled,
      roundUpDelta,
      amount: String(numericAmount),
      note,
      themeColor: safeThemeColor(themeColor),
      logoDataUri: safeLogoDataUri(logoDataUri),
      items: Array.isArray(items) ? items : [],
      paymentMode: 'split',
      splitCap: cap,
      splitParts: parts
    };

    if (splitSummaryCapBadge) splitSummaryCapBadge.textContent = `Cap: ₹${formatInr(cap)}`;
    if (splitSummaryMeta) {
      splitSummaryMeta.textContent = `Total ₹${formatInr(numericAmount)} split into ${parts.length} payment${parts.length === 1 ? '' : 's'} (every QR ≤ ₹${formatInr(cap)})`;
    }
    syncSplitCapButtonsUI();

    if (splitPartsContainer) {
      splitPartsContainer.innerHTML = '';

      parts.forEach((part) => {
        const partNote = note && note.trim()
          ? `Part ${part.partNumber}/${part.totalParts} - ${note.trim()}`
          : `Part ${part.partNumber}/${part.totalParts}`;
        const partUpiUrl = buildUpiUrl({ upiId, name, amount: part.amount, note: partNote });

        const itemLines = [];
        (part.items || []).forEach((it, idx) => {
          itemLines.push(
            it.isSplitShare
              ? `${idx + 1}. ${it.name} — ₹${formatInr(it.shareAmount ?? it.price)}`
              : `${idx + 1}. ${it.qty}x ${it.name} (@₹${formatInr(it.price)}) = ₹${formatInr(roundToTwo(it.qty * it.price))}`
          );
        });
        if ((part.deliveryFee || 0) > 0) itemLines.push(`🚚 Delivery Fee: +₹${formatInr(part.deliveryFee)}`);
        if ((part.roundUpDelta || 0) > 0) itemLines.push(`🪙 Round Up: +₹${Number(part.roundUpDelta).toFixed(2)}`);

        const card = document.createElement('article');
        card.className = 'split-part-card';
        card.setAttribute('data-part-number', String(part.partNumber));
        card.innerHTML = `
          <div class="split-part-header">
            <span class="split-part-badge">Part ${part.partNumber} of ${part.totalParts}</span>
            <strong class="split-part-amount">₹${formatInr(part.amount)}</strong>
          </div>
          ${itemLines.length > 0 ? `<ul class="split-part-items">${itemLines.map(line => `<li>${escapeHTML(line)}</li>`).join('')}</ul>` : ''}
          <div class="qr-container split-qr-container">
            <div class="qr-header">
              <p class="qr-name-label">${escapeHTML(name)}</p>
              <p class="qr-upi-label">${escapeHTML(upiId)}</p>
              <p class="qr-card-amount">Amount: ₹${formatInr(part.amount)}</p>
              <p class="qr-card-note" style="display:inline-block;">📝 ${escapeHTML(partNote)}</p>
            </div>
            <div class="qr-divider"></div>
            <div class="qr-inner split-qr-mount"></div>
          </div>
          <div class="split-part-actions">
            <button type="button" class="btn-whatsapp btn-split-wa">
              <span>Share Part ${part.partNumber}/${part.totalParts} on WhatsApp</span>
            </button>
            <div class="split-part-secondary-actions">
              <button type="button" class="btn-download btn-split-dl">
                <span>Download PNG</span>
              </button>
              <div class="copy-action-wrap">
                <button type="button" class="btn-download btn-copy-secondary btn-split-copy-upi" aria-label="Copy UPI ID for part ${part.partNumber}">
                  <span class="copy-btn-label">Copy UPI ID</span>
                </button>
                <span class="copy-tip" role="status"></span>
              </div>
            </div>
          </div>
        `;

        const qrMount = card.querySelector('.split-qr-mount');
        const qrInstance = createStyledQR(partUpiUrl, themeColor, logoDataUri);
        if (qrMount) qrInstance.append(qrMount);

        const partPlacardData = {
          name,
          upiId,
          amount: String(roundToTwo(part.amount)),
          note: partNote,
          themeColor: safeThemeColor(themeColor)
        };
        currentSplitInstances.push({ qrInstance, qrMount, part, partPlacardData });

        const waBtn = card.querySelector('.btn-split-wa');
        if (waBtn) {
          waBtn.addEventListener('click', async () => {
            navigator.vibrate?.(25);
            const qrCanvas = qrMount ? qrMount.querySelector('canvas') : null;
            const canvas = buildPlacardCanvas(qrCanvas, partPlacardData, {
              partBadge: `PART ${part.partNumber} OF ${part.totalParts}`
            });
            const shareText = buildSplitPartMessage(currentData, part);
            const fallbackText = `${shareText}\nUPI ID: ${upiId}`;
            await shareQrCanvasOnWhatsApp({
              canvas,
              qrInstance,
              filename: `PayQR_Part${part.partNumber}of${part.totalParts}_${roundToTwo(part.amount)}.png`,
              title: `Payment QR — Part ${part.partNumber} of ${part.totalParts}`,
              shareText,
              fallbackText,
              buttonEl: waBtn
            });
          });
        }

        const dlBtn = card.querySelector('.btn-split-dl');
        if (dlBtn) {
          dlBtn.addEventListener('click', () => {
            navigator.vibrate?.(25);
            const qrCanvas = qrMount ? qrMount.querySelector('canvas') : null;
            const canvas = buildPlacardCanvas(qrCanvas, partPlacardData, {
              partBadge: `PART ${part.partNumber} OF ${part.totalParts}`
            });
            const fileName = `PayQR_Part${part.partNumber}of${part.totalParts}_${roundToTwo(part.amount)}`;
            if (canvas) {
              const link = document.createElement('a');
              link.download = `${fileName}.png`;
              link.href = canvas.toDataURL('image/png');
              link.click();
            } else {
              qrInstance.download({ name: fileName, extension: 'png' });
            }
            const sp = dlBtn.querySelector('span');
            if (sp) sp.textContent = '✓ Downloaded!';
            dlBtn.classList.add('success');
            setTimeout(() => {
              if (sp) sp.textContent = 'Download PNG';
              dlBtn.classList.remove('success');
            }, 2000);
          });
        }

        const copyBtn = card.querySelector('.btn-split-copy-upi');
        if (copyBtn) {
          copyBtn.addEventListener('click', () => copyTextWithFeedback(upiId, copyBtn, 'UPI ID copied'));
        }

        splitPartsContainer.appendChild(card);
      });
    }

    setActiveOutputView('split');
    finishGenerateFeedback('split', options);
  };

  /** Render payment output card (Single QR, UPI ID Only, or Split Plan) — never exposes customerName. */
  const renderQRPlacard = (payload, options = {}) => {
    const mode = normalizePaymentMode(payload.paymentMode, 'qr');
    if (mode === 'upi-only') {
      renderUpiOnlyView(payload, options);
      return;
    }
    if (mode === 'split') {
      renderSplitPlanView(payload, options);
      return;
    }

    const {
      name,
      upiId,
      baseAmount = 0,
      deliveryFee = 0,
      roundUpEnabled = false,
      roundUpDelta = 0,
      amount = '',
      note = '',
      items = [],
      themeColor = '#00B86B',
      logoDataUri = null
    } = payload;

    const numericAmount = parseFloat(amount || 0);
    const hasFixedAmount = Number.isFinite(numericAmount) && numericAmount > 0;
    const upiUrl = buildUpiUrl({ upiId, name, amount: hasFixedAmount ? numericAmount : 0, note });

    currentSplitInstances = [];
    currentData = {
      name,
      upiId,
      baseAmount,
      deliveryFee,
      roundUpEnabled,
      roundUpDelta,
      amount: hasFixedAmount ? String(roundToTwo(numericAmount)) : '',
      note,
      upiUrl,
      themeColor: safeThemeColor(themeColor),
      logoDataUri: safeLogoDataUri(logoDataUri),
      items: Array.isArray(items) ? items : [],
      paymentMode: 'qr',
      splitCap: null,
      splitParts: []
    };

    if (options.showButtonFeedback && generateBtn && generateBtnText) {
      generateBtn.classList.add('loading');
      generateBtnText.textContent = 'Generating Placard...';
    }
    qrInner.innerHTML = '';

    currentQR = createStyledQR(upiUrl, themeColor, logoDataUri);
    currentQR.append(qrInner);

    if (qrHighAmountBanner) {
      qrHighAmountBanner.classList.toggle('hidden', !(hasFixedAmount && numericAmount > UPI_GALLERY_LIMIT));
    }

    qrNameLabel.textContent = name;
    qrUpiLabel.textContent = upiId;

    if (hasFixedAmount) {
      qrCardAmount.textContent = `Amount: ₹${formatInr(numericAmount)}`;
      qrCardAmount.classList.remove('any-amount');
    } else {
      qrCardAmount.textContent = 'Amount: Any Amount';
      qrCardAmount.classList.add('any-amount');
    }

    if (note) {
      qrCardNote.textContent = `📝 Note: ${note}`;
      qrCardNote.style.display = 'inline-block';
    } else {
      qrCardNote.textContent = '';
      qrCardNote.style.display = 'none';
    }

    qrAmountText.textContent = hasFixedAmount ? `₹${formatInr(numericAmount)}` : 'Any Amount';
    qrPayeeText.textContent = `Pay to ${name}`;

    setActiveOutputView('qr');
    finishGenerateFeedback('qr', options);
  };

  const generateQR = () => {
    if (!validate()) return;
    navigator.vibrate?.(50);

    const activeProf = getActiveProfile() || { themeColor: '#00B86B', label: 'Main' };
    const name = nameInput.value.trim();
    const upiId = upiInput.value.trim().toLowerCase();
    const calc = getBillCalculation();
    const amount = calc.finalTotal > 0 ? String(calc.finalTotal) : '';
    const note = noteInput.value.trim();
    const activeItems = getActiveItems();

    const effectiveMode = getCurrentEffectiveMode(calc);
    const splitParts = effectiveMode === 'split'
      ? computeSplitPlan(calc, activeItems, activeSplitCap)
      : [];

    renderQRPlacard({
      name,
      upiId,
      baseAmount: calc.baseSubtotal,
      deliveryFee: calc.deliveryFee,
      roundUpEnabled: calc.roundUpEnabled,
      roundUpDelta: calc.roundUpDelta,
      amount,
      note,
      items: activeItems,
      themeColor: activeProf.themeColor || '#00B86B',
      logoDataUri: activeProf.logoDataUri || null,
      paymentMode: effectiveMode,
      splitCap: effectiveMode === 'split' ? activeSplitCap : null,
      splitParts
    }, { showButtonFeedback: true, scroll: true });

    // 1. Auto-save input modifications back into active profile if checked
    if (saveProfileCheck.checked && activeProf.id) {
      const idx = platformState.profiles.findIndex(p => p.id === activeProf.id);
      if (idx !== -1) {
        platformState.profiles[idx].name = name;
        platformState.profiles[idx].upiId = upiId;
      }
    }

    // 2. Automatically learn / override item prices in Smart Catalog
    if (activeProf && activeItems.length > 0) {
      if (!activeProf.catalog) activeProf.catalog = {};
      activeItems.forEach(item => {
        if (item.name && item.price >= 0) {
          activeProf.catalog[item.name] = { price: item.price, count: 1 };
        }
      });
      const idx = platformState.profiles.findIndex(p => p.id === activeProf.id);
      if (idx !== -1) platformState.profiles[idx].catalog = activeProf.catalog;
    }

    const customerName = customerNameInput ? customerNameInput.value.trim() : '';
    if (activeProf && customerName) {
      syncCustomerToProfile(activeProf, customerName);
    }

    // 3. Assign sequential biller invoice number & log 1 parent transaction to Recent Invoices Ledger
    const nextSeq = Math.max(
      1,
      Number(platformState.nextInvoiceSeq || 1),
      (platformState.ledger || []).reduce((max, entry) => Math.max(max, parseInvoiceSeq(entry.invoiceNumber)), 0) + 1
    );
    platformState.nextInvoiceSeq = nextSeq + 1;

    const invoiceLog = {
      id: 'inv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      invoiceNumber: formatInvoiceNumber(nextSeq),
      status: 'pending',
      timestamp: Date.now(),
      profileId: activeProf.id || 'unknown',
      profileName: activeProf.label || 'Store Checkout',
      payeeName: name,
      upiId: upiId,
      baseAmount: calc.baseSubtotal,
      deliveryFee: calc.deliveryFee,
      roundUpEnabled: calc.roundUpEnabled,
      roundUpDelta: calc.roundUpDelta,
      amount: calc.finalTotal > 0 ? calc.finalTotal : 0,
      customerName: customerName,
      note: note,
      paymentMode: effectiveMode,
      splitCap: effectiveMode === 'split' ? activeSplitCap : null,
      splitParts: effectiveMode === 'split' ? JSON.parse(JSON.stringify(splitParts)) : [],
      items: JSON.parse(JSON.stringify(activeItems))
    };

    platformState.ledger.unshift(invoiceLog);
    activeLedgerEntryId = invoiceLog.id;
    if (platformState.ledger.length > MAX_LEDGER_ENTRIES) {
      platformState.ledger.pop();
    }

    savePlatformState();
    document.activeElement?.blur();
  };

  const downloadQR = () => {
    if (!currentQR) return;
    navigator.vibrate?.(30);

    const amount = currentData.amount || 'any';
    const compositeCanvas = getCompositeCanvas();

    if (compositeCanvas) {
      const link = document.createElement('a');
      link.download = `PayQR_${amount}.png`;
      link.href = compositeCanvas.toDataURL('image/png');
      link.click();
    } else {
      currentQR.download({ name: `PayQR_${amount}`, extension: 'png' });
    }

    downloadBtnText.textContent = '✓ Downloaded!';
    downloadBtn.classList.add('success');
    setTimeout(() => {
      downloadBtnText.textContent = 'Download QR Image';
      downloadBtn.classList.remove('success');
    }, 2000);
  };

  // ============================================
  // WhatsApp Sharing & Receipt Formatting
  // ============================================

  const toggleWaInstructions = document.getElementById('toggleWaInstructions');
  const savedWaToggle = localStorage.getItem('upi_wa_include_instructions');
  const includeWaInstructionsInit = savedWaToggle !== 'false';
  if (toggleWaInstructions) {
    toggleWaInstructions.checked = includeWaInstructionsInit;
    toggleWaInstructions.addEventListener('change', (e) => {
      localStorage.setItem('upi_wa_include_instructions', e.target.checked.toString());
      refreshUpiOnlyPreview();
      if (navigator.vibrate) navigator.vibrate(5);
    });
  }

  const shareWhatsApp = async () => {
    if (!currentQR) return;
    navigator.vibrate?.(30);

    const { name, upiId, amount, note } = currentData;
    const amountText = amount ? `₹${formatInr(amount)}` : 'any amount';
    const noteText = note ? `\n📝 *Note:* ${note.trim()}` : '';
    const itemsBlock = buildItemsBlock(currentData);
    const instructionBlock = buildQrInstructionsBlock();

    const shareText = `💰 Pay ${amountText} to ${name}${noteText}${itemsBlock}${instructionBlock}`;
    const fallbackMessage = `💰 Pay ${amountText} to ${name}\nUPI ID: ${upiId}${noteText}${itemsBlock}${instructionBlock}`;
    const compositeCanvas = getCompositeCanvas();

    await shareQrCanvasOnWhatsApp({
      canvas: compositeCanvas,
      qrInstance: currentQR,
      filename: `PayQR_${amount || 'any'}.png`,
      title: 'Payment QR Code',
      shareText,
      fallbackText: fallbackMessage,
      buttonEl: whatsappBtn
    });
  };

  const shareUpiOnlyWhatsApp = async () => {
    if (!currentData.upiId) return;
    navigator.vibrate?.(25);
    const message = buildUpiOnlyMessage(currentData);

    try {
      if (navigator.share) {
        await navigator.share({ title: `Pay ${currentData.name}`, text: message });
        return;
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.warn('Text Web Share fallback:', err);
    }

    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  // ============================================
  // Recent Invoices Ledger Modal (Today Analytics, Range & Status Filters)
  // ============================================

  const LEDGER_TOTAL_MODE_KEY = 'payqr_ledger_total_mode';
  const SEARCH_PLACEHOLDERS = {
    all: '🔍 Search #INV, name, item, ₹...',
    customer: '🔍 Search customer name...',
    item: '🔍 Search item name...',
    invoice: '🔍 Search # (e.g. INV-0001)...',
    note: '🔍 Search note or ₹ amount...'
  };

  let activeLedgerPeriod = 'all';
  let activeLedgerStatus = 'all';
  let activeLedgerSort = 'newest';
  let activeLedgerSearchField = 'all';
  let activeLedgerScope = 'all';
  let isAmountFilterOpen = false;
  let activeLedgerTotalMode = localStorage.getItem(LEDGER_TOTAL_MODE_KEY) === 'paid' ? 'paid' : 'non-void';
  let editingLedgerId = null;
  let lastFilteredLedgerLogs = [];
  let lastDeletedLedgerEntry = null;
  let ledgerSearchTimer = null;

  const isBillIncludedInTotal = (entry, mode = activeLedgerTotalMode) => {
    const status = normalizeLedgerStatus(entry?.status, 'paid');
    return mode === 'paid' ? status === 'paid' : status !== 'void';
  };

  const getLedgerAmountRange = () => {
    const rawMin = ledgerMinAmount ? ledgerMinAmount.value.trim() : '';
    const rawMax = ledgerMaxAmount ? ledgerMaxAmount.value.trim() : '';
    const parsedMin = rawMin !== '' ? parseFloat(rawMin) : NaN;
    const parsedMax = rawMax !== '' ? parseFloat(rawMax) : NaN;
    let minVal = Number.isFinite(parsedMin) ? parsedMin : null;
    let maxVal = Number.isFinite(parsedMax) ? parsedMax : null;
    if (minVal !== null && maxVal !== null && minVal > maxVal) {
      [minVal, maxVal] = [maxVal, minVal];
    }
    return { minVal, maxVal, active: minVal !== null || maxVal !== null };
  };

  const hasActiveLedgerFilter = () => {
    const filterText = ledgerSearchInput ? ledgerSearchInput.value.trim() : '';
    return Boolean(
      activeLedgerPeriod !== 'all' ||
      activeLedgerStatus !== 'all' ||
      activeLedgerScope !== 'all' ||
      getLedgerAmountRange().active ||
      filterText
    );
  };

  const getLedgerFilterSummaryLabel = () => {
    const parts = [];
    if (activeLedgerPeriod === 'today') parts.push('Today');
    else if (activeLedgerPeriod === 'week') parts.push('This Week');
    else if (activeLedgerPeriod === 'month') parts.push('This Month');
    else if (activeLedgerPeriod === 'range') {
      const fromVal = ledgerDateFrom ? ledgerDateFrom.value : '';
      const toVal = ledgerDateTo ? ledgerDateTo.value : '';
      if (fromVal && toVal) parts.push(`${fromVal} to ${toVal}`);
      else if (fromVal) parts.push(`From ${fromVal}`);
      else if (toVal) parts.push(`Until ${toVal}`);
      else parts.push('Date Range');
    }

    if (activeLedgerStatus !== 'all') {
      parts.push(activeLedgerStatus.charAt(0).toUpperCase() + activeLedgerStatus.slice(1));
    }

    const { minVal, maxVal } = getLedgerAmountRange();
    if (minVal !== null && maxVal !== null) parts.push(`₹${formatInr(minVal)}–₹${formatInr(maxVal)}`);
    else if (minVal !== null) parts.push(`≥ ₹${formatInr(minVal)}`);
    else if (maxVal !== null) parts.push(`≤ ₹${formatInr(maxVal)}`);

    if (activeLedgerScope === 'current') {
      const activeProf = getActiveProfile();
      parts.push(activeProf?.label || 'Current Store');
    }

    return parts.length > 0 ? parts.join(' • ') : 'Filtered';
  };

  const syncLedgerToolbarUI = () => {
    if (ledgerSearchField) ledgerSearchField.value = activeLedgerSearchField;
    if (ledgerSearchInput) {
      ledgerSearchInput.placeholder = SEARCH_PLACEHOLDERS[activeLedgerSearchField] || SEARCH_PLACEHOLDERS.all;
    }
    if (btnClearLedgerSearch) {
      const hasQuery = Boolean(ledgerSearchInput && ledgerSearchInput.value.trim());
      btnClearLedgerSearch.classList.toggle('hidden', !hasQuery);
    }
    if (ledgerSortSelect) ledgerSortSelect.value = activeLedgerSort;
    if (ledgerTotalModeSelect) ledgerTotalModeSelect.value = activeLedgerTotalMode;

    document.querySelectorAll('.ledger-quick-filters .filter-pill[data-period]').forEach(pill => {
      pill.classList.toggle('active', pill.getAttribute('data-period') === activeLedgerPeriod);
    });

    document.querySelectorAll('.ledger-quick-filters .filter-pill[data-status]').forEach(pill => {
      pill.classList.toggle('active', pill.getAttribute('data-status') === activeLedgerStatus);
    });

    const amountRange = getLedgerAmountRange();
    if (btnLedgerAmountFilter) {
      btnLedgerAmountFilter.classList.toggle('active', isAmountFilterOpen || amountRange.active);
      if (amountRange.minVal !== null && amountRange.maxVal !== null) {
        btnLedgerAmountFilter.textContent = `₹${formatInr(amountRange.minVal)}–${formatInr(amountRange.maxVal)}`;
      } else if (amountRange.minVal !== null) {
        btnLedgerAmountFilter.textContent = `₹ ≥ ${formatInr(amountRange.minVal)}`;
      } else if (amountRange.maxVal !== null) {
        btnLedgerAmountFilter.textContent = `₹ ≤ ${formatInr(amountRange.maxVal)}`;
      } else {
        btnLedgerAmountFilter.textContent = '₹ Custom';
      }
    }

    if (btnLedgerScopeToggle) {
      const isCurrentStore = activeLedgerScope === 'current';
      const activeProf = getActiveProfile();
      btnLedgerScopeToggle.classList.toggle('active', isCurrentStore);
      btnLedgerScopeToggle.textContent = isCurrentStore
        ? `Store: ${activeProf?.label || 'Current'}`
        : 'All Stores';
    }

    if (ledgerDateRangeBar) {
      ledgerDateRangeBar.classList.toggle('hidden', activeLedgerPeriod !== 'range');
    }
    if (ledgerAmountRangeBar) {
      ledgerAmountRangeBar.classList.toggle('hidden', !isAmountFilterOpen && !amountRange.active);
    }
  };

  const resetLedgerControls = () => {
    activeLedgerPeriod = 'all';
    activeLedgerStatus = 'all';
    activeLedgerSort = 'newest';
    activeLedgerSearchField = 'all';
    activeLedgerScope = 'all';
    isAmountFilterOpen = false;
    editingLedgerId = null;
    if (ledgerSearchInput) ledgerSearchInput.value = '';
    if (ledgerDateFrom) ledgerDateFrom.value = '';
    if (ledgerDateTo) ledgerDateTo.value = '';
    if (ledgerMinAmount) ledgerMinAmount.value = '';
    if (ledgerMaxAmount) ledgerMaxAmount.value = '';
    syncLedgerToolbarUI();
  };

  const ensureDefaultDateRange = () => {
    if (!ledgerDateFrom || !ledgerDateTo) return;
    if (!ledgerDateFrom.value && !ledgerDateTo.value) {
      const now = new Date();
      const weekAgo = new Date(now.getTime());
      weekAgo.setDate(weekAgo.getDate() - 6);
      ledgerDateFrom.value = formatLocalDateKey(weekAgo);
      ledgerDateTo.value = formatLocalDateKey(now);
    }
  };

  const renderLedger = () => {
    if (!ledgerList) return;
    ledgerList.innerHTML = '';
    syncLedgerToolbarUI();

    const allLogs = platformState.ledger || [];
    const filterRaw = ledgerSearchInput ? ledgerSearchInput.value : '';
    const filterText = filterRaw.toLowerCase().trim();
    const normalizedAmtFilter = filterText.replace(/[₹,\s]/g, '');

    // Today-only summary metrics (local calendar date, respecting Total Mode)
    const now = new Date();
    const todayKey = formatLocalDateKey(now);
    const weekStartKey = formatLocalWeekStartKey(now);
    const monthKey = formatLocalMonthKey(now);

    let todayVol = 0;
    let todayBills = 0;
    allLogs.forEach(log => {
      if (formatLocalDateKey(log.timestamp) !== todayKey) return;
      if (!isBillIncludedInTotal(log, activeLedgerTotalMode)) return;
      todayVol += parseFloat(log.amount) || 0;
      todayBills += 1;
    });

    if (dailyRevenueLabel) {
      dailyRevenueLabel.textContent = activeLedgerTotalMode === 'paid' ? "Today's Volume (Paid)" : "Today's Volume";
    }
    if (dailyBillsLabel) {
      dailyBillsLabel.textContent = activeLedgerTotalMode === 'paid' ? "Today's Bills (Paid)" : "Today's Bills";
    }
    if (dailyRevenueText) dailyRevenueText.textContent = `₹${formatInr(todayVol)}`;
    if (dailyBillsCount) dailyBillsCount.textContent = todayBills.toString();

    let logs = [...allLogs];

    // 1. Store Scope Filter
    if (activeLedgerScope === 'current') {
      const activeProf = getActiveProfile();
      if (activeProf) {
        logs = logs.filter(l => l.profileId === activeProf.id);
      }
    }

    // 2. Composable Period, Status & Custom Amount Filters
    if (activeLedgerPeriod === 'today') {
      logs = logs.filter(l => formatLocalDateKey(l.timestamp) === todayKey);
    } else if (activeLedgerPeriod === 'week') {
      logs = logs.filter(l => {
        const key = formatLocalDateKey(l.timestamp);
        return key >= weekStartKey && key <= todayKey;
      });
    } else if (activeLedgerPeriod === 'month') {
      logs = logs.filter(l => formatLocalMonthKey(l.timestamp) === monthKey);
    } else if (activeLedgerPeriod === 'range') {
      let fromKey = ledgerDateFrom ? ledgerDateFrom.value : '';
      let toKey = ledgerDateTo ? ledgerDateTo.value : '';
      if (fromKey && toKey && fromKey > toKey) {
        [fromKey, toKey] = [toKey, fromKey];
      }
      if (fromKey || toKey) {
        logs = logs.filter(l => {
          const key = formatLocalDateKey(l.timestamp);
          if (!key) return false;
          if (fromKey && key < fromKey) return false;
          if (toKey && key > toKey) return false;
          return true;
        });
      }
    }

    if (activeLedgerStatus !== 'all') {
      logs = logs.filter(l => normalizeLedgerStatus(l.status, 'paid') === activeLedgerStatus);
    }

    const amountRange = getLedgerAmountRange();
    if (amountRange.active) {
      logs = logs.filter(l => {
        const amt = parseFloat(l.amount || 0);
        if (amountRange.minVal !== null && amt < amountRange.minVal) return false;
        if (amountRange.maxVal !== null && amt > amountRange.maxVal) return false;
        return true;
      });
    }

    // 3. Targeted Text Search Filter
    if (filterText) {
      logs = logs.filter(l => {
        const invNum = (l.invoiceNumber || '').toLowerCase();
        const cust = (l.customerName || '').toLowerCase();
        const note = (l.note || '').toLowerCase();
        const prof = (l.profileName || '').toLowerCase();
        const status = normalizeLedgerStatus(l.status, 'paid');
        const amtStr = roundToTwo(l.amount || 0).toString();
        const items = l.items || [];

        const matchCustomer = cust.includes(filterText);
        const matchItem = items.some(i => (i.name || '').toLowerCase().includes(filterText));
        const matchInvoice = invNum.includes(filterText) || (
          /^\d+$/.test(filterText) && String(parseInvoiceSeq(invNum)).includes(String(parseInt(filterText, 10)))
        );
        const matchNote = note.includes(filterText);
        const matchAmt = normalizedAmtFilter ? amtStr.includes(normalizedAmtFilter) : false;

        if (activeLedgerSearchField === 'customer') return matchCustomer;
        if (activeLedgerSearchField === 'item') return matchItem;
        if (activeLedgerSearchField === 'invoice') return matchInvoice;
        if (activeLedgerSearchField === 'note') return matchNote || matchAmt;
        return matchCustomer || matchItem || matchInvoice || matchNote || matchAmt || prof.includes(filterText) || status.includes(filterText);
      });
    }

    // 4. Sort Ordering
    const statusWeight = (entry, mode) => {
      const s = normalizeLedgerStatus(entry.status, 'paid');
      if (mode === 'paid-first') return s === 'paid' ? 0 : (s === 'pending' ? 1 : 2);
      if (mode === 'pending-first') return s === 'pending' ? 0 : (s === 'paid' ? 1 : 2);
      return 0;
    };

    if (activeLedgerSort === 'oldest') {
      logs.sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0));
    } else if (activeLedgerSort === 'amount-desc') {
      logs.sort((a, b) => (parseFloat(b.amount || 0) - parseFloat(a.amount || 0)) || (Number(b.timestamp || 0) - Number(a.timestamp || 0)));
    } else if (activeLedgerSort === 'amount-asc') {
      logs.sort((a, b) => (parseFloat(a.amount || 0) - parseFloat(b.amount || 0)) || (Number(b.timestamp || 0) - Number(a.timestamp || 0)));
    } else if (activeLedgerSort === 'paid-first' || activeLedgerSort === 'pending-first') {
      logs.sort((a, b) => (statusWeight(a, activeLedgerSort) - statusWeight(b, activeLedgerSort)) || (Number(b.timestamp || 0) - Number(a.timestamp || 0)));
    } else {
      logs.sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
    }

    lastFilteredLedgerLogs = logs;

    const hasActiveFilter = hasActiveLedgerFilter();

    // 5. Filtered Summary Strip & Storage Quota Notice
    if (ledgerFilteredSummary) {
      if (hasActiveFilter && allLogs.length > 0) {
        let filteredVol = 0;
        let includedCount = 0;
        logs.forEach(log => {
          if (isBillIncludedInTotal(log, activeLedgerTotalMode)) {
            filteredVol += parseFloat(log.amount) || 0;
            includedCount += 1;
          }
        });
        const modeTag = activeLedgerTotalMode === 'paid' ? 'Paid Only' : 'Non-Void';
        const filterTag = getLedgerFilterSummaryLabel();
        const extraMatched = logs.length !== includedCount ? ` (${logs.length} shown)` : '';
        ledgerFilteredSummary.textContent = `${filterTag} (${modeTag}): ${includedCount} bill${includedCount === 1 ? '' : 's'} • ₹${formatInr(filteredVol)}${extraMatched}`;
        ledgerFilteredSummary.classList.remove('hidden');
      } else {
        ledgerFilteredSummary.textContent = '';
        ledgerFilteredSummary.classList.add('hidden');
      }
    }

    if (ledgerQuotaNotice) {
      if (allLogs.length >= 300) {
        ledgerQuotaNotice.textContent = `⚠️ ${allLogs.length}/${MAX_LEDGER_ENTRIES} bills stored — export CSV/JSON to archive older bills.`;
        ledgerQuotaNotice.classList.remove('hidden');
      } else {
        ledgerQuotaNotice.textContent = '';
        ledgerQuotaNotice.classList.add('hidden');
      }
    }

    // 6. Empty State Handling
    if (logs.length === 0) {
      if (ledgerEmptyState) ledgerEmptyState.classList.remove('hidden');
      if (ledgerEmptyText) {
        ledgerEmptyText.textContent = allLogs.length === 0
          ? 'No invoices logged yet. Generate your first bill to start building your offline ledger!'
          : 'No bills match your current search or period filters.';
      }
      if (btnResetLedgerFilters) {
        btnResetLedgerFilters.classList.toggle('hidden', !(allLogs.length > 0 && hasActiveFilter));
      }
      return;
    }
    if (ledgerEmptyState) ledgerEmptyState.classList.add('hidden');

    // 7. Render Ledger Rows
    const fragment = document.createDocumentFragment();
    logs.forEach(item => {
      const status = normalizeLedgerStatus(item.status, 'paid');
      const statusLabel = status === 'paid' ? '✓ Paid' : (status === 'void' ? '✕ Void' : '⏳ Pending');
      const toggleNextLabel = status === 'paid' ? '⏳ Mark Pending' : '✓ Mark Paid';

      const dt = new Date(item.timestamp);
      const timeFormatted = dt.toLocaleDateString('en-IN') + ' ' + dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      const baseSummary = item.items && item.items.length > 0
        ? formatItemsSummary(item.items)
        : 'Standard lump sum transaction';
      const adjustmentTags = [];
      if ((item.deliveryFee || 0) > 0) adjustmentTags.push(`Delivery ₹${formatInr(item.deliveryFee)}`);
      if ((item.roundUpDelta || 0) > 0) adjustmentTags.push(`Round Up +₹${Number(item.roundUpDelta).toFixed(2)}`);
      const itemsSummary = adjustmentTags.length > 0
        ? `${baseSummary} • ${adjustmentTags.join(' • ')}`
        : baseSummary;

      const customerBadgeHtml = item.customerName
        ? `<button type="button" class="ledger-customer-badge ledger-customer-badge--clickable" data-action="filter-customer" data-customer="${escapeHTML(item.customerName)}" title="Filter bills for ${escapeHTML(item.customerName)}">👤 ${escapeHTML(item.customerName)}</button>`
        : '';

      const numericAmt = parseFloat(item.amount || 0);
      const amountHtml = numericAmt > 0
        ? `<div class="lb-amount">₹${formatInr(numericAmt)}</div>`
        : `<div class="lb-amount lb-amount--any">Any Amount</div>`;

      const editPanelHtml = editingLedgerId === item.id
        ? `<form class="ledger-edit-panel" data-edit-id="${escapeHTML(item.id)}">
            <div class="ledger-edit-grid">
              <label class="ledger-edit-field">
                <span>Customer Name (internal)</span>
                <input type="text" name="editCustomer" class="input-field ledger-edit-input" value="${escapeHTML(item.customerName || '')}" placeholder="e.g. Rahul Sharma" maxlength="120">
              </label>
              <label class="ledger-edit-field">
                <span>Payment Status</span>
                <select name="editStatus" class="input-field ledger-edit-input">
                  <option value="pending" ${status === 'pending' ? 'selected' : ''}>⏳ Pending</option>
                  <option value="paid" ${status === 'paid' ? 'selected' : ''}>✓ Paid</option>
                  <option value="void" ${status === 'void' ? 'selected' : ''}>✕ Void / Cancelled</option>
                </select>
              </label>
              <label class="ledger-edit-field ledger-edit-field--full">
                <span>Note</span>
                <input type="text" name="editNote" class="input-field ledger-edit-input" value="${escapeHTML(item.note || '')}" placeholder="Bill note" maxlength="500">
              </label>
            </div>
            <div class="ledger-edit-actions">
              <button type="button" class="btn-ledger-action" data-action="cancel-edit">Cancel</button>
              <button type="submit" class="btn-ledger-action btn-ledger-action--primary">Save Changes</button>
            </div>
          </form>`
        : '';

      const mode = normalizePaymentMode(item.paymentMode, 'qr');
      const modeBadgeHtml = mode === 'upi-only'
        ? `<span class="ledger-mode-badge ledger-mode-badge--upi">UPI ID</span>`
        : (mode === 'split'
            ? `<span class="ledger-mode-badge ledger-mode-badge--split">Split ×${(item.splitParts || []).length || '?'}</span>`
            : '');
      const viewActionLabel = mode === 'upi-only'
        ? '💬 View UPI'
        : (mode === 'split' ? '✂️ View Split' : '📲 View QR');

      const li = document.createElement('li');
      li.className = `ledger-item${status === 'void' ? ' ledger-item--void' : ''}`;
      li.setAttribute('data-id', item.id);
      li.innerHTML = `
        <div class="ledger-header-line">
          <div class="ledger-header-left">
            <span class="lh-inv-num">${escapeHTML(item.invoiceNumber || 'INV-0000')}</span>
            <span class="lh-time">${escapeHTML(timeFormatted)}</span>
          </div>
          <div class="ledger-header-right">
            ${modeBadgeHtml}
            <span class="ledger-status-badge ledger-status-badge--${status}">${statusLabel}</span>
            <span class="lh-prof">${escapeHTML(item.profileName || 'General')}</span>
          </div>
        </div>
        <div class="ledger-body">
          <div class="lb-details">
            ${customerBadgeHtml}
            <p class="lb-note">${escapeHTML(item.note || 'No transaction note')}</p>
            <p class="lb-items">${escapeHTML(itemsSummary)}</p>
          </div>
          ${amountHtml}
        </div>
        ${editPanelHtml}
        <div class="ledger-actions">
          <button type="button" class="btn-ledger-action btn-ledger-action--primary" data-action="view-qr">${viewActionLabel}</button>
          <button type="button" class="btn-ledger-action" data-action="duplicate">🔄 Duplicate</button>
          <button type="button" class="btn-ledger-action" data-action="toggle-status">${toggleNextLabel}</button>
          <button type="button" class="btn-ledger-action" data-action="edit">✏️ Edit</button>
          <button type="button" class="btn-ledger-action btn-ledger-action--danger" data-action="delete">🗑️ Delete</button>
        </div>
      `;
      fragment.appendChild(li);
    });

    ledgerList.appendChild(fragment);
  };

  // Delegated Ledger Item Actions (View QR, Duplicate, Toggle Paid/Pending, Edit, Delete, Customer Filter)
  if (ledgerList) {
    ledgerList.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.getAttribute('data-action');
      const rowEl = actionEl.closest('.ledger-item');
      const itemId = rowEl ? rowEl.getAttribute('data-id') : null;
      const itemIdx = itemId ? (platformState.ledger || []).findIndex(l => l.id === itemId) : -1;
      const item = itemIdx !== -1 ? platformState.ledger[itemIdx] : null;

      if (action === 'filter-customer') {
        const custName = actionEl.getAttribute('data-customer') || '';
        if (custName && ledgerSearchInput) {
          activeLedgerSearchField = 'customer';
          ledgerSearchInput.value = custName;
          renderLedger();
        }
        return;
      }

      if (!item) return;

      if (action === 'view-qr') {
        const matchedProf = platformState.profiles.find(p => p.id === item.profileId) || getActiveProfile() || {};
        const payeeName = item.payeeName || matchedProf.name || nameInput.value.trim() || 'Merchant';
        const payeeUpi = item.upiId || matchedProf.upiId || upiInput.value.trim().toLowerCase();
        const mode = normalizePaymentMode(item.paymentMode, 'qr');
        activeLedgerEntryId = item.id;
        renderQRPlacard({
          name: payeeName,
          upiId: payeeUpi,
          baseAmount: item.baseAmount ?? item.amount ?? 0,
          deliveryFee: item.deliveryFee || 0,
          roundUpEnabled: Boolean(item.roundUpEnabled || (item.roundUpDelta || 0) > 0),
          roundUpDelta: item.roundUpDelta || 0,
          amount: Number(item.amount) > 0 ? String(item.amount) : '',
          note: item.note || '',
          items: item.items || [],
          themeColor: matchedProf.themeColor || '#00B86B',
          logoDataUri: matchedProf.logoDataUri || null,
          paymentMode: mode,
          splitCap: mode === 'split' ? normalizeSplitCap(item.splitCap) : null,
          splitParts: mode === 'split' ? (item.splitParts || []) : []
        }, { showButtonFeedback: false, scroll: true });
        closeModal(ledgerModal);
        navigator.vibrate?.(25);
        const toastMsg = mode === 'upi-only'
          ? `💬 Loaded ${item.invoiceNumber || 'bill'} UPI payment message!`
          : (mode === 'split'
              ? `✂️ Loaded ${item.invoiceNumber || 'bill'} split QR plan!`
              : `📲 Loaded ${item.invoiceNumber || 'bill'} QR ready to share!`);
        showToast(toastMsg);
        return;
      }

      if (action === 'duplicate') {
        if (item.profileId) {
          const matchedProf = platformState.profiles.find(p => p.id === item.profileId);
          if (matchedProf && platformState.activeProfileId !== matchedProf.id) {
            platformState.activeProfileId = matchedProf.id;
            savePlatformState();
            applyActiveProfileToUI();
          }
        }

        const restoredBase = item.baseAmount ?? item.amount ?? '';
        amountInput.value = Number(restoredBase) > 0 ? String(restoredBase) : '';
        noteInput.value = item.note || '';
        if (customerNameInput) customerNameInput.value = item.customerName || '';

        const restoredDelivery = Number(item.deliveryFee || 0);
        if (toggleDeliveryFee) {
          toggleDeliveryFee.checked = restoredDelivery > 0;
          localStorage.setItem('payqr_delivery_enabled', toggleDeliveryFee.checked.toString());
        }
        if (deliveryFeeInput) {
          deliveryFeeInput.value = restoredDelivery > 0 ? String(restoredDelivery) : '';
        }
        if (toggleRoundUp) {
          toggleRoundUp.checked = Boolean(item.roundUpEnabled || (item.roundUpDelta || 0) > 0);
          localStorage.setItem('payqr_round_up_enabled', toggleRoundUp.checked.toString());
        }

        const restoredMode = normalizePaymentMode(item.paymentMode, 'qr');
        if (Number(item.amount || 0) > UPI_GALLERY_LIMIT) {
          highAmountModeOverride = restoredMode;
          if (restoredMode === 'split' && item.splitCap) {
            activeSplitCap = normalizeSplitCap(item.splitCap);
            localStorage.setItem(SPLIT_CAP_KEY, String(activeSplitCap));
          }
        } else {
          highAmountModeOverride = null;
        }

        if (item.items && item.items.length > 0) {
          itemizedRows = item.items.map((i, idx) => ({
            id: Date.now() + idx + Math.floor(Math.random() * 1000),
            name: i.name || '',
            qty: i.qty || 1,
            price: i.price || 0
          }));
          renderItemRows();
        } else {
          itemizedRows = [];
          addItemRow();
          amountInput.readOnly = false;
          if (amountLockHint) amountLockHint.classList.add('hidden');
        }
        updateBillSummaryUI();
        if (qrSection) qrSection.classList.remove('visible');

        closeModal(ledgerModal);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        navigator.vibrate?.(40);
        showToast(`🔄 Duplicated ${item.invoiceNumber || 'bill'} — edit or generate!`);
        return;
      }

      if (action === 'toggle-status') {
        const curStatus = normalizeLedgerStatus(item.status, 'paid');
        item.status = curStatus === 'paid' ? 'pending' : 'paid';
        savePlatformState();
        renderLedger();
        navigator.vibrate?.(15);
        showToast(item.status === 'paid' ? `✓ Marked ${item.invoiceNumber} as Paid` : `⏳ Marked ${item.invoiceNumber} as Pending`);
        return;
      }

      if (action === 'edit') {
        editingLedgerId = editingLedgerId === item.id ? null : item.id;
        renderLedger();
        return;
      }

      if (action === 'cancel-edit') {
        editingLedgerId = null;
        renderLedger();
        return;
      }

      if (action === 'delete') {
        const [removed] = platformState.ledger.splice(itemIdx, 1);
        lastDeletedLedgerEntry = { entry: removed, index: itemIdx };
        if (editingLedgerId === item.id) editingLedgerId = null;
        savePlatformState();
        renderLedger();
        navigator.vibrate?.(20);
        showToast(`🗑️ Deleted ${removed.invoiceNumber || 'bill'}`, {
          actionLabel: 'Undo',
          duration: 5000,
          onAction: () => {
            if (!lastDeletedLedgerEntry) return;
            const { entry, index } = lastDeletedLedgerEntry;
            lastDeletedLedgerEntry = null;
            const insertAt = Math.min(Math.max(0, index), platformState.ledger.length);
            platformState.ledger.splice(insertAt, 0, entry);
            if (platformState.ledger.length > MAX_LEDGER_ENTRIES) {
              platformState.ledger.pop();
            }
            savePlatformState();
            renderLedger();
            showToast(`↩️ Restored ${entry.invoiceNumber || 'bill'}`);
          }
        });
      }
    });

    ledgerList.addEventListener('submit', (e) => {
      const form = e.target.closest('.ledger-edit-panel');
      if (!form) return;
      e.preventDefault();
      const editId = form.getAttribute('data-edit-id');
      const target = (platformState.ledger || []).find(l => l.id === editId);
      if (!target) return;

      const nextCustomer = safeText(form.querySelector('[name="editCustomer"]')?.value || '', '', 120).trim();
      const nextNote = safeText(form.querySelector('[name="editNote"]')?.value || '', '', 500).trim();
      const nextStatus = normalizeLedgerStatus(form.querySelector('[name="editStatus"]')?.value, target.status || 'paid');

      target.customerName = nextCustomer;
      target.note = nextNote;
      target.status = nextStatus;

      if (nextCustomer) {
        const matchedProf = platformState.profiles.find(p => p.id === target.profileId) || getActiveProfile();
        syncCustomerToProfile(matchedProf, nextCustomer);
      }

      editingLedgerId = null;
      savePlatformState();
      renderLedger();
      showToast(`✓ Updated ${target.invoiceNumber || 'bill'}`);
    });
  }

  if (btnOpenLedger) {
    btnOpenLedger.addEventListener('click', () => {
      resetLedgerControls();
      renderLedger();
      openModal(ledgerModal);
    });
  }

  if (ledgerSearchField) {
    ledgerSearchField.addEventListener('change', (e) => {
      activeLedgerSearchField = e.target.value || 'all';
      renderLedger();
    });
  }

  if (ledgerSearchInput) {
    ledgerSearchInput.addEventListener('input', () => {
      if (btnClearLedgerSearch) {
        btnClearLedgerSearch.classList.toggle('hidden', !ledgerSearchInput.value.trim());
      }
      if (ledgerSearchTimer) clearTimeout(ledgerSearchTimer);
      ledgerSearchTimer = setTimeout(() => renderLedger(), 150);
    });
  }

  if (btnClearLedgerSearch) {
    btnClearLedgerSearch.addEventListener('click', () => {
      if (ledgerSearchInput) ledgerSearchInput.value = '';
      renderLedger();
      ledgerSearchInput?.focus();
    });
  }

  if (ledgerSortSelect) {
    ledgerSortSelect.addEventListener('change', (e) => {
      activeLedgerSort = e.target.value || 'newest';
      renderLedger();
    });
  }

  if (ledgerTotalModeSelect) {
    ledgerTotalModeSelect.addEventListener('change', (e) => {
      activeLedgerTotalMode = e.target.value === 'paid' ? 'paid' : 'non-void';
      localStorage.setItem(LEDGER_TOTAL_MODE_KEY, activeLedgerTotalMode);
      renderLedger();
    });
  }

  document.querySelectorAll('.ledger-quick-filters .filter-pill[data-period]').forEach(pill => {
    pill.addEventListener('click', () => {
      activeLedgerPeriod = pill.getAttribute('data-period') || 'all';
      if (activeLedgerPeriod === 'range') {
        ensureDefaultDateRange();
      }
      renderLedger();
      if (navigator.vibrate) navigator.vibrate(5);
    });
  });

  document.querySelectorAll('.ledger-quick-filters .filter-pill[data-status]').forEach(pill => {
    pill.addEventListener('click', () => {
      const targetStatus = pill.getAttribute('data-status') || 'all';
      activeLedgerStatus = (activeLedgerStatus === targetStatus && targetStatus !== 'all') ? 'all' : targetStatus;
      renderLedger();
      if (navigator.vibrate) navigator.vibrate(5);
    });
  });

  if (btnLedgerAmountFilter) {
    btnLedgerAmountFilter.addEventListener('click', () => {
      isAmountFilterOpen = !isAmountFilterOpen;
      if (!isAmountFilterOpen && getLedgerAmountRange().active) {
        if (ledgerMinAmount) ledgerMinAmount.value = '';
        if (ledgerMaxAmount) ledgerMaxAmount.value = '';
      }
      renderLedger();
      if (isAmountFilterOpen && ledgerMinAmount) {
        setTimeout(() => ledgerMinAmount.focus(), 10);
      }
      if (navigator.vibrate) navigator.vibrate(5);
    });
  }

  [ledgerMinAmount, ledgerMaxAmount].forEach(amtInput => {
    if (!amtInput) return;
    amtInput.addEventListener('input', () => {
      if (ledgerSearchTimer) clearTimeout(ledgerSearchTimer);
      ledgerSearchTimer = setTimeout(() => renderLedger(), 150);
    });
  });

  if (btnLedgerScopeToggle) {
    btnLedgerScopeToggle.addEventListener('click', () => {
      activeLedgerScope = activeLedgerScope === 'all' ? 'current' : 'all';
      renderLedger();
      if (navigator.vibrate) navigator.vibrate(5);
    });
  }

  [ledgerDateFrom, ledgerDateTo].forEach(dateInput => {
    if (!dateInput) return;
    dateInput.addEventListener('change', () => {
      activeLedgerPeriod = 'range';
      renderLedger();
    });
  });

  if (btnResetLedgerFilters) {
    btnResetLedgerFilters.addEventListener('click', () => {
      resetLedgerControls();
      renderLedger();
    });
  }

  if (btnClearAllLedger) {
    btnClearAllLedger.addEventListener('click', () => {
      if (!(platformState.ledger || []).length) {
        showToast('⚠ Ledger is already empty.');
        return;
      }
      if (confirm('Are you sure you want to completely erase your historical invoice ledger?')) {
        platformState.ledger = [];
        editingLedgerId = null;
        lastDeletedLedgerEntry = null;
        savePlatformState();
        renderLedger();
      }
    });
  }

  // ============================================
  // Data Portability (JSON Backup & CSV Export)
  // ============================================

  if (btnOpenBackup) {
    btnOpenBackup.addEventListener('click', () => openModal(backupModal));
  }

  if (btnDownloadJson) {
    btnDownloadJson.addEventListener('click', () => {
      const jsonString = JSON.stringify(platformState, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `PayQR_Studio_Backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // Universal Workspace Backup Restoration Helper
  const handleWorkspaceRestore = (file, modalToClose) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        const restoredState = normalizePlatformState(parsed);
        if (restoredState.profiles.length > 0) {
          platformState = restoredState;
          savePlatformState();
          applyActiveProfileToUI();
          showToast('✓ Workspace successfully restored from JSON backup!');
          if (modalToClose) closeModal(modalToClose);
        } else {
          alert('Invalid backup file format. Expected PayQR studio state JSON with valid profiles.');
        }
      } catch (err) {
        alert('Error parsing JSON backup file: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  if (btnUploadJson) {
    btnUploadJson.addEventListener('change', (e) => {
      handleWorkspaceRestore(e.target.files && e.target.files[0], backupModal);
      e.target.value = '';
    });
  }

  const onboardRestoreInput = document.getElementById('onboardRestoreInput');
  if (onboardRestoreInput) {
    onboardRestoreInput.addEventListener('change', (e) => {
      handleWorkspaceRestore(e.target.files && e.target.files[0], onboardingModal);
      e.target.value = '';
    });
  }

  const profRestoreInput = document.getElementById('profRestoreInput');
  if (profRestoreInput) {
    profRestoreInput.addEventListener('change', (e) => {
      handleWorkspaceRestore(e.target.files && e.target.files[0], profileManagerModal);
      e.target.value = '';
    });
  }

  const exportLedgerToCsv = (logs, filenamePrefix = 'PayQR_Accounting_Ledger') => {
    if (!logs || logs.length === 0) {
      showToast('⚠ No matching invoices to export.');
      return;
    }

    const csvCell = (value) => {
      let text = String(value ?? '');
      // Prevent spreadsheet applications from treating imported text as a formula.
      if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Invoice No.',
      'Invoice ID',
      'Date (YYYY-MM-DD)',
      'Time',
      'Status',
      'Profile Name',
      'Payee Name',
      'UPI ID',
      'Customer Name',
      'Note',
      'Itemized Summary',
      'Base Amount (INR)',
      'Delivery Fee (INR)',
      'Round Up (INR)',
      'Grand Total (INR)',
      'Payment Mode'
    ];

    const rows = logs.map(entry => {
      const dt = new Date(entry.timestamp);
      const localDate = formatLocalDateKey(dt);
      const localTime = Number.isNaN(dt.getTime())
        ? ''
        : dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
      const statusText = normalizeLedgerStatus(entry.status, 'paid').toUpperCase();
      const mode = normalizePaymentMode(entry.paymentMode, 'qr');
      const modeText = mode === 'split'
        ? `SPLIT (${(entry.splitParts || []).length} parts)`
        : (mode === 'upi-only' ? 'UPI ID ONLY' : 'QR');
      return [
        csvCell(entry.invoiceNumber || ''),
        csvCell(entry.id),
        csvCell(localDate),
        csvCell(localTime),
        csvCell(statusText),
        csvCell(entry.profileName),
        csvCell(entry.payeeName),
        csvCell(entry.upiId),
        csvCell(entry.customerName || ''),
        csvCell(entry.note),
        csvCell(entry.items?.length ? formatItemsSummary(entry.items) : 'Lump Sum'),
        roundToTwo(safeAmount(entry.baseAmount, safeAmount(entry.amount))).toFixed(2),
        roundToTwo(safeAmount(entry.deliveryFee, 0)).toFixed(2),
        roundToTwo(safeAmount(entry.roundUpDelta, 0)).toFixed(2),
        roundToTwo(safeAmount(entry.amount)).toFixed(2),
        csvCell(modeText)
      ];
    });

    const csvContent = "\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenamePrefix}_${formatLocalDateKey(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`📈 Exported ${logs.length} invoice${logs.length === 1 ? '' : 's'} to CSV!`);
  };

  if (btnLedgerExportCsv) {
    btnLedgerExportCsv.addEventListener('click', () => {
      const isFiltered = hasActiveLedgerFilter();
      const logsToExport = isFiltered ? lastFilteredLedgerLogs : (platformState.ledger || []);
      exportLedgerToCsv(logsToExport, isFiltered ? 'PayQR_Filtered_Ledger' : 'PayQR_Accounting_Ledger');
    });
  }

  if (btnExportCsv) {
    btnExportCsv.addEventListener('click', () => {
      const logs = platformState.ledger || [];
      if (logs.length === 0) {
        showToast('⚠ No invoices logged in the ledger yet.');
        return;
      }
      exportLedgerToCsv(logs, 'PayQR_Accounting_Ledger');
    });
  }

  // ============================================
  // Event Listeners: Main Form & Inputs
  // ============================================

  if (qrForm) {
    qrForm.addEventListener('submit', (e) => {
      e.preventDefault();
      generateQR();
    });
  }

  if (whatsappBtn) whatsappBtn.addEventListener('click', shareWhatsApp);
  if (downloadBtn) downloadBtn.addEventListener('click', downloadQR);

  if (upiOnlyWhatsappBtn) upiOnlyWhatsappBtn.addEventListener('click', shareUpiOnlyWhatsApp);
  if (copyUpiIdBtn) {
    copyUpiIdBtn.addEventListener('click', () => copyTextWithFeedback(currentData.upiId, copyUpiIdBtn, 'UPI ID copied'));
  }
  if (copyUpiAmountBtn) {
    copyUpiAmountBtn.addEventListener('click', () => {
      if (currentData.amount) {
        copyTextWithFeedback(String(roundToTwo(currentData.amount)), copyUpiAmountBtn, 'Amount copied');
      }
    });
  }
  if (copyUpiMessageBtn) {
    copyUpiMessageBtn.addEventListener('click', () => copyTextWithFeedback(buildUpiOnlyMessage(currentData), copyUpiMessageBtn, 'Message copied'));
  }
  if (copySplitSummaryBtn) {
    copySplitSummaryBtn.addEventListener('click', () => copyTextWithFeedback(buildSplitSummaryMessage(currentData), copySplitSummaryBtn, 'Summary copied'));
  }

  nameInput.addEventListener('input', () => clearError('nameGroup'));
  upiInput.addEventListener('input', () => {
    clearError('upiGroup');
    const pos = upiInput.selectionStart;
    upiInput.value = upiInput.value.toLowerCase();
    upiInput.setSelectionRange(pos, pos);
  });
  amountInput.addEventListener('input', () => {
    clearError('amountGroup');
    updateBillSummaryUI();
  });

  // ---- Bill Adjustments & QR Mode Listeners ----
  const DELIVERY_ENABLED_KEY = 'payqr_delivery_enabled';
  const ROUND_UP_ENABLED_KEY = 'payqr_round_up_enabled';

  if (toggleDeliveryFee) {
    toggleDeliveryFee.checked = localStorage.getItem(DELIVERY_ENABLED_KEY) === 'true';
    toggleDeliveryFee.addEventListener('change', (e) => {
      localStorage.setItem(DELIVERY_ENABLED_KEY, e.target.checked.toString());
      clearError('amountGroup');
      updateBillSummaryUI();
      if (e.target.checked && deliveryFeeInput) {
        setTimeout(() => deliveryFeeInput.focus(), 10);
      }
      if (navigator.vibrate) navigator.vibrate(5);
    });
  }

  if (deliveryFeeInput) {
    deliveryFeeInput.addEventListener('input', () => {
      clearError('amountGroup');
      updateBillSummaryUI();
    });
    deliveryFeeInput.addEventListener('focus', function() {
      setTimeout(() => { this.select(); }, 10);
    });
  }

  if (toggleRoundUp) {
    toggleRoundUp.checked = localStorage.getItem(ROUND_UP_ENABLED_KEY) === 'true';
    toggleRoundUp.addEventListener('change', (e) => {
      localStorage.setItem(ROUND_UP_ENABLED_KEY, e.target.checked.toString());
      clearError('amountGroup');
      updateBillSummaryUI();
      if (navigator.vibrate) navigator.vibrate(5);
    });
  }

  if (toggleQrEnabled) {
    toggleQrEnabled.checked = localStorage.getItem(QR_ENABLED_KEY) !== 'false';
    toggleQrEnabled.addEventListener('change', (e) => {
      localStorage.setItem(QR_ENABLED_KEY, e.target.checked.toString());
      updateBillSummaryUI();
      navigator.vibrate?.(5);
    });
  }

  document.querySelectorAll('.mode-seg-btn[data-high-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetMode = btn.getAttribute('data-high-mode');
      if (!['upi-only', 'split', 'qr'].includes(targetMode)) return;
      highAmountModeOverride = targetMode;
      updateBillSummaryUI();
      navigator.vibrate?.(5);
    });
  });

  document.querySelectorAll('[data-split-cap]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeSplitCap = normalizeSplitCap(btn.getAttribute('data-split-cap'));
      localStorage.setItem(SPLIT_CAP_KEY, String(activeSplitCap));
      syncSplitCapButtonsUI();
      updateBillSummaryUI();
      navigator.vibrate?.(5);
    });
  });

  document.querySelectorAll('[data-split-view-cap]').forEach(btn => {
    btn.addEventListener('click', () => {
      const nextCap = normalizeSplitCap(btn.getAttribute('data-split-view-cap'));
      if (nextCap === activeSplitCap && currentData.splitCap === nextCap) return;
      activeSplitCap = nextCap;
      localStorage.setItem(SPLIT_CAP_KEY, String(activeSplitCap));
      syncSplitCapButtonsUI();
      updateBillSummaryUI();
      if (currentOutputMode === 'split' && Number(currentData.amount || 0) > 0) {
        renderSplitPlanView({
          ...currentData,
          splitCap: nextCap,
          splitParts: [] // Force clean re-split with new cap
        }, { showButtonFeedback: false, scroll: false });
        if (activeLedgerEntryId) {
          const entry = (platformState.ledger || []).find(l => l.id === activeLedgerEntryId);
          if (entry && entry.paymentMode === 'split') {
            entry.splitCap = nextCap;
            entry.splitParts = JSON.parse(JSON.stringify(currentData.splitParts || []));
            savePlatformState();
          }
        }
        showToast(`✂️ Re-split into ${currentData.splitParts.length} QR parts (≤ ₹${formatInr(nextCap)})`);
      }
      navigator.vibrate?.(5);
    });
  });

  updateBillSummaryUI();
  amountInput.addEventListener('focus', function() {
    setTimeout(() => { this.select(); }, 10);
  });

  // Strict Real-Time Input Sanitization for Numeric & Decimal Fields
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'INPUT') return;
    const mode = el.getAttribute('inputmode');
    
    if (mode === 'decimal' || el.classList.contains('input-field--amount') || el.classList.contains('item-price-input') || el.classList.contains('cat-price-edit') || el.classList.contains('item-qty-input')) {
      let val = el.value.replace(/[^0-9.]/g, '');
      const parts = val.split('.');
      if (parts.length > 2) {
        val = parts[0] + '.' + parts.slice(1).join('');
      }
      if (el.value !== val) {
        const pos = Math.max(0, el.selectionStart - 1);
        el.value = val;
        try { el.setSelectionRange(pos, pos); } catch (err) {}
        if (el === amountInput || el === deliveryFeeInput) updateBillSummaryUI();
      }
    } else if (mode === 'numeric') {
      let val = el.value.replace(/[^0-9]/g, '');
      if (el.value !== val) {
        const pos = Math.max(0, el.selectionStart - 1);
        el.value = val;
        try { el.setSelectionRange(pos, pos); } catch (err) {}
        if (el === amountInput || el === deliveryFeeInput) updateBillSummaryUI();
      }
    }
  });

  if (customerNameInput) {
    customerNameInput.addEventListener('input', () => showCustomerAutocomplete(customerNameInput.value));
    customerNameInput.addEventListener('focus', () => showCustomerAutocomplete(customerNameInput.value));
    customerNameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCustomerAutocomplete();
      } else if (e.key === 'Enter' && !e.shiftKey) {
        closeCustomerAutocomplete();
      }
    });
  }

  [nameInput, upiInput, amountInput, noteInput, customerNameInput, deliveryFeeInput].forEach(input => {
    if (!input) return;
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        generateQR();
      }
    });
  });

  // ============================================
  // Display Preferences (Theme Toggle & Font Scaling)
  // ============================================

  const btnThemeToggle = document.getElementById('btnThemeToggle');
  const themeToggleIcon = document.getElementById('themeToggleIcon');
  const btnFontDec = document.getElementById('btnFontDec');
  const btnFontInc = document.getElementById('btnFontInc');
  const fontSizeIndicator = document.getElementById('fontSizeIndicator');

  const FONT_PRESETS = [
    { label: 'Small', size: '14px' },
    { label: 'Normal', size: '16px' },
    { label: 'Large', size: '18px' },
    { label: 'XL', size: '20px' }
  ];

  let currentFontIdx = 1; // Default to Normal (16px)
  let isDarkMode = localStorage.getItem('payqr_theme') === 'dark';
  const savedFontIdx = localStorage.getItem('payqr_font_idx');
  if (savedFontIdx !== null && !isNaN(savedFontIdx)) {
    currentFontIdx = Math.max(0, Math.min(FONT_PRESETS.length - 1, parseInt(savedFontIdx, 10)));
  }

  const updateThemeUI = () => {
    if (isDarkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
      if (themeToggleIcon) themeToggleIcon.textContent = '☀️ Light Theme';
    } else {
      document.documentElement.removeAttribute('data-theme');
      if (themeToggleIcon) themeToggleIcon.textContent = '🌙 Dark Theme';
    }
    localStorage.setItem('payqr_theme', isDarkMode ? 'dark' : 'light');
  };

  const updateFontUI = () => {
    const preset = FONT_PRESETS[currentFontIdx];
    document.documentElement.style.setProperty('--font-base-size', preset.size);
    if (fontSizeIndicator) fontSizeIndicator.textContent = preset.label;
    localStorage.setItem('payqr_font_idx', currentFontIdx.toString());
  };

  if (btnThemeToggle) {
    btnThemeToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      isDarkMode = !isDarkMode;
      updateThemeUI();
      if (navigator.vibrate) navigator.vibrate(5);
    });
  }

  if (btnFontDec) {
    btnFontDec.addEventListener('click', (e) => {
      e.stopPropagation();
      if (currentFontIdx > 0) {
        currentFontIdx--;
        updateFontUI();
        if (navigator.vibrate) navigator.vibrate(5);
      }
    });
  }

  if (btnFontInc) {
    btnFontInc.addEventListener('click', (e) => {
      e.stopPropagation();
      if (currentFontIdx < FONT_PRESETS.length - 1) {
        currentFontIdx++;
        updateFontUI();
        if (navigator.vibrate) navigator.vibrate(5);
      }
    });
  }

  updateThemeUI();
  updateFontUI();

  // ============================================
  // Initialize Studio
  // ============================================

  if (itemizedRows.length === 0) {
    addItemRow();
  }
  loadPlatformState();
  handleHashRouting();
});
