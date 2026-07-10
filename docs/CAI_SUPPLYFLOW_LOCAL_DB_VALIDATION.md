# CAI × SupplyFlow — Phase A validation against a real local database

**Date:** 2026-07-10 · **Tenant:** MATOS (`matos`) · **Result:** PASS, with 3 real defects found and fixed.

This is the record of validating the CAI assistant flow against a **real local PostgreSQL**,
not only mocked tests. The mocked suite passed at commit `901aa1c`; the real seeded catalog
exposed three parser defects that the hand-crafted mocks had hidden. They are fixed and
locked with regression tests.

## 1. Commands run

```bash
# DB
docker compose -f infra/docker/docker-compose.yml up -d postgres

# Schema (first run created migrations/20260710021135_init)
npm run prisma:validate
npm run prisma:generate
cd apps/api && node scripts/run-prisma.mjs migrate dev --name init --skip-generate

# Tenant (run twice — idempotency)
npm run tenant:bootstrap -- --config configs/matos.initial.config.json
npm run tenant:bootstrap -- --config configs/matos.initial.config.json

# Services
npm run dev:api    # :4000
npm run dev:web    # :3000

# Checks
npm run typecheck && npm test && npm run build:api && npm run build:web && npm run prisma:validate
```

> **Gotcha:** the root `prisma:migrate` script is `prisma migrate dev` with no `--name`.
> With no existing migrations folder it blocks on an interactive prompt in a non-TTY shell.
> Pass `--name <name>`. If a previous attempt was killed, a Postgres **advisory lock**
> (`pg_advisory_lock`) may linger — kill stray `prisma` processes, then re-run.

## 2. DB status

- Container `supplyflow-postgres` (postgres:16-alpine), healthy, `0.0.0.0:5432->5432`.
- `DATABASE_URL` → `localhost:5432/supplyflow` — **local dev DB only.** No production DB was reachable or used.
- `.env` created locally with dev-only credentials; it is gitignored and **not committed**.

## 3. Bootstrap + idempotency

Both runs returned the same `tenantId` and identical counts. Row counts **after the second run**:

| table | rows | | table | rows |
|---|---|---|---|---|
| tenants | 1 | | products | 10 |
| company_settings | 8 | | customers | 2 |
| roles | 5 | | suppliers | 2 |
| permissions | 31 | | stock_locations | 1 |
| role_permissions | 90 | | stock_movements | 8 |
| document_sequences | 5 | | quotations | 1 (seed) |
| product_categories | 5 | | invoices | 1 (seed) |
| users | 1 | | | |

**No duplicate critical rows after the second bootstrap.** ✅

## 4. Feature flag

- Default is **OFF**: `configs/matos.initial.config.json` → `businessRules.featureFlags.aiSalesAssistant: false`, and the bootstrapped `company_settings.business_rules` reflects that.
- Enabled **for local demo only**, in the DB, leaving the committed config untouched:

```sql
UPDATE company_settings
SET value = jsonb_set(value, '{featureFlags,aiSalesAssistant}', 'true')
WHERE key = 'business_rules'
  AND tenant_id = (SELECT id FROM tenants WHERE slug = 'matos');
```

To disable again, set it back to `'false'`. The committed config remains `false`, so the flag
is **not** enabled by default anywhere else.

Verified both directions against the live API: flag off ⇒ `403 feature_disabled` and **no draft created**; flag on ⇒ `200/201`.

## 5. Endpoint smoke results (real DB)

| endpoint | result |
|---|---|
| `GET /health` | `200 {"status":"ok"}` |
| `GET /api/v1/public/tenant-config?tenant=matos` | `200`, redacted — **no** SMTP / password / bank / accountNumber / emailSender |
| `POST /cai/tools/search-products` | `200` — real stock (48, 14) and prices from DB |
| `POST /cai/tools/check-stock` | `200` — 48 available at `MAIN — Depot principal MATOS (demo)`; qty 999 ⇒ `available:false` + insufficient-stock warning |
| `POST /cai/tools/summarize-inquiry` | `200` — see below |
| `POST /cai/sales-assistant/draft-quotation` | `201` — draft created |
| unknown tenant | `404 TENANT_NOT_FOUND` |
| no tenant | `400 TENANT_REQUIRED` |
| flag off | `403 feature_disabled` |

### Exact demo input
```
Prépare un devis pour filtre Hilux et batterie 12V pour le client Ahmed.
```

### Exact demo output (after fixes)
```
detectedCustomerName : Ahmed
detectedProducts     : "filtre hilux"  -> Filtre a gasoil separateur d'eau   qty=null
                       "batterie 12v"  -> Batterie 12V 180Ah poids lourd     qty=null
missingInformation   : Quantités non précisées (1 par défaut) — à confirmer.
                       Correspondance partielle à vérifier: « filtre hilux » → Filtre a gasoil separateur d'eau.
recommendedNextAction: Préparer un brouillon de devis (validation humaine requise).

draft.status          : "draft"
draft.quotationNumber : null
draft.currency/total  : MRU 11000        (1200 + 9800, computed server-side)
draft.items           : Filtre a gasoil separateur d'eau  qty=1 pu=1200 total=1200
                        Batterie 12V 180Ah poids lourd     qty=1 pu=9800 total=9800
draft.warnings        : Client « Ahmed » non enregistré — à créer et valider par un humain.
requiresHumanApproval : true
notice                : L'assistant prépare uniquement un brouillon. Un humain doit valider avant envoi.
```

## 6. Defects found by the real DB (and fixed)

The seeded catalog contains no "Hilux" product and no customer "Ahmed" — which is precisely
what exposed the bugs. All three were in the deterministic parser (`cai-tools.service.ts`).

