import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

/**
 * Route-level proof that invalid create payloads return 400 (not 500), for the
 * four flows the integration test flagged: products, customers, stock movements,
 * quotations. Every route funnels its Prisma error through the shared
 * errorHandler; these tests guard that the wiring stays intact.
 */

const CLIENT_VERSION = "5.18.0";
const validationError = (msg: string) =>
  new Prisma.PrismaClientValidationError(msg, { clientVersion: CLIENT_VERSION });

// A tx whose create() throws the given error; $transaction just runs the callback.
function throwingPrisma(error: unknown) {
  const model = {
    findMany: vi.fn().mockResolvedValue([]),
    findFirst: vi.fn().mockResolvedValue(null),
    findUnique: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockRejectedValue(error),
  };
  const tx = { product: model, customer: model, stockMovement: model, quotation: model };
  return {
    ...tx,
    $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
  };
}

// Mutable holder so each test installs its own throwing prisma before importing routers.
const state: { prisma: ReturnType<typeof throwingPrisma> } = { prisma: throwingPrisma(new Error()) };

vi.mock("./db/prisma.js", () => ({
  get prisma() {
    return state.prisma;
  },
}));
// Bypass RBAC — we are testing validation, not permissions.
vi.mock("./modules/rbac/rbac.middleware.js", () => ({
  requirePermission: () => (_req: express.Request, _res: express.Response, next: express.NextFunction) => next(),
}));
vi.mock("./modules/audit/audit.service.js", () => ({ writeAudit: vi.fn().mockResolvedValue(undefined) }));

const { createCrudRouter } = await import("./utils/crud-router.js");
const { stockMovementsRouter } = await import("./modules/stock/stock-movements.routes.js");
const { quotationsRouter } = await import("./modules/quotations/quotations.routes.js");
const { errorHandler } = await import("./middleware/error-handler.js");

function mount(router: express.Router) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.context = { requestId: "test", tenantId: "11111111-1111-1111-1111-111111111111", userId: "22222222-2222-2222-2222-222222222222" };
    next();
  });
  app.use("/", router);
  app.use(errorHandler);
  return app;
}

const productRouter = () =>
  createCrudRouter({
    modelName: "products",
    delegateName: "product",
    delegate: state.prisma.product as never,
    tenantScoped: true,
    softDelete: true,
  });

const customerRouter = () =>
  createCrudRouter({
    modelName: "customers",
    delegateName: "customer",
    delegate: state.prisma.customer as never,
    tenantScoped: true,
    softDelete: true,
  });

describe("create validation returns 400 (never 500)", () => {
  it("product create with an invalid/unknown field → 400", async () => {
    state.prisma = throwingPrisma(validationError("Unknown argument `purchasePrice`. Available options are marked with ?."));
    const res = await request(mount(productRouter())).post("/").send({ sku: "X", purchasePrice: 5 }).expect(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.message).toContain("purchasePrice");
    expect(res.body.error.message).not.toContain("invocation");
  });

  it("customer create missing a required field → 400", async () => {
    state.prisma = throwingPrisma(validationError("Argument `name` is missing."));
    const res = await request(mount(customerRouter())).post("/").send({ phone: "123" }).expect(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.message).toMatch(/missing/i);
  });

  it("stock movement create with an invalid field → 400", async () => {
    state.prisma = throwingPrisma(validationError("Unknown argument `qty`. Did you mean `quantity`?"));
    const res = await request(mount(stockMovementsRouter)).post("/").send({ qty: 3 }).expect(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect([400]).toContain(res.status);
  });

  it("quotation create with an invalid payload (items not a list) → 400, not 500", async () => {
    state.prisma = throwingPrisma(validationError("unused"));
    // A non-array `items` used to crash normalizeQuotationItems (.map) => 500.
    const res = await request(mount(quotationsRouter)).post("/").send({ customerId: "c1", items: "oops" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.message).toMatch(/items/i);
  });
});
