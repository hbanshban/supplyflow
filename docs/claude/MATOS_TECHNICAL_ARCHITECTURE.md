# SupplyFlow / MATOS — Technical Architecture
**Version:** 0.1 — proposal stage, July 2026. No deployment, DNS change, or credential use until client approval.

## 1. Hosting split (recommendation)

| Concern | Where | Why |
|---|---|---|
| Domain registration (matosets.com) | **Hostinger (keep)** | Already owned; no migration risk |
| DNS | **Hostinger (keep)** | Simple; only add A/CNAME records for new subdomains at go-live |
| Professional email (~10 mailboxes) | **Hostinger Email (keep/extend)** | Included/cheap with hosting; upgrade path: Google Workspace if delivery/collaboration needs grow (per-user cost — estimate, to be confirmed) |
| Public website, admin panel, API, database, files | **Dedicated server ("free server")** | Full control, Docker, cron, PostgreSQL — impossible/painful on shared Hostinger |
| Old WordPress site | Stays on Hostinger untouched until go-live, then archived | Zero-downtime cutover |

**Prerequisite:** audit the free server before committing — CPU/RAM/disk, OS version, root access, public IP, bandwidth, uptime history. Minimum viable: 2 vCPU / 4 GB RAM / 40 GB SSD, Ubuntu 22.04+/Debian 12. If it falls short or proves unreliable, fall back to a paid VPS (monthly cost — estimate to be provided, clearly marked).

## 2. Domains & subdomains

| Host | Serves | TLS |
|---|---|---|
| `matosets.com`, `www.matosets.com` | Public website (Next.js) | Let's Encrypt |
| `admin.matosets.com` | Admin panel SPA | Let's Encrypt |
| `api.matosets.com` | REST API (NestJS) | Let's Encrypt |
| `app.matosets.com` | Customer PWA (Option C, later) | Let's Encrypt |

DNS records (added at go-live only): `A @ → server IP`, `CNAME www/admin/api/app → @`. MX/SPF/DKIM stay pointed at Hostinger mail. Add `staging.*` equivalents on the same server for pre-production.

## 3. Stack

