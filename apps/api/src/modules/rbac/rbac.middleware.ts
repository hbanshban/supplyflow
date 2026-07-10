import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../http/app-error.js";

export function requirePermission(permission: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.context.userId) {
      next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));
      return;
    }

    if (!req.context.permissions?.includes(permission)) {
      next(new AppError(403, "FORBIDDEN", `Missing permission: ${permission}`));
      return;
    }

    next();
  };
}
