import type { Request } from "express";
import { AppError } from "../http/app-error.js";

export function requireTenantId(req: Request) {
  if (!req.context.tenantId) {
    throw new AppError(400, "TENANT_REQUIRED", "X-Tenant-Id header is required.");
  }

  return req.context.tenantId;
}
