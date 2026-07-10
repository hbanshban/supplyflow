import { Router } from "express";
import type { Request } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import { writeAudit } from "../audit/audit.service.js";
import { requirePermission } from "../rbac/rbac.middleware.js";
import { requireTenantId } from "../../utils/tenant.js";

/**
 * Customer inquiries ("Demandes de devis") from the public website.
 *
 * PLACEHOLDER STORAGE: inquiries are recorded in `audit_logs`
 * (action = "inquiry.received") rather than a dedicated table. This keeps the
 * demo flow working end-to-end (form → stored → visible in admin) WITHOUT a
 * schema migration, which matters because several local worktrees share one
 * database. See docs/PUBLIC_INQUIRY_MVP.md for the future dedicated `inquiries`
 * table and why it was deferred.
 */

export const publicInquiriesRouter = Router(); // unauthenticated (mounted under /public)
export const inquiriesRouter = Router(); // authenticated admin list

function tenantCodeFrom(req: Request): string | undefined {
  const q = req.query.tenant;
  const h = req.header("x-tenant-code");
  if (typeof q === "string" && q.trim()) return q.trim();
  return typeof h === "string" && h.trim() ? h.trim() : undefined;
}

function str(value: unknown, max = 2000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

// ── Public: submit an inquiry ───────────────────────────────────────────────
publicInquiriesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const tenantCode = tenantCodeFrom(req);
    if (!tenantCode) {
      throw new AppError(400, "TENANT_REQUIRED", "Provide tenant=code or X-Tenant-Code.");
    }

    const body = req.body as Record<string, unknown>;
    const name = str(body.name, 200);
    const phone = str(body.phone, 60);
    const message = str(body.message, 4000);

    if (!name || !phone) {
      throw new AppError(400, "VALIDATION_ERROR", "Le nom et le téléphone sont requis.");
    }

    const tenant = await prisma.tenant.findUnique({ where: { slug: tenantCode } });
    if (!tenant || tenant.status !== "active") {
      throw new AppError(404, "TENANT_NOT_FOUND", `Tenant not found: ${tenantCode}`);
    }

    const payload = {
      name,
      phone,
      email: str(body.email, 200) || null,
      products: str(body.products, 2000) || null,
      message: message || null,
      channel: str(body.channel, 40) || "web",
      receivedAt: new Date().toISOString()
    };

    await writeAudit(prisma, {
      tenantId: tenant.id,
      action: "inquiry.received",
      entityType: "inquiry",
      metadata: payload
    });

    res.status(201).json({ data: { status: "received" } });
  })
);

// ── Admin: list inquiries ───────────────────────────────────────────────────
inquiriesRouter.get(
  "/",
  requirePermission("customers.read"),
  asyncHandler(async (req, res) => {
    const tenantId = requireTenantId(req);
    const rows = await prisma.auditLog.findMany({
      where: { tenantId, action: "inquiry.received" },
      orderBy: { createdAt: "desc" },
      take: 100
    });

    const data = rows.map((row) => {
      const meta = (row.metadata ?? {}) as Record<string, unknown>;
      return {
        id: row.id,
        createdAt: row.createdAt,
        name: typeof meta.name === "string" ? meta.name : "",
        phone: typeof meta.phone === "string" ? meta.phone : "",
        email: typeof meta.email === "string" ? meta.email : null,
        products: typeof meta.products === "string" ? meta.products : null,
        message: typeof meta.message === "string" ? meta.message : null,
        channel: typeof meta.channel === "string" ? meta.channel : "web"
      };
    });

    res.json({ data });
  })
);
