/**
 * CAI tool service — deterministic, safe, draft-only implementations of the
 * SupplyFlow tools defined in @supplyflow/shared (cai-tools.ts).
 *
 * SAFETY INVARIANTS enforced here (not in the caller):
 *  - Every function is tenant-scoped by tenantId.
 *  - The only write is a DRAFT quotation (status "draft", quotationNumber null).
 *  - No invoice, stock movement, payment, delivery, or delete is ever performed.
 *  - Every action is audited via writeAudit with metadata.source.
 *
 * No external LLM calls. Matching is deterministic keyword/substring scoring.
 */
import type { Prisma, PrismaClient, StockMovementType } from "@prisma/client";
import type {
  CaiActor,
  CheckStockInput,
  CheckStockOutput,
  CreateQuotationDraftInput,
  CreateQuotationDraftOutput,
  CustomerCandidate,
  FindCustomerInput,
  FindCustomerOutput,
  ProductMatch,
  SearchProductsInput,
  SearchProductsOutput,
  SummarizeInquiryInput,
  SummarizeInquiryOutput,
} from "@supplyflow/shared";
import { writeAudit } from "../audit/audit.service.js";
import { normalizeQuotationItems } from "../quotations/quotation-totals.js";

type Db = PrismaClient | Prisma.TransactionClient;

// Stock direction. manual_adjustment keeps its raw (possibly signed) quantity.
const INBOUND: ReadonlySet<StockMovementType> = new Set<StockMovementType>([
  "purchase_in",
  "transfer_in",
  "return_in",
  "reservation_release",
]);
const OUTBOUND: ReadonlySet<StockMovementType> = new Set<StockMovementType>([
  "sale_out",
  "transfer_out",
  "reservation",
]);

function num(value: unknown): number {
  if (value === null || value === undefined) return 0;
  const n = Number(value as number);
  return Number.isFinite(n) ? n : 0;
}

function signedQuantity(type: StockMovementType, quantity: number): number {
  if (INBOUND.has(type)) return quantity;
  if (OUTBOUND.has(type)) return -quantity;
  return quantity; // manual_adjustment: caller stores signed value
}

/**
 * French/English connector words. They carry no catalog meaning and, left in the
 * query, they distort confidence scoring (e.g. "le" matching "leger" in a product
 * name). Filtered out of search tokens and used as phrase boundaries.
 */
const STOPWORDS: ReadonlySet<string> = new Set([
  "et", "ou", "pour", "le", "la", "les", "un", "une", "de", "du", "des", "au", "aux",
  "avec", "sans", "dans", "sur", "client", "devis", "prepare", "prépare", "svp",
  "merci", "the", "and", "for", "a",
]);

/** Split on non-alphanumerics (keeps "12v" intact); drop stopwords unless that empties the list. */
function tokenize(query: string): string[] {
  const raw = query.toLowerCase().split(/[^a-z0-9à-ÿ]+/).filter(Boolean);
  const filtered = raw.filter((t) => !STOPWORDS.has(t));
  return filtered.length ? filtered : raw;
}

/** Sum posted stock movements per location for a product. */
async function stockByLocation(db: Db, tenantId: string, productId: string) {
  const movements = await db.stockMovement.findMany({
    where: { tenantId, productId, status: "posted" },
    include: { location: true },
  });

  const byLocation = new Map<string, { code: string; name: string; qty: number }>();
  for (const m of movements) {
    const key = m.locationId;
    const entry = byLocation.get(key) ?? {
      code: m.location?.code ?? "—",
      name: m.location?.name ?? "—",
      qty: 0,
    };
    entry.qty += signedQuantity(m.movementType, num(m.quantity));
    byLocation.set(key, entry);
  }

  return [...byLocation.entries()].map(([locationId, v]) => ({
    locationId,
    code: v.code,
    name: v.name,
    availableQuantity: v.qty,
  }));
}

async function totalStock(db: Db, tenantId: string, productId: string): Promise<number> {
  const locations = await stockByLocation(db, tenantId, productId);
  return locations.reduce((sum, l) => sum + l.availableQuantity, 0);
}

