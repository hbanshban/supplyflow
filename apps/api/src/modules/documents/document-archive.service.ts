import { createHash } from "node:crypto";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import {
  documentPdfFilename,
  renderDocumentPdf,
  type CompanyProfile,
  type DocumentKind,
  type RenderableDocument
} from "./document-pdf.js";

type ArchiveTx = Pick<Prisma.TransactionClient, "attachment">;

export interface ArchivedPdf {
  id: string;
  fileName: string;
  fileSizeBytes: bigint;
  checksum: string | null;
  storageKey: string;
  metadata: unknown;
}

export function documentStorageRoot(): string {
  return path.resolve(process.env.SUPPLYFLOW_STORAGE_PATH?.trim() || "var/storage");
}

export async function archiveDocumentPdf(input: {
  tx: ArchiveTx;
  tenantId: string;
  actorUserId?: string;
  documentId: string;
  documentNumber: string | null | undefined;
  kind: DocumentKind;
  event: string;
  document: RenderableDocument;
  company: CompanyProfile;
}): Promise<ArchivedPdf> {
  const existing = await input.tx.attachment.findMany({
    where: { tenantId: input.tenantId, ownerType: input.kind, ownerId: input.documentId, status: "active" },
    orderBy: { createdAt: "asc" }
  });
  const duplicate = existing.find((item) => {
    const metadata = item.metadata as Record<string, unknown> | null;
    return metadata?.archiveEvent === input.event;
  });
  if (duplicate) return duplicate;

  const version = existing.reduce((max, item) => {
    const metadata = item.metadata as Record<string, unknown> | null;
    const value = Number(metadata?.version ?? 0);
    return Number.isFinite(value) ? Math.max(max, value) : max;
  }, 0) + 1;

  const buffer = await renderDocumentPdf(input.document, input.company);
  const checksum = createHash("sha256").update(buffer).digest("hex");
  const baseName = documentPdfFilename(input.kind, input.documentNumber).replace(/\.pdf$/i, "");
  const fileName = `${baseName}-v${version}.pdf`;
  const storageKey = path.posix.join(input.tenantId, input.kind, input.documentId, fileName);
  const destination = path.join(documentStorageRoot(), ...storageKey.split("/"));
  const temporary = `${destination}.tmp-${process.pid}-${Date.now()}`;

  await mkdir(path.dirname(destination), { recursive: true });
  try {
    await writeFile(temporary, buffer, { flag: "wx" });
    await rename(temporary, destination);
    return await input.tx.attachment.create({
      data: {
        tenantId: input.tenantId,
        ownerType: input.kind,
        ownerId: input.documentId,
        fileName,
        mimeType: "application/pdf",
        fileSizeBytes: BigInt(buffer.length),
        storageProvider: "local",
        storageKey,
        checksum,
        visibility: "private",
        createdById: input.actorUserId,
        metadata: {
          documentType: input.kind,
          documentId: input.documentId,
          documentNumber: input.documentNumber ?? null,
          version,
          archiveEvent: input.event,
          sha256: checksum
        }
      }
    });
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => undefined);
    await rm(destination, { force: true }).catch(() => undefined);
    throw error;
  }
}
