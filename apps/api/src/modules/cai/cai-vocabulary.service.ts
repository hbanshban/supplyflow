/**
 * Resolves the search vocabulary for a tenant.
 *
 * Priority:
 *   1. company_settings["search_vocabulary"]  — explicit tenant data
 *   2. derived from the tenant's own catalog  — generic zero-config fallback
 *
 * Nothing in here knows about any particular industry or customer. Domain words
 * ("filtre", "hilux", "12v") only ever arrive as tenant DATA.
 */
import type { Prisma, PrismaClient } from "@prisma/client";
// Types only — @supplyflow/shared ships TS sources consumed from both CJS and ESM
// contexts, so runtime values live here rather than being imported across packages.
import type {
  CaiVocabulary,
  VocabularyProductTerm,
  VocabularySpecificationTerm,
} from "@supplyflow/shared";

type Db = PrismaClient | Prisma.TransactionClient;

/** The company_settings key a tenant stores its vocabulary under. */
export const CAI_VOCABULARY_SETTING_KEY = "search_vocabulary";

/** Connector words per locale. Never domain terms. */
export const DEFAULT_STOPWORDS: Record<string, string[]> = {
  fr: [
    "et", "ou", "pour", "le", "la", "les", "un", "une", "de", "du", "des", "au", "aux",
    "avec", "sans", "dans", "sur", "client", "devis", "prepare", "prépare", "svp",
    "merci", "bonjour", "besoin", "commande",
  ],
  en: [
    "and", "or", "for", "the", "a", "an", "of", "with", "without", "in", "on",
    "customer", "quote", "please", "thanks", "hello", "need", "order",
  ],
};

/** Quantity units per locale (used to tell "3 x" apart from the spec "12V"). */
export const DEFAULT_QUANTITY_UNITS: Record<string, string[]> = {
  fr: ["x", "unite", "unites", "unité", "unités", "pc", "pcs", "piece", "pieces", "pièce", "pièces"],
  en: ["x", "unit", "units", "pc", "pcs", "piece", "pieces"],
};

export function stopwordsForLocale(locale = "fr"): string[] {
  const key = locale.slice(0, 2).toLowerCase();
  return DEFAULT_STOPWORDS[key] ?? DEFAULT_STOPWORDS.en;
}

export function quantityUnitsForLocale(locale = "fr"): string[] {
  const key = locale.slice(0, 2).toLowerCase();
  return DEFAULT_QUANTITY_UNITS[key] ?? DEFAULT_QUANTITY_UNITS.en;
}

export interface ResolvedVocabulary {
  stopwords: ReadonlySet<string>;
  /** synonym/term -> canonical term */
  productTermIndex: ReadonlyMap<string, string>;
  compatibilityTerms: readonly string[];
  specificationTerms: readonly VocabularySpecificationTerm[];
  quantityUnits: readonly string[];
  /** Where productTerms came from — surfaced in docs/tests, not to end users. */
  source: "tenant-setting" | "derived-from-catalog";
}

function asObject(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function buildProductIndex(terms: VocabularyProductTerm[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const entry of terms) {
    const canonical = entry.term.trim().toLowerCase();
    if (!canonical) continue;
    index.set(canonical, canonical);
    for (const synonym of entry.synonyms ?? []) {
      const s = synonym.trim().toLowerCase();
      if (s) index.set(s, canonical);
    }
  }
  return index;
}

/**
 * Zero-config fallback: treat the first significant token of each product name and
 * each category name as a product term. Works for any catalog in any industry.
 */
async function deriveProductTermsFromCatalog(
  db: Db,
  tenantId: string,
  stopwords: ReadonlySet<string>,
): Promise<Map<string, string>> {
  const [products, categories] = await Promise.all([
    db.product.findMany({
      where: { tenantId, deletedAt: null, status: "active" },
      select: { name: true },
      take: 500,
    }),
    db.productCategory.findMany({
      where: { tenantId, deletedAt: null },
      select: { name: true },
      take: 200,
    }),
  ]);

  const index = new Map<string, string>();
  const addFirstToken = (name: string) => {
    const token = name
      .toLowerCase()
      .split(/[^a-z0-9à-ÿ]+/)
      .find((t) => t.length >= 3 && !stopwords.has(t) && !/^\d/.test(t));
    if (token) index.set(token, token);
  };

  for (const p of products) addFirstToken(p.name);
  for (const c of categories) addFirstToken(c.name);
  return index;
}

export async function loadVocabulary(
  db: Db,
  tenantId: string,
  locale = "fr",
): Promise<ResolvedVocabulary> {
  const setting = await db.companySetting.findFirst({
    where: { tenantId, key: CAI_VOCABULARY_SETTING_KEY, deletedAt: null },
  });

  const raw = asObject(setting?.value) as unknown as CaiVocabulary;
  const effectiveLocale = raw.locale ?? locale;

  const stopwords = new Set(
    (raw.stopwords?.length ? raw.stopwords : stopwordsForLocale(effectiveLocale)).map((s) =>
      s.toLowerCase(),
    ),
  );

  const quantityUnits = (
    raw.quantityUnits?.length ? raw.quantityUnits : quantityUnitsForLocale(effectiveLocale)
  ).map((u) => u.toLowerCase());

  let productTermIndex: Map<string, string>;
  let source: ResolvedVocabulary["source"];
  if (raw.productTerms?.length) {
    productTermIndex = buildProductIndex(raw.productTerms);
    source = "tenant-setting";
  } else {
    productTermIndex = await deriveProductTermsFromCatalog(db, tenantId, stopwords);
    source = "derived-from-catalog";
  }

  return {
    stopwords,
    productTermIndex,
    compatibilityTerms: (raw.compatibilityTerms ?? []).map((t) => t.toLowerCase()),
    specificationTerms: raw.specificationTerms ?? [],
    quantityUnits,
    source,
  };
}
