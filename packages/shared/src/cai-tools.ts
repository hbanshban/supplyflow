/**
 * CAI ⇄ SupplyFlow tool contract.
 *
 * This is the single source of truth for the tools the CAI intelligence layer
 * is allowed to call on SupplyFlow. It is intentionally small and safe:
 *
 *  - Every tool is tenant-scoped (tenantCode is mandatory).
 *  - Every tool carries an actor + audit source.
 *  - The ONLY write tool (createQuotationDraft) produces a DRAFT. It never
 *    issues invoices, never moves stock, never assigns a legal document number,
 *    never sends anything to a customer. A human must approve/send later.
 *
 * See docs/CAI_TOOL_CONTRACT.md and docs/CAI_SUPPLYFLOW_INTEGRATION.md.
 */

// ---------------------------------------------------------------------------
// Tool registry
// ---------------------------------------------------------------------------

export const CAI_TOOL_NAMES = [
  "supplyflow.searchProducts",
  "supplyflow.checkStock",
  "supplyflow.findCustomer",
  "supplyflow.createQuotationDraft",
  "supplyflow.summarizeInquiry",
] as const;

export type CaiToolName = (typeof CAI_TOOL_NAMES)[number];

/** Where a tool call originated. Recorded in the audit log. */
export type CaiSource = "cai" | "admin" | "system";

/**
 * Actor context every tool call must carry.
 * `requestedByUserId` omitted => a non-human system actor (still audited).
 */
export interface CaiActor {
  tenantCode: string;
  requestedByUserId?: string;
  source: CaiSource;
}

/** Machine-readable capability boundary — mirrored in the integration doc. */
export const CAI_CAPABILITIES = {
  may: [
    "create draft quotations",
    "suggest products",
    "check stock (read-only)",
    "find/suggest customers",
    "summarize customer requests",
    "suggest reorder actions",
  ],
  mustNever: [
    "issue invoices",
    "validate payments",
    "move stock",
    "mark delivery as done",
    "delete records",
    "send documents to customers",
    "assign legal document numbers",
    "access another tenant's data",
    "write to the database outside the draft-quotation tool",
  ],
} as const;

// ---------------------------------------------------------------------------
// 1. supplyflow.searchProducts
// ---------------------------------------------------------------------------

export interface SearchProductsInput {
  tenantCode: string;
  query: string;
  category?: string;
  limit?: number;
  requestedByUserId?: string;
  source?: CaiSource;
}

export type CaiPriceVisibility = "public" | "internal" | "hidden";

export interface ProductMatch {
  productId: string;
  name: string;
  reference: string; // SKU
  category: string | null;
  stockAvailable: number;
  /** Present only when price visibility allows it. */
  unitPrice: number | null;
  priceVisibility: CaiPriceVisibility;
  /** 0..1 deterministic score of how well the product matched the query. */
  confidence: number;
  reason: string;
}

export interface SearchProductsOutput {
  matches: ProductMatch[];
}

// ---------------------------------------------------------------------------
// 2. supplyflow.checkStock
// ---------------------------------------------------------------------------

export interface CheckStockInput {
  tenantCode: string;
  productId: string;
  quantity: number;
  requestedByUserId?: string;
  source?: CaiSource;
}

export interface StockLocationAvailability {
  locationId: string;
  code: string;
  name: string;
  availableQuantity: number;
}

export interface CheckStockOutput {
  productId: string;
  available: boolean;
  requestedQuantity: number;
  availableQuantity: number;
  locations: StockLocationAvailability[];
  warning: string | null;
}

// ---------------------------------------------------------------------------
// 3. supplyflow.findCustomer
// ---------------------------------------------------------------------------

export interface FindCustomerInput {
  tenantCode: string;
  search: string;
  limit?: number;
  requestedByUserId?: string;
  source?: CaiSource;
}

export interface CustomerCandidate {
  customerId: string;
  name: string;
  customerCode: string | null;
  phone: string | null;
  email: string | null;
  confidence: number;
}

export interface FindCustomerOutput {
  candidates: CustomerCandidate[];
}

