import type { NextFunction, Request, Response } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { loadUserAccess } from "./auth-context.js";
import { verifyAuthToken } from "./auth-token.js";

function bearerToken(req: Request) {
  const authorization = req.header("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return undefined;
  }

  return authorization.slice("Bearer ".length).trim();
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = bearerToken(req);
    if (!token) {
      next();
      return;
    }

    const payload = verifyAuthToken(token);
    if (!payload) {
      next();
      return;
    }

    if (req.context.tenantId && req.context.tenantId !== payload.tenantId) {
      next();
      return;
    }

    const access = await loadUserAccess(prisma, payload.tenantId, payload.userId);
    if (!access) {
      next();
      return;
    }

    req.context.tenantId = payload.tenantId;
    req.context.userId = access.user.id;
    req.context.userEmail = access.user.email;
    req.context.roles = access.roles.map((role) => role.slug);
    req.context.permissions = access.permissions;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAuthenticated(req: Request) {
  if (!req.context.userId) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication is required.");
  }
}
