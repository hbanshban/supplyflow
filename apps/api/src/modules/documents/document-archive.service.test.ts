import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { archiveDocumentPdf } from "./document-archive.service.js";

let storageRoot: string;

const company = {
  name: "MATOS",
  legalName: "ETS MATOS FOURNITURES",
  nif: "NIF-DEMO",
  addressLines: ["Nouakchott"],
  phones: ["+222 00 00 00 00"],
  email: "demo@example.test",
  bank: { bankName: "BPM", accountHolder: "ETS MATOS FOURNITURES", accountNumber: "1002949" },
  currency: "MRU"
};

const document = {
  kind: "invoice" as const,
  number: "FAC-TEST-001",
  date: new Date("2026-07-11"),
  status: "issued",
  currency: "MRU",
  customer: { name: "Client test" },
  items: [{ description: "Filtre", quantity: 2, unitPrice: 1000, lineTotal: 2000 }],
  totals: { subtotal: 2000, total: 2000, paid: 0, balance: 2000 }
};

describe("document PDF archival", () => {
  beforeEach(async () => {
    storageRoot = await mkdtemp(path.join(os.tmpdir(), "supplyflow-pdf-archive-"));
    process.env.SUPPLYFLOW_STORAGE_PATH = storageRoot;
  });

  afterEach(async () => {
    delete process.env.SUPPLYFLOW_STORAGE_PATH;
    await rm(storageRoot, { recursive: true, force: true });
  });

  it("stores immutable PDF metadata and deduplicates the same business event", async () => {
    const rows: any[] = [];
    const attachment = {
      findMany: vi.fn(async () => rows),
      create: vi.fn(async ({ data }: any) => {
        const row = { id: `a${rows.length + 1}`, createdAt: new Date(), ...data };
        rows.push(row);
        return row;
      })
    };
    const input = {
      tx: { attachment } as any,
      tenantId: "tenant-1",
      actorUserId: "user-1",
      documentId: "invoice-1",
      documentNumber: "FAC-TEST-001",
      kind: "invoice" as const,
      event: "invoice.issued",
      document,
      company
    };

    const first = await archiveDocumentPdf(input);
    const duplicate = await archiveDocumentPdf(input);

    expect(duplicate.id).toBe(first.id);
    expect(attachment.create).toHaveBeenCalledTimes(1);
    expect(first.fileName).toBe("Facture-FAC-TEST-001-v1.pdf");
    expect(first.fileSizeBytes).toBeGreaterThan(100n);
    expect(first.checksum).toMatch(/^[a-f0-9]{64}$/);
    expect(first.metadata).toMatchObject({ documentType: "invoice", documentId: "invoice-1", documentNumber: "FAC-TEST-001", version: 1, archiveEvent: "invoice.issued" });
    const bytes = await readFile(path.join(storageRoot, ...first.storageKey.split("/")));
    expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");

    const paid = await archiveDocumentPdf({ ...input, event: "invoice.paid", document: { ...document, status: "paid" } });
    expect(paid.fileName).toBe("Facture-FAC-TEST-001-v2.pdf");
    expect(attachment.create).toHaveBeenCalledTimes(2);
  });
});
