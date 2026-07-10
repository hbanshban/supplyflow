type QuotationItemInput = {
  productId?: string;
  description: string;
  quantity?: number | string;
  unitPrice?: number | string;
  discountAmount?: number | string;
  taxRate?: number | string;
  sortOrder?: number;
};

function toNumber(value: number | string | undefined, fallback = 0) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function normalizeQuotationItems(items: QuotationItemInput[] = []) {
  let subtotalAmount = 0;
  let discountAmount = 0;
  let taxAmount = 0;
  let totalAmount = 0;

  // Defensive: a malformed payload could send a non-array here. Never crash
  // (that would surface as a 500); treat unusable input as no items.
  const list = Array.isArray(items) ? items : [];
  const normalized = list.map((item, index) => {
    const quantity = toNumber(item.quantity, 1);
    const unitPrice = toNumber(item.unitPrice);
    const lineDiscount = toNumber(item.discountAmount);
    const taxRate = toNumber(item.taxRate);
    const lineSubtotal = quantity * unitPrice;
    const taxableAmount = Math.max(lineSubtotal - lineDiscount, 0);
    const lineTax = taxableAmount * taxRate;
    const lineTotal = taxableAmount + lineTax;

    subtotalAmount += lineSubtotal;
    discountAmount += lineDiscount;
    taxAmount += lineTax;
    totalAmount += lineTotal;

    return {
      productId: item.productId,
      description: item.description,
      quantity,
      unitPrice,
      discountAmount: lineDiscount,
      taxRate,
      taxAmount: lineTax,
      lineTotal,
      sortOrder: item.sortOrder ?? index
    };
  });

  return {
    items: normalized,
    totals: {
      subtotalAmount,
      discountAmount,
      taxAmount,
      totalAmount
    }
  };
}
