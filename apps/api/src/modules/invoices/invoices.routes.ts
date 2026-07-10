import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requirePermission } from "../rbac/rbac.middleware.js";
import { requireTenantId } from "../../utils/tenant.js";

export const invoicesRouter = Router();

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
