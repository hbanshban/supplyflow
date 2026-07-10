import { describe, expect, it, vi } from "vitest";
import {
  checkStock,
  createQuotationDraft,
  searchProducts,
  summarizeInquiry,
} from "./cai-tools.service.js";
import type { CaiActor } from "@supplyflow/shared";

/**
 * Service-level tests with a hand-rolled mock "db". These assert the hard
 * safety guarantees directly: draft-only, audit written, and that NO invoice,
 * stock movement, or payment is ever created by the assistant.
 */

function makeDb(overrides: Record<string, unknown> = {}) {
  const invoiceCreate = vi.fn();
  const stockMovementCreate = vi.fn();
  const auditCreate = vi.fn().mockResolvedValue({ id: "audit-1" });

  const db = {
    // Vocabulary loader: no tenant setting by default => derive terms from catalog.
    companySetting: { findFirst: vi.fn().mockResolvedValue(null) },
    productCategory: { findMany: vi.fn().mockResolvedValue([]) },
    product: {
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn().mockResolvedValue(null),
    },
    customer: {
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn().mockResolvedValue(null),
    },
    stockMovement: {
      findMany: vi.fn().mockResolvedValue([]),
      create: stockMovementCreate,
    },
    quotation: {
      create: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) => ({
        id: "quote-1",
        totalAmount: data.totalAmount ?? 0,
        status: data.status,
        quotationNumber: data.quotationNumber ?? null,
        items: (data.items as { create: unknown[] })?.create ?? [],
      })),
    },
    invoice: { create: invoiceCreate },
    auditLog: { create: auditCreate },
    ...overrides,
  };

  return { db, invoiceCreate, stockMovementCreate, auditCreate };
}

const actor: CaiActor = { tenantCode: "matos", requestedByUserId: undefined, source: "cai" };

describe("searchProducts", () => {
  it("returns deterministic keyword matches ranked by confidence", async () => {
    const { db } = makeDb({
      product: {
        findMany: vi.fn().mockResolvedValue([
          { id: "p1", name: "Filtre à huile HD", sku: "FIL-H-2205", brand: "X", description: "", salePrice: 850, category: { name: "Filtration" } },
          { id: "p2", name: "Batterie 12V 180Ah", sku: "BAT-12-180", brand: "Y", description: "", salePrice: 9800, category: { name: "Batteries" } },
        ]),
        findFirst: vi.fn(),
      },
    });

    const out = await searchProducts(db as never, "tenant-1", {
      tenantCode: "matos",
      query: "filtre huile",
    });

    expect(out.matches[0]).toMatchObject({ reference: "FIL-H-2205", productId: "p1" });
    expect(out.matches[0].confidence).toBeGreaterThan(0);
    // Non-matching product excluded
    expect(out.matches.find((m) => m.productId === "p2")).toBeUndefined();
  });
});

describe("checkStock", () => {
  it("detects insufficient stock and returns a warning", async () => {
    const { db } = makeDb({
      stockMovement: {
        findMany: vi.fn().mockResolvedValue([
          { locationId: "loc1", movementType: "purchase_in", quantity: 5, location: { code: "NKC", name: "Nouakchott" } },
          { locationId: "loc1", movementType: "sale_out", quantity: 2, location: { code: "NKC", name: "Nouakchott" } },
        ]),
        create: vi.fn(),
      },
    });

    const out = await checkStock(db as never, "tenant-1", {
      tenantCode: "matos",
      productId: "p1",
      quantity: 10,
    });

    expect(out.availableQuantity).toBe(3); // 5 in - 2 out
    expect(out.available).toBe(false);
    expect(out.warning).toMatch(/insuffisant/i);
  });
});

/**
 * Regression suite for defects found against the REAL seeded catalog, plus the
 * vocabulary-driven behaviour. The parser must stay tenant-neutral: every domain
 * word below arrives as DATA (a tenant `search_vocabulary` setting), never code.
 */
const REAL_CATALOG = [
  { id: "fg", name: "Filtre a gasoil separateur d'eau", sku: "FIL-G-1044", brand: "", description: "", salePrice: 1200, category: { name: "Filtration" } },
  { id: "fh", name: "Filtre a huile moteur HD", sku: "FIL-H-2205", brand: "", description: "", salePrice: 850, category: { name: "Filtration" } },
  { id: "b180", name: "Batterie 12V 180Ah poids lourd", sku: "BAT-12-180", brand: "", description: "", salePrice: 9800, category: { name: "Batteries" } },
  { id: "b70", name: "Batterie 12V 70Ah vehicule leger", sku: "BAT-12-70", brand: "", description: "", salePrice: 4500, category: { name: "Batteries" } },
];

