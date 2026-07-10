import { describe, expect, it } from "vitest";
import { normalizeQuotationItems } from "./quotation-totals.js";

describe("normalizeQuotationItems", () => {
  it("calculates subtotal, discount, tax, and total server-side", () => {
    const result = normalizeQuotationItems([
      { description: "Filtre", quantity: 2, unitPrice: 100, discountAmount: 10, taxRate: 0.15 },
      { description: "Batterie", quantity: 1, unitPrice: 300 }
    ]);

    expect(result.totals.subtotalAmount).toBe(500);
    expect(result.totals.discountAmount).toBe(10);
    expect(result.totals.taxAmount).toBe(28.5);
    expect(result.totals.totalAmount).toBe(518.5);
    expect(result.items[0].lineTotal).toBe(218.5);
  });
});
