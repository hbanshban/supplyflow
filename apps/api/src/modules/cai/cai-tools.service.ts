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
  DetectedCompatibilityTerm,
  DetectedProductTerm,
  DetectedSpecificationTerm,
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
import { loadVocabulary, type ResolvedVocabulary } from "./cai-vocabulary.service.js";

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
function tokenize(query: string, stopwords: ReadonlySet<string> = STOPWORDS): string[] {
  const raw = query.toLowerCase().split(/[^a-z0-9à-ÿ]+/).filter(Boolean);
  const filtered = raw.filter((t) => !stopwords.has(t));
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
  stopwords: ReadonlySet<string> = STOPWORDS,
): Promise<SearchProductsOutput> {
  const query = (input.query ?? "").trim();
  const limit = Math.min(Math.max(input.limit ?? 10, 1), 50);
  const terms = tokenize(query, stopwords);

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

/** A number immediately preceding the product word, e.g. "2 filtres". */
const LEADING_QTY_RE = /(\d+)\s*$/;
// Prefer an explicit "client <Nom>" mention; capture 1–2 name words, stop at punctuation.
const CUSTOMER_RE =
  /\bclients?\s+(?:le\s+|la\s+|du\s+|de\s+)?([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'\-]+(?:\s+[A-ZÀ-Ÿ][A-Za-zÀ-ÿ'\-]+)?)/i;

/** Word tokens with their offsets, so quantities/qualifiers can be read positionally. */
function tokensWithOffsets(lower: string): Array<{ t: string; start: number; end: number }> {
  const re = /[a-z0-9à-ÿ]+/g;
  const out: Array<{ t: string; start: number; end: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(lower))) out.push({ t: m[0], start: m.index, end: m.index + m[0].length });
  return out;
}

/**
 * Deterministic, tenant-neutral inquiry parser.
 *
 * All domain knowledge (which words name products, which describe compatibility,
 * which are specifications) comes from the tenant's vocabulary — never from code.
 * See cai-vocabulary.service.ts and docs/CAI_SEARCH_VOCABULARY.md.
 */
