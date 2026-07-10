/**
 * CAI tool endpoints. Mounted at /api/v1/cai.
 *
 * Gate: every endpoint is tenant-scoped and requires the `ai_sales_assistant`
 * feature flag to be enabled for that tenant. Disabled => 403 feature_disabled.
 *
 * These endpoints are deliberately the ONLY surface CAI may call. They enforce
 * draft-only behaviour and audit every action. No external LLM is invoked.
 */
import { Router } from "express";
import type { Request } from "express";
import type { CaiActor, CaiSource } from "@supplyflow/shared";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../http/app-error.js";
import { asyncHandler } from "../../http/async-handler.js";
import {
  checkStock,
  createQuotationDraft,
  findCustomer,
  searchProducts,
  summarizeInquiry,
} from "./cai-tools.service.js";

export const caiToolsRouter = Router();

function asObject(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function assistantEnabled(settings: Array<{ key: string; value: unknown }>): boolean {
  const businessRules = asObject(settings.find((s) => s.key === "business_rules")?.value);
  const flags = asObject(businessRules.featureFlags);
  // Accept both camelCase (existing scaffold) and snake_case (task naming).
  return flags.aiSalesAssistant === true || flags.ai_sales_assistant === true;
}

function tenantCurrency(settings: Array<{ key: string; value: unknown }>): string {
  const localization = asObject(settings.find((s) => s.key === "localization")?.value);
  return typeof localization.currency === "string" ? localization.currency : "MRU";
}

interface EnabledTenant {
  tenantId: string;
  tenantCode: string;
  currency: string;
}

/** Resolve tenant from body.tenantCode | context | header, verify active + flag. */
async function loadEnabledTenant(req: Request): Promise<EnabledTenant> {
  const body = asObject(req.body);
  const bodyTenant = typeof body.tenantCode === "string" ? body.tenantCode.trim() : "";
  const headerTenant = req.header("x-tenant-code");
  const tenantCode =
    bodyTenant ||
    req.context.tenantCode ||
    (typeof headerTenant === "string" ? headerTenant.trim() : "");

  const where = req.context.tenantId
    ? { id: req.context.tenantId }
    : tenantCode
      ? { slug: tenantCode }
      : undefined;

  if (!where) {
    throw new AppError(400, "TENANT_REQUIRED", "Provide tenantCode in body, X-Tenant-Code, or X-Tenant-Id.");
  }

  const tenant = await prisma.tenant.findFirst({
    where,
    include: { settings: { where: { deletedAt: null } } },
  });

  if (!tenant || tenant.status !== "active") {
    throw new AppError(404, "TENANT_NOT_FOUND", "Tenant not found.");
  }

  if (!assistantEnabled(tenant.settings)) {
    throw new AppError(403, "feature_disabled", "AI Sales Assistant is disabled for this tenant.");
  }

  return { tenantId: tenant.id, tenantCode: tenant.slug, currency: tenantCurrency(tenant.settings) };
}

function actorOf(req: Request, tenantCode: string): CaiActor {
  const body = asObject(req.body);
  const source = (typeof body.source === "string" ? body.source : "cai") as CaiSource;
  const requestedByUserId =
    (typeof body.requestedByUserId === "string" ? body.requestedByUserId : undefined) ??
    req.context.userId;
  return { tenantCode, requestedByUserId, source };
}

// ── Tools ──────────────────────────────────────────────────────────────────

caiToolsRouter.post(
  "/tools/search-products",
  asyncHandler(async (req, res) => {
    const { tenantId, tenantCode } = await loadEnabledTenant(req);
    const body = asObject(req.body);
    const result = await searchProducts(prisma, tenantId, {
      tenantCode,
      query: typeof body.query === "string" ? body.query : "",
      category: typeof body.category === "string" ? body.category : undefined,
      limit: typeof body.limit === "number" ? body.limit : undefined,
    });
    res.json({ data: result });
  }),
);

caiToolsRouter.post(
  "/tools/check-stock",
  asyncHandler(async (req, res) => {
    const { tenantId, tenantCode } = await loadEnabledTenant(req);
    const body = asObject(req.body);
    if (typeof body.productId !== "string" || !body.productId) {
      throw new AppError(400, "VALIDATION_ERROR", "productId is required.");
    }
    const result = await checkStock(prisma, tenantId, {
      tenantCode,
      productId: body.productId,
      quantity: typeof body.quantity === "number" ? body.quantity : Number(body.quantity) || 0,
    });
    res.json({ data: result });
  }),
);

caiToolsRouter.post(
  "/tools/find-customer",
  asyncHandler(async (req, res) => {
    const { tenantId, tenantCode } = await loadEnabledTenant(req);
    const body = asObject(req.body);
    const result = await findCustomer(prisma, tenantId, {
      tenantCode,
      search: typeof body.search === "string" ? body.search : "",
      limit: typeof body.limit === "number" ? body.limit : undefined,
    });
    res.json({ data: result });
  }),
);

caiToolsRouter.post(
  "/tools/create-quotation-draft",
  asyncHandler(async (req, res) => {
    const { tenantId, tenantCode, currency } = await loadEnabledTenant(req);
    const actor = actorOf(req, tenantCode);
    const body = asObject(req.body);
    const result = await createQuotationDraft(
      prisma,
      tenantId,
      currency,
      {
        tenantCode,
        customerId: typeof body.customerId === "string" ? body.customerId : undefined,
        customerDraft: asObject(body.customerDraft).name
          ? (body.customerDraft as { name: string; phone?: string; email?: string })
          : undefined,
        items: Array.isArray(body.items) ? (body.items as never[]) : [],
        notes: typeof body.notes === "string" ? body.notes : undefined,
        requestedByUserId: actor.requestedByUserId,
        source: actor.source,
      },
      actor,
    );
    res.status(201).json({ data: result });
  }),
);

caiToolsRouter.post(
  "/tools/summarize-inquiry",
  asyncHandler(async (req, res) => {
    const { tenantId, tenantCode } = await loadEnabledTenant(req);
    const body = asObject(req.body);
    const result = await summarizeInquiry(prisma, tenantId, {
      tenantCode,
      freeText: typeof body.freeText === "string" ? body.freeText : "",
      channel: body.channel as never,
    });
    res.json({ data: result });
  }),
);

// ── Orchestrated demo: free text → draft quotation ──────────────────────────

caiToolsRouter.post(
  "/sales-assistant/draft-quotation",
  asyncHandler(async (req, res) => {
    const { tenantId, tenantCode, currency } = await loadEnabledTenant(req);
    const actor = actorOf(req, tenantCode);
    const body = asObject(req.body);
    const text =
      typeof body.text === "string" ? body.text : typeof body.freeText === "string" ? body.freeText : "";

    if (!text.trim()) {
      throw new AppError(400, "REQUEST_TEXT_REQUIRED", "Request text is required.");
    }

    // 1) Parse the request deterministically.
    const summary = await summarizeInquiry(prisma, tenantId, {
      tenantCode,
      freeText: text.trim(),
    });

    // 2) Build items from detected + matched products.
    const items = summary.detectedProducts
      .filter((p) => p.matched && p.productId)
      .map((p) => ({
        productId: p.productId as string,
        description: p.name ?? p.term,
        quantity: p.quantity ?? 1,
      }));

    // 3) Resolve customer: explicit id > confident match > draft suggestion.
    let customerId: string | undefined =
      typeof body.customerId === "string" ? body.customerId : undefined;
    let customerDraft: { name: string } | undefined;
    if (!customerId && summary.detectedCustomerName) {
      const found = await findCustomer(prisma, tenantId, {
        tenantCode,
        search: summary.detectedCustomerName,
        limit: 1,
      });
      const top = found.candidates[0];
      if (top && top.confidence >= 0.7) {
        customerId = top.customerId;
      } else {
        customerDraft = { name: summary.detectedCustomerName };
      }
    }

    // 4) Create a DRAFT only (or return summary if nothing matched).
    let draft = null;
    if (items.length > 0) {
      draft = await createQuotationDraft(
        prisma,
        tenantId,
        currency,
        {
          tenantCode,
          customerId,
          customerDraft,
          items,
          notes: `Brouillon préparé par assistant à partir de: "${text.trim()}"`,
          requestedByUserId: actor.requestedByUserId,
          source: actor.source,
        },
        actor,
      );
    }

    res.status(draft ? 201 : 200).json({
      data: {
        summary,
        draft,
        requiresHumanApproval: true,
        notice:
          "L'assistant prépare uniquement un brouillon. Un humain doit valider avant envoi.",
      },
    });
  }),
);
