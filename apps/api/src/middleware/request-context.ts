import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export function requestContext(req: Request, _res: Response, next: NextFunction) {
  const tenantHeader = req.header("x-tenant-id");
  const userHeader = req.header("x-user-id");
  const requestId = req.header("x-request-id") ?? crypto.randomUUID();

  req.context = {
    tenantId: tenantHeader || undefined,
    userId: userHeader || undefined,
    requestId
  };

  next();
}
