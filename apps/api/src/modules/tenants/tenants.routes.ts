import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import { writeAudit } from "../audit/audit.service.js";
import { requirePermission } from "../rbac/rbac.middleware.js";

export const tenantsRouter = Router();

tenantsRouter.get(
  "/",
  requirePermission("tenants.read"),
  asyncHandler(async (_req, res) => {
    const data = await prisma.tenant.findMany({
      orderBy: { createdAt: "desc" }
    });
    res.json({ data });
  })
);

tenantsRouter.post(
  "/",
  requirePermission("tenants.write"),
  asyncHandler(async (req, res) => {
    const created = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: req.body
      });
      await writeAudit(tx, {
        tenantId: tenant.id,
        actorUserId: req.context.userId,
        action: "tenant.created",
        entityType: "tenant",
        entityId: tenant.id,
        afterData: tenant
      });
      return tenant;
    });

    res.status(201).json({ data: created });
  })
);

tenantsRouter.get(
  "/:id",
  requirePermission("tenants.read"),
  asyncHandler(async (req, res) => {
    const data = await prisma.tenant.findUnique({
      where: { id: req.params.id }
    });

    if (!data) {
      throw new AppError(404, "NOT_FOUND", "Tenant not found.");
    }

    res.json({ data });
  })
);

tenantsRouter.patch(
  "/:id",
  requirePermission("tenants.write"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.tenant.findUnique({
      where: { id: req.params.id }
    });

    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Tenant not found.");
    }

    const updated = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.update({
        where: { id: req.params.id },
        data: req.body
      });
      await writeAudit(tx, {
        tenantId: tenant.id,
        actorUserId: req.context.userId,
        action: "tenant.updated",
        entityType: "tenant",
        entityId: tenant.id,
        beforeData: existing,
        afterData: tenant
      });
      return tenant;
    });

    res.json({ data: updated });
  })
);
