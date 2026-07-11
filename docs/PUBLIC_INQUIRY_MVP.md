# Public inquiry ("Demande de devis") — MVP

The public site's "Demande de devis" form submits a customer inquiry to SupplyFlow,
and admins see them under **Ventes → Demandes**.

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/public/inquiries?tenant=matos` | none | Submit an inquiry from the website |
| `GET`  | `/api/v1/inquiries?tenant=matos` | `customers.read` | Admin list of inquiries |

**Submit body:** `{ name*, phone*, email?, products?, message?, channel? }`
Validation: `name` and `phone` required → otherwise `400 VALIDATION_ERROR`.
Unknown tenant → `404 TENANT_NOT_FOUND`.

## Storage — deliberate placeholder

Inquiries are stored in the existing **`audit_logs`** table
(`action = "inquiry.received"`, `entity_type = "inquiry"`, payload in `metadata`),
**not** in a dedicated table.

**Why:** several local worktrees (classic MVP, CAI hardening, integration, this
polish branch) share one Postgres. Adding a new table via a Prisma migration would
put the shared DB ahead of the sibling branches' migration history, and a
`prisma migrate dev` in any sibling would then flag drift and offer to reset (data
loss). Using `audit_logs` keeps the demo flow fully working (form → stored →
visible in admin) with **zero schema change**.

## Future: dedicated `inquiries` table

When the branches converge, replace the placeholder with a real model:

```prisma
model Inquiry {
  id         String   @id @default(uuid()) @db.Uuid
  tenantId   String   @map("tenant_id") @db.Uuid
  name       String
  phone      String
  email      String?
  products   String?
  message    String?
  channel    String   @default("web")
  status     String   @default("new")   // new | in_progress | converted | closed
  createdAt  DateTime @default(now()) @map("created_at")
  @@index([tenantId, status])
}
```

Then: point `POST /public/inquiries` at `inquiry.create`, the admin list at
`inquiry.findMany`, and add status transitions + "convert to devis". The frontend
(`submitPublicInquiry`, `listInquiries`, the Demandes page) needs no change beyond
the richer fields.

## Frontend

- Form: `apps/web/src/app/(public)/devis/QuoteRequestForm.tsx` → `submitPublicInquiry()`.
  On success shows a confirmation; if the API is unreachable it still offers the
  WhatsApp handoff so the visitor is never blocked.
- Admin: `apps/web/src/app/admin/demandes/page.tsx` → `listInquiries()`.
- WhatsApp remains a link only — no WhatsApp API automation.
