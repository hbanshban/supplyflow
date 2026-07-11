import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../../db/prisma.js";
import { errorHandler } from "../../middleware/error-handler.js";
import { INVOICE_TRANSITIONS, invoicesRouter } from "./invoices.routes.js";

vi.mock("../../db/prisma.js", () => ({
  prisma: {
    invoice: { findFirst: vi.fn(), update: vi.fn() },
    auditLog: { create: vi.fn() },
    $transaction: vi.fn()
  }
}));

function app() {
  const testApp = express();
  testApp.use(express.json());
  testApp.use((req, _res, next) => {
    req.context = {
      requestId: "t",
      tenantId: "tenant-1",
      userId: "user-1",
      permissions: ["invoices.read", "invoices.write"]
    };
    next();
  });
  testApp.use("/invoices", invoicesRouter);
  testApp.use(errorHandler);
  return testApp;
}

describe("invoice status transitions", () => {
  beforeEach(() => {
    vi.mocked(prisma.invoice.findFirst).mockReset();
    vi.mocked(prisma.invoice.update).mockReset();
    vi.mocked(prisma.auditLog.create).mockReset().mockResolvedValue({ id: "a1" } as never);
    vi.mocked(prisma.$transaction).mockReset();
    vi.mocked(prisma.$transaction).mockImplementation(
      ((fn: (tx: unknown) => Promise<unknown>) => fn(prisma)) as never
    );
  });

  it("has no outgoing transitions from terminal states", () => {
    expect(INVOICE_TRANSITIONS.paid).toHaveLength(0);
    expect(INVOICE_TRANSITIONS.cancelled).toHaveLength(0);
  });

  it("allows draft → issued", async () => {
    vi.mocked(prisma.invoice.findFirst).mockResolvedValue({ id: "inv-1", status: "draft", issueDate: null } as never);
    vi.mocked(prisma.invoice.update).mockResolvedValue({ id: "inv-1", status: "issued" } as never);

    const res = await request(app()).patch("/invoices/inv-1/status").send({ status: "issued" }).expect(200);
    expect(res.body.data.status).toBe("issued");
    expect(prisma.auditLog.create).toHaveBeenCalled();
  });

  it("rejects an invalid transition (paid → draft) with 400", async () => {
    vi.mocked(prisma.invoice.findFirst).mockResolvedValue({ id: "inv-1", status: "paid", issueDate: new Date() } as never);
    const res = await request(app()).patch("/invoices/inv-1/status").send({ status: "draft" }).expect(400);
    expect(res.body.error.code).toBe("INVALID_STATUS_TRANSITION");
    expect(prisma.invoice.update).not.toHaveBeenCalled();
  });

  it("rejects an unknown target status with 400", async () => {
    const res = await request(app()).patch("/invoices/inv-1/status").send({ status: "banana" }).expect(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 404 for a missing invoice", async () => {
    vi.mocked(prisma.invoice.findFirst).mockResolvedValue(null as never);
    await request(app()).patch("/invoices/missing/status").send({ status: "issued" }).expect(404);
  });

  it("is idempotent when the status is unchanged", async () => {
    vi.mocked(prisma.invoice.findFirst).mockResolvedValue({ id: "inv-1", status: "issued", issueDate: new Date() } as never);
    const res = await request(app()).patch("/invoices/inv-1/status").send({ status: "issued" }).expect(200);
    expect(res.body.data.status).toBe("issued");
    expect(prisma.invoice.update).not.toHaveBeenCalled();
  });
});
