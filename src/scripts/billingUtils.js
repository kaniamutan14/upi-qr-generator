/**
 * Pure billing, invoice-sequence, and integer-paise split-bill helpers
 * shared by PayQR Studio client logic and unit verification.
 */

export const UPI_GALLERY_LIMIT = 2000;

export const roundToTwo = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

export const formatInr = (value) => {
  const num = roundToTwo(value);
  const hasFraction = Math.round(num * 100) % 100 !== 0;
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2
  });
};

export const parseInvoiceSeq = (invNumber) => {
  const match = String(invNumber || '').trim().match(/^INV-(\d+)$/i);
  return match ? parseInt(match[1], 10) : 0;
};

export const normalizePaymentMode = (mode, fallback = 'qr') => {
  return ['qr', 'upi-only', 'split'].includes(mode) ? mode : fallback;
};

export const normalizeSplitCap = (cap) => {
  return Number(cap) === 2000 ? 2000 : 1999;
};

/**
 * Determine which payment mode applies for the current bill total without
 * mutating the user's saved QR toggle preference.
 */
export const resolvePaymentMode = ({ finalTotal, qrPrefEnabled, highAmountOverride }) => {
  const isHighAmount = Number(finalTotal || 0) > UPI_GALLERY_LIMIT;
  if (isHighAmount) {
    if (highAmountOverride === 'qr') return 'qr';
    if (highAmountOverride === 'split') return 'split';
    return 'upi-only';
  }
  return qrPrefEnabled ? 'qr' : 'upi-only';
};

/**
 * Split a bill into parts whose integer-paise totals never exceed capRupees
 * and sum exactly to calc.finalTotal.
 *
 * Strategy:
 * 1. Order-preserving greedy packing for whole item lines.
 * 2. When a line exceeds capRupees (or remaining room):
 *    - Integer qty > 1 with unit price <= cap: split whole units across parts.
 *    - Single unit > cap or fractional qty: split paise evenly into sub-cap shares.
 * 3. Lump-sum bills (no items): split baseSubtotal evenly in integer paise.
 * 4. Place deliveryFee and roundUpDelta onto the last part with room (or new/split part).
 */
