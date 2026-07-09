# SupplyFlow

Generic commerce, stock & rental management platform. **MATOS** (matosets.com) is the first tenant — all MATOS-specific branding lives in `templates/matos/`, never in code.

## Structure

```
supplyflow/
  apps/api/          Express + TypeScript API with Prisma/PostgreSQL
  apps/web/          Next.js app: public site (/) + admin panel (/admin)
  packages/shared/   Types, mock data, formatters shared across apps
  templates/matos/   Tenant assets: branding.json, logo, Excel document templates
  docs/              Specs (claude/), backend design (codex/), frontend docs
  infra/docker/      Local development Docker Compose
```

## Getting started

```bash
npm install          # from this folder (supplyflow/)
npm run dev          # http://localhost:3000  (site) — /admin (panel)
npm run dev:api      # http://localhost:4000  (API)
npm run build        # production build + type check
npm run typecheck    # tsc --noEmit only
```

## API / database

```bash
npm run prisma:validate
npm run prisma:generate
npm run seed:dry-run
npm run tenant:bootstrap -- --config configs/matos.initial.config.json --dry-run
```

Local PostgreSQL + API:

```bash
cp .env.example .env
docker compose -f infra/docker/docker-compose.yml up --build
```

After PostgreSQL is running:

```bash
npm run prisma:migrate
npm run seed:dev
npm run tenant:bootstrap -- --config configs/matos.initial.config.json
```

Health check:

```bash
curl http://localhost:4000/health
```

## Tenant configuration

`templates/matos/branding.json` drives company name, logo, colors, contact,
bank details and document settings. To onboard another client: copy the folder,
change the JSON + logo, point `apps/web/src/config/branding.ts` at it.

The frontend still uses mock data. The backend foundation now exists in `apps/api`; frontend integration should replace mock calls module by module. API contract: `docs/codex/API_DESIGN.md`.

## Company bootstrap

Tenant onboarding is config-driven:

```bash
npm run tenant:bootstrap -- --config configs/matos.initial.config.json
```

The config file validates tenant identity, modules, localization, branding asset paths, document numbering, roles, permissions, contact/legal/bank fields and SEO metadata. Optional admin creation uses local environment variables only:

```bash
TENANT_BOOTSTRAP_ADMIN_EMAIL=
TENANT_BOOTSTRAP_ADMIN_PASSWORD=
TENANT_BOOTSTRAP_ADMIN_NAME=
```
