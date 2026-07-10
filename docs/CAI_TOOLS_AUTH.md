# CAI tool endpoint access control

Applies to every route under `/api/v1/cai/*`. Implemented in
`apps/api/src/modules/cai/cai-auth.middleware.ts`, mounted before the router.

This closes the gap recorded in the Phase A validation: the CAI tool surface was
previously reachable by anything that could reach the API.

## Two independent gates

| Gate | Scope | Where |
|---|---|---|
| **Service gate** (this doc) | the whole `/cai/*` surface, per server | `caiToolsAuth` middleware |
| **Tenant feature flag** `ai_sales_assistant` | per tenant | inside the routes |

Both must pass. Either one can return `403 feature_disabled`.

## Environment variables (fail closed)

| Variable | Default | Meaning |
|---|---|---|
| `CAI_TOOLS_ENABLED` | `false` | Master switch. `false` ⇒ every CAI endpoint returns `403 feature_disabled`. |
| `CAI_TOOLS_REQUIRE_TOKEN` | `true` | Require `Authorization: Bearer <token>`. |
| `CAI_TOOLS_SERVICE_TOKEN` | *(empty)* | The expected token. **Never logged, never sent to a browser.** |
| `CAI_TOOLS_LOCAL_DEMO_BYPASS` | `false` | Skip the token check. **Honoured only when `NODE_ENV !== "production"`.** |

Every default is the safe one. An unconfigured server serves nothing.

## Decision order

1. `CAI_TOOLS_ENABLED=false` → **403 `feature_disabled`**
2. `CAI_TOOLS_LOCAL_DEMO_BYPASS=true` **and** `NODE_ENV !== production` → allow (`caiAuthMode = "local-demo-bypass"`)
3. `CAI_TOOLS_REQUIRE_TOKEN=false` → allow (`caiAuthMode = "token-not-required"`)
4. Token required:
   - not configured → **401 `unauthorized`** (fails closed rather than opening up)
   - missing / malformed / mismatched → **401 `unauthorized`**
   - match → allow (`caiAuthMode = "token"`)

In production the bypass is ignored at step 2, so a leftover
`CAI_TOOLS_LOCAL_DEMO_BYPASS=true` cannot open a production server. This is covered
by a test (`local demo bypass is IGNORED in production`).

## Token handling

- Compared as SHA-256 digests via `crypto.timingSafeEqual` — constant time and
  independent of token length.
- Never written to logs and never echoed in an error body (asserted by a test).
- Generate one with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
  Put it in your local `.env` only. `.env.example` carries an **empty placeholder**.

## Why the admin UI does not hold the token (Option B)

The admin page must never receive a service token — anything in client JavaScript is
public. So the browser calls a **same-origin Next.js route handler**:

```
browser  ──POST /api/admin/assistant/draft-quotation──▶  Next.js (server)
                                                          │ adds Authorization: Bearer …
                                                          ▼
                                        POST /api/v1/cai/sales-assistant/draft-quotation
```

- Route: `apps/web/src/app/api/admin/assistant/draft-quotation/route.ts`
- The token is read from `CAI_TOOLS_SERVICE_TOKEN` — deliberately **not** prefixed
  with `NEXT_PUBLIC_`, so Next.js cannot inline it into the client bundle.
- Verified: the token value appears nowhere in `apps/web/.next` after a production build.
- The proxy forwards `source: "admin"`, so audit rows distinguish an operator-triggered
  draft from a direct CAI service call.

**Gotcha:** Next.js loads env files from `apps/web/`, not the monorepo root. Set
`SUPPLYFLOW_API_BASE_URL` (and `CAI_TOOLS_SERVICE_TOKEN`) in `apps/web/.env.local`,
otherwise the proxy silently falls back to `http://localhost:4000/api/v1`.

## Local demo, two supported shapes

**A. Token (closest to production)**
```
CAI_TOOLS_ENABLED=true
CAI_TOOLS_REQUIRE_TOKEN=true
CAI_TOOLS_SERVICE_TOKEN=<generated>
CAI_TOOLS_LOCAL_DEMO_BYPASS=false
```

**B. Bypass (fastest; never valid in production)**
```
CAI_TOOLS_ENABLED=true
CAI_TOOLS_LOCAL_DEMO_BYPASS=true
```

## What this does *not* do

- No rate limiting yet.
- No per-user identity: a valid token proves "a trusted service", not "a person".
  `requestedByUserId` is still supplied by the caller and is only an audit hint.
  Mapping it to an authenticated admin session remains a Phase B item.
