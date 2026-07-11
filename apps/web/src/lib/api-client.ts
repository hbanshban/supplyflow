import type { Category, Customer, Product, StockMovement, Supplier, TradeDocument } from "@supplyflow/shared";
import { authHeaders } from "./auth-client";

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

type ApiSupplier = {
  id: string;
  supplierCode?: string | null;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: unknown;
};

type ApiStockMovement = {
  id: string;
  occurredAt: string;
  movementType: string;
  quantity: string | number;
  notes?: string | null;
  sourceType?: string | null;
  sourceReference?: string | null;
  product?: {
    sku?: string | null;
    name?: string | null;
  } | null;
};

export type StockSummaryRow = {
  /** Mirror of productId so the row satisfies DataTable's `{ id: string }`. */
  id: string;
  productId: string;
  sku: string;
  name: string;
  categoryName?: string | null;
  availableQuantity: number;
  reorderPoint: number;
  lowStock: boolean;
};

type ApiInvoice = ApiQuotation & {
  invoiceNumber?: string | null;
  paidAmount?: string | number;
};

type ApiDeliveryNote = {
  id: string;
  deliveryNumber?: string | null;
  deliveryDate?: string | null;
  createdAt: string;
  customerId?: string | null;
  customer?: ApiCustomer | null;
  invoice?: { invoiceNumber?: string | null } | null;
  status: string;
  items: Array<{
    id: string;
    description: string;
    quantity: string | number;
    product?: { sku?: string | null } | null;
  }>;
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
        "x-tenant-code": ACTIVE_TENANT_CODE,
        ...authHeaders()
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

async function sendJson<T>(path: string, method: "POST" | "PATCH", body: unknown): Promise<T> {
  const response = await fetch(endpoint(path), {
    method,
    cache: "no-store",
    headers: {
      "content-type": "application/json",
      "x-tenant-code": ACTIVE_TENANT_CODE,
      ...authHeaders()
    },
    body: JSON.stringify(body)
  });
  const payload = (await response.json().catch(() => ({}))) as ApiEnvelope<T> & {
    error?: { message?: string };
  };

  if (!response.ok) {
    throw new Error(payload.error?.message ?? `API error ${response.status}`);
  }

  return payload.data;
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
      return "converti_facture";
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

export async function createProduct(input: {
  sku: string;
  name: string;
  categoryId?: string;
  description?: string;
  unitOfMeasure?: string;
  salePrice?: number;
  costPrice?: number;
  reorderPoint?: number;
}) {
  return sendJson<ApiProduct>("/products", "POST", {
    ...input,
    unitOfMeasure: input.unitOfMeasure || "piece",
    salePrice: input.salePrice ?? 0,
    costPrice: input.costPrice ?? 0,
    reorderPoint: input.reorderPoint ?? 0,
    metadata: {
      priceVisibility: (input.salePrice ?? 0) > 0 ? "public" : "sur_demande",
      demoStockQty: 0
    }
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

export async function createCustomer(input: {
  name: string;
  phone?: string;
  email?: string;
  taxIdentifier?: string;
  city?: string;
}) {
  return sendJson<ApiCustomer>("/customers", "POST", {
    type: "company",
    name: input.name,
    phone: input.phone,
    email: input.email,
    taxIdentifier: input.taxIdentifier,
    billingAddress: input.city ? { city: input.city, country: "Mauritanie" } : undefined,
    shippingAddress: input.city ? { city: input.city, country: "Mauritanie" } : undefined
  });
}

function countryFromAddress(value: unknown) {
  const address = asObject(value);
  const country = address.country;
  return typeof country === "string" && country.trim() ? country : "";
}

export async function listSuppliers(): Promise<Supplier[] | undefined> {
  const rows = await getJson<ApiSupplier[]>("/suppliers");
  return rows?.map((supplier) => ({
    id: supplier.id,
    code: supplier.supplierCode ?? supplier.id.slice(0, 8),
    name: supplier.name,
    country: countryFromAddress(supplier.address),
    contactName: "",
    phone: supplier.phone ?? "",
    email: supplier.email ?? undefined
  }));
}

export async function createSupplier(input: {
  name: string;
  phone?: string;
  email?: string;
  country?: string;
}) {
  return sendJson<ApiSupplier>("/suppliers", "POST", {
    name: input.name,
    phone: input.phone,
    email: input.email,
    address: input.country ? { country: input.country } : undefined
  });
}

export async function listStockSummary() {
  const rows = await getJson<StockSummaryRow[]>("/stock-movements/summary");
  return rows?.map((row) => ({ ...row, id: row.productId }));
}

export async function listStockMovements(): Promise<StockMovement[] | undefined> {
  const rows = await getJson<ApiStockMovement[]>("/stock-movements");
  return rows?.map((movement) => {
    const quantity = asNumber(movement.quantity);
    const outgoing = ["sale_out", "transfer_out", "reservation"].includes(movement.movementType);
    return {
      id: movement.id,
      date: movement.occurredAt,
      productSku: movement.product?.sku ?? "",
      productName: movement.product?.name ?? "",
      type: movement.movementType.includes("adjustment") ? "ajustement" : outgoing ? "sortie" : "entree",
      qty: outgoing ? -quantity : quantity,
      reason: movement.notes ?? movement.movementType,
      ref: movement.sourceReference ?? movement.sourceType ?? undefined
    };
  });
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

function quotationToDocument(quotation: ApiQuotation): TradeDocument {
  return {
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
    deliveryNote: "Disponible selon stock et confirmation commerciale",
    notes: undefined,
    lines: quotation.items.map((item, index) => ({
      item: index + 1,
      description: item.description,
      reference: item.product?.sku ?? "",
      qty: asNumber(item.quantity),
      unitPriceMru: asNumber(item.unitPrice)
    }))
  };
}

function invoiceToDocument(invoice: ApiInvoice): TradeDocument {
  return {
    ...quotationToDocument(invoice),
    type: "facture",
    number: invoice.invoiceNumber ?? "Facture brouillon",
    // Use the invoice's own status (draft/issued/paid/…), not the quotation
    // mapping — otherwise every non-draft invoice would show as "Brouillon".
    status: (invoice.status ?? "draft") as TradeDocument["status"],
    paidMru: asNumber(invoice.paidAmount)
  };
}

function deliveryNoteToDocument(note: ApiDeliveryNote): TradeDocument {
  return {
    id: note.id,
    type: "bon_livraison",
    number: note.deliveryNumber ?? "BL brouillon",
    date: note.deliveryDate ?? note.createdAt,
    partnerId: note.customerId ?? "",
    partnerName: note.customer?.name ?? "Client a definir",
    partnerNif: note.customer?.taxIdentifier ?? undefined,
    partnerPhone: note.customer?.phone ?? undefined,
    status: note.status === "delivered" ? "livre" : "brouillon",
    orderRef: note.invoice?.invoiceNumber ?? undefined,
    lines: note.items.map((item, index) => ({
      item: index + 1,
      description: item.description,
      reference: item.product?.sku ?? "",
      qty: asNumber(item.quantity)
    }))
  };
}

export async function createQuotation(input: {
  customerId?: string;
  productId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
}) {
  return sendJson<ApiQuotation>("/quotations", "POST", {
    customerId: input.customerId || undefined,
    notes: input.notes,
    items: [
      {
        productId: input.productId || undefined,
        description: input.description,
        quantity: input.quantity,
        unitPrice: input.unitPrice
      }
    ]
  });
}

export async function getTradeDocument(id: string): Promise<TradeDocument | undefined> {
  const quotation = await getJson<ApiQuotation>(`/quotations/${id}`);
  if (quotation) return quotationToDocument(quotation);

  const invoice = await getJson<ApiInvoice>(`/invoices/${id}`);
  if (invoice) return invoiceToDocument(invoice);

  const deliveryNote = await getJson<ApiDeliveryNote>(`/delivery-notes/${id}`);
  if (deliveryNote) return deliveryNoteToDocument(deliveryNote);

  return undefined;
}

export async function listInvoices(): Promise<TradeDocument[] | undefined> {
  const rows = await getJson<ApiInvoice[]>("/invoices");
  return rows?.map(invoiceToDocument);
}

export async function listDeliveryNotes(): Promise<TradeDocument[] | undefined> {
  const rows = await getJson<ApiDeliveryNote[]>("/delivery-notes");
  return rows?.map(deliveryNoteToDocument);
}

// ── Stock locations ─────────────────────────────────────────────────────────
export type StockLocationRow = { id: string; code: string; name: string };

export async function listStockLocations(): Promise<StockLocationRow[] | undefined> {
  return getJson<StockLocationRow[]>("/stock-locations");
}

// ── Stock adjustments ───────────────────────────────────────────────────────
/**
 * Records a manual stock adjustment. `direction` is the UI concept
 * (adjustment_in / adjustment_out); it maps to a signed quantity on a
 * `manual_adjustment` movement. Throws with the API message on validation error.
 */
export async function createStockAdjustment(input: {
  productId: string;
  locationId: string;
  direction: "adjustment_in" | "adjustment_out";
  quantity: number;
  reason?: string;
}) {
  const signed = input.direction === "adjustment_out" ? -Math.abs(input.quantity) : Math.abs(input.quantity);
  return sendJson<{ id: string }>("/stock-movements", "POST", {
    productId: input.productId,
    locationId: input.locationId,
    movementType: "manual_adjustment",
    quantity: signed,
    status: "posted",
    notes: input.reason
  });
}

// ── Quotation (devis) lifecycle ─────────────────────────────────────────────
export async function sendQuotation(id: string) {
  return sendJson<{ id: string; status: string }>(`/quotations/${id}/send`, "POST", {});
}
export async function acceptQuotation(id: string) {
  return sendJson<{ id: string; status: string }>(`/quotations/${id}/accept`, "POST", {});
}
export async function convertQuotationToInvoice(id: string) {
  return sendJson<{ invoice?: { id: string } }>(`/quotations/${id}/convert-to-invoice`, "POST", {});
}

// ── Invoice status transitions ──────────────────────────────────────────────
export async function updateInvoiceStatus(id: string, status: string) {
  return sendJson<{ id: string; status: string }>(`/invoices/${id}/status`, "PATCH", { status });
}

// ── Delivery notes ──────────────────────────────────────────────────────────
export async function createDeliveryNote(input: { quotationId?: string; invoiceId?: string; notes?: string }) {
  return sendJson<{ id: string }>("/delivery-notes", "POST", input);
}

export async function deliverDeliveryNote(id: string) {
  return sendJson<{ id: string; status: string }>(`/delivery-notes/${id}/deliver`, "POST", {});
}

// ── Document PDF export (server-generated) ──────────────────────────────────
const PDF_PATH_BY_TYPE: Record<string, string> = {
  devis: "quotations",
  facture: "invoices",
  bon_livraison: "delivery-notes"
};

function filenameFromDisposition(header: string | null): string | undefined {
  if (!header) return undefined;
  const match = /filename="?([^"]+)"?/.exec(header);
  return match?.[1];
}

/**
 * Fetch a server-generated PDF for a document and trigger a browser download.
 * The API enforces auth/RBAC and does the rendering; this only streams the
 * resulting application/pdf and never mutates document state.
 */
export async function downloadDocumentPdf(type: string, id: string): Promise<void> {
  const segment = PDF_PATH_BY_TYPE[type];
  if (!segment) {
    throw new Error("Type de document non pris en charge pour le PDF.");
  }

  const response = await fetch(endpoint(`/${segment}/${id}/pdf`), {
    cache: "no-store",
    headers: {
      "x-tenant-code": ACTIVE_TENANT_CODE,
      ...authHeaders()
    }
  });

  if (!response.ok) {
    let message = `Échec du téléchargement du PDF (${response.status}).`;
    try {
      const payload = (await response.json()) as { error?: { message?: string } };
      if (payload.error?.message) message = payload.error.message;
    } catch {
      // non-JSON error body — keep the default message
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const filename = filenameFromDisposition(response.headers.get("content-disposition")) ?? `${segment}-${id}.pdf`;
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ── Public inquiries ────────────────────────────────────────────────────────
export type InquiryRow = {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  email: string | null;
  products: string | null;
  message: string | null;
  channel: string;
};

/** Public site → records a "Demande de devis". No auth. */
export async function submitPublicInquiry(input: {
  name: string;
  phone: string;
  email?: string;
  products?: string;
  message?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch(endpoint("/public/inquiries"), {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json", "x-tenant-code": ACTIVE_TENANT_CODE },
      body: JSON.stringify({ ...input, channel: "web" })
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      return { ok: false, error: payload.error?.message };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "api_unreachable" };
  }
}

export async function listInquiries(): Promise<InquiryRow[] | undefined> {
  return getJson<InquiryRow[]>("/inquiries");
}

// ── Dashboard metrics (client-side aggregation over existing endpoints) ──────
export type DashboardMetrics = {
  totalProducts: number;
  lowStock: number;
  customers: number;
  suppliers: number;
  openDevis: number;
  unpaidInvoices: number;
  pendingDeliveryNotes: number;
  recentDocuments: TradeDocument[];
  recentMovements: StockMovement[];
  source: "api" | "unavailable";
};

export async function getDashboardMetrics(): Promise<DashboardMetrics | undefined> {
  const [products, summary, customers, suppliers, quotations, invoices, deliveryNotes, movements] =
    await Promise.all([
      listProducts(),
      listStockSummary(),
      listCustomers(),
      listSuppliers(),
      listQuotations(),
      listInvoices(),
      listDeliveryNotes(),
      listStockMovements()
    ]);

  if (!products && !customers && !quotations) return undefined; // API offline

  const openDevis = (quotations ?? []).filter((d) => ["brouillon", "envoye"].includes(d.status)).length;
  const unpaidInvoices = (invoices ?? []).filter((d) => !["paye", "annule", "cloture"].includes(d.status)).length;
  const pendingDeliveryNotes = (deliveryNotes ?? []).filter((d) => d.status !== "livre" && d.status !== "signe").length;
  const recentDocuments = [...(quotations ?? []), ...(invoices ?? []), ...(deliveryNotes ?? [])]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 6);

  return {
    totalProducts: products?.length ?? 0,
    lowStock: (summary ?? []).filter((s) => s.lowStock).length,
    customers: customers?.length ?? 0,
    suppliers: suppliers?.length ?? 0,
    openDevis,
    unpaidInvoices,
    pendingDeliveryNotes,
    recentDocuments,
    recentMovements: (movements ?? []).slice(0, 6),
    source: "api"
  };
}