/** Exactly the shape a tenant stores in company_settings["search_vocabulary"]. */
const TENANT_VOCABULARY = {
  locale: "fr",
  stopwords: ["et", "ou", "pour", "le", "la", "de", "du", "un", "une", "client", "devis", "prépare"],
  quantityUnits: ["x", "unités", "pcs", "pièces"],
  productTerms: [
    { term: "filtre", synonyms: ["filtres"] },
    { term: "batterie", synonyms: ["batteries"] },
    { term: "huile", synonyms: ["huiles"] },
  ],
  compatibilityTerms: ["hilux", "land cruiser"],
  specificationTerms: [
    { pattern: "\\d+\\s?v\\b", label: "tension" },
    { pattern: "\\d+\\s?ah\\b", label: "capacité" },
  ],
};

const DEMO = "Prépare un devis pour filtre Hilux et batterie 12V pour le client Ahmed.";

/** db whose catalog is REAL_CATALOG and whose tenant supplies TENANT_VOCABULARY. */
function vocabDb() {
  return makeDb({
    companySetting: { findFirst: vi.fn().mockResolvedValue({ value: TENANT_VOCABULARY }) },
    product: { findMany: vi.fn().mockResolvedValue(REAL_CATALOG), findFirst: vi.fn() },
  }).db;
}

describe("summarizeInquiry — vocabulary-driven parsing", () => {
  it("maps 'filtre' to a FILTER and 'batterie' to a BATTERY (no cross-contamination)", async () => {
    const out = await summarizeInquiry(vocabDb() as never, "t1", { tenantCode: "matos", freeText: DEMO });
    const names = out.detectedProducts.map((p) => p.name);
    expect(names.some((n) => /^Filtre/.test(n ?? ""))).toBe(true);
    expect(names.some((n) => /^Batterie/.test(n ?? ""))).toBe(true);
    // exactly one product proposed per detected family
    expect(out.detectedProducts).toHaveLength(2);
  });

  it("treats 'Hilux' as a COMPATIBILITY term, never a product name", async () => {
    const out = await summarizeInquiry(vocabDb() as never, "t1", { tenantCode: "matos", freeText: DEMO });
    expect(out.detectedCompatibility.map((c) => c.term)).toContain("hilux");
    expect(out.detectedCompatibility.every((c) => c.resolved === false)).toBe(true);
    expect(out.requiresCompatibilityConfirmation).toBe(true);
    // The vehicle model must not leak into the product search term.
    expect(out.detectedProducts.every((p) => !p.term.includes("hilux"))).toBe(true);
    expect(out.missingInformation.some((m) => /compatibilit/i.test(m))).toBe(true);
    expect(out.missingInformation.some((m) => /Référence produit exactement compatible/i.test(m))).toBe(true);
  });

  it("treats '12V' as a SPECIFICATION, never a quantity", async () => {
    const out = await summarizeInquiry(vocabDb() as never, "t1", { tenantCode: "matos", freeText: DEMO });
    expect(out.detectedSpecifications.map((s) => s.term)).toContain("12v");
    expect(out.detectedSpecifications[0].label).toBe("tension");
    expect(out.detectedProducts.every((p) => p.quantity === null)).toBe(true);
    expect(out.missingInformation.some((m) => /Quantit/i.test(m))).toBe(true);
    expect(out.missingInformation.some((m) => /Spécification détectée/i.test(m))).toBe(true);
  });

  it("detects the customer and warns that several products tie", async () => {
    const out = await summarizeInquiry(vocabDb() as never, "t1", { tenantCode: "matos", freeText: DEMO });
    expect(out.detectedCustomerName).toBe("Ahmed");
    // "filtre" matches both filters equally — the operator must choose.
    expect(out.missingInformation.some((m) => /Plusieurs produits correspondent/i.test(m))).toBe(true);
  });

  it("reads an explicit quantity ('3 x') and a leading quantity ('2 filtre')", async () => {
    const explicit = await summarizeInquiry(vocabDb() as never, "t1", {
      tenantCode: "matos",
      freeText: "batterie 3 x pour le client Ahmed",
    });
    expect(explicit.detectedProducts[0].quantity).toBe(3);

    const leading = await summarizeInquiry(vocabDb() as never, "t1", {
      tenantCode: "matos",
      freeText: "2 filtre a huile pour le client Ahmed",
    });
    expect(leading.detectedProducts[0].quantity).toBe(2);
  });

  it("stopwords do not inflate confidence ('le' must not match 'leger')", async () => {
    const out = await searchProducts(vocabDb() as never, "t1", {
      tenantCode: "matos",
      query: "batterie 12v pour le client",
    });
    // The 180Ah must not be beaten by the 70Ah merely because "le" occurs in "leger".
    expect(out.matches[0].name).toBe("Batterie 12V 180Ah poids lourd");
  });

  it("stays tenant-neutral: with NO vocabulary it derives product terms from the catalog", async () => {
    const db = makeDb({
      // no companySetting row => derived-from-catalog fallback
      product: { findMany: vi.fn().mockResolvedValue(REAL_CATALOG), findFirst: vi.fn() },
    }).db;
    const out = await summarizeInquiry(db as never, "t1", {
      tenantCode: "any-tenant",
      freeText: "Je cherche un filtre pour le client Ahmed",
    });
    expect(out.detectedProducts.some((p) => /^Filtre/.test(p.name ?? ""))).toBe(true);
    // Without a vocabulary there are no compatibility/specification concepts at all.
    expect(out.detectedCompatibility).toHaveLength(0);
    expect(out.requiresCompatibilityConfirmation).toBe(false);
  });
});

