import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import { writeAudit } from "../audit/audit.service.js";
import { requirePermission } from "../rbac/rbac.middleware.js";
import { requireTenantId } from "../../utils/tenant.js";
import { buildDocumentPdf, invoiceToRenderable, loadCompanyProfile, sendDocumentPdf } from "../documents/document-pdf.js";
import { archiveDocumentPdf } from "../documents/document-archive.service.js";

export const invoicesRouter = Router();

/**
 * Allowed manual invoice status transitions. No online payment / no fake
 * processing — marking "paid" only records the human decision.
 */
export const INVOICE_TRANSITIONS: Record<string, readonly string[]> = {
  draft: ["issued", "cancelled"],
  issued: ["paid", "partial", "unpaid", "cancelled"],
  partial: ["paid", "unpaid", "cancelled"],
  unpaid: ["paid", "partial", "cancelled"],
  paid: [],
  cancelled: []
};

const invoiceInclude = {
  customer: true,
  quotation: true,
  items: { orderBy: { sortOrder: "asc" }, include: { product: true } }
} as const;

invoicesRouter.get(
  "/",
  requirePermission("invoices.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const data = await prisma.invoice.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(typeof req.query.status === "string" ? { status: req.query.status as never } : {})
      },
      include: invoiceInclude,
      orderBy: { createdAt: "desc" }
    });

    res.json({ data });
  })
);

invoicesRouter.get(
  "/:id",
  requirePermission("invoices.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const data = await prisma.invoice.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null },
      include: invoiceInclude
    });

    if (!data) {
      throw new AppError(404, "NOT_FOUND", "Invoice not found.");
    }

    res.json({ data });
  })
);

invoicesRouter.get(
  "/:id/pdf",
  requirePermission("invoices.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const invoice = await prisma.invoice.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null },
      include: invoiceInclude
    });

    if (!invoice) {
      throw new AppError(404, "NOT_FOUND", "Invoice not found.");
    }

    const { buffer, filename } = await buildDocumentPdf(invoiceToRenderable(invoice), tenantId);
    sendDocumentPdf(res, buffer, filename);
  })
);

/** Manual status transition. Rejects invalid transitions with 400. */
invoicesRouter.patch(
  "/:id/status",
  requirePermission("invoices.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const target = (req.body as { status?: unknown }).status;

    if (typeof target !== "string" || !(target in INVOICE_TRANSITIONS)) {
      throw new AppError(400, "VALIDATION_ERROR", "A valid target status is required.");
    }

    const existing = await prisma.invoice.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null }
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Invoice not found.");
    }

    if (existing.status === target) {
      return res.json({ data: existing });
    }

    const allowed = INVOICE_TRANSITIONS[existing.status] ?? [];
    if (!allowed.includes(target)) {
      throw new AppError(
        400,
        "INVALID_STATUS_TRANSITION",
        `Cannot change invoice from "${existing.status}" to "${target}".`
      );
    }

    const company = ["issued", "paid"].includes(target) ? await loadCompanyProfile(tenantId) : null;

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.invoice.update({
        where: { id: req.params.id },
        data: {
          status: target as never,
          ...(target === "issued"
            ? { issuedAt: existing.issuedAt ?? new Date(), issueDate: existing.issueDate ?? new Date() }
            : {}),
          ...(target === "paid" ? { paidAmount: existing.totalAmount, balanceDue: 0 } : {}),
          ...(target === "cancelled" ? { cancelledAt: new Date() } : {})
        },
        include: invoiceInclude
      });
      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "invoice.status_changed",
        entityType: "invoice",
        entityId: record.id,
        beforeData: { status: existing.status },
        afterData: { status: target }
      });
      if (company && (target === "issued" || target === "paid")) {
        await archiveDocumentPdf({
          tx,
          tenantId,
          actorUserId: req.context.userId,
          documentId: record.id,
          documentNumber: record.invoiceNumber,
          kind: "invoice",
          event: `invoice.${target}`,
          document: invoiceToRenderable(record),
          company
        });
      }
      return record;
    });

    res.json({ data: updated });
  })
);
