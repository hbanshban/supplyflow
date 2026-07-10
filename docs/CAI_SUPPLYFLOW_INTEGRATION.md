# CAI ⇄ SupplyFlow Integration

**Status:** controlled MVP (deterministic, draft-only). No external LLM is wired.
**First tenant:** MATOS. **Scope:** intentionally small and verifiable.
**Validated against a real local PostgreSQL on 2026-07-10** — see
[CAI_SUPPLYFLOW_LOCAL_DB_VALIDATION.md](./CAI_SUPPLYFLOW_LOCAL_DB_VALIDATION.md).
That run confirmed the safety invariants in the database (no invoice, no stock movement,
draft with no document number) and surfaced three parser defects that the mocks had hidden;
all three are fixed and covered by regression tests.

> Lesson from the earlier Fennec Shipping attempt: the failure mode is an
> over-scoped, autonomous AI acting on real records. This design inverts that —
> SupplyFlow owns every safety rule; CAI only calls a tiny, audited tool surface
> and can produce **drafts only**.

## 1. Architecture

```
┌─────────────────────────┐        HTTPS (tool calls)        ┌──────────────────────────────┐
│  CAI (Chinguitti-ai)    │  ───────────────────────────▶   │  SupplyFlow API (/api/v1/cai) │
│  intelligence / agents  │                                  │  - tenant scoping             │
│  - parses request       │   searchProducts / checkStock    │  - feature flag gate          │
│  - orchestrates tools    │  findCustomer / summarizeInquiry │  - deterministic tool logic   │
│  - NO business writes    │  createQuotationDraft (draft!)   │  - draft-only writes          │
│                          │  ◀───────────────────────────    │  - audit log on every action  │
└─────────────────────────┘        JSON { data | error }      └──────────────┬───────────────┘
                                                                              │ Prisma
                                                                       ┌──────▼───────┐
                                                                       │ PostgreSQL   │
                                                                       └──────────────┘
```

- **SupplyFlow** is the system of record (products, stock, customers, quotations, invoices…).
- **CAI** is the intelligence layer. It never touches the database directly; it calls SupplyFlow tools over HTTP.
- The tool surface is the *only* thing CAI may do. It is defined once in
  `packages/shared/src/cai-tools.ts` and implemented in `apps/api/src/modules/cai/`.

## 2. Tenant model

- Every tool call carries `tenantCode` (MATOS = `matos`).
- The API resolves the tenant and scopes **every** query by `tenantId`. There is
  no cross-tenant read or write path. A tool call for tenant A can never see tenant B's data.
- Tenant configuration (currency, feature flags) lives in `tenant_settings`
  (`business_rules`, `localization`), seeded from `configs/<tenant>.initial.config.json`.

## 3. User / role context

- Tool calls carry `requestedByUserId` (the human on whose behalf CAI acts) or run
  as a **system actor** when no user is attached. Both are recorded in the audit log.
- MVP note: the CAI tool endpoints are gated by the tenant feature flag, not by RBAC,
  because CAI is a service actor. **Production hardening (required before real use):**
  service-to-service auth (API key or mTLS) on `/api/v1/cai/*`, plus mapping
  `requestedByUserId` to a real authenticated admin session so RBAC still applies to
  the human who approves the draft.

> ✅ **Gap closed (Phase A.1).** `/api/v1/cai/*` now sits behind a service gate:
> `CAI_TOOLS_ENABLED` (master switch, default **off**), a required
> `Authorization: Bearer` service token (timing-safe compare, never logged), and a
> local-demo bypass that is **ignored when `NODE_ENV=production`**. The admin UI never
> holds the token — the browser calls a same-origin Next.js proxy which attaches it
> server-side. See [CAI_TOOLS_AUTH.md](./CAI_TOOLS_AUTH.md).
>
> Still open: no rate limiting; and a valid token proves *"a trusted service"*, not
> *"a person"*. Mapping `requestedByUserId` to an authenticated admin session is Phase B.

