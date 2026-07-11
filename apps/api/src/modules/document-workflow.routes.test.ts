import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { errorHandler } from "../middleware/error-handler.js";
import { quotationsRouter } from "./quotations/quotations.routes.js";
import { invoicesRouter } from "./invoices/invoices.routes.js";
import { deliveryNotesRouter } from "./delivery-notes/delivery-notes.routes.js";
import { prisma } from "../db/prisma.js";
import { archiveDocumentPdf } from "./documents/document-archive.service.js";

vi.mock("../modules/audit/audit.service.js", () => ({ writeAudit: vi.fn() }));
vi.mock("../modules/documents/document-archive.service.js", () => ({ archiveDocumentPdf: vi.fn() }));
vi.mock("../modules/document-sequences/sequence.service.js", () => ({
  nextDocumentNumber: vi.fn(async (_tx: unknown, _tenant: string, type: string) =>
    type === "quotation" ? "DEV-TEST-001" : type === "invoice" ? "FAC-TEST-001" : "BL-TEST-001"
  )
}));
vi.mock("../db/prisma.js", () => ({
  prisma: {
    $transaction: vi.fn(),
    quotation: { create: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
    invoice: { create: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
    deliveryNote: { create: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
    stockLocation: { findFirst: vi.fn() },
    stockMovement: { create: vi.fn() },
    companySetting: { findFirst: vi.fn() },
    tenant: { findFirst: vi.fn() },
    auditLog: { create: vi.fn() }
  }
}));

type Row = Record<string, any>;
let quotation: Row;
let invoice: Row | null;
let deliveryNote: Row | null;
let movements: Row[];

function app() {
  const testApp = express();
  testApp.use(express.json());
  testApp.use((req, _res, next) => {
    req.context = {
      requestId: "workflow-test",
      tenantId: "tenant-1",
      userId: "user-1",
      permissions: ["quotations.read", "quotations.write", "quotations.send", "invoices.read", "invoices.write", "delivery_notes.read", "delivery_notes.write"]
    };
    next();
  });
  testApp.use("/quotations", quotationsRouter);
  testApp.use("/invoices", invoicesRouter);
  testApp.use("/delivery-notes", deliveryNotesRouter);
  testApp.use(errorHandler);
  return testApp;
}

describe("MATOS devis → facture → BL → stock workflow", () => {
  beforeEach(() => {
    quotation = { id: "q1", tenantId: "tenant-1", status: "draft", customerId: "c1", currency: "MRU", subtotalAmount: 2000, discountAmount: 0, taxAmount: 0, totalAmount: 2000, items: [{ id: "qi1", productId: "p1", description: "Filtre", quantity: 2, unitPrice: 1000, discountAmount: 0, taxRate: 0, taxAmount: 0, lineTotal: 2000, sortOrder: 1 }] };
    invoice = null;
    deliveryNote = null;
    movements = [];
    vi.mocked(archiveDocumentPdf).mockReset().mockResolvedValue({} as never);

    (prisma.$transaction as any).mockImplementation(async (callback: any) => callback(prisma));
    (prisma.quotation.create as any).mockImplementation(async ({ data }: any) => {
      quotation = { ...quotation, ...data, items: data.items.create.map((item: Row, index: number) => ({ id: `qi${index + 1}`, ...item })) };
      return quotation as never;
    });
    (prisma.quotation.findFirst as any).mockImplementation(async () => quotation);
    (prisma.quotation.update as any).mockImplementation(async ({ data }: any) => {
      quotation = { ...quotation, ...data };
      return quotation as never;
    });
    (prisma.invoice.findFirst as any).mockImplementation(async () => invoice);
    (prisma.invoice.create as any).mockImplementation(async ({ data }: any) => {
      invoice = { id: "i1", status: "draft", totalAmount: data.totalAmount, paidAmount: 0, balanceDue: data.balanceDue, ...data, items: data.items.create.map((item: Row, index: number) => ({ id: `ii${index + 1}`, ...item })) };
      return invoice as never;
    });
    (prisma.invoice.update as any).mockImplementation(async ({ data }: any) => {
      invoice = { ...invoice!, ...data };
      return invoice as never;
    });
    (prisma.deliveryNote.findFirst as any).mockImplementation(async () => deliveryNote);
    (prisma.deliveryNote.create as any).mockImplementation(async ({ data }: any) => {
      deliveryNote = { id: "bl1", ...data, items: data.items.create.map((item: Row, index: number) => ({ id: `bli${index + 1}`, ...item })) };
      return deliveryNote as never;
    });
    (prisma.deliveryNote.updateMany as any).mockImplementation(async () => {
      if (!deliveryNote || deliveryNote.status !== "draft") return { count: 0 } as never;
      deliveryNote.status = "delivered";
      return { count: 1 } as never;
    });
    (prisma.deliveryNote.update as any).mockImplementation(async () => deliveryNote);
    vi.mocked(prisma.stockLocation.findFirst).mockResolvedValue({ id: "loc1" } as never);
    vi.mocked(prisma.companySetting.findFirst).mockResolvedValue(null as never);
    vi.mocked(prisma.tenant.findFirst).mockResolvedValue({ id: "tenant-1", name: "MATOS", defaultCurrency: "MRU" } as never);
    (prisma.stockMovement.create as any).mockImplementation(async ({ data }: any) => {
      const movement = { id: `m${movements.length + 1}`, ...data };
      movements.push(movement);
      return movement as never;
    });
  });

  it("executes the full workflow and decreases stock exactly once", async () => {
    const server = app();

    const created = await request(server).post("/quotations").send({ customerId: "c1", items: [{ productId: "p1", description: "Filtre", quantity: 2, unitPrice: 1000 }] }).expect(201);
    expect(created.body.data.status).toBe("draft");
    expect(movements).toHaveLength(0);

    await request(server).post("/quotations/q1/send").send({}).expect(200);
    expect(quotation.status).toBe("sent");
    await request(server).post("/quotations/q1/accept").send({}).expect(200);
    expect(quotation.status).toBe("accepted");

    const converted = await request(server).post("/quotations/q1/convert-to-invoice").send({}).expect(201);
    expect(converted.body.data.invoice.status).toBe("draft");
    expect(quotation.status).toBe("converted_to_invoice");
    expect(movements).toHaveLength(0);

    await request(server).patch("/invoices/i1/status").send({ status: "issued" }).expect(200);
    expect(invoice?.status).toBe("issued");
    expect(archiveDocumentPdf).toHaveBeenCalledWith(expect.objectContaining({ kind: "invoice", event: "invoice.issued", documentId: "i1" }));
    await request(server).patch("/invoices/i1/status").send({ status: "paid" }).expect(200);
    expect(invoice?.status).toBe("paid");
    expect(invoice?.balanceDue).toBe(0);
    expect(archiveDocumentPdf).toHaveBeenCalledWith(expect.objectContaining({ kind: "invoice", event: "invoice.paid", documentId: "i1" }));

    const bl = await request(server).post("/delivery-notes").send({ invoiceId: "i1" }).expect(201);
    expect(bl.body.data.status).toBe("draft");
    expect(movements).toHaveLength(0);

    await request(server).post("/delivery-notes/bl1/deliver").send({}).expect(200);
    expect(deliveryNote?.status).toBe("delivered");
    expect(movements).toHaveLength(1);
    expect(movements[0]).toMatchObject({ movementType: "sale_out", quantity: 2, sourceType: "delivery_note", sourceId: "bl1", sourceLineId: "bli1" });
    expect(archiveDocumentPdf).toHaveBeenCalledWith(expect.objectContaining({ kind: "delivery_note", event: "delivery_note.delivered", documentId: "bl1" }));

    const repeated = await request(server).post("/delivery-notes/bl1/deliver").send({}).expect(409);
    expect(repeated.body.error.code).toBe("ALREADY_DELIVERED");
    expect(movements).toHaveLength(1);
    expect(archiveDocumentPdf).toHaveBeenCalledTimes(3);
  });

  it("rejects invalid status transitions and an unaccepted quotation BL", async () => {
    const server = app();
    await request(server).post("/quotations/q1/accept").send({}).expect(409);
    const badBl = await request(server).post("/delivery-notes").send({ quotationId: "q1" }).expect(409);
    expect(badBl.body.error.code).toBe("INVALID_SOURCE_STATUS");
    expect(movements).toHaveLength(0);
  });
});