describe("createQuotationDraft", () => {
  it("creates a DRAFT only, writes audit, and never touches invoices or stock", async () => {
    const { db, invoiceCreate, stockMovementCreate, auditCreate } = makeDb({
      customer: {
        findFirst: vi.fn().mockResolvedValue({ id: "cust-1", name: "Ahmed" }),
        findMany: vi.fn(),
      },
      product: {
        findFirst: vi.fn().mockResolvedValue({ id: "p1", name: "Filtre", salePrice: 850 }),
        findMany: vi.fn(),
      },
    });

    const out = await createQuotationDraft(
      db as never,
      "tenant-1",
      "MRU",
      {
        tenantCode: "matos",
        customerId: "cust-1",
        items: [{ productId: "p1", description: "Filtre", quantity: 2 }],
        source: "cai",
      },
      actor,
    );

    expect(out.status).toBe("draft");
    expect(out.quotationNumber).toBeNull();
    expect(out.requiresHumanApproval).toBe(true);
    expect(out.total).toBe(1700); // 2 * 850

    // Hard safety guarantees:
    expect(auditCreate).toHaveBeenCalledTimes(1);
    expect(invoiceCreate).not.toHaveBeenCalled();
    expect(stockMovementCreate).not.toHaveBeenCalled();
    // The persisted quotation status must be draft with no number.
    const createArg = (db.quotation.create as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(createArg.data.status).toBe("draft");
    expect(createArg.data.quotationNumber).toBeNull();
  });

  it("regression: does not read a spec like '12V' as a quantity", async () => {
    const { db } = makeDb({
      product: {
        findFirst: vi.fn().mockResolvedValue({ id: "p1", name: "Batterie 12V", salePrice: 100 }),
        findMany: vi.fn(),
      },
    });
    const out = await createQuotationDraft(
      db as never,
      "tenant-1",
      "MRU",
      { tenantCode: "matos", customerDraft: { name: "X" }, items: [{ productId: "p1", description: "Batterie 12V", quantity: 1 }], source: "cai" },
      actor,
    );
    expect(out.items[0].quantity).toBe(1);
  });

  it("warns (does not fail) when the customer only exists as a draft suggestion", async () => {
    const { db } = makeDb({
      product: {
        findFirst: vi.fn().mockResolvedValue({ id: "p1", name: "Filtre", salePrice: 850 }),
        findMany: vi.fn(),
      },
    });

    const out = await createQuotationDraft(
      db as never,
      "tenant-1",
      "MRU",
      {
        tenantCode: "matos",
        customerDraft: { name: "Nouveau Client" },
        items: [{ productId: "p1", description: "Filtre", quantity: 1 }],
        source: "cai",
      },
      actor,
    );

    expect(out.status).toBe("draft");
    expect(out.warnings.some((w) => /non enregistré/i.test(w))).toBe(true);
  });
});
