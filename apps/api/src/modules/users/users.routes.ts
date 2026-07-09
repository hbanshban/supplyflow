import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { Router } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import { writeAudit } from "../audit/audit.service.js";
import { requirePermission } from "../rbac/rbac.middleware.js";
import { requireTenantId } from "../../utils/tenant.js";

export const usersRouter = Router();
export const rolesRouter = Router();
export const permissionsRouter = Router();

usersRouter.get(
  "/",
  requirePermission("users.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const data = await prisma.user.findMany({
      where: {
        deletedAt: null,
        userRoles: { some: { tenantId } }
      },
      include: {
        userRoles: {
          where: { tenantId },
          include: { role: true }
        }
      },
      orderBy: { fullName: "asc" }
    });

    res.json({ data });
  })
);

usersRouter.post(
  "/",
  requirePermission("users.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const { email, fullName, phone, password, roleIds = [] } = req.body as {
      email: string;
      fullName: string;
      phone?: string;
      password?: string;
      roleIds?: string[];
    };

    if (!email || !fullName) {
      throw new AppError(400, "VALIDATION_ERROR", "email and fullName are required.");
    }

    const generatedPassword = password ?? crypto.randomUUID();
    const passwordHash = await bcrypt.hash(generatedPassword, 10);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: email.toLowerCase(),
          fullName,
          phone,
          passwordHash
        }
      });

      for (const roleId of roleIds) {
        await tx.userRole.create({
          data: {
            tenantId,
            userId: user.id,
            roleId,
            createdById: req.context.userId
          }
        });
      }

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "user.created",
        entityType: "user",
        entityId: user.id,
        afterData: { ...user, passwordHash: "[redacted]" }
      });

      return user;
    });

    res.status(201).json({ data: { ...created, passwordHash: undefined } });
  })
);

usersRouter.get(
  "/:id",
  requirePermission("users.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const data = await prisma.user.findFirst({
      where: {
        id: req.params.id,
        deletedAt: null,
        userRoles: { some: { tenantId } }
      },
      include: {
        userRoles: {
          where: { tenantId },
          include: { role: true }
        }
      }
    });

    if (!data) {
      throw new AppError(404, "NOT_FOUND", "User not found.");
    }

    res.json({ data: { ...data, passwordHash: undefined } });
  })
);

usersRouter.patch(
  "/:id",
  requirePermission("users.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const existing = await prisma.user.findFirst({
      where: {
        id: req.params.id,
        userRoles: { some: { tenantId } }
      }
    });

    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "User not found.");
    }

    const { roleIds, password, ...userPatch } = req.body as Record<string, unknown> & {
      roleIds?: string[];
      password?: string;
    };

    if (password) {
      userPatch.passwordHash = await bcrypt.hash(password, 10);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: req.params.id },
        data: userPatch
      });

      if (roleIds) {
        await tx.userRole.deleteMany({ where: { tenantId, userId: user.id } });
        for (const roleId of roleIds) {
          await tx.userRole.create({
            data: {
              tenantId,
              userId: user.id,
              roleId,
              createdById: req.context.userId
            }
          });
        }
      }

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "user.updated",
        entityType: "user",
        entityId: user.id,
        beforeData: { ...existing, passwordHash: "[redacted]" },
        afterData: { ...user, passwordHash: "[redacted]" }
      });

      return user;
    });

    res.json({ data: { ...updated, passwordHash: undefined } });
  })
);

rolesRouter.get(
  "/",
  requirePermission("roles.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const data = await prisma.role.findMany({
      where: { tenantId, deletedAt: null },
      include: {
        rolePermissions: {
          include: { permission: true }
        }
      },
      orderBy: { name: "asc" }
    });
    res.json({ data });
  })
);

rolesRouter.post(
  "/",
  requirePermission("roles.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const { permissionIds = [], name, slug, description, isSystem } = req.body as {
      permissionIds?: string[];
      name?: string;
      slug?: string;
      description?: string;
      isSystem?: boolean;
    };

    if (!name || !slug) {
      throw new AppError(400, "VALIDATION_ERROR", "name and slug are required.");
    }

    const created = await prisma.$transaction(async (tx) => {
      const role = await tx.role.create({
        data: {
          tenantId,
          name,
          slug,
          description,
          isSystem: isSystem ?? false,
          createdById: req.context.userId
        }
      });

      for (const permissionId of permissionIds) {
        await tx.rolePermission.create({
          data: {
            tenantId,
            roleId: role.id,
            permissionId,
            createdById: req.context.userId
          }
        });
      }

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "role.created",
        entityType: "role",
        entityId: role.id,
        afterData: role
      });

      return role;
    });

    res.status(201).json({ data: created });
  })
);

rolesRouter.patch(
  "/:id",
  requirePermission("roles.write"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const existing = await prisma.role.findFirst({
      where: { id: req.params.id, tenantId, deletedAt: null }
    });

    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Role not found.");
    }

    const { permissionIds, ...rolePatch } = req.body as Record<string, unknown> & {
      permissionIds?: string[];
    };

    const updated = await prisma.$transaction(async (tx) => {
      const role = await tx.role.update({
        where: { id: req.params.id },
        data: rolePatch
      });

      if (permissionIds) {
        await tx.rolePermission.deleteMany({ where: { tenantId, roleId: role.id } });
        for (const permissionId of permissionIds) {
          await tx.rolePermission.create({
            data: {
              tenantId,
              roleId: role.id,
              permissionId,
              createdById: req.context.userId
            }
          });
        }
      }

      await writeAudit(tx, {
        tenantId,
        actorUserId: req.context.userId,
        action: "role.updated",
        entityType: "role",
        entityId: role.id,
        beforeData: existing,
        afterData: role
      });

      return role;
    });

    res.json({ data: updated });
  })
);

permissionsRouter.get(
  "/",
  requirePermission("roles.read"),
  asyncHandler(async (_req, res) => {
    const data = await prisma.permission.findMany({
      orderBy: [{ module: "asc" }, { action: "asc" }]
    });
    res.json({ data });
  })
);
