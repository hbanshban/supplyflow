# MATOS Initial Config Source Map

This file maps the MATOS onboarding/config values to their source files so the tenant setup remains reproducible and auditable.

## Primary Config

- Source of truth: `configs/matos.initial.config.json`
- Active frontend snapshot: `apps/web/src/config/active-company.json`
- Frontend loader: `apps/web/src/config/branding.ts`
- Shared validation schema: `packages/shared/src/company-config.schema.ts`

## Branding Assets

- Tenant asset source: `configs/matos/assets/`
- Web public output: `apps/web/public/branding/matos/`
- Brand working assets: `assets/brand/matos/`

## Website Content

- Public website copy/audit: `docs/WEBSITE_CONTENT_AUDIT.md`
- Public site copy reference: `docs/MATOS_PUBLIC_SITE_COPY_FR.md`
- Frontend structure: `docs/FRONTEND_STRUCTURE.md`

## Backend Bootstrap

- Backend bootstrap command:
  `npm run tenant:bootstrap -- --config configs/matos.initial.config.json`
- Backend script:
  `apps/api/scripts/bootstrap-tenant.ts`
- Frontend init command:
  `npm run init:company -- matos`
- Frontend init script:
  `scripts/init-company.mjs`

## Secret Boundary

No secrets belong in config files. Runtime credentials, SMTP values, API keys, passwords, and production deployment credentials must stay in local environment variables or a secret manager.
