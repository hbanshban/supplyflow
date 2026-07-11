import { Router } from "express";
import type { QuotationStatus } from "@prisma/client";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import { writeAudit } from "../audit/audit.service.js";
import { nextDocumentNumber } from "../document-sequences/sequence.service.js";
import { requirePermission } from "../rbac/rbac.middleware.js";
import { requireTenantId } from "../../utils/tenant.js";
import { normalizeQuotationItems } from "./quotation-totals.js";
import { buildDocumentPdf, quotationToRenderable, sendDocumentPdf } from "../documents/document-pdf.js";

export const quotationsRouter = Router();

quotationsRouter.get(
  "/",
  requirePermission("quotations.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const status =
      typeof req.query.status === "string" ? (req.query.status as QuotationStatus) : undefined;
    const data = await prisma.quotation.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(status ? { status } : {})
      },
      include: {
        customer: true,
        items: { orderBy: { sortOrder: "asc" }, include: { product: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    res.json({ data });
  })
);

quotationsRouter.post(
  "/",
  requirePermission("quotations.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const { items: rawItems, ...quotationData } = req.body as Record<string, unknown> & {
      items?: Parameters<typeof normalizeQuotationItems>[0];
    };
    if (rawItems !== undefined && !Array.isArray(rawItems)) {
      throw new AppError(400, "VALIDATION_ERROR", "Le champ « items » doit être une liste.");
    }
    const { items, totals } = normalizeQuotationItems(rawItems);

    const created = await prisma.$transaction(async (tx) => {
      const quotationNumber =
        typeof quotationData.quotationNumber === "string" && quotationData.quotationNumber
          ? quotationData.quotationNumber
          : await nextDocumentNumber(tx, tenantId, "quotation");
      const quotation = await tx.quotation.create({
        data: {
          ...quotationData,
          ...totals,
          tenantId,
          quotationNumber,
          status: "draft",
          issueDate:
            typeof quotationData.issueDate === "string" || quotationData.issueDate instanceof Date
              ? quotationData.issueDate
              : new Date(),
          createdById: req.context.userId,
          items: {
            create: items.map((item) => ({
              ...item,
              tenantId,
              createdById: req.context.userId
            }))
          }
        },
        include: {
          customer: true,
          items: { orderBy: { sortOrder: "asc" }, include: { product: true } }
        }
      });

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "quotation.created",
        entityType: "quotation",
        entityId: quotation.id,
        afterData: quotation
      });

      return quotation;
    });

    res.status(201).json({ data: created });
  })
);

quotationsRouter.get(
  "/:id",
  requirePermission("quotations.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const data = await prisma.quotation.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null },
      include: {
        customer: true,
        items: { orderBy: { sortOrder: "asc" }, include: { product: true } }
      }
    });

    if (!data) {
      throw new AppError(404, "NOT_FOUND", "Quotation not found.");
    }

    res.json({ data });
  })
);

quotationsRouter.get(
  "/:id/pdf",
  requirePermission("quotations.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const quotation = await prisma.quotation.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null },
      include: {
        customer: true,
        items: { orderBy: { sortOrder: "asc" }, include: { product: true } }
      }
    });

    if (!quotation) {
      throw new AppError(404, "NOT_FOUND", "Quotation not found.");
    }

    const { buffer, filename } = await buildDocumentPdf(quotationToRenderable(quotation), tenantId);
    sendDocumentPdf(res, buffer, filename);
  })
);

quotationsRouter.patch(
  "/:id",
  requirePermission("quotations.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const existing = await prisma.quotation.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null }
    });

    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Quotation not found.");
    }

    if (existing.status !== "draft") {
      throw new AppError(409, "INVALID_STATUS_TRANSITION", "Only draft quotations can be edited.");
    }

    const { items: _items, ...quotationPatch } = req.body as Record<string, unknown>;

    const updated = await prisma.$transaction(async (tx) => {
      const quotation = await tx.quotation.update({
        where: { id: req.params.id },
        data: quotationPatch,
        include: { items: { include: { product: true } } }
      });

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "quotation.updated",
        entityType: "quotation",
        entityId: quotation.id,
        beforeData: existing,
        afterData: quotation
      });

      return quotation;
    });

    res.json({ data: updated });
  })
);

