# SupplyFlow Local Development Runbook

This runbook starts the full local MATOS demo without production services, DNS changes, Hostinger credentials, or real secrets.

## 1. Install dependencies

```bash
npm install
```

## 2. Create local environment

```bash
cp .env.example .env
```

Edit `.env` only on your machine. Keep `DATABASE_URL` pointed at the local Docker Postgres unless you intentionally use another local database.

Optional local admin bootstrap variables:

```bash
TENANT_BOOTSTRAP_ADMIN_EMAIL=admin@supplyflow.local
TENANT_BOOTSTRAP_ADMIN_PASSWORD=<local-only-password>
TENANT_BOOTSTRAP_ADMIN_NAME=SupplyFlow Admin
```

Do not commit `.env`.

## 3. Start Postgres

```bash
docker compose -f infra/docker/docker-compose.yml up -d postgres
```

## 4. Prepare Prisma

```bash
npm run prisma:validate
npm run prisma:generate
npm run prisma:migrate
```

`npm run prisma:migrate` runs Prisma migrate against the local database.

## 5. Bootstrap MATOS tenant

```bash
npm run tenant:bootstrap -- --config configs/matos.initial.config.json
```

Dry-run validation:

```bash
npm run tenant:bootstrap -- --config configs/matos.initial.config.json --dry-run
```

The bootstrap creates or updates tenant `matos`, company settings, document sequences, roles, permissions, optional local admin user, public branding/localization settings, and dummy demo records.

## 6. Initialize frontend company config

```bash
npm run init:company matos
```

This copies the active company config/assets used by the Next.js web app fallback.

## 7. Start API

```bash
npm run dev:api
```

Health check:

```bash
curl http://localhost:4000/health
```

Public tenant config:

```bash
curl "http://localhost:4000/api/v1/public/tenant-config?tenant=matos"
```

Temporary development tenant selection for non-public endpoints:

```bash
curl "http://localhost:4000/api/v1/products?tenant=matos"
curl -H "x-tenant-code: matos" http://localhost:4000/api/v1/customers
```

Until auth/RBAC is fully wired, the frontend uses `tenant=matos` plus `x-tenant-code: matos`. The API middleware resolves that tenant code to the internal tenant UUID server-side.

## 8. Start web/admin

```bash
npm run dev:web
```

Open:

- Public site: `http://localhost:3000`
- Admin dashboard: `http://localhost:3000/admin`
- Admin products: `http://localhost:3000/admin/produits`
- Admin customers: `http://localhost:3000/admin/clients`
- Admin quotations: `http://localhost:3000/admin/devis`
- Admin settings: `http://localhost:3000/admin/parametres`

## 9. Checks

```bash
npm run typecheck
npm run build:api
npm run build:web
npm test
npm run prisma:validate
npm run tenant:bootstrap -- --config configs/matos.initial.config.json --dry-run
```

Expected demo flow:

1. API health returns `status: ok`.
2. Public tenant config returns MATOS branding/contact/services without bank, SMTP, role, permission, or admin data.
3. Admin products/customers/devis read API data after bootstrap.
4. If the API is offline, the web app still builds and falls back to local demo config/data.

## Classic MATOS MVP Login

For a local admin user, bootstrap with local-only env vars:

```bash
TENANT_BOOTSTRAP_ADMIN_EMAIL=admin@supplyflow.local \
TENANT_BOOTSTRAP_ADMIN_PASSWORD=<local-only-password> \
TENANT_BOOTSTRAP_ADMIN_NAME="SupplyFlow Admin" \
npm run tenant:bootstrap -- --config configs/matos.initial.config.json
```

On PowerShell:

```powershell
$env:TENANT_BOOTSTRAP_ADMIN_EMAIL="admin@supplyflow.local"
$env:TENANT_BOOTSTRAP_ADMIN_PASSWORD="<local-only-password>"
$env:TENANT_BOOTSTRAP_ADMIN_NAME="SupplyFlow Admin"
npm run tenant:bootstrap -- --config configs/matos.initial.config.json
```

Then open:

- `http://localhost:3000/admin/login`
- `http://localhost:3000/admin/produits`
- `http://localhost:3000/admin/clients`
- `http://localhost:3000/admin/devis`

The MVP stores the local auth token in `localStorage`. Production must use hardened server-side sessions or httpOnly cookies.


---

## Mise à jour — branche feat/matos-demo-polish (juillet 2026)

Parcours classiques finalisés et vérifiés en base réelle. Voir
[demo/MATOS_DEMO_POLISH_CHANGES_FR.md](./demo/MATOS_DEMO_POLISH_CHANGES_FR.md) pour le détail :
validation API 400 (au lieu de 500), ajustement de stock, actions de statut facture,
livraison BL avec sortie de stock (idempotente), indicateurs de tableau de bord réels,
et flux public « Demande de devis » (voir [PUBLIC_INQUIRY_MVP.md](./PUBLIC_INQUIRY_MVP.md)).
CAI reste masqué et désactivé par défaut.
