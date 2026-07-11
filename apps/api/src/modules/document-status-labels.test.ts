import { describe, expect, it } from "vitest";
import { documentStatusLabel } from "@supplyflow/shared";

describe("French document status labels", () => {
  it("keeps invoice, quotation and delivery labels customer-ready", () => {
    expect(documentStatusLabel("draft")).toBe("Brouillon");
    expect(documentStatusLabel("issued")).toBe("Émise");
    expect(documentStatusLabel("paid")).toBe("Payée");
    expect(documentStatusLabel("converti_facture")).toBe("Converti en facture");
    expect(documentStatusLabel("delivered")).toBe("Livré");
  });
});
