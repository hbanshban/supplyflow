import { Router } from "express";
import type { Request } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import { buildPublicTenantConfig } from "./public-config.service.js";

export const publicRouter = Router();

function requestedTenantCode(req: Request) {
  const queryTenant = req.query.tenant;
  const headerTenant = req.header("x-tenant-code");

  if (typeof queryTenant === "string" && queryTenant.trim()) {
    return queryTenant.trim();
  }

  return typeof headerTenant === "string" && headerTenant.trim() ? headerTenant.trim() : undefined;
}

publicRouter.get(
  "/tenant-config",
  asyncHandler(async (req, res) => {
    const tenantCode = requestedTenantCode(req);
    if (!tenantCode) {
      throw new AppError(400, "TENANT_REQUIRED", "Provide tenant=code or X-Tenant-Code.");
    }

    const tenant = await prisma.tenant.findUnique({
      where: { slug: tenantCode },
      include: {
        settings: {
          where: { deletedAt: null }
        }
      }
    });

    if (!tenant || tenant.status !== "active") {
      throw new AppError(404, "TENANT_NOT_FOUND", `Tenant not found: ${tenantCode}`);
    }

    res.json({ data: buildPublicTenantConfig(tenant) });
  })
);
