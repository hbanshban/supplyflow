import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export function requestContext(req: Request, _res: Response, next: NextFunction) {
  const tenantHeader = req.header("x-tenant-id");
  const tenantCodeHeader = req.header("x-tenant-code");
  const userHeader = req.header("x-user-id");
  const requestId = req.header("x-request-id") ?? crypto.randomUUID();

  req.context = {
    tenantId: tenantHeader || undefined,
    tenantCode: tenantCodeHeader || undefined,
    userId: userHeader || undefined,
    requestId
  };

  next();
}
