import { Router } from "express";
import type { Request } from "express";
import { prisma } from "../db/prisma.js";
import { AppError } from "../http/app-error.js";
import { asyncHandler } from "../http/async-handler.js";
import { writeAudit } from "../modules/audit/audit.service.js";
import { requirePermission } from "../modules/rbac/rbac.middleware.js";
import { requireTenantId } from "./tenant.js";

type PrismaDelegate = {
  findMany(args?: unknown): Promise<unknown[]>;
  findUnique(args: unknown): Promise<unknown | null>;
  findFirst(args: unknown): Promise<unknown | null>;
  create(args: unknown): Promise<any>;
  update(args: unknown): Promise<any>;
};

type CrudRouterOptions = {
  modelName: string;
  delegateName: string;
  delegate: PrismaDelegate;
  tenantScoped?: boolean;
  softDelete?: boolean;
  searchableFields?: string[];
  defaultOrderBy?: Record<string, "asc" | "desc">;
  listPermission?: string;
  writePermission?: string;
  include?: unknown;
  withCreatedBy?: boolean;
};

function txDelegate(tx: unknown, delegateName: string) {
  return (tx as Record<string, PrismaDelegate>)[delegateName];
}

function cleanData(input: Record<string, unknown>) {
  const disallowed = new Set(["id", "tenantId", "createdAt", "updatedAt", "deletedAt"]);
  return Object.fromEntries(Object.entries(input).filter(([key]) => !disallowed.has(key)));
}

function buildListWhere(req: Request, options: CrudRouterOptions) {
  const where: Record<string, unknown> = {};

  if (options.tenantScoped) {
    where.tenantId = requireTenantId(req);
  }

  if (options.softDelete && req.query.includeDeleted !== "true") {
    where.deletedAt = null;
  }

  if (typeof req.query.status === "string") {
    where.status = req.query.status;
  }

  if (typeof req.query.search === "string" && options.searchableFields?.length) {
    where.OR = options.searchableFields.map((field) => ({
      [field]: { contains: req.query.search, mode: "insensitive" }
    }));
  }

  return where;
}

function buildUniqueWhere(req: Request, options: CrudRouterOptions) {
  const where: Record<string, unknown> = {
    id: req.params.id
  };

  if (options.tenantScoped) {
    where.tenantId = requireTenantId(req);
  }

  if (options.softDelete) {
    where.deletedAt = null;
  }

  return where;
}

export function createCrudRouter(options: CrudRouterOptions) {
  const router = Router();
  const readPermission = options.listPermission ?? `${options.modelName}.read`;
  const writePermission = options.writePermission ?? `${options.modelName}.write`;

  router.get(
    "/",
    requirePermission(readPermission),
    asyncHandler(async (req, res) => {
      const data = await options.delegate.findMany({
        where: buildListWhere(req, options),
        orderBy: options.defaultOrderBy ?? { createdAt: "desc" },
        include: options.include
      });

      res.json({ data });
    })
  );

  router.post(
    "/",
    requirePermission(writePermission),
    asyncHandler(async (req, res) => {
      const tenantId = options.tenantScoped ? requireTenantId(req) : undefined;
      const data = cleanData(req.body as Record<string, unknown>);

      if (tenantId) {
        data.tenantId = tenantId;
      }

      if (options.withCreatedBy && req.context.userId) {
        data.createdById = req.context.userId;
      }

      const created = await prisma.$transaction(async (tx) => {
        const record = await txDelegate(tx, options.delegateName).create({ data });
        await writeAudit(tx, {
          tenantId,
          actorUserId: req.context.userId,
          action: `${options.modelName}.created`,
          entityType: options.modelName,
          entityId: String(record.id),
          afterData: record
        });
        return record;
      });

      res.status(201).json({ data: created });
    })
  );

  router.get(
    "/:id",
    requirePermission(readPermission),
    asyncHandler(async (req, res) => {
      const data = await options.delegate.findFirst({
        where: buildUniqueWhere(req, options),
        include: options.include
      });

      if (!data) {
        throw new AppError(404, "NOT_FOUND", `${options.modelName} not found.`);
      }

      res.json({ data });
    })
  );

  router.patch(
    "/:id",
    requirePermission(writePermission),
    asyncHandler(async (req, res) => {
      const tenantId = options.tenantScoped ? requireTenantId(req) : undefined;
      const existing = await options.delegate.findFirst({
        where: buildUniqueWhere(req, options)
      });

      if (!existing) {
        throw new AppError(404, "NOT_FOUND", `${options.modelName} not found.`);
      }

      const updated = await prisma.$transaction(async (tx) => {
        const record = await txDelegate(tx, options.delegateName).update({
          where: { id: req.params.id },
          data: cleanData(req.body as Record<string, unknown>)
        });
        await writeAudit(tx, {
          tenantId,
          actorUserId: req.context.userId,
          action: `${options.modelName}.updated`,
          entityType: options.modelName,
          entityId: req.params.id,
          beforeData: existing,
          afterData: record
        });
        return record;
      });

      res.json({ data: updated });
    })
  );

  router.delete(
    "/:id",
    requirePermission(writePermission),
    asyncHandler(async (req, res) => {
      if (!options.softDelete) {
        throw new AppError(405, "DELETE_NOT_SUPPORTED", "Delete is not supported for this resource.");
      }

      const tenantId = options.tenantScoped ? requireTenantId(req) : undefined;
      const existing = await options.delegate.findFirst({
        where: buildUniqueWhere(req, options)
      });

      if (!existing) {
        throw new AppError(404, "NOT_FOUND", `${options.modelName} not found.`);
      }

      const deleted = await prisma.$transaction(async (tx) => {
        const record = await txDelegate(tx, options.delegateName).update({
          where: { id: req.params.id },
          data: { deletedAt: new Date() }
        });
        await writeAudit(tx, {
          tenantId,
          actorUserId: req.context.userId,
          action: `${options.modelName}.deleted`,
          entityType: options.modelName,
          entityId: req.params.id,
          beforeData: existing,
          afterData: record
        });
        return record;
      });

      res.json({ data: deleted });
    })
  );

  return router;
}
