# CAI search vocabulary (tenant data, not code)

The CAI parser is **generic and tenant-neutral**. It contains no product names, no
vehicle models, no industry assumptions. Everything domain-specific arrives as
**data** from the tenant.

- Contract (types): `packages/shared/src/cai-vocabulary.ts`
- Loader + runtime defaults: `apps/api/src/modules/cai/cai-vocabulary.service.ts`
- Example data: `configs/matos/search-vocabulary.json`

## The four shapes the parser understands

| Shape | Meaning | Example (MATOS data) |
|---|---|---|
| `productTerms` | words that name a product family | `filtre` (+ synonyms `filtres`, `filter`) |
| `compatibilityTerms` | what a product **fits**, not what it is | `hilux`, `land cruiser`, `cat 320` |
| `specificationTerms` | measurable specs (regex + label) | `\d+\s?v` → `tension` |
| `stopwords` | connectors that must never influence matching | `et`, `pour`, `le` |
| `quantityUnits` | units marking an explicit quantity | `x`, `unités`, `pcs` |

Nothing above is hard-coded. `filtre`, `hilux` and `12v` exist only in
`configs/matos/search-vocabulary.json`.

## Why the distinction matters

Real-DB validation showed the parser proposing a **battery** for "filtre Hilux",
and reading the voltage **12V** as the quantity 12. The fix was conceptual, not a patch:

- A **compatibility term** is never a product descriptor. `hilux` is excluded from the
  product search query and reported separately, with `resolved: false` — the catalog
  cannot prove compatibility, so a human must.
- A **specification** is never a quantity. `12V` / `180Ah` are recorded as specs; a
  quantity must be explicit (`3 x`, `2 unités`) or precede the product word (`2 filtres`).
- **Stopwords** are removed before scoring, so `le` cannot match inside `vehicule leger`.

The assistant states its uncertainty explicitly:

```
Spécification détectée : 12v (tension).
Terme de compatibilité détecté : hilux.
Référence produit exactement compatible manquante — la compatibilité doit être
confirmée par un humain avant envoi.
Plusieurs produits correspondent — préciser la référence: « filtre » : FIL-G-1044, FIL-H-2205.
```

## Zero-configuration fallback

If a tenant has **no** `search_vocabulary` setting, the parser still works:

- stopwords ← locale defaults (`fr` / `en`)
- `productTerms` ← **derived from the tenant's own catalog** (first significant token
  of each product and category name)
- `compatibilityTerms` / `specificationTerms` ← empty (so no false claims are made)

This keeps SupplyFlow usable for any business on day one, in any industry.

## File format

```json
{
  "locale": "fr",
  "stopwords": ["et", "pour", "le"],
  "quantityUnits": ["x", "unités", "pcs"],
  "productTerms": [{ "term": "filtre", "synonyms": ["filtres", "filter"] }],
  "compatibilityTerms": ["hilux", "land cruiser"],
  "specificationTerms": [{ "pattern": "\\d+\\s?v\\b", "label": "tension" }]
}
```

`pattern` is a JavaScript regex **source string**, matched case-insensitively. An
invalid pattern is ignored rather than crashing the request.

## Loading it

Idempotent; writes only `company_settings["search_vocabulary"]`, nothing else:

```bash
npm run cai:load-vocabulary -- --tenant matos
# or an explicit file
npm run cai:load-vocabulary -- --tenant matos --file configs/matos/search-vocabulary.json
```

## Adding a new tenant

1. Copy `configs/matos/search-vocabulary.json` → `configs/<tenant>/search-vocabulary.json`.
2. Replace the words. Keep the four shapes; do not add code.
3. `npm run cai:load-vocabulary -- --tenant <tenant>`

Or skip it entirely and let the catalog-derived fallback do the work.

## Known limits

- Compatibility is **detected, never proven**. `resolved` is always `false` today
  because the catalog has no compatibility/OEM data. Adding
  `product_compatibility` rows is the next step; only then may `resolved` be `true`.
- Matching is substring/token based, not semantic. Two products tying for the best
  score is reported as an ambiguity for the operator to resolve.