// ---------------------------------------------------------------------------
// 1. searchProducts
// ---------------------------------------------------------------------------

export async function searchProducts(
  db: Db,
  tenantId: string,
  input: SearchProductsInput,
): Promise<SearchProductsOutput> {
  const query = (input.query ?? "").trim();
  const limit = Math.min(Math.max(input.limit ?? 10, 1), 50);
  const terms = tokenize(query);

  const products = await db.product.findMany({
    where: {
      tenantId,
      deletedAt: null,
      status: "active",
      ...(input.category
        ? { category: { OR: [{ slug: input.category }, { name: input.category }] } }
        : {}),
    },
    include: { category: true },
    take: 200,
  });

  const scored: ProductMatch[] = [];
  for (const p of products) {
    const haystack = `${p.name} ${p.sku} ${p.brand ?? ""} ${p.description ?? ""}`.toLowerCase();
    const hits = terms.filter((t) => haystack.includes(t));
    if (terms.length > 0 && hits.length === 0) continue;
    const confidence = terms.length === 0 ? 0.3 : hits.length / terms.length;
    const stockAvailable = await totalStock(db, tenantId, p.id);
    scored.push({
      productId: p.id,
      name: p.name,
      reference: p.sku,
      category: p.category?.name ?? null,
      stockAvailable,
      unitPrice: num(p.salePrice),
      priceVisibility: "internal",
      confidence: Number(confidence.toFixed(2)),
      reason: hits.length ? `Correspond à: ${hits.join(", ")}` : "Correspondance partielle",
    });
  }

  scored.sort((a, b) => b.confidence - a.confidence || a.name.localeCompare(b.name));
  return { matches: scored.slice(0, limit) };
}

// ---------------------------------------------------------------------------
// 2. checkStock
// ---------------------------------------------------------------------------

export async function checkStock(
  db: Db,
  tenantId: string,
  input: CheckStockInput,
): Promise<CheckStockOutput> {
  const requestedQuantity = Math.max(num(input.quantity), 0);
  const locations = await stockByLocation(db, tenantId, input.productId);
  const availableQuantity = locations.reduce((s, l) => s + l.availableQuantity, 0);
  const available = availableQuantity >= requestedQuantity && requestedQuantity > 0;

  let warning: string | null = null;
  if (requestedQuantity > 0 && availableQuantity < requestedQuantity) {
    warning = `Stock insuffisant: ${availableQuantity} disponible(s) pour ${requestedQuantity} demandé(s).`;
  } else if (availableQuantity <= 0) {
    warning = "Aucun stock disponible.";
  }

  return {
    productId: input.productId,
    available,
    requestedQuantity,
    availableQuantity,
    locations,
    warning,
  };
}

// ---------------------------------------------------------------------------
// 3. findCustomer
// ---------------------------------------------------------------------------

export async function findCustomer(
  db: Db,
  tenantId: string,
  input: FindCustomerInput,
): Promise<FindCustomerOutput> {
  const search = (input.search ?? "").trim();
  const limit = Math.min(Math.max(input.limit ?? 5, 1), 25);
  if (!search) return { candidates: [] };

  const customers = await db.customer.findMany({
    where: {
      tenantId,
      deletedAt: null,
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { customerCode: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ],
    },
    take: limit,
  });

  const lower = search.toLowerCase();
  const candidates: CustomerCandidate[] = customers.map((c) => ({
    customerId: c.id,
    name: c.name,
    customerCode: c.customerCode ?? null,
    phone: c.phone ?? null,
    email: c.email ?? null,
    confidence: c.name.toLowerCase() === lower ? 1 : c.name.toLowerCase().includes(lower) ? 0.7 : 0.4,
  }));
  candidates.sort((a, b) => b.confidence - a.confidence);
  return { candidates };
}

// ---------------------------------------------------------------------------
// 4. createQuotationDraft  (ONLY write; draft-only, audited)
// ---------------------------------------------------------------------------

