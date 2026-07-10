# CAI Tool Contract

Canonical types: `packages/shared/src/cai-tools.ts` (imported by both SupplyFlow API
and, later, the CAI adapter). Implementation: `apps/api/src/modules/cai/`.

**Access control (Phase A.1)** — every `/api/v1/cai/*` call passes a service gate *before*
any tool runs: `CAI_TOOLS_ENABLED` must be true, and unless a non-production local-demo
bypass is enabled, a valid `Authorization: Bearer <CAI_TOOLS_SERVICE_TOKEN>` is required.
Details: [CAI_TOOLS_AUTH.md](./CAI_TOOLS_AUTH.md).

**Common rules for every tool**
- `tenantCode` is **required** and scopes all data access.
- Each call carries an actor: `requestedByUserId` (human) or none (system actor), plus
  `source` (`cai | admin | system`). Both are audited.
- Base path: `POST /api/v1/cai/...`. Gates: service token **and** feature flag `ai_sales_assistant`.
- Envelope: success `{ "data": ... }`; error `{ "error": { "code", "message" } }`.
- Error codes: `feature_disabled` (403), `unauthorized` (401), `TENANT_REQUIRED` (400),
  `TENANT_NOT_FOUND` (404), `VALIDATION_ERROR` (400), `NOT_FOUND` (404).

---

## 1. `supplyflow.searchProducts` — `POST /api/v1/cai/tools/search-products`

**Input**
```json
{ "tenantCode": "matos", "query": "filtre huile", "category": "filtration", "limit": 10 }
```
**Output** `{ "data": { "matches": ProductMatch[] } }`
```
ProductMatch = {
  productId, name, reference (SKU), category|null,
  stockAvailable, unitPrice|null, priceVisibility: "public"|"internal"|"hidden",
  confidence (0..1), reason
}
```
Deterministic: tokenizes `query` on non-alphanumerics, **drops French/English stopwords**
(`et, ou, pour, le, la, de, du, avec, client, devis, …`; if that empties the query the raw
tokens are kept), scores substring hits over name/sku/brand/description, ranks by confidence
then name. `confidence = matchedTokens / totalTokens`, so `< 1` means a partial match.
`stockAvailable` = signed sum of posted stock movements.

> Stopword filtering matters: without it, `le` matches inside `vehicule leger` and silently
> reorders results. See the local-DB validation doc.

## 2. `supplyflow.checkStock` — `POST /api/v1/cai/tools/check-stock`

**Input** `{ "tenantCode": "matos", "productId": "<uuid>", "quantity": 10 }`
**Output**
```json
{ "data": {
  "productId", "available": false, "requestedQuantity": 10, "availableQuantity": 3,
  "locations": [{ "locationId", "code", "name", "availableQuantity" }],
  "warning": "Stock insuffisant: 3 disponible(s) pour 10 demandé(s)."
} }
```
Read-only. Never posts a movement or a reservation.

## 3. `supplyflow.findCustomer` — `POST /api/v1/cai/tools/find-customer`

**Input** `{ "tenantCode": "matos", "search": "Ahmed", "limit": 5 }`
**Output** `{ "data": { "candidates": CustomerCandidate[] } }`
```
CustomerCandidate = { customerId, name, customerCode|null, phone|null, email|null, confidence }
```
Read-only. Never creates a customer.

## 4. `supplyflow.createQuotationDraft` — `POST /api/v1/cai/tools/create-quotation-draft`

**The only write tool. Draft-only.**

