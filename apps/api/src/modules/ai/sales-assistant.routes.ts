import { Router } from "express";
import type { Request } from "express";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";

export const aiSalesAssistantRouter = Router();

function asObject(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function requestedTenantCode(req: Request) {
  const queryTenant = req.query.tenant;
  const headerTenant = req.header("x-tenant-code");

  if (typeof queryTenant === "string" && queryTenant.trim()) {
    return queryTenant.trim();
  }

  return typeof headerTenant === "string" && headerTenant.trim() ? headerTenant.trim() : undefined;
}

function aiSalesAssistantEnabled(settings: Array<{ key: string; value: unknown }>) {
  const businessRules = asObject(settings.find((item) => item.key === "business_rules")?.value);
  const featureFlags = asObject(businessRules.featureFlags);
  return featureFlags.aiSalesAssistant === true;
}

function mockDraftFromRequest(text: string) {
  const normalized = text.toLowerCase();
  const catalog = [
    {
      keywords: ["filtre", "gasoil", "huile"],
      sku: "FIL-H-2205",
      description: "Filtre a huile moteur HD",
      quantity: normalized.includes("20") ? 20 : 1,
      unitPrice: 850
    },
    {
      keywords: ["batterie", "12v", "180"],
      sku: "BAT-12-180",
      description: "Batterie 12V 180Ah poids lourd",
      quantity: normalized.includes("4") ? 4 : 1,
      unitPrice: 9800
    },
    {
      keywords: ["huile", "15w", "lubrifiant"],
      sku: "LUB-15W40-208",
      description: "Huile moteur 15W-40 (fut 208 L)",
      quantity: normalized.includes("2") ? 2 : 1,
      unitPrice: 38500
    }
  ];

  const matched = catalog.filter((item) => item.keywords.some((keyword) => normalized.includes(keyword)));
  const items = matched.length > 0 ? matched : [catalog[0]];
  const subtotalAmount = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

  return {
    status: "draft",
    currency: "MRU",
    confidence: "mock",
    sourceText: text,
    items: items.map((item, index) => ({
      sortOrder: index + 1,
      sku: item.sku,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.quantity * item.unitPrice
    })),
    totals: {
      subtotalAmount,
      taxAmount: 0,
      totalAmount: subtotalAmount
    },
    notes: "Suggestion deterministe locale. Aucune integration IA externe n'est appelee."
  };
}

aiSalesAssistantRouter.post(
  "/draft-quotation",
  asyncHandler(async (req, res) => {
    const tenantCode = req.context.tenantCode ?? requestedTenantCode(req);
    const where = req.context.tenantId
      ? { id: req.context.tenantId }
      : tenantCode
        ? { slug: tenantCode }
        : undefined;

    if (!where) {
      throw new AppError(400, "TENANT_REQUIRED", "Provide tenant=code, X-Tenant-Code, or X-Tenant-Id.");
    }

    const tenant = await prisma.tenant.findFirst({
      where,
      include: {
        settings: {
          where: { deletedAt: null }
        }
      }
    });

    if (!tenant || tenant.status !== "active") {
      throw new AppError(404, "TENANT_NOT_FOUND", "Tenant not found.");
    }

    if (!aiSalesAssistantEnabled(tenant.settings)) {
      throw new AppError(403, "feature_disabled", "AI Sales Assistant is disabled for this tenant.");
    }

    const body = asObject(req.body);
    const text = typeof body.text === "string" ? body.text : typeof body.requestText === "string" ? body.requestText : "";

    if (!text.trim()) {
      throw new AppError(400, "REQUEST_TEXT_REQUIRED", "Request text is required.");
    }

    res.json({ data: mockDraftFromRequest(text.trim()) });
  })
);