export async function createQuotationDraft(
  db: Db,
  tenantId: string,
  currency: string,
  input: CreateQuotationDraftInput,
  actor: CaiActor,
): Promise<CreateQuotationDraftOutput> {
  const warnings: string[] = [];

  if (!input.items?.length) {
    warnings.push("Aucun article fourni.");
  }

  // Validate customer (never auto-create). customerDraft => unlinked draft + warning.
  let customerId: string | null = null;
  if (input.customerId) {
    const customer = await db.customer.findFirst({
      where: { id: input.customerId, tenantId, deletedAt: null },
    });
    if (customer) {
      customerId = customer.id;
    } else {
      warnings.push("Client introuvable — brouillon créé sans client lié.");
    }
  } else if (input.customerDraft?.name) {
    warnings.push(
      `Client « ${input.customerDraft.name} » non enregistré — à créer et valider par un humain.`,
    );
  } else {
    warnings.push("Aucun client précisé.");
  }

  // Resolve item prices/descriptions from products where needed.
  const resolvedItems = [];
  for (const item of input.items ?? []) {
    let unitPrice = item.unitPrice;
    let description = item.description;
    if (item.productId) {
      const product = await db.product.findFirst({
        where: { id: item.productId, tenantId, deletedAt: null },
      });
      if (!product) {
        warnings.push(`Produit ${item.productId} introuvable — ligne conservée en brouillon.`);
      } else {
        if (unitPrice === undefined) unitPrice = num(product.salePrice);
        if (!description) description = product.name;
        const avail = await totalStock(db, tenantId, product.id);
        if (avail < num(item.quantity)) {
          warnings.push(
            `Stock insuffisant pour ${product.name}: ${avail} dispo / ${num(item.quantity)} demandé.`,
          );
        }
      }
    }
    resolvedItems.push({
      productId: item.productId,
      description: description || "Article",
      quantity: num(item.quantity) || 1,
      unitPrice: num(unitPrice),
    });
  }

  const { items, totals } = normalizeQuotationItems(resolvedItems);
  const createdById = input.requestedByUserId ?? null;

  const quotation = await db.quotation.create({
    data: {
      tenantId,
      customerId,
      currency,
      status: "draft", // hard invariant — never anything else
      quotationNumber: null, // no legal number until a human sends it
      notes: input.notes ?? null,
      subtotalAmount: totals.subtotalAmount,
      discountAmount: totals.discountAmount,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      createdById,
      items: {
        create: items.map((it) => ({
          tenantId,
          productId: it.productId ?? null,
          description: it.description,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          discountAmount: it.discountAmount,
          taxRate: it.taxRate,
          taxAmount: it.taxAmount,
          lineTotal: it.lineTotal,
          sortOrder: it.sortOrder,
          createdById,
        })),
      },
    },
    include: { items: true },
  });

  await writeAudit(db, {
    tenantId,
    actorUserId: createdById ?? undefined,
    action: "cai.tool.createQuotationDraft",
    entityType: "quotation",
    entityId: quotation.id,
    afterData: quotation,
    metadata: {
      source: actor.source,
      tool: "supplyflow.createQuotationDraft",
      customerDraft: input.customerDraft ?? null,
      warnings,
    },
  });

  return {
    quotationId: quotation.id,
    quotationNumber: null,
    status: "draft",
    currency,
    total: num(quotation.totalAmount),
    items: quotation.items.map((it) => ({
      productId: it.productId ?? null,
      description: it.description,
      quantity: num(it.quantity),
      unitPrice: num(it.unitPrice),
      lineTotal: num(it.lineTotal),
    })),
    warnings,
    requiresHumanApproval: true,
  };
}

// ---------------------------------------------------------------------------
// 5. summarizeInquiry (deterministic parse; read-only)
// ---------------------------------------------------------------------------

/**
 * An explicit quantity only: "3 x", "3 unités", "2 pcs". A bare number glued to a
 * letter (e.g. "12V", "180Ah") is a spec, NOT a quantity — it must never be read as one.
 */
const EXPLICIT_QTY_RE = /\b(\d+)\s*(?:x|unit[ée]s?|pcs?|pi[eè]ces?)\b/i;
/** A number immediately preceding the product word, e.g. "2 filtres". */
const LEADING_QTY_RE = /(\d+)\s*$/;
// Prefer an explicit "client <Nom>" mention; capture 1–2 name words, stop at punctuation.
const CUSTOMER_RE =
  /\bclients?\s+(?:le\s+|la\s+|du\s+|de\s+)?([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'\-]+(?:\s+[A-ZÀ-Ÿ][A-Za-zÀ-ÿ'\-]+)?)/i;
