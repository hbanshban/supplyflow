import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import { writeAudit } from "../audit/audit.service.js";
import { requirePermission } from "../rbac/rbac.middleware.js";
import { requireTenantId } from "../../utils/tenant.js";

export const stockMovementsRouter = Router();

stockMovementsRouter.get(
  "/",
  requirePermission("stock.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const data = await prisma.stockMovement.findMany({
      where: {
        tenantId,
        ...(typeof req.query.productId === "string" ? { productId: req.query.productId } : {}),
        ...(typeof req.query.locationId === "string" ? { locationId: req.query.locationId } : {})
      },
      include: {
        product: true,
        location: true
      },
      orderBy: { occurredAt: "desc" }
    });

    res.json({ data });
  })
);

stockMovementsRouter.post(
  "/",
  requirePermission("stock.adjust"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);

    const created = await prisma.$transaction(async (tx) => {
      const movement = await tx.stockMovement.create({
        data: {
          ...req.body,
          tenantId,
          createdById: req.context.userId
        }
      });

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "stock_movement.posted",
        entityType: "stock_movement",
        entityId: movement.id,
        afterData: movement
      });

      return movement;
    });

    res.status(201).json({ data: created });
  })
);

stockMovementsRouter.post(
  "/:id/void",
  requirePermission("stock.adjust"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const existing = await prisma.stockMovement.findFirst({
      where: { id: req.params.id, tenantId }
    });

    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Stock movement not found.");
    }

    const updated = await prisma.$transaction(async (tx) => {
      const movement = await tx.stockMovement.update({
        where: { id: req.params.id },
        data: { status: "voided", notes: req.body?.notes ?? existing.notes }
      });

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "stock_movement.voided",
        entityType: "stock_movement",
        entityId: movement.id,
        beforeData: existing,
        afterData: movement
      });

      return movement;
    });

    res.json({ data: updated });
  })
);