## 4. Tool interface

Five tools + one orchestrated convenience endpoint. Full contract in
[CAI_TOOL_CONTRACT.md](./CAI_TOOL_CONTRACT.md). Summary:

| Tool | Write? | Purpose |
|---|---|---|
| `supplyflow.searchProducts` | read | deterministic catalog match |
| `supplyflow.checkStock` | read | availability + insufficient-stock warning |
| `supplyflow.findCustomer` | read | customer candidates |
| `supplyflow.summarizeInquiry` | read | parse free text → products/customer/missing info |
| `supplyflow.createQuotationDraft` | **draft write** | creates a `draft` quotation only |

## 5. Safety boundaries

### CAI may
- Create **draft** quotations.
- Suggest products.
- Check stock (read-only).
- Find / suggest customers.
- Summarize customer requests.
- Suggest reorder actions (advisory text only).

### CAI must never
- Issue invoices.
- Validate payments.
- Move stock / post stock movements.
- Mark a delivery as done.
- Delete records.
- Send documents to customers.
- Assign a legal document number.
- Access another tenant's data.
- Write to the database outside the single draft-quotation tool.

These are enforced **server-side**, not by prompt instructions:
- The only Prisma write in `apps/api/src/modules/cai/` is `quotation.create` with a
  hard-coded `status: "draft"` and `quotationNumber: null`.
- There is no code path from a CAI endpoint to `invoice.*`, `stockMovement.create`,
  `payment`, delete, or `send`. Tests assert these are never called.

## 6. Human approval rules

- A CAI-created quotation is always `draft` with **no** document number.
- To become a real document it must go through the normal human flow
  (`POST /quotations/:id/send`, which requires the `quotations.send` permission and
  assigns the legal number). CAI cannot call that path.
- The admin UI ("Assistant IA commercial") shows a persistent banner:
  *« L'assistant prépare uniquement un brouillon. Un humain doit valider avant envoi. »*

## 7. Audit logging

- Every draft creation writes an `audit_logs` row via `writeAudit`, with
  `action = "cai.tool.createQuotationDraft"`, `entityType = "quotation"`,
  `entityId`, `afterData`, and `metadata = { source, tool, customerDraft, warnings }`.
- `source` is one of `cai | admin | system` so CAI-originated actions are always
  distinguishable from human ones.
- If the audit table is unavailable the write fails loudly (it is inside the same
  request); it is not silently skipped.

## 8. Draft-only rules

- `status` is forced to `draft`; the value is never taken from input.
- `quotationNumber` is forced to `null`.
- Prices/descriptions are resolved from the tenant's own catalog; missing products,
  unlinked customers, and insufficient stock become **warnings**, not failures — the
  human reviewer decides.

## 9. Feature flag

- Flag: `ai_sales_assistant` (also accepted as `aiSalesAssistant`) under
  `tenant_settings.business_rules.featureFlags`.
- Disabled (default) ⇒ every CAI endpoint returns `403 feature_disabled`.
- For the local demo, enable it only in the tenant config / settings — never a global default.

## 10. Rollout plan

1. **Phase A (this MVP):** deterministic tools, draft-only, feature-flag off by default,
   admin page for manual paste-and-preview. Verifiable, no LLM.
2. **Phase B:** add service-to-service auth on `/api/v1/cai/*`; CAI adapter calls the
   tools from the orchestrator (`docs/integrations/SUPPLYFLOW_TOOL_ADAPTER.md` in the CAI repo).
3. **Phase C:** replace the deterministic parser with an LLM *planner* that still only
   emits tool calls — the tool surface and server-side guarantees are unchanged.
4. **Phase D:** widen tools cautiously (stock assistant = read + reorder *suggestions*;
   document assistant = draft-only), each behind its own flag, each audited, each with tests.

At no point does CAI gain direct DB access or the ability to issue financial/legal
documents without a human.