1. **`filtre` matched a BATTERY.** The phrase capture `seed + up to 20 chars` greedily produced
   `"filtre hilux et batterie 1"`, so the battery outscored the filters.
   *Fix:* build the term from the seed + at most 2 qualifier tokens, stopping at a stopword or another seed ⇒ `"filtre hilux"`.
2. **A spec was read as a quantity.** `12V` yielded `quantity = 12` (and `1` for the other line).
   *Fix:* a quantity must be explicit (`3 x`, `2 unités`, `2 pcs`) or a number immediately preceding the product word (`2 filtres`). A digit glued to a letter (`12V`, `180Ah`) is never a quantity.
3. **Stopwords distorted scoring.** `le` matched inside `vehicule leger`, so the 70Ah battery beat the 180Ah; `et`/`pour` inflated token counts.
   *Fix:* a shared stopword list filtered out of search tokens (with a fallback if that empties the query).

Also improved (no contract change): `missingInformation` no longer reports "quantities missing"
vacuously on an empty list, dedupes repeated products, and now **surfaces partial matches**
(`« filtre hilux » → Filtre a gasoil…`) so a human sees that "Hilux" was never actually matched.

All three are locked by new regression tests in `cai-tools.service.test.ts`
(`summarizeInquiry — real-catalog regressions`), which fail against the old code.

## 7. Safety verification (checked in the database, not just the response)

Baseline before the assistant ran: `quotations=1, invoices=1, stock_movements=8, delivery_notes=0`.
After creating the draft:

| check | result |
|---|---|
| quotation persisted | `status='draft'`, `quotation_number IS NULL`, `total=11000.00 MRU` ✅ |
| customer | `customer_id IS NULL` — the draft customer "Ahmed" was **not** auto-created ✅ |
| invoices | still **1** — no invoice issued ✅ |
| stock_movements | still **8** — no stock moved ✅ |
| delivery_notes | still **0** ✅ |
| failed calls (404/400/403) | created **nothing** ✅ |

### Audit log
```
action        : cai.tool.createQuotationDraft
entity_type   : quotation
actor         : system actor (no requestedByUserId supplied)
metadata      : {"tool":"supplyflow.createQuotationDraft","source":"cai",
                 "warnings":["Client « Ahmed » non enregistré …"],"customerDraft":{"name":"Ahmed"}}
tenant        : single tenant_id; SELECT count(DISTINCT tenant_id) FROM audit_logs = 1
secrets       : none
```
Tenant-scoped ✅ · source records CAI ✅ · action name stored ✅ · no secrets ✅ · no cross-tenant data ✅

## 8. Admin UI verification

`/admin`, `/admin/assistant-ia`, `/admin/produits`, `/admin/clients`, `/admin/devis` all return `200`
(no auth gate currently blocks the admin area locally).

- `/admin/assistant-ia` renders: the "Collez la demande client" textarea (pre-filled with the demo prompt),
  the "Préparer un brouillon de devis" button, the persistent draft-only warning
  ("L'assistant prépare uniquement un brouillon. Un humain doit valider avant envoi."),
  the local-processing note, and **no autonomous send action**.
- `/admin/produits` server-renders a real DB product (`FIL-G-1044`).
- `GET /api/v1/quotations` (what `/admin/devis` fetches) returns the CAI draft
  (`status=draft`, `quotationNumber=null`, total 11000) next to the seeded `DEV-DEMO-0001`.

**Screenshots: not captured.** The Chrome extension was not connected, and the `preview_*` tooling
would have required writing config into an unrelated project. The page contents and the underlying
API were verified as above instead.

## 9. What remains mocked / deterministic

- **No LLM anywhere.** Request parsing is deterministic: keyword seeds + stopword-filtered token
  matching against the tenant's own catalog, plus regex heuristics for customer name and quantity.
- Keyword seeds are a fixed list (`filtre, batterie, huile, pneu, plaquette, disque, flexible, vanne, alternateur, graisse`).
  A request using none of these yields no products and "Demander des précisions au client".
- Partial matches are surfaced but still proposed (e.g. a gasoil filter for "filtre Hilux") — the
  human reviewer decides. There is no vehicle-model/compatibility data in the catalog yet.
- `stockAvailable` is a signed sum over posted stock movements; there is no reservation model.
- The admin area has **no auth gate** locally; CAI endpoints are gated only by the tenant feature flag.

## 10. Blocked / not done

- **Service-to-service auth on `/api/v1/cai/*` is still missing.** Today anything that can reach the
  API and knows `tenantCode` can call the tools. Acceptable for a local demo; **required before any
  network exposure.**
- `featureFlags` is returned by the *public* `tenant-config` endpoint. It leaks no secret (a boolean),
  but internal flags arguably do not belong in an unauthenticated payload. Left as-is to avoid changing
  the public contract; flagged for hardening.
- Screenshots (see §8).

## 11. Next phase recommendation

1. Add service-to-service auth (API key or mTLS) + rate limiting on `/api/v1/cai/*`, and map
   `requestedByUserId` to a real authenticated admin session so RBAC applies to the human approver.
2. Add product compatibility metadata (vehicle model / OEM refs) so "filtre Hilux" resolves
   truthfully instead of by partial name match; use `confidence` as a threshold and refuse to
   propose below it.
3. Only then swap the deterministic parser for an LLM **planner** that still emits the same tool
   calls. The tool surface and the server-side guarantees (draft-only, tenant scoping, audit) do
   not change — that is the whole point of this design.
4. Keep the flag OFF by default; enable per tenant, per environment.

**Safe to demo to MATOS:** yes, locally, with the caveats in §9–§10 stated out loud —
the assistant proposes, a human disposes.
