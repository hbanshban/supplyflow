import type { NextFunction, Request, Response } from "express";

export function requirePermission(permission: string) {
  return (_req: Request, _res: Response, next: NextFunction) => {
    // Placeholder for server-side RBAC enforcement.
    // The schema and route metadata are in place; real checks will load user roles
    // and permissions for req.context.tenantId.
    void permission;
    next();
  };
}