// ---------------------------------------------------------------------------
// 4. supplyflow.createQuotationDraft   (the ONLY write tool)
// ---------------------------------------------------------------------------

export interface QuotationDraftItemInput {
  productId?: string;
  description: string;
  quantity: number;
  /** If omitted, the server resolves the product's sale price. */
  unitPrice?: number;
}

/** Minimal shape to record a not-yet-created customer suggestion. Never persisted as a real customer. */
export interface CustomerDraft {
  name: string;
  phone?: string;
  email?: string;
}

export interface CreateQuotationDraftInput {
  tenantCode: string;
  /** Provide exactly one of customerId / customerDraft. */
  customerId?: string;
  customerDraft?: CustomerDraft;
  items: QuotationDraftItemInput[];
  notes?: string;
  requestedByUserId?: string;
  source: CaiSource;
}

export interface CreateQuotationDraftOutput {
  quotationId: string;
  /** Always null for drafts — a legal number is assigned only when a human sends it. */
  quotationNumber: null;
  status: "draft";
  currency: string;
  total: number;
  items: Array<{
    productId: string | null;
    description: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  warnings: string[];
  /** Human approval is always required before this draft leaves SupplyFlow. */
  requiresHumanApproval: true;
}

// ---------------------------------------------------------------------------
// 5. supplyflow.summarizeInquiry
// ---------------------------------------------------------------------------

export type InquiryChannel = "web" | "whatsapp" | "phone" | "email" | "in_person" | "other";

export interface SummarizeInquiryInput {
  tenantCode: string;
  freeText: string;
  channel?: InquiryChannel;
  requestedByUserId?: string;
  source?: CaiSource;
}

export interface DetectedProductTerm {
  term: string;
  productId: string | null;
  name: string | null;
  matched: boolean;
  quantity: number | null;
  /** 0..1 — how much of the term the catalog actually matched. */
  confidence?: number;
}

/** A word describing what a product FITS (vehicle/machine model, OEM ref). */
export interface DetectedCompatibilityTerm {
  term: string;
  /** True only when the catalog can prove compatibility. No catalog does today. */
  resolved: boolean;
}

/** A measurable specification found in the request, e.g. "12v". */
export interface DetectedSpecificationTerm {
  term: string;
  label: string;
}

export interface SummarizeInquiryOutput {
  normalizedRequest: string;
  detectedProducts: DetectedProductTerm[];
  detectedCustomerName: string | null;
  /** Compatibility terms ("hilux") — never treated as product names. */
  detectedCompatibility: DetectedCompatibilityTerm[];
  /** Specification terms ("12v") — never treated as quantities. */
  detectedSpecifications: DetectedSpecificationTerm[];
  missingInformation: string[];
  recommendedNextAction: string;
  /** True when a compatibility term was detected but could not be proven against the catalog. */
  requiresCompatibilityConfirmation: boolean;
}

// ---------------------------------------------------------------------------
// Envelope
// ---------------------------------------------------------------------------

/** Standard error codes the tools can return (HTTP status in parens). */
export type CaiToolErrorCode =
  | "feature_disabled" // 403
  | "TENANT_REQUIRED" // 400
  | "TENANT_NOT_FOUND" // 404
  | "VALIDATION_ERROR" // 400
  | "NOT_FOUND"; // 404

export interface CaiToolInputMap {
  "supplyflow.searchProducts": SearchProductsInput;
  "supplyflow.checkStock": CheckStockInput;
  "supplyflow.findCustomer": FindCustomerInput;
  "supplyflow.createQuotationDraft": CreateQuotationDraftInput;
  "supplyflow.summarizeInquiry": SummarizeInquiryInput;
}

export interface CaiToolOutputMap {
  "supplyflow.searchProducts": SearchProductsOutput;
  "supplyflow.checkStock": CheckStockOutput;
  "supplyflow.findCustomer": FindCustomerOutput;
  "supplyflow.createQuotationDraft": CreateQuotationDraftOutput;
  "supplyflow.summarizeInquiry": SummarizeInquiryOutput;
}