export const computeSplitPlan = (calc, items = [], capRupees = 1999) => {
  const cap = normalizeSplitCap(capRupees);
  const capPaise = Math.round(cap * 100);
  const baseSubtotal = roundToTwo(calc?.baseSubtotal || 0);
  const finalTotal = roundToTwo(calc?.finalTotal || 0);

  if (baseSubtotal <= 0 || finalTotal <= 0) {
    return [];
  }

  const deliveryPaise = Math.max(0, Math.round(roundToTwo(calc?.deliveryFee || 0) * 100));
  const roundUpPaise = Math.max(0, Math.round(roundToTwo(calc?.roundUpDelta || 0) * 100));
  const targetPaise = Math.round(finalTotal * 100);

  const meaningfulItems = (Array.isArray(items) ? items : [])
    .filter(item => item && (String(item.name || '').trim() || Number(item.price || 0) > 0))
    .map(item => ({
      name: String(item.name || 'Item').trim() || 'Item',
      qty: Math.max(0.001, Number(item.qty || 1)),
      price: Math.max(0, Number(item.price || 0))
    }));

  const parts = [];

  const createPart = () => {
    const part = {
      items: [],
      deliveryFeePaise: 0,
      roundUpPaise: 0,
      totalPaise: 0
    };
    parts.push(part);
    return part;
  };

  const findFirstFitPart = (neededPaise) => {
    return parts.find(p => p.totalPaise + neededPaise <= capPaise) || createPart();
  };

  const findLastFitPart = (neededPaise) => {
    for (let i = parts.length - 1; i >= 0; i--) {
      if (parts[i].totalPaise + neededPaise <= capPaise) {
        return parts[i];
      }
    }
    return createPart();
  };

  const splitPaiseEvenly = (totalPaise, baseName, options = {}) => {
    const count = Math.ceil(totalPaise / capPaise);
    const baseChunk = Math.floor(totalPaise / count);
    const remainder = totalPaise % count;
    for (let i = 0; i < count; i++) {
      const chunkPaise = baseChunk + (i < remainder ? 1 : 0);
      const part = options.preferLast ? findLastFitPart(chunkPaise) : findFirstFitPart(chunkPaise);
      if (options.extraField === 'deliveryFeePaise' || options.extraField === 'roundUpPaise') {
        part[options.extraField] += chunkPaise;
      } else {
        part.items.push({
          name: count > 1 ? `${baseName} (part ${i + 1}/${count})` : baseName,
          qty: 1,
          price: chunkPaise / 100,
          isSplitShare: true,
          shareAmount: chunkPaise / 100
        });
      }
      part.totalPaise += chunkPaise;
    }
  };

  if (meaningfulItems.length > 0) {
    meaningfulItems.forEach(item => {
      const linePaise = Math.max(0, Math.round(roundToTwo(item.qty * item.price) * 100));
      if (linePaise === 0) {
        const target = parts[0] || createPart();
        target.items.push({ name: item.name, qty: item.qty, price: 0 });
        return;
      }

      if (linePaise <= capPaise) {
        const part = findFirstFitPart(linePaise);
        part.items.push({ name: item.name, qty: item.qty, price: item.price });
        part.totalPaise += linePaise;
        return;
      }

      const unitPaise = Math.round(roundToTwo(item.price) * 100);
      if (Number.isInteger(item.qty) && item.qty > 1 && unitPaise > 0 && unitPaise <= capPaise) {
        let remainingQty = item.qty;
        while (remainingQty > 0) {
          const fitPart = parts.find(p => capPaise - p.totalPaise >= unitPaise) || createPart();
          const maxUnits = Math.floor((capPaise - fitPart.totalPaise) / unitPaise);
          const takeQty = Math.min(remainingQty, maxUnits);
          const chunkPaise = takeQty * unitPaise;
          fitPart.items.push({ name: item.name, qty: takeQty, price: item.price });
          fitPart.totalPaise += chunkPaise;
          remainingQty -= takeQty;
        }
        return;
      }

      splitPaiseEvenly(linePaise, item.name);
    });
  } else {
    const basePaise = Math.round(baseSubtotal * 100);
    splitPaiseEvenly(basePaise, 'Bill payment');
  }

  if (deliveryPaise > 0) {
    if (deliveryPaise <= capPaise) {
      const part = findLastFitPart(deliveryPaise);
      part.deliveryFeePaise += deliveryPaise;
      part.totalPaise += deliveryPaise;
    } else {
      splitPaiseEvenly(deliveryPaise, 'Delivery Fee', { preferLast: true, extraField: 'deliveryFeePaise' });
    }
  }

  if (roundUpPaise > 0) {
    if (roundUpPaise <= capPaise) {
      const part = findLastFitPart(roundUpPaise);
      part.roundUpPaise += roundUpPaise;
      part.totalPaise += roundUpPaise;
    } else {
      splitPaiseEvenly(roundUpPaise, 'Round Up', { preferLast: true, extraField: 'roundUpPaise' });
    }
  }

  // Reconcile any ±1 paisa rounding variance from item-line aggregation vs baseSubtotal
  let currentSumPaise = parts.reduce((sum, p) => sum + p.totalPaise, 0);
  let diffPaise = targetPaise - currentSumPaise;
  if (diffPaise !== 0 && parts.length > 0) {
    const step = diffPaise > 0 ? 1 : -1;
    let remainingDiff = Math.abs(diffPaise);
    for (let i = parts.length - 1; i >= 0 && remainingDiff > 0; i--) {
      const p = parts[i];
      if (step > 0) {
        const room = capPaise - p.totalPaise;
        const add = Math.min(room, remainingDiff);
        if (add > 0) {
          p.totalPaise += add;
          p.roundUpPaise += add;
          remainingDiff -= add;
        }
      } else {
        const sub = Math.min(Math.max(0, p.totalPaise - 1), remainingDiff);
        if (sub > 0) {
          p.totalPaise -= sub;
          remainingDiff -= sub;
        }
      }
    }
    if (remainingDiff > 0 && step > 0) {
      const extraPart = createPart();
      extraPart.roundUpPaise = remainingDiff;
      extraPart.totalPaise = remainingDiff;
    }
  }

  const nonEmptyParts = parts.filter(p => p.totalPaise > 0 || p.items.length > 0);
  const totalParts = nonEmptyParts.length;

  return nonEmptyParts.map((part, idx) => ({
    partNumber: idx + 1,
    totalParts,
    amount: part.totalPaise / 100,
    deliveryFee: part.deliveryFeePaise / 100,
    roundUpDelta: part.roundUpPaise / 100,
    items: part.items.map(item => ({
      name: item.name,
      qty: item.qty,
      price: item.price,
      ...(item.isSplitShare ? { isSplitShare: true, shareAmount: item.shareAmount } : {})
    }))
  }));
};
