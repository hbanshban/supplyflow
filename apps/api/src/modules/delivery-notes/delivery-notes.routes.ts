import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import { nextDocumentNumber } from "../document-sequences/sequence.service.js";
import { requirePermission } from "../rbac/rbac.middleware.js";
import { requireTenantId } from "../../utils/tenant.js";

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
