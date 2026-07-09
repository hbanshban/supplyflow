# Frontend Structure — SupplyFlow web app

**App:** `apps/web` — Next.js 15 (App Router) + TypeScript + Tailwind CSS v4.
One app serves both the public site (`/`) and the admin panel (`/admin`).

## Layout of the code

```
apps/web/
  public/branding/logo.jpeg      Tenant logo (copied from templates/<tenant>/)
  src/
    config/branding.ts           Loads templates/<tenant>/branding.json — THE tenant switch
    app/
      layout.tsx                 Root: injects brand colors as CSS vars from branding.json
      globals.css                Tailwind v4 theme mapped to --brand-* vars + print CSS
      (public)/                  Public site (SiteHeader/SiteFooter/WhatsApp float)
        page.tsx                 Home — hero, services, categories, CTA devis
        a-propos/  services/     Static content pages (FR)
        catalogue/               Server page + CatalogBrowser client component
        location/                Rental fleet from mock data
        devis/                   Quote request form (mock submit → WhatsApp handoff)
        contact/                 Contact info + form (mock submit)
      admin/                     Admin panel (AdminShell sidebar layout)
        page.tsx                 Dashboard (stats, documents, inquiries, stock, rentals)
        vente/                   Espace vendeur — agent quick-sale workspace
        produits/ categories/ stock/ clients/ fournisseurs/
        devis/ factures/ bons-livraison/ bons-commande/   → DocumentListPage
        documents/[id]/          Document preview page (print → PDF)
        location-engins/ reservations/ utilisateurs/ parametres/
    components/
      ui/                        Generic building blocks (see below)
      admin/                     AdminShell, nav config, DocumentListPage
      documents/                 DocumentPreview + PrintButton
      site/                      SiteHeader, SiteFooter, WhatsAppFloat
packages/shared/                 @supplyflow/shared — types, permissions, formatters, mock data
templates/matos/                 branding.json, logo, original Excel templates
```

## Generic components (`src/components/ui/`)

| Component | Purpose | API-readiness note |
|---|---|---|
| `DataTable` | Typed columns, built-in search, empty state, row actions | Swap `rows` prop for fetched data; add server pagination later |
| `FormModal` + `Field` | Modal form shell; submits `FormData` | `onSubmit` is the API hook point |
| `StatusBadge` | Status pill; FR labels + colors for all lifecycle states | Status keys match `DocumentStatus` etc. in shared types |
| `RoleGuard` | Permission gate — **placeholder**, checks mock user vs role matrix | Replace `mockCurrentUser` with session user |
| `DocumentPreview` | MATOS-style devis/facture/BL/BC rendering | Same component will feed server-side PDF (print CSS ready) |
| `EmptyState` | Friendly empty list placeholder | — |
| `ConfirmDialog` | Destructive/confirm action dialog | — |
| `PageHeader`, `StatCard` | Page title/actions, dashboard tiles | — |

## Config-driven branding

- `templates/matos/branding.json` holds company name, legal name, logo path, colors, contact/WhatsApp, NIF, bank info, currency (MRU + legacy MRO×10 display), document numbering patterns, locales.
- `src/config/branding.ts` is the **only** file that references the tenant path. Everything else imports `branding` from there. `whatsappLink()` builds `wa.me` deep links.
- Colors flow: JSON → CSS custom properties on `<html>` (root layout) → Tailwind v4 `@theme inline` tokens (`bg-primary`, `text-accent`, …). New tenant = new JSON + logo, zero component changes.
- MATOS appears nowhere in components; only in `templates/matos/` and the single import in `branding.ts`.

## Data layer (current: mocks)

All lists render from `@supplyflow/shared` mock arrays (`mockProducts`, `mockDocuments`, …). Types mirror `docs/codex/DATABASE_SCHEMA.md`; permission codes mirror `docs/codex/API_DESIGN.md`. Integration plan: replace mock imports with fetchers against `/api/v1/*` (responses `{data, meta}`), keeping component props unchanged.

## i18n status

French-first, strings inline. English/Arabic planned: introduce `next-intl` (or equivalent) with locale routing; `branding.locales` already declares enabled/planned locales. RTL for Arabic must be considered in layout (logical CSS properties are mostly used already via Tailwind).

## Commands

```bash
npm run dev          # root: dev server on :3000
npm run build:web    # production build (includes type check)
npm run typecheck    # all workspaces
```
