# CAI Tool Contract

Canonical types: `packages/shared/src/cai-tools.ts` (imported by both SupplyFlow API
and, later, the CAI adapter). Implementation: `apps/api/src/modules/cai/`.

**Common rules for every tool**
- `tenantCode` is **required** and scopes all data access.
- Each call carries an actor: `requestedByUserId` (human) or none (system actor), plus
  `source` (`cai | admin | system`). Both are audited.
- Base path: `POST /api/v1/cai/...`. Gate: feature flag `ai_sales_assistant`.
- Envelope: success `{ "data": ... }`; error `{ "error": { "code", "message" } }`.
- Error codes: `feature_disabled` (403), `TENANT_REQUIRED` (400), `TENANT_NOT_FOUND` (404),
  `VALIDATION_ERROR` (400), `NOT_FOUND` (404).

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
Deterministic: tokenizes `query`, scores substring hits over name/sku/brand/description,
ranks by confidence. `stockAvailable` = signed sum of posted stock movements.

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
  "detectedProducts": [{ "term", "productId|null", "name|null", "matched", "quantity|null" }],
  "detectedCustomerName": "Ahmed"|null,
  "missingInformation": ["Quantités non précisées."],
  "recommendedNextAction": "Préparer un brouillon de devis (validation humaine requise)."
} }
```
Read-only deterministic parse (keyword seeds + catalog lookup + customer/quantity heuristics).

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