quotationsRouter.delete(
  "/:id",
  requirePermission("quotations.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const existing = await prisma.quotation.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null }
    });

    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Quotation not found.");
    }

    if (existing.status !== "draft") {
      throw new AppError(409, "INVALID_STATUS_TRANSITION", "Only draft quotations can be deleted.");
    }

    const deleted = await prisma.$transaction(async (tx) => {
      const quotation = await tx.quotation.update({
        where: { id: req.params.id },
        data: { deletedAt: new Date() }
      });

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "quotation.deleted",
        entityType: "quotation",
        entityId: quotation.id,
        beforeData: existing,
        afterData: quotation
      });

      return quotation;
    });

    res.json({ data: deleted });
  })
);

quotationsRouter.post(
  "/:id/send",
  requirePermission("quotations.send"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const existing = await prisma.quotation.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null }
    });

    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Quotation not found.");
    }

    if (existing.status !== "draft") {
      throw new AppError(409, "INVALID_STATUS_TRANSITION", "Only draft quotations can be sent.");
    }

    const updated = await prisma.$transaction(async (tx) => {
      const quotationNumber =
        existing.quotationNumber ?? (await nextDocumentNumber(tx, tenantId, "quotation"));
      const quotation = await tx.quotation.update({
        where: { id: req.params.id },
        data: {
          quotationNumber,
          status: "sent",
          sentAt: new Date()
        },
        include: { items: true }
      });

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "quotation.sent",
        entityType: "quotation",
        entityId: quotation.id,
        beforeData: existing,
        afterData: quotation
      });

      return quotation;
    });

    res.json({ data: updated });
  })
);

quotationsRouter.post(
  "/:id/accept",
  requirePermission("quotations.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const updated = await transitionQuotation(req.params.id, tenantId, req.context.userId, "sent", {
      status: "accepted",
      acceptedAt: new Date()
    });
    res.json({ data: updated });
  })
);

quotationsRouter.post(
  "/:id/reject",
  requirePermission("quotations.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const updated = await transitionQuotation(req.params.id, tenantId, req.context.userId, "sent", {
      status: "rejected",
      rejectedAt: new Date()
    });
    res.json({ data: updated });
  })
);

quotationsRouter.post(
  "/:id/convert-to-invoice",
  requirePermission("invoices.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const quotation = await prisma.quotation.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null },
      include: { items: true }
    });

    if (!quotation) {
      throw new AppError(404, "NOT_FOUND", "Quotation not found.");
    }

    if (quotation.status !== "accepted") {
      throw new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        "Only accepted quotations can be converted to invoices."
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.create({
        data: {
          tenantId,
          customerId: quotation.customerId,
          quotationId: quotation.id,
          invoiceNumber: await nextDocumentNumber(tx, tenantId, "invoice"),
          currency: quotation.currency,
          subtotalAmount: quotation.subtotalAmount,
          discountAmount: quotation.discountAmount,
          taxAmount: quotation.taxAmount,
          totalAmount: quotation.totalAmount,
          balanceDue: quotation.totalAmount,
          createdById: req.context.userId,
          items: {
            create: quotation.items.map((item) => ({
              tenantId,
              productId: item.productId,
              sourceQuotationItemId: item.id,
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              discountAmount: item.discountAmount,
              taxRate: item.taxRate,
              taxAmount: item.taxAmount,
              lineTotal: item.lineTotal,
              sortOrder: item.sortOrder,
              createdById: req.context.userId
            }))
          }
        },
        include: { items: { include: { product: true } }, customer: true }
      });

      const updatedQuotation = await tx.quotation.update({
        where: { id: quotation.id },
        data: { status: "converted_to_invoice" }
      });

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "quotation.converted_to_invoice",
        entityType: "quotation",
        entityId: quotation.id,
        beforeData: quotation,
        afterData: updatedQuotation,
        metadata: { invoiceId: invoice.id }
      });

      return { quotation: updatedQuotation, invoice };
    });

    res.status(201).json({ data: result });
  })
);

async function transitionQuotation(
  id: string,
  tenantId: string,
  actorUserId: string | undefined,
  expectedStatus: "sent",
  patch: { status: "accepted" | "rejected"; acceptedAt?: Date; rejectedAt?: Date }
) {
  const existing = await prisma.quotation.findFirst({
    where: { id, tenantId, deletedAt: null }
  });

  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Quotation not found.");
  }

  if (existing.status !== expectedStatus) {
    throw new AppError(
      409,
      "INVALID_STATUS_TRANSITION",
      `Quotation must be ${expectedStatus} before this transition.`
    );
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.quotation.update({
      where: { id },
      data: patch,
      include: { items: true }
    });

    await writeAudit(tx, {
      tenantId,
      actorUserId,
      action: `quotation.${patch.status}`,
      entityType: "quotation",
      entityId: id,
      beforeData: existing,
      afterData: updated
    });

    return updated;
  });
}
