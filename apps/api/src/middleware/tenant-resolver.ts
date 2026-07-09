import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db/prisma.js";
import { AppError } from "../http/app-error.js";

function tenantCodeFromRequest(req: Request) {
  const headerValue = req.header("x-tenant-code")?.trim();
  if (headerValue) {
    return headerValue;
  }

  const queryValue = req.query.tenant;
  return typeof queryValue === "string" && queryValue.trim() ? queryValue.trim() : undefined;
}

export async function tenantResolver(req: Request, _res: Response, next: NextFunction) {
  try {
    if (req.path.startsWith("/api/v1/public/")) {
      next();
      return;
    }

    if (req.context.tenantId) {
      next();
      return;
    }

    const tenantCode = tenantCodeFromRequest(req);
    if (!tenantCode) {
      next();
      return;
    }

    const tenant = await prisma.tenant.findUnique({
      where: { slug: tenantCode },
      select: { id: true, slug: true, status: true }
    });

    if (!tenant || tenant.status !== "active") {
      throw new AppError(404, "TENANT_NOT_FOUND", `Tenant not found: ${tenantCode}`);
    }

    req.context.tenantId = tenant.id;
    req.context.tenantCode = tenant.slug;
    next();
  } catch (error) {
    next(error);
  }
}
