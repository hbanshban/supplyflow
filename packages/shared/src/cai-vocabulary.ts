/**
 * Tenant search vocabulary — the CONTRACT (types only, no runtime values).
 *
 * This is pure DATA shape that teaches the generic CAI parser about a tenant's
 * domain. The parser knows nothing about spare parts, vehicles, MATOS, filters
 * or batteries; it only knows these four *shapes*:
 *
 *   productTerms        — words that name a product family ("filtre", "battery")
 *   compatibilityTerms  — what a product FITS, not what it is ("hilux", "cat 320")
 *   specificationTerms  — measurable specs ("12v", "180ah", "1/2 pouce")
 *   stopwords           — connectors that must never influence matching
 *
 * A tenant supplies this via the `search_vocabulary` company setting (see
 * configs/<tenant>/search-vocabulary.json). When absent, the API falls back to
 * locale stopwords + product terms DERIVED FROM THE TENANT'S OWN CATALOG, so it
 * still works for any business with zero configuration.
 *
 * Runtime defaults and the loader live in the API
 * (apps/api/src/modules/cai/cai-vocabulary.service.ts) — this package stays
 * type-only so it can be consumed from both CJS and ESM contexts.
 */

export interface VocabularyProductTerm {
  /** Canonical term, lowercase. */
  term: string;
  /** Alternative spellings/languages that map to the same term. */
  synonyms?: string[];
}

export interface VocabularySpecificationTerm {
  /**
   * JS regex source (matched case-insensitively) describing a specification token,
   * e.g. "\\d+\\s?v" for voltages. Kept as a string so it is pure config data.
   */
  pattern: string;
  /** Human label shown to the operator, e.g. "tension". */
  label: string;
}

export interface CaiVocabulary {
  /** BCP-47-ish locale prefix used to pick default stopwords, e.g. "fr". */
  locale?: string;
  stopwords?: string[];
  productTerms?: VocabularyProductTerm[];
  /** Terms describing compatibility (vehicle/machine models, OEM refs). */
  compatibilityTerms?: string[];
  specificationTerms?: VocabularySpecificationTerm[];
  /** Units that mark an explicit quantity, e.g. "x", "unités", "pcs". */
  quantityUnits?: string[];
}