export async function summarizeInquiry(
  db: Db,
  tenantId: string,
  input: SummarizeInquiryInput,
  vocabOverride?: ResolvedVocabulary,
): Promise<SummarizeInquiryOutput> {
  const vocab = vocabOverride ?? (await loadVocabulary(db, tenantId));
  const text = (input.freeText ?? "").trim();
  const lower = text.toLowerCase();
  const tokens = tokensWithOffsets(lower);

  const customerMatch = CUSTOMER_RE.exec(text);
  const detectedCustomerName = customerMatch ? customerMatch[1].trim().replace(/\s+/g, " ") : null;

  // ── Specifications (e.g. "12v"). Recorded, never read as a quantity. ────────
  const detectedSpecifications: DetectedSpecificationTerm[] = [];
  const specTokens = new Set<string>();
  for (const spec of vocab.specificationTerms) {
    let re: RegExp;
    try {
      re = new RegExp(spec.pattern, "gi");
    } catch {
      continue; // ignore an invalid tenant-supplied pattern rather than crash
    }
    for (const m of lower.matchAll(re)) {
      const term = m[0].trim();
      if (!term || specTokens.has(term)) continue;
      specTokens.add(term);
      detectedSpecifications.push({ term, label: spec.label });
    }
  }

  // ── Compatibility terms (e.g. "hilux"). Never treated as product names. ─────
  const detectedCompatibility: DetectedCompatibilityTerm[] = [];
  const compatibilityTokens = new Set<string>();
  for (const compat of vocab.compatibilityTerms) {
    if (!lower.includes(compat)) continue;
    detectedCompatibility.push({ term: compat, resolved: false });
    for (const part of compat.split(/\s+/)) compatibilityTokens.add(part);
  }

  const isQuantityUnit = (token: string) => vocab.quantityUnits.includes(token);

  // ── Product terms, driven by the tenant vocabulary ──────────────────────────
  const detectedProducts: DetectedProductTerm[] = [];
  const seenProductIds = new Set<string>();
  const partialMatches: string[] = [];
  const ambiguousTerms: string[] = [];
  const seenSeeds = new Set<string>();

  for (let i = 0; i < tokens.length; i++) {
    const canonical = vocab.productTermIndex.get(tokens[i].t);
    if (!canonical || seenSeeds.has(canonical)) continue;
    seenSeeds.add(canonical);

    // Qualifiers: up to 2 following tokens. Stop at a stopword, another product
    // term, or a compatibility term (a vehicle model is not a product descriptor).
    const qualifiers: string[] = [];
    for (let j = i + 1; j < tokens.length && qualifiers.length < 2; j++) {
      const t = tokens[j].t;
      if (vocab.stopwords.has(t) || vocab.productTermIndex.has(t) || compatibilityTokens.has(t)) break;
      if (isQuantityUnit(t)) break;
      // A bare number is a quantity, and a single letter is noise — neither describes the product.
      if (/^\d+$/.test(t) || t.length < 2) continue;
      qualifiers.push(t);
    }
    const term = [canonical, ...qualifiers].join(" ");

    const found = await searchProducts(
      db,
      tenantId,
      { tenantCode: input.tenantCode, query: term, limit: 3 },
      vocab.stopwords,
    );
    const top = found.matches[0];
    if (top && seenProductIds.has(top.productId)) continue;
    if (top) {
      seenProductIds.add(top.productId);
      if (top.confidence < 1) partialMatches.push(`« ${term} » → ${top.name}`);
      // Several products tie for the best score: the operator must pick.
      if (found.matches[1] && found.matches[1].confidence === top.confidence) {
        ambiguousTerms.push(
          `« ${term} » : ${found.matches.filter((m) => m.confidence === top.confidence).map((m) => m.reference).join(", ")}`,
        );
      }
    }

    // Quantity: an explicit unit right after the term ("3 x"), or a number right
    // before the term ("2 filtres"). A spec like "12V" is never a quantity.
    let quantity: number | null = null;
    const before = LEADING_QTY_RE.exec(lower.slice(0, tokens[i].start));
    if (before) quantity = Number(before[1]);
    for (let j = i + 1; j < Math.min(i + 4, tokens.length); j++) {
      if (isQuantityUnit(tokens[j].t) && /^\d+$/.test(tokens[j - 1]?.t ?? "")) {
        quantity = Number(tokens[j - 1].t);
        break;
      }
    }

    detectedProducts.push({
      term,
      productId: top?.productId ?? null,
      name: top?.name ?? null,
      matched: Boolean(top),
      quantity,
      confidence: top?.confidence,
    });
  }

  // ── Uncertainty, stated explicitly ─────────────────────────────────────────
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
    missingInformation.push(`Correspondance partielle à vérifier: ${partialMatches.join(" ; ")}.`);
  }
  if (ambiguousTerms.length) {
    missingInformation.push(
      `Plusieurs produits correspondent — préciser la référence: ${ambiguousTerms.join(" ; ")}.`,
    );
  }
  for (const spec of detectedSpecifications) {
    missingInformation.push(`Spécification détectée : ${spec.term} (${spec.label}).`);
  }
  for (const compat of detectedCompatibility) {
    missingInformation.push(`Terme de compatibilité détecté : ${compat.term}.`);
  }
  if (detectedCompatibility.length) {
    missingInformation.push(
      "Référence produit exactement compatible manquante — la compatibilité doit être confirmée par un humain avant envoi.",
    );
  }

  const recommendedNextAction = detectedProducts.some((p) => p.matched)
    ? detectedCompatibility.length
      ? "Préparer un brouillon de devis, puis confirmer la compatibilité avant envoi (validation humaine requise)."
      : "Préparer un brouillon de devis (validation humaine requise)."
    : "Demander des précisions au client avant tout devis.";

  return {
    normalizedRequest: text.replace(/\s+/g, " "),
    detectedProducts,
    detectedCustomerName,
    detectedCompatibility,
    detectedSpecifications,
    missingInformation,
    recommendedNextAction,
    requiresCompatibilityConfirmation: detectedCompatibility.length > 0,
  };
}