**Input**
```json
{
  "tenantCode": "matos",
  "customerId": "<uuid>",              // OR customerDraft (never both required)
  "customerDraft": { "name": "Ahmed", "phone": "…" },
  "items": [
    { "productId": "<uuid>", "description": "Filtre à huile", "quantity": 2, "unitPrice": 850 }
  ],
  "notes": "…",
  "requestedByUserId": "<uuid|omit>",
  "source": "cai"
}
```
**Output**
```json
{ "data": {
  "quotationId", "quotationNumber": null, "status": "draft", "currency": "MRU",
  "total": 1700,
  "items": [{ "productId", "description", "quantity", "unitPrice", "lineTotal" }],
  "warnings": ["Client « Ahmed » non enregistré — à créer et valider par un humain."],
  "requiresHumanApproval": true
} }
```
Guarantees: `status` always `"draft"`, `quotationNumber` always `null`, totals computed
server-side, an audit row is written. Missing product / unlinked customer / insufficient
stock ⇒ **warnings**, not errors. Provide either `customerId` or `customerDraft`; a
`customerDraft` never creates a real customer.

## 5. `supplyflow.summarizeInquiry` — `POST /api/v1/cai/tools/summarize-inquiry`

**Input** `{ "tenantCode": "matos", "freeText": "…", "channel": "whatsapp" }`
**Output**
```json
{ "data": {
  "normalizedRequest": "…",
  "detectedProducts": [{ "term", "productId|null", "name|null", "matched", "quantity|null", "confidence?" }],
  "detectedCustomerName": "Ahmed"|null,
  "detectedCompatibility": [{ "term": "hilux", "resolved": false }],
  "detectedSpecifications": [{ "term": "12v", "label": "tension" }],
  "missingInformation": ["Quantités non précisées (1 par défaut) — à confirmer."],
  "recommendedNextAction": "Préparer un brouillon de devis (validation humaine requise).",
  "requiresCompatibilityConfirmation": true
} }
```
Read-only deterministic parse. **All domain words come from the tenant's
`search_vocabulary` setting** — the parser hard-codes no industry, product, or vehicle.
See [CAI_SEARCH_VOCABULARY.md](./CAI_SEARCH_VOCABULARY.md).

Semantics (validated against the real catalog):

- **`term`** = a product term from the vocabulary plus at most 2 qualifier tokens, stopping at a
  stopword, another product term, or a **compatibility term**. So `"filtre Hilux et batterie 12V"`
  yields `"filtre"` and `"batterie 12v"` — never one term bleeding into the next, and a vehicle
  model never leaks into the product query.
- **`detectedCompatibility`** — words describing what a product *fits* (`hilux`). `resolved` is
  always `false` today: the catalog holds no compatibility data, so the assistant reports the term
  and demands human confirmation rather than implying a match.
- **`detectedSpecifications`** — measurable specs (`12v` → `tension`). Never a quantity.
- **`quantity`** is set only from an explicit quantity (`3 x`, `2 unités`, `2 pcs`) or a number
  immediately preceding the product word (`2 filtres`). A digit glued to a letter (`12V`, `180Ah`)
  is a **spec, never a quantity**, and yields `null`.
- **`confidence` < 1** ⇒ a `Correspondance partielle à vérifier` line in `missingInformation`.
- Two products tying for the best score ⇒ a `Plusieurs produits correspondent — préciser la
  référence: … FIL-G-1044, FIL-H-2205` line. The operator chooses.
- Duplicate products are proposed once. Omitted quantities default to `1` in the draft and are flagged.
- `requiresCompatibilityConfirmation` is `true` whenever any compatibility term was detected.

---

## Orchestrated: `POST /api/v1/cai/sales-assistant/draft-quotation`

Convenience endpoint used by the admin page and the demo. Body `{ tenantCode, text }`.
Pipeline: `summarizeInquiry` → `searchProducts` (per detected term) → resolve customer
(`findCustomer`, else `customerDraft`) → `createQuotationDraft` (draft only).

**Response**
```json
{ "data": {
  "summary": SummarizeInquiryOutput,
  "draft": CreateQuotationDraftOutput | null,
  "requiresHumanApproval": true,
  "notice": "L'assistant prépare uniquement un brouillon. Un humain doit valider avant envoi."
} }
```

## DB dependency

Tools require PostgreSQL (via Prisma) with the tenant bootstrapped
(`npm run tenant:bootstrap -- --config configs/matos.initial.config.json`) and seeded
products/customers/stock. Unit tests mock the repository, so they run without a database;
end-to-end verification needs the DB running.
