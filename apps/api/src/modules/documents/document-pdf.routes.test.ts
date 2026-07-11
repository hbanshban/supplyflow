import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { errorHandler } from "../../middleware/error-handler.js";
import { quotationsRouter } from "../quotations/quotations.routes.js";
import { invoicesRouter } from "../invoices/invoices.routes.js";
import { deliveryNotesRouter } from "../delivery-notes/delivery-notes.routes.js";
import { prisma } from "../../db/prisma.js";

vi.mock("../audit/audit.service.js", () => ({ writeAudit: vi.fn() }));
vi.mock("../document-sequences/sequence.service.js", () => ({ nextDocumentNumber: vi.fn() }));
vi.mock("../../db/prisma.js", () => ({
  prisma: {
    quotation: { findFirst: vi.fn() },
    invoice: { findFirst: vi.fn() },
    deliveryNote: { findFirst: vi.fn() },
    companySetting: { findFirst: vi.fn() },
    tenant: { findFirst: vi.fn() },
    stockMovement: { create: vi.fn() }
  }
}));

const customer = {
  name: "Client Test",
  email: "client@example.com",
  phone: "+222 30 00 00 00",
  billingAddress: { addressLine1: "Rue 12", city: "Nouakchott", country: "Mauritanie" }
};

const quotation = {
  id: "q1",
  tenantId: "tenant-1",
  quotationNumber: "DEV-2025-0001",
  issueDate: new Date("2025-01-15"),
  status: "sent",
  currency: "MRU",
  subtotalAmount: 2000,
  discountAmount: 0,
  taxAmount: 0,
  totalAmount: 2000,
  notes: "Merci de votre confiance.",
  customer,
  items: [{ description: "Filtre à huile", quantity: 2, unitPrice: 1000, lineTotal: 2000, sortOrder: 1 }]
};

const invoice = {
  id: "i1",
  tenantId: "tenant-1",
  invoiceNumber: "FAC-2025-0001",
  issueDate: new Date("2025-01-16"),
  dueDate: new Date("2025-02-16"),
  status: "issued",
  currency: "MRU",
  subtotalAmount: 2000,
  discountAmount: 0,
  taxAmount: 0,
  totalAmount: 2000,
  paidAmount: 0,
  balanceDue: 2000,
  customer,
  items: [{ description: "Filtre à huile", quantity: 2, unitPrice: 1000, lineTotal: 2000, sortOrder: 1 }]
};

const deliveryNote = {
  id: "bl1",
  tenantId: "tenant-1",
  deliveryNumber: "BL-2025-0001",
  deliveryDate: new Date("2025-01-17"),
  status: "delivered",
  currency: "MRU",
  deliveryAddress: { addressLine1: "Chantier Nord", city: "Nouakchott", country: "Mauritanie" },
  customer,
  items: [{ description: "Filtre à huile", quantity: 2, sortOrder: 1 }]
};

function app(permissions: string[]) {
  const testApp = express();
  testApp.use(express.json());
  testApp.use((req, _res, next) => {
    req.context = { requestId: "pdf-test", tenantId: "tenant-1", userId: "user-1", permissions };
    next();
  });
  testApp.use("/quotations", quotationsRouter);
  testApp.use("/invoices", invoicesRouter);
  testApp.use("/delivery-notes", deliveryNotesRouter);
  testApp.use(errorHandler);
  return testApp;
}

/** Accumulate a binary response body into a Buffer (supertest won't parse application/pdf). */
function binaryParser(res: NodeJS.ReadableStream, callback: (err: Error | null, body: Buffer) => void) {
  const chunks: Buffer[] = [];
  res.on("data", (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
  res.on("end", () => callback(null, Buffer.concat(chunks)));
}

const READER = ["quotations.read", "invoices.read", "delivery_notes.read"];

describe("MATOS document PDF exports", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (prisma.quotation.findFirst as any).mockResolvedValue(quotation);
    (prisma.invoice.findFirst as any).mockResolvedValue(invoice);
    (prisma.deliveryNote.findFirst as any).mockResolvedValue(deliveryNote);
    (prisma.companySetting.findFirst as any).mockResolvedValue({
      value: {
        name: "MATOS",
        legal: { legalName: "ETS MATOS FOURNITURES", nif: "00043836" },
        contact: { addressLine1: "Tevragh Zeina", city: "Nouakchott", country: "Mauritanie", phones: ["+222 36 30 21 10"], email: "contact@matosets.com" },
        bank: { bankName: "BPM", accountHolder: "ETS MATOS FOURNITURES", accountNumber: "1002949" }
      }
    });
    (prisma.tenant.findFirst as any).mockResolvedValue({ name: "MATOS", defaultCurrency: "MRU" });
  });

  const cases = [
    { kind: "Devis", path: "/quotations/q1/pdf", filename: "Devis-DEV-2025-0001.pdf" },
    { kind: "Facture", path: "/invoices/i1/pdf", filename: "Facture-FAC-2025-0001.pdf" },
    { kind: "BL", path: "/delivery-notes/bl1/pdf", filename: "Bon-de-livraison-BL-2025-0001.pdf" }
  ];

  for (const testCase of cases) {
    it(`returns 200 application/pdf for a ${testCase.kind}`, async () => {
      const res = await request(app(READER))
        .get(testCase.path)
        .buffer(true)
        .parse(binaryParser as never)
        .expect(200);

      expect(res.headers["content-type"]).toContain("application/pdf");
      expect(res.headers["content-disposition"]).toContain(`filename="${testCase.filename}"`);
      expect(Buffer.isBuffer(res.body)).toBe(true);
      expect((res.body as Buffer).subarray(0, 5).toString("latin1")).toBe("%PDF-");
      expect((res.body as Buffer).length).toBeGreaterThan(500);
    });
  }

  it("rejects PDF export without the read permission (403)", async () => {
    await request(app([])).get("/quotations/q1/pdf").expect(403);
  });

  it("returns 404 for an unknown document id", async () => {
    (prisma.quotation.findFirst as any).mockResolvedValue(null);
    await request(app(READER)).get("/quotations/does-not-exist/pdf").expect(404);
  });

  it("does not mutate stock or workflow state when generating a PDF", async () => {
    await request(app(READER)).get("/quotations/q1/pdf").buffer(true).parse(binaryParser as never).expect(200);
    await request(app(READER)).get("/invoices/i1/pdf").buffer(true).parse(binaryParser as never).expect(200);
    await request(app(READER)).get("/delivery-notes/bl1/pdf").buffer(true).parse(binaryParser as never).expect(200);

    expect(prisma.stockMovement.create).not.toHaveBeenCalled();
    expect(deliveryNote.status).toBe("delivered");
    expect(invoice.status).toBe("issued");
  });
});
