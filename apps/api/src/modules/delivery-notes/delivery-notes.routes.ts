import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import { writeAudit } from "../audit/audit.service.js";
import { nextDocumentNumber } from "../document-sequences/sequence.service.js";
import { requirePermission } from "../rbac/rbac.middleware.js";
import { requireTenantId } from "../../utils/tenant.js";
import { buildDocumentPdf, deliveryNoteToRenderable, loadCompanyProfile, sendDocumentPdf } from "../documents/document-pdf.js";
import { archiveDocumentPdf } from "../documents/document-archive.service.js";

export const deliveryNotesRouter = Router();

const deliveryNoteInclude = {
  customer: true,
  invoice: true,
  items: { orderBy: { sortOrder: "asc" }, include: { product: true } }
} as const;

deliveryNotesRouter.get(
  "/",
  requirePermission("delivery_notes.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const data = await prisma.deliveryNote.findMany({
      where: { tenantId, deletedAt: null },
      include: deliveryNoteInclude,
      orderBy: { createdAt: "desc" }
    });

    res.json({ data });
  })
);

deliveryNotesRouter.get(
  "/:id",
  requirePermission("delivery_notes.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const data = await prisma.deliveryNote.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null },
      include: deliveryNoteInclude
    });

    if (!data) {
      throw new AppError(404, "NOT_FOUND", "Delivery note not found.");
    }

    res.json({ data });
  })
);

deliveryNotesRouter.get(
  "/:id/pdf",
  requirePermission("delivery_notes.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const deliveryNote = await prisma.deliveryNote.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null },
      include: deliveryNoteInclude
    });

    if (!deliveryNote) {
      throw new AppError(404, "NOT_FOUND", "Delivery note not found.");
    }

    const { buffer, filename } = await buildDocumentPdf(deliveryNoteToRenderable(deliveryNote), tenantId);
    sendDocumentPdf(res, buffer, filename);
  })
);

deliveryNotesRouter.post(
  "/",
  requirePermission("delivery_notes.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const body = req.body as { invoiceId?: string; quotationId?: string; notes?: string };

    const invoice = body.invoiceId
      ? await prisma.invoice.findFirst({
          where: { id: body.invoiceId, tenantId, deletedAt: null },
          include: { items: true }
        })
      : null;
    const quotation =
      !invoice && body.quotationId
        ? await prisma.quotation.findFirst({
            where: { id: body.quotationId, tenantId, deletedAt: null },
            include: { items: true }
          })
        : null;

    if (!invoice && !quotation) {
      throw new AppError(400, "SOURCE_REQUIRED", "invoiceId or quotationId is required.");
    }
    if (invoice?.status === "cancelled") {
      throw new AppError(409, "INVALID_SOURCE_STATUS", "Une facture annulée ne peut pas créer un bon de livraison.");
    }
    if (quotation && !["accepted", "converted_to_invoice"].includes(quotation.status)) {
      throw new AppError(
        409,
        "INVALID_SOURCE_STATUS",
        "Le devis doit être accepté ou converti en facture avant de créer un bon de livraison."
      );
    }

    const sourceItems = invoice?.items ?? quotation?.items ?? [];
    const created = await prisma.$transaction(async (tx) => {
      const deliveryNumber = await nextDocumentNumber(tx, tenantId, "delivery_note");
      return tx.deliveryNote.create({
        data: {
          tenantId,
          deliveryNumber,
          customerId: invoice?.customerId ?? quotation?.customerId ?? null,
          invoiceId: invoice?.id ?? null,
          deliveryDate: new Date(),
          notes: body.notes,
          status: "draft",
          createdById: req.context.userId,
          items: {
            create: sourceItems.map((item, index) => ({
              tenantId,
              productId: item.productId,
              sourceInvoiceItemId: invoice ? item.id : null,
              description: item.description,
              quantity: item.quantity,
              unitOfMeasure: "unit",
              sortOrder: index + 1,
              createdById: req.context.userId
            }))
          }
        },
        include: deliveryNoteInclude
      });
    });

    res.status(201).json({ data: created });
  })
);

/**
 * Mark a delivery note as delivered. This is the stock-exit trigger: on delivery,
 * a `sale_out` stock movement is posted for each line so the stock decreases only
 * when a human confirms the delivery. Idempotent — re-delivering does nothing.
 */
deliveryNotesRouter.post(
  "/:id/deliver",
  requirePermission("delivery_notes.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const note = await prisma.deliveryNote.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null },
      include: { items: true }
    });

    if (!note) {
      throw new AppError(404, "NOT_FOUND", "Delivery note not found.");
    }
    if (note.status === "delivered") {
      throw new AppError(
        409,
        "ALREADY_DELIVERED",
        "Ce bon de livraison est déjà livré. Le stock n'a pas été modifié."
      );
    }

    const location = await prisma.stockLocation.findFirst({
      where: { tenantId },
      orderBy: { createdAt: "asc" }
    });
    if (!location) {
      throw new AppError(400, "NO_STOCK_LOCATION", "No stock location configured for this tenant.");
    }
    const company = await loadCompanyProfile(tenantId);

    const updated = await prisma.$transaction(async (tx) => {
      // Claim the transition atomically. Concurrent/repeated requests cannot
      // both post stock exits because only one can change draft → delivered.
      const claimed = await tx.deliveryNote.updateMany({
        where: { id: note.id, tenantId, status: "draft", deletedAt: null },
        data: { status: "delivered", deliveryDate: new Date(), deliveredAt: new Date() }
      });
      if (claimed.count !== 1) {
        throw new AppError(
          409,
          "ALREADY_DELIVERED",
          "Ce bon de livraison est déjà livré. Le stock n'a pas été modifié."
        );
      }

      // Post one stock exit per line that references a product.
      for (const item of note.items) {
        if (!item.productId) continue;
        await tx.stockMovement.create({
          data: {
            tenantId,
            productId: item.productId,
            locationId: location.id,
            movementType: "sale_out",
            quantity: item.quantity,
            status: "posted",
            sourceType: "delivery_note",
            sourceId: note.id,
            sourceLineId: item.id,
            notes: `Sortie sur livraison ${note.deliveryNumber ?? note.id}`,
            createdById: req.context.userId
          }
        });
      }

      const record = await tx.deliveryNote.update({
        where: { id: note.id },
        data: {},
        include: deliveryNoteInclude
      });

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "delivery_note.delivered",
        entityType: "delivery_note",
        entityId: note.id,
        beforeData: { status: note.status },
        afterData: { status: "delivered", stockExits: note.items.filter((i) => i.productId).length }
      });

      await archiveDocumentPdf({
        tx,
        tenantId,
        actorUserId: req.context.userId,
        documentId: record.id,
        documentNumber: record.deliveryNumber,
        kind: "delivery_note",
        event: "delivery_note.delivered",
        document: deliveryNoteToRenderable(record),
        company
      });

      return record;
    });

    res.json({ data: updated });
  })
);
