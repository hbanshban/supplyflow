import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireTenantId } from "../../utils/tenant.js";
import { loadUserAccess } from "./auth-context.js";
import { requireAuthenticated } from "./auth.middleware.js";
import { signAuthToken } from "./auth-token.js";

export const authRouter = Router();

authRouter.get("/status", (_req, res) => {
  res.json({
    auth: "placeholder",
    strategy: "JWT/session-ready",
    rbac: "server-side permissions planned"
  });
});

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const body = req.body as { email?: string; password?: string; tenantCode?: string };
    const email = body.email?.trim().toLowerCase();
    const password = body.password ?? "";
    const tenantCode = body.tenantCode?.trim() || req.context.tenantCode || req.query.tenant;

    if (!email || !password) {
      throw new AppError(400, "VALIDATION_ERROR", "Email and password are required.");
    }

    const tenant = req.context.tenantId
      ? await prisma.tenant.findFirst({ where: { id: req.context.tenantId, status: "active" } })
      : typeof tenantCode === "string" && tenantCode
        ? await prisma.tenant.findFirst({ where: { slug: tenantCode, status: "active" } })
        : null;

    if (!tenant) {
      throw new AppError(400, "TENANT_REQUIRED", "Valid tenantCode is required.");
    }

    const user = await prisma.user.findFirst({
      where: {
        email,
        status: "active",
        deletedAt: null
      }
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    }

    const access = await loadUserAccess(prisma, tenant.id, user.id);
    if (!access || access.roles.length === 0) {
      throw new AppError(403, "FORBIDDEN", "User is not assigned to this tenant.");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    res.json({
      data: {
        token: signAuthToken({ userId: user.id, tenantId: tenant.id, email: user.email }),
        user: access.user,
        roles: access.roles,
        permissions: access.permissions,
        tenant: {
          id: tenant.id,
          code: tenant.slug,
          name: tenant.name
        }
      }
    });
  })
);

authRouter.get(
  "/me",
  asyncHandler(async (req, res) => {
    requireAuthenticated(req);
    const tenantId = requireTenantId(req);
    const access = await loadUserAccess(prisma, tenantId, req.context.userId!);

    if (!access) {
      throw new AppError(401, "UNAUTHENTICATED", "Current user is no longer active.");
    }

    res.json({
      data: {
        user: access.user,
        roles: access.roles,
        permissions: access.permissions
      }
    });
  })
);
