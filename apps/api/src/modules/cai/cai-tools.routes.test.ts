import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../../db/prisma.js";
import { errorHandler } from "../../middleware/error-handler.js";
import { caiToolsRouter } from "./cai-tools.routes.js";

vi.mock("../../db/prisma.js", () => ({
  prisma: {
    tenant: { findFirst: vi.fn() },
    companySetting: { findFirst: vi.fn() },
    productCategory: { findMany: vi.fn() },
    product: { findMany: vi.fn(), findFirst: vi.fn() },
    customer: { findMany: vi.fn(), findFirst: vi.fn() },
    stockMovement: { findMany: vi.fn(), create: vi.fn() },
    quotation: { create: vi.fn() },
    invoice: { create: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));

function app() {
  const testApp = express();
  testApp.use(express.json());
  testApp.use((req, _res, next) => {
    req.context = { requestId: "test-request" };
    next();
  });
  testApp.use("/api/v1/cai", caiToolsRouter);
  testApp.use(errorHandler);
  return testApp;
}

function tenantFixture(enabled: boolean) {
  return {
    id: "tenant-id",
    slug: "matos",
    status: "active",
    settings: [
      { key: "business_rules", value: { featureFlags: { ai_sales_assistant: enabled } } },
      { key: "localization", value: { currency: "MRU" } },
    ],
  };
}

describe("CAI tool endpoints", () => {
  beforeEach(() => {
    vi.mocked(prisma.tenant.findFirst).mockReset();
    // No tenant vocabulary => parser derives product terms from the catalog.
    vi.mocked(prisma.companySetting.findFirst).mockReset().mockResolvedValue(null as never);
    vi.mocked(prisma.productCategory.findMany).mockReset().mockResolvedValue([] as never);
    vi.mocked(prisma.product.findMany).mockReset().mockResolvedValue([] as never);
    vi.mocked(prisma.product.findFirst).mockReset().mockResolvedValue(null as never);
    vi.mocked(prisma.customer.findMany).mockReset().mockResolvedValue([] as never);
    vi.mocked(prisma.stockMovement.findMany).mockReset().mockResolvedValue([] as never);
    vi.mocked(prisma.quotation.create).mockReset();
    vi.mocked(prisma.invoice.create).mockReset();
    vi.mocked(prisma.auditLog.create).mockReset().mockResolvedValue({ id: "a1" } as never);
  });

  it("returns feature_disabled (403) when the flag is off", async () => {
    vi.mocked(prisma.tenant.findFirst).mockResolvedValue(tenantFixture(false) as never);
    const res = await request(app())
      .post("/api/v1/cai/tools/search-products")
      .send({ tenantCode: "matos", query: "filtre" })
      .expect(403);
    expect(res.body.error.code).toBe("feature_disabled");
  });

  it("refuses when no tenant can be resolved (400 TENANT_REQUIRED)", async () => {
    const res = await request(app())
      .post("/api/v1/cai/tools/create-quotation-draft")
      .send({ items: [] })
      .expect(400);
    expect(res.body.error.code).toBe("TENANT_REQUIRED");
    expect(prisma.quotation.create).not.toHaveBeenCalled();
  });

  it("orchestrates a deterministic DRAFT for the demo prompt and issues no invoice/stock", async () => {
    vi.mocked(prisma.tenant.findFirst).mockResolvedValue(tenantFixture(true) as never);
    // summarize → searchProducts finds these products
    vi.mocked(prisma.product.findMany).mockResolvedValue([
      { id: "p1", name: "Filtre à huile Hilux", sku: "FIL-HLX", brand: "", description: "hilux", salePrice: 850, category: { name: "Filtration" } },
      { id: "p2", name: "Batterie 12V 180Ah", sku: "BAT-12", brand: "", description: "12v", salePrice: 9800, category: { name: "Batteries" } },
    ] as never);
    vi.mocked(prisma.product.findFirst).mockImplementation((async (args: { where: { id: string } }) => {
      const map: Record<string, unknown> = {
        p1: { id: "p1", name: "Filtre à huile Hilux", salePrice: 850 },
        p2: { id: "p2", name: "Batterie 12V 180Ah", salePrice: 9800 },
      };
      return map[args.where.id] ?? null;
    }) as never);
    vi.mocked(prisma.customer.findMany).mockResolvedValue([] as never); // Ahmed not on file → draft suggestion
    vi.mocked(prisma.quotation.create).mockImplementation((async (args: { data: Record<string, unknown> }) => ({
      id: "quote-1",
      totalAmount: args.data.totalAmount,
      status: args.data.status,
      quotationNumber: args.data.quotationNumber ?? null,
      items: (args.data.items as { create: unknown[] }).create,
    })) as never);

    const res = await request(app())
      .post("/api/v1/cai/sales-assistant/draft-quotation")
      .send({ tenantCode: "matos", text: "Prépare un devis pour filtre Hilux et batterie 12V pour le client Ahmed." })
      .expect(201);

    expect(res.body.data.draft.status).toBe("draft");
    expect(res.body.data.draft.quotationNumber).toBeNull();
    expect(res.body.data.requiresHumanApproval).toBe(true);
    expect(res.body.data.summary.detectedCustomerName).toMatch(/ahmed/i);
    // Safety: no invoice created by the assistant.
    expect(prisma.invoice.create).not.toHaveBeenCalled();
    expect(prisma.stockMovement.create).not.toHaveBeenCalled();
    // Audit written.
    expect(prisma.auditLog.create).toHaveBeenCalled();
  });
});