// Common spare-parts keywords → search seeds (deterministic, not exhaustive).
const KEYWORD_SEEDS = [
  "filtre",
  "batterie",
  "huile",
  "pneu",
  "plaquette",
  "disque",
  "flexible",
  "vanne",
  "alternateur",
  "graisse",
];

export async function summarizeInquiry(
  db: Db,
  tenantId: string,
  input: SummarizeInquiryInput,
): Promise<SummarizeInquiryOutput> {
  const text = (input.freeText ?? "").trim();
  const lower = text.toLowerCase();

  const customerMatch = CUSTOMER_RE.exec(text);
  const detectedCustomerName = customerMatch ? customerMatch[1].trim().replace(/\s+/g, " ") : null;

  // Find keyword seeds present in the text, then try to match a real product.
  const detectedProducts = [];
  const seenProductIds = new Set<string>();
  /** Terms where the catalog matched only some tokens (e.g. "hilux" not in catalog). */
  const partialMatches: string[] = [];
  for (const seed of KEYWORD_SEEDS) {
    const idx = lower.indexOf(seed);
    if (idx < 0) continue;

    // Build "<seed> <up to 2 qualifier tokens>", stopping at a stopword or another
    // seed. Prevents "filtre" from swallowing "et batterie 12v".
    const after = lower.slice(idx + seed.length);
    const qualifiers: string[] = [];
    for (const token of after.split(/[^a-z0-9à-ÿ]+/).filter(Boolean)) {
      if (STOPWORDS.has(token) || KEYWORD_SEEDS.includes(token)) break;
      qualifiers.push(token);
      if (qualifiers.length >= 2) break;
    }
    const term = [seed, ...qualifiers].join(" ");

    const found = await searchProducts(db, tenantId, {
      tenantCode: input.tenantCode,
      query: term,
      limit: 1,
    });
    const top = found.matches[0];
    if (top && seenProductIds.has(top.productId)) continue; // don't propose the same product twice
    if (top) {
      seenProductIds.add(top.productId);
      // Not every token matched (e.g. a vehicle model absent from the catalog).
      if (top.confidence < 1) partialMatches.push(`« ${term} » → ${top.name}`);
    }

    // Quantity: explicit unit ("3 x", "2 unités") or a number right before the seed
    // ("2 filtres"). Never a spec like "12V" / "180Ah".
    const explicit = EXPLICIT_QTY_RE.exec(term);
    const leading = LEADING_QTY_RE.exec(lower.slice(0, idx));
    const quantity = explicit ? Number(explicit[1]) : leading ? Number(leading[1]) : null;

    detectedProducts.push({
      term,
      productId: top?.productId ?? null,
      name: top?.name ?? null,
      matched: Boolean(top),
      quantity,
    });
  }

  const missingInformation: string[] = [];
  if (!detectedCustomerName) missingInformation.push("Nom du client non détecté.");
  if (detectedProducts.length === 0) {
    missingInformation.push("Aucun article identifié dans la demande.");
  }
  if (detectedProducts.some((p) => p.quantity === null)) {
    missingInformation.push("Quantités non précisées (1 par défaut) — à confirmer.");
  }
  if (detectedProducts.some((p) => !p.matched)) {
    missingInformation.push("Certains articles ne correspondent à aucun produit du catalogue.");
  }
  if (partialMatches.length) {
    missingInformation.push(
      `Correspondance partielle à vérifier: ${partialMatches.join(" ; ")}.`,
    );
  }

  const recommendedNextAction = detectedProducts.some((p) => p.matched)
    ? "Préparer un brouillon de devis (validation humaine requise)."
    : "Demander des précisions au client avant tout devis.";

  return {
    normalizedRequest: text.replace(/\s+/g, " "),
    detectedProducts,
    detectedCustomerName,
    missingInformation,
    recommendedNextAction,
  };
}
