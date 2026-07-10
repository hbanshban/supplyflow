# Auth/RBAC MVP

SupplyFlow now has a local demo authentication flow for the classic MATOS MVP.

## What Works

- `POST /api/v1/auth/login?tenant=matos`
- `GET /api/v1/auth/me`
- HMAC-signed local token with expiry
- Password verification with bcrypt
- Server-side RBAC middleware using tenant roles and permissions
- Bootstrap creates/updates the admin user only when these local env vars are set:
  - `TENANT_BOOTSTRAP_ADMIN_EMAIL`
  - `TENANT_BOOTSTRAP_ADMIN_PASSWORD`
  - `TENANT_BOOTSTRAP_ADMIN_NAME`
- Frontend `/admin/login`
- Frontend admin guard redirects unauthenticated users to `/admin/login`
- Logout clears the local session

## Local MVP Storage

The web app stores the token in `localStorage` for the local MVP only.

Production hardening still required:

- httpOnly secure cookies
- CSRF protections
- short-lived access tokens plus refresh flow
- token rotation and revocation
- stricter password policy
- rate limiting and audit of failed login attempts

## Permissions

The API enforces permissions such as:

- `products.read`
- `products.write`
- `customers.read`
- `customers.write`
- `suppliers.read`
- `suppliers.write`
- `stock.read`
- `stock.adjust`
- `quotations.read`
- `quotations.write`
- `quotations.send`
- `invoices.read`
- `invoices.write`
- `delivery_notes.read`
- `delivery_notes.write`

MATOS role assignments come from `configs/matos.initial.config.json`.