| Layer | Choice | Rationale |
|---|---|---|
| Public site | **Next.js 15 (App Router)** | SSR/SSG for SEO, i18n routing (FR/EN, AR-ready), fast on weak connections |
| Admin panel | **Next.js + shadcn/ui + TanStack Query/Table** | Same language/tooling as site; rich tables/forms quickly |
| API | **NestJS (Node 22, TypeScript)** | Modular (matches module flags), guards for RBAC, mature ecosystem; team stays in one language |
| ORM | **Prisma** | Typed schema, migrations, fast iteration |
| Database | **PostgreSQL 16** | Transactions for stock/document numbering, JSONB for tenant config |
| Cache/queues | **Redis** (optional at MVP) | Session/rate-limit store; BullMQ for email/PDF jobs |
| File storage | Local Docker volume at MVP; **S3-compatible interface (MinIO)** behind an abstraction | Swap to real S3/MinIO without code change |
| PDF generation | **Playwright/Chromium rendering HTML templates** | Pixel-faithful reproduction of DEVIS/FACTURE/BL layouts; templates are HTML+CSS per tenant |
| Excel import/export | **exceljs** | Product import, list exports |
| Email | SMTP (Hostinger mailbox) via **Nodemailer**; abstract provider so a transactional service (e.g., Resend/Brevo — costs are estimates) can replace it if deliverability is poor | SPF/DKIM/DMARC must be verified |
| Auth | JWT access (15 min) + rotating refresh tokens (httpOnly cookies); argon2 password hashing | Standard, stateless API |
| Reverse proxy | **nginx** + certbot (Let's Encrypt) | TLS, gzip, static caching, per-IP rate limits on public forms |
| Containerization | **Docker Compose** (one stack: nginx, web, admin, api, postgres, redis, minio) | Reproducible; same compose file for staging/prod with env overrides |
| CI/CD | GitHub Actions → build images → SSH deploy (manual approval for prod) | Simple, auditable |
| Monitoring | Uptime Kuma (self-hosted) + container log rotation; error tracking via self-hosted Sentry or logs at MVP | Low cost |

## 4. System diagram

```
                    Hostinger
        ┌────────────────────────────┐
        │  Domain + DNS + Email (MX) │
        └──────────────┬─────────────┘
                       │ A/CNAME records
                       ▼
              Dedicated server (Docker)
┌──────────────────────────────────────────────────┐
│  nginx (TLS, rate-limit)                         │
│   ├─ matosets.com  → next-web  (public site)     │
│   ├─ admin.*       → next-admin (admin SPA)      │
│   ├─ api.*         → nestjs-api ─┬─ PostgreSQL   │
│   └─ app.* (later) → pwa         ├─ Redis/BullMQ │
│                                  ├─ MinIO/volume │
│                                  └─ Chromium PDF │
│  cron: nightly pg_dump + files → off-server copy │
└──────────────────────────────────────────────────┘
```

## 5. Data model (core entities)

`tenants` (id, name, config JSONB) — single row for MATOS, but every table below carries `tenant_id`.

- `users`, `roles`, `role_permissions` (permission = `module:action` strings)
- `categories` (tree), `products` (sku, i18n name/description JSONB, prices, min_stock, website flags), `product_images`
- `warehouses`, `stock_movements` (type IN/OUT/ADJUST, qty, reason, ref to source document) — stock level = SUM(movements), cached column updated transactionally
- `customers`, `suppliers`, `contacts`
- `documents` (polymorphic core: type devis|facture|bl|bc, number, status, dates, customer/supplier, totals) + `document_lines` (description, reference, qty, unit_price) + `document_files` (rendered PDFs, immutable)
- `document_sequences` (tenant, type, year, next_number) — row-locked to guarantee gap-free facture numbers
- `payments` (facture_id, date, amount, method)
- `equipment`, `bookings` (period, status, customer, rates) with exclusion constraint preventing overlapping confirmed bookings per equipment
- `inquiries` (source website/whatsapp/phone, payload, status, assignee)
- `audit_log` (user, action, entity, before/after JSONB, ip, timestamp)
- `email_outbox` (queued, sent, failed — retried by worker)

## 6. API design
REST, versioned under `/v1`. Resource-per-module (`/products`, `/documents/devis`, `/bookings`, `/inquiries`…). Public unauthenticated endpoints limited to: published catalog (read), inquiry submission (rate-limited + captcha). Everything else behind JWT + RBAC guards (`@Permissions('devis:create')`). OpenAPI spec auto-generated — this is the contract the future PWA reuses unchanged.

## 7. Security checklist
- HTTPS everywhere, HSTS; admin/api CORS locked to known origins.
- RBAC enforced server-side; object-level checks for "own records" rules.
- Rate limiting + honeypot/captcha on public forms; input validation (class-validator) on every endpoint.
- Secrets in `.env` on server only (never in git); least-privilege DB user; SSH key-only access, fail2ban, ufw (80/443/22 only).
- Uploads: type/size validated, served from a no-execute path.
- Audit log for sensitive mutations (see functional spec §3.15).

## 8. Backups & recovery
- Nightly `pg_dump` + uploaded-files archive; retention 14 daily + 8 weekly.
- **Off-server copy required** (free server ≠ trustworthy): push encrypted archives to Hostinger storage via SFTP or any S3-compatible bucket (cost — estimate).
- Documented restore runbook; restore test once before go-live and quarterly under maintenance contract.
- RPO 24 h / RTO ≤ 1 business day at MVP (acceptable for this business size; improve later if needed).

## 9. Environments
- **staging** (same server, separate compose project + DB, `staging.` subdomains, basic-auth protected) — client validates here.
- **production** — deploys only from tagged releases with manual approval.
- Seed scripts create the MATOS tenant config + 5 roles + demo data for staging.

## 10. Genericity implementation notes
- Tenant config (branding, modules, numbering, currencies, taxes, languages) lives in `tenants.config` JSONB + uploaded assets — a new client = new tenant row + theme assets + document templates, **no code fork**.
- Document PDF templates: HTML/CSS files per tenant, versioned in the repo under `templates/<tenant>/`, selected at render time.
- Module flags gate NestJS module registration and admin navigation.
- Deployment: MVP = one compose stack per client (single-tenant). The `tenant_id` columns make a future shared multi-tenant SaaS a data-migration exercise, not a rewrite.
