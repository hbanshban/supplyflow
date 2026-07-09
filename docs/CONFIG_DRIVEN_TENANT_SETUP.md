# Config-Driven Tenant Setup

SupplyFlow is one codebase, many companies. Everything company-specific — identity,
branding, colors, contact, bank, document numbering, modules, roles, SEO — lives in a
single JSON config per tenant. **No company may be hard-coded in app code.**

## How to add a new company

```bash
# 1. Create the config (copy the MATOS example)
cp configs/matos.initial.config.json configs/acme.initial.config.json
#    → edit every field: tenantCode "acme", names, colors, contact, bank, sequences…

# 2. Drop the brand assets
mkdir -p configs/acme/assets
#    → put logo (PNG with transparency preferred) + favicon.png there,
#      and reference them in the config:  "branding": { "logoPath": "acme/assets/logo.png", … }

# 3. Initialize
node scripts/init-company.mjs acme

# 4. Run
npm run dev          # or npm run build:web
```

The init script:
1. reads `configs/<code>.initial.config.json` and sanity-checks required fields;
2. copies `configs/<code>/assets/*` → `apps/web/public/branding/<code>/`;
3. writes `apps/web/src/config/active-company.json` — the snapshot the frontend builds against.

Switching the active company is just re-running step 3 with another code.

## Config schema

The authoritative schema is **`packages/shared/src/company-config.schema.ts`** (zod).
The frontend re-validates the active config at build/boot; an invalid config logs the
issues and falls back to `apps/web/src/config/default-company.json` (neutral demo brand).

### Required fields

| Field | Notes |
|---|---|
| `tenantCode` | kebab-case, must match the file name |
| `tenantName` | display name |
| `modules` | enabled modules (products, inventory, quotations, invoices, delivery_notes, purchase_orders, rentals, customers, suppliers, …) |
| `localization` | `defaultLocale`, `enabledLocales`, `timezone`, `currency` (ISO code, e.g. MRU) |
| `contact` | phones (array), whatsapp, email, addressLine1, city, country, website |
| `legal` | legalName, tradeName, nif / taxIdentifier |
| `documentSequences` | one per document type: prefix + pattern (`DEV-{YYYY}-{SEQ4}`), reset policy |
| `roles` | seeded roles with permission code lists (Super Admin, Manager, Comptable, Responsable Magasin, Agent Commercial for MATOS) |

### Optional fields

| Field | Notes |
|---|---|
| `branding` | logoPath, faviconPath (relative to `configs/`), primary/secondary/accent/text colors |
| `bank` | bankName, accountHolder, accountNumber, iban, swift — printed on invoices |
| `seo` | title, description, keywords, canonicalUrl |
| `permissions` | custom permission catalog (defaults exist) |
| `settings` | free-form: `tagline`, `devisValidityDays`, `currencyLegacyDisplay` (`{code:"MRO", factor:10}` for MATOS), `plannedLocales`, `social`, `emailSender` (**placeholders only — real SMTP credentials live in env vars, never in configs**) |

## How the frontend uses it

`apps/web/src/config/branding.ts`:
1. imports the generated `active-company.json`;
2. validates with `companyConfigSchema` (fallback: `default-company.json`);
3. maps it to the `CompanyBranding` shape all components consume (`branding`, `seo`, `faviconUrl`, `whatsappLink()`);
4. the root layout injects colors as CSS variables → Tailwind theme tokens (`bg-primary`, `text-accent`, …), sets `<html lang>`, page metadata and favicon.

Components never read tenant files directly, never mention a tenant by name.
Logo URLs resolve to `/branding/<tenantCode>/<file>` (copied by the init script).

## How the backend should use it (bootstrap contract)

The same config file drives DB seeding (Codex's `apps/api`):
- `tenantCode/tenantName/primaryDomain/localization` → `tenants` row (+ `config` JSONB);
- `legal` + `contact` + `bank` → `company_profiles`;
- `documentSequences` → `document_sequences` (prefix/pattern/reset policy);
- `permissions` + `roles` → permission catalog + tenant roles;
- `modules` → module flags gating routes;
- `settings` → `tenant_settings` key/value rows.

Recommended: an idempotent `npm run seed:from-config -- --config configs/<code>.initial.config.json`
that upserts by `tenantCode` so re-running is safe. (The zod schema is shared, so API and
frontend agree on validity by construction.)

## Rules

- **No secrets in configs/** — SMTP passwords, API keys etc. are env vars referenced by name (`smtpPasswordEnvVar`).
- Asset paths must be relative, inside `configs/<code>/assets/` (schema rejects `..` and absolute paths).
- `configs/<code>.initial.config.json` is the *initial* import: after go-live, the DB is the
  source of truth for company settings; the file remains the bootstrap/onboarding artifact.
- MATOS is the reference example — `configs/matos.initial.config.json` + `configs/matos/assets/`.
