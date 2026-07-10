import type { Category, Customer, Product, TradeDocument } from "@supplyflow/shared";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api/v1";
export const ACTIVE_TENANT_CODE = process.env.NEXT_PUBLIC_TENANT_CODE ?? "matos";

type ApiEnvelope<T> = {
  data: T;
};

export type PublicTenantConfig = {
  tenantCode: string;
  displayName: string;
  legalName?: string;
  primaryDomain?: string;
  logoPath?: string;
  faviconPath?: string;
  colors: {
    primary?: string;
    secondary?: string;
    accent?: string;
    text?: string;
  };
  contact: {
    phones: string[];
    whatsapp?: string;
    email?: string;
    website?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    country?: string;
  };
  services: Array<{
    code: string;
    title: string;
    description: string;
    href?: string;
  }>;
  publicModules: string[];
  seo: {
    title?: string;
    description?: string;
    keywords: string[];
    canonicalUrl?: string;
  };
  locales: {
    defaultLocale: string;
    enabledLocales: string[];
    timezone: string;
    currency: string;
  };
  featureFlags: {
    aiSalesAssistant: boolean;
  };
};

export type ApiCompanySetting = {
  id: string;
  key: string;
  value: unknown;
};

type ApiCategory = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
};

type ApiProduct = {
  id: string;
  sku: string;
  name: string;
  description?: string | null;
  categoryId?: string | null;
  category?: ApiCategory | null;
  unitOfMeasure: string;
  salePrice: string | number;
  reorderPoint: string | number;
  metadata?: unknown;
  status: string;
};

type ApiCustomer = {
  id: string;
  customerCode?: string | null;
  type: string;
  name: string;
  taxIdentifier?: string | null;
  email?: string | null;
  phone?: string | null;
  billingAddress?: unknown;
  status: string;
};

type ApiQuotationItem = {
  id: string;
  description: string;
  quantity: string | number;
  unitPrice: string | number;
  lineTotal: string | number;
  sortOrder: number;
  product?: {
    sku?: string | null;
  } | null;
};

type ApiQuotation = {
  id: string;
  quotationNumber?: string | null;
  issueDate?: string | null;
  createdAt: string;
  customerId?: string | null;
  customer?: ApiCustomer | null;
  status: string;
  items: ApiQuotationItem[];
};

function endpoint(path: string) {
  const separator = path.includes("?") ? "&" : "?";
  return `${API_BASE_URL}${path}${separator}tenant=${encodeURIComponent(ACTIVE_TENANT_CODE)}`;
}

async function getJson<T>(path: string): Promise<T | undefined> {
  try {
    const response = await fetch(endpoint(path), {
      cache: "no-store",
      headers: {
        "x-tenant-code": ACTIVE_TENANT_CODE
      }
    });

    if (!response.ok) {
      return undefined;
    }

    const payload = (await response.json()) as ApiEnvelope<T>;
    return payload.data;
  } catch {
    return undefined;
  }
}

function asObject(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asNumber(value: unknown) {
  const numberValue = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(numberValue) ? numberValue : 0;
}

function cityFromAddress(value: unknown) {
  const address = asObject(value);
  const city = address.city;
  return typeof city === "string" && city.trim() ? city : "";
}

function documentStatus(status: string): TradeDocument["status"] {
  switch (status) {
    case "sent":
      return "envoye";
    case "accepted":
      return "accepte";
    case "rejected":
      return "refuse";
    case "converted_to_invoice":
      return "cloture";
    default:
      return "brouillon";
  }
}

export async function getPublicTenantConfig() {
  return getJson<PublicTenantConfig>("/public/tenant-config");
}

// ── CAI sales assistant (draft-only) ────────────────────────────────────────
import type { SummarizeInquiryOutput, CreateQuotationDraftOutput } from "@supplyflow/shared";

export interface CaiAssistantData {
  summary: SummarizeInquiryOutput;
  draft: CreateQuotationDraftOutput | null;
  requiresHumanApproval: boolean;
  notice: string;
}

export interface CaiAssistantResult {
  ok: boolean;
  errorCode?: string;
  data?: CaiAssistantData;
}

/**
 * Calls the deterministic assistant through the SAME-ORIGIN admin proxy
 * (`/api/admin/assistant/draft-quotation`), never the CAI API directly.
 * The CAI service token stays on the server and never reaches this bundle.
 * Never sends anything to a customer; returns a draft only.
 */
export async function caiDraftQuotationFromText(text: string): Promise<CaiAssistantResult> {
  try {
    const response = await fetch("/api/admin/assistant/draft-quotation", {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text })
    });
    const payload = (await response.json().catch(() => ({}))) as {
      data?: CaiAssistantData;
      error?: { code?: string };
    };
    if (!response.ok) {
      return { ok: false, errorCode: payload.error?.code ?? `http_${response.status}` };
    }
    return { ok: true, data: payload.data };
  } catch {
    return { ok: false, errorCode: "api_unreachable" };
  }
}

export async function listCompanySettings() {
  return getJson<ApiCompanySetting[]>("/company-settings");
}

export async function listCategories(): Promise<Category[] | undefined> {
  const rows = await getJson<ApiCategory[]>("/categories");
  return rows?.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description ?? undefined
  }));
}

export async function listProducts(): Promise<Product[] | undefined> {
  const rows = await getJson<ApiProduct[]>("/products");
  return rows?.map((product) => {
    const metadata = asObject(product.metadata);
    const priceVisibility = metadata.priceVisibility === "sur_demande" ? "sur_demande" : "public";
    const stockQty = asNumber(metadata.demoStockQty);
    const salePrice = asNumber(product.salePrice);

    return {
      id: product.id,
      sku: product.sku,
      name: product.name,
      categoryId: product.categoryId ?? product.category?.id ?? "",
      description: product.description ?? "",
      unit: product.unitOfMeasure,
      priceMru: salePrice > 0 ? salePrice : undefined,
      priceVisibility,
      stockQty,
      minStock: asNumber(product.reorderPoint),
      published: product.status === "active"
    };
  });
}

export async function listCustomers(): Promise<Customer[] | undefined> {
  const rows = await getJson<ApiCustomer[]>("/customers");
  return rows?.map((customer) => ({
    id: customer.id,
    code: customer.customerCode ?? customer.id.slice(0, 8),
    name: customer.name,
    type: customer.type === "person" || customer.type === "particulier" ? "particulier" : "societe",
    nif: customer.taxIdentifier ?? undefined,
    phone: customer.phone ?? "",
    email: customer.email ?? undefined,
    city: cityFromAddress(customer.billingAddress),
    assignedTo: undefined,
    outstandingMru: 0
  }));
}

export async function listQuotations(): Promise<TradeDocument[] | undefined> {
  const rows = await getJson<ApiQuotation[]>("/quotations");
  return rows?.map((quotation) => ({
    id: quotation.id,
    type: "devis",
    number: quotation.quotationNumber ?? "Brouillon",
    date: quotation.issueDate ?? quotation.createdAt,
    partnerId: quotation.customerId ?? "",
    partnerName: quotation.customer?.name ?? "Client a definir",
    partnerNif: quotation.customer?.taxIdentifier ?? undefined,
    partnerPhone: quotation.customer?.phone ?? undefined,
    status: documentStatus(quotation.status),
    validityDays: 30,
    lines: quotation.items.map((item, index) => ({
      item: index + 1,
      description: item.description,
      reference: item.product?.sku ?? "",
      qty: asNumber(item.quantity),
      unitPriceMru: asNumber(item.unitPrice)
    }))
  }));
}
