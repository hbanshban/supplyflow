import type { DocumentType, Prisma, PrismaClient } from "@prisma/client";

type SequenceClient = PrismaClient | Prisma.TransactionClient;

const defaultPrefixes: Record<DocumentType, string> = {
  quotation: "DEV",
  invoice: "FAC",
  delivery_note: "BL",
  purchase_order: "BC",
  rental_booking: "LOC"
};

export async function nextDocumentNumber(
  db: SequenceClient,
  tenantId: string,
  documentType: DocumentType,
  date = new Date()
) {
  const year = String(date.getUTCFullYear());
  const prefix = defaultPrefixes[documentType];
  const pattern = `${prefix}-{YYYY}-{SEQ4}`;

  const sequence = await db.documentSequence.upsert({
    where: {
      tenantId_documentType_periodKey: {
        tenantId,
        documentType,
        periodKey: year
      }
    },
    update: {
      currentValue: { increment: 1 }
    },
    create: {
      tenantId,
      documentType,
      prefix,
      pattern,
      currentValue: 1,
      periodKey: year
    }
  });

  const seq = Number(sequence.currentValue).toString().padStart(4, "0");

  return sequence.pattern
    .replaceAll("{PREFIX}", sequence.prefix)
    .replaceAll("{YYYY}", year)
    .replaceAll("{SEQ4}", seq)
    .replaceAll("{SEQ5}", seq.padStart(5, "0"));
}
