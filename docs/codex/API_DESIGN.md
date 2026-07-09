# API Design - Generic SaaS Platform

## API Style

Use a versioned JSON REST API for MVP:

`/api/v1`

The design should stay compatible with future GraphQL or public API layers, but the first implementation should prioritize clear resource endpoints, transactional workflows, and predictable authorization.

## Core Conventions

### Authentication

Recommended:

- Login returns access token and refresh token.
- Access token includes user ID and active tenant context or allowed tenant IDs.
- Tenant can be selected explicitly after login.

Headers:

- `Authorization: Bearer <token>`
- `X-Tenant-Id: <tenant_id>` for authenticated tenant-scoped calls.
- `Idempotency-Key: <key>` for critical mutations.

### Authorization

Each endpoint declares required permission codes. Examples:

- `customers.read`
- `customers.write`
- `products.read`
- `products.write`
- `stock.adjust`
- `quotes.write`
- `quotes.send`
- `invoices.issue`
- `rentals.manage`
- `settings.manage`

Authorization rules:

- The user must be an active member of the tenant.
- The user must have the endpoint permission through a tenant role.
- Services must validate tenant ownership of every referenced record.

### Pagination

Use cursor or page pagination consistently. MVP can use page pagination:

Request:

`GET /api/v1/customers?page=1&page_size=50`

Response:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "page_size": 50,
    "total": 0
  }
}
```

### Filtering And Sorting

Use query parameters:

- `status=active`
- `search=brake`
- `customer_id=<uuid>`
- `from=2026-01-01`
- `to=2026-12-31`
- `sort=-created_at`

### Error Shape

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid.",
    "details": [
      {
        "field": "customer_id",
        "message": "Customer is required."
      }
    ],
    "request_id": "req_123"
  }
}
```

Common error codes:

- `UNAUTHENTICATED`
- `FORBIDDEN`
- `NOT_FOUND`
- `VALIDATION_ERROR`
- `CONFLICT`
- `INVALID_STATUS_TRANSITION`
- `INSUFFICIENT_STOCK`
- `RENTAL_ASSET_UNAVAILABLE`
- `DOCUMENT_NUMBERING_ERROR`

## Authentication And Tenant Session

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/auth/login` | Login |
| `POST` | `/auth/refresh` | Refresh token |
| `POST` | `/auth/logout` | Logout |
| `GET` | `/me` | Current user profile |
| `GET` | `/me/tenants` | Tenants available to current user |
| `POST` | `/me/active-tenant` | Select active tenant |

## Tenants And Settings

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/tenants/current` | Current tenant details | `tenant.read` |
| `PATCH` | `/tenants/current` | Update tenant profile | `tenant.write` |
| `GET` | `/company-profile` | Read company profile | `settings.read` |
| `PATCH` | `/company-profile` | Update legal/company profile | `settings.manage` |
| `GET` | `/settings` | List tenant settings | `settings.read` |
| `PATCH` | `/settings/{key}` | Update setting | `settings.manage` |
| `GET` | `/feature-flags` | List enabled modules | `settings.read` |

MATOS is created by seed/onboarding, not a separate hardcoded endpoint.

## Users, Roles, And Permissions

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/users` | List tenant users | `users.read` |
| `POST` | `/users/invitations` | Invite user | `users.write` |
| `GET` | `/users/{id}` | Read tenant user | `users.read` |
| `PATCH` | `/users/{id}` | Update tenant user | `users.write` |
| `DELETE` | `/users/{id}` | Disable/remove tenant user | `users.write` |
| `GET` | `/roles` | List roles | `roles.read` |
| `POST` | `/roles` | Create role | `roles.write` |
| `GET` | `/roles/{id}` | Read role | `roles.read` |
| `PATCH` | `/roles/{id}` | Update role | `roles.write` |
| `DELETE` | `/roles/{id}` | Delete role | `roles.write` |
| `GET` | `/permissions` | List permission catalog | `roles.read` |
| `PUT` | `/roles/{id}/permissions` | Replace role permissions | `roles.write` |
| `PUT` | `/users/{id}/roles` | Replace user roles | `users.write` |

## Customers

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/customers` | List/search customers | `customers.read` |
| `POST` | `/customers` | Create customer | `customers.write` |
| `GET` | `/customers/{id}` | Read customer | `customers.read` |
| `PATCH` | `/customers/{id}` | Update customer | `customers.write` |
| `DELETE` | `/customers/{id}` | Soft delete customer | `customers.write` |
| `GET` | `/customers/{id}/timeline` | Documents, requests, rentals | `customers.read` |
| `GET` | `/customers/{id}/contacts` | List contacts | `customers.read` |
| `POST` | `/customers/{id}/contacts` | Add contact | `customers.write` |

## Suppliers

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/suppliers` | List/search suppliers | `suppliers.read` |
| `POST` | `/suppliers` | Create supplier | `suppliers.write` |
| `GET` | `/suppliers/{id}` | Read supplier | `suppliers.read` |
| `PATCH` | `/suppliers/{id}` | Update supplier | `suppliers.write` |
| `DELETE` | `/suppliers/{id}` | Soft delete supplier | `suppliers.write` |
| `GET` | `/suppliers/{id}/purchase-orders` | Supplier PO history | `suppliers.read` |

## Product Catalog

### Categories

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/product-categories` | List category tree | `products.read` |
| `POST` | `/product-categories` | Create category | `products.write` |
| `PATCH` | `/product-categories/{id}` | Update category | `products.write` |
| `DELETE` | `/product-categories/{id}` | Soft delete category | `products.write` |

### Products

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/products` | List/search products | `products.read` |
| `POST` | `/products` | Create product | `products.write` |
| `GET` | `/products/{id}` | Read product | `products.read` |
| `PATCH` | `/products/{id}` | Update product | `products.write` |
| `DELETE` | `/products/{id}` | Soft delete product | `products.write` |
| `GET` | `/products/{id}/stock` | Product stock by location | `stock.read` |
| `GET` | `/products/{id}/movements` | Product stock ledger | `stock.read` |
| `POST` | `/products/{id}/attachments` | Upload/link product file | `attachments.write` |

## Stock

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/stock-locations` | List locations | `stock.read` |
| `POST` | `/stock-locations` | Create location | `stock.manage` |
| `PATCH` | `/stock-locations/{id}` | Update location | `stock.manage` |
| `DELETE` | `/stock-locations/{id}` | Soft delete location | `stock.manage` |
| `GET` | `/stock/balances` | Stock balances | `stock.read` |
| `GET` | `/stock/movements` | Stock ledger | `stock.read` |
| `POST` | `/stock/movements/manual-adjustment` | Post manual adjustment | `stock.adjust` |
| `POST` | `/stock/transfers` | Transfer stock between locations | `stock.adjust` |
| `POST` | `/stock/reservations` | Reserve stock | `stock.reserve` |
| `POST` | `/stock/reservations/{id}/release` | Release reservation | `stock.reserve` |
| `POST` | `/stock/rebuild-balances` | Rebuild cached balances | `stock.manage` |

Stock mutation endpoints must be transactional and idempotent where practical.

## Customer Requests

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/customer-requests` | List requests | `requests.read` |
| `POST` | `/customer-requests` | Create internal request | `requests.write` |
| `POST` | `/public/{tenant_slug}/customer-requests` | Public website request | Public with anti-spam controls |
| `GET` | `/customer-requests/{id}` | Read request | `requests.read` |
| `PATCH` | `/customer-requests/{id}` | Update request | `requests.write` |
| `POST` | `/customer-requests/{id}/assign` | Assign request | `requests.write` |
| `POST` | `/customer-requests/{id}/qualify` | Mark qualified | `requests.write` |
| `POST` | `/customer-requests/{id}/convert-to-quote` | Create quote from request | `quotes.write` |
| `POST` | `/customer-requests/{id}/close` | Mark won/lost/cancelled | `requests.write` |

Public request creation resolves tenant by slug/domain and must not expose tenant internals.

## Quotes / Devis

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/quotes` | List quotes | `quotes.read` |
| `POST` | `/quotes` | Create quote | `quotes.write` |
| `GET` | `/quotes/{id}` | Read quote | `quotes.read` |
| `PATCH` | `/quotes/{id}` | Update draft quote | `quotes.write` |
| `DELETE` | `/quotes/{id}` | Delete draft quote | `quotes.write` |
| `POST` | `/quotes/{id}/send` | Assign number, render/send PDF | `quotes.send` |
| `POST` | `/quotes/{id}/accept` | Mark accepted | `quotes.write` |
| `POST` | `/quotes/{id}/reject` | Mark rejected | `quotes.write` |
| `POST` | `/quotes/{id}/convert-to-invoice` | Create invoice from quote | `invoices.write` |
| `POST` | `/quotes/{id}/reserve-stock` | Reserve quoted stock | `stock.reserve` |
| `POST` | `/quotes/{id}/pdf` | Generate/regenerate PDF | `documents.render` |
| `GET` | `/quotes/{id}/documents` | Generated PDFs | `quotes.read` |

Quote status transitions:

- `draft -> sent`
- `sent -> accepted`
- `sent -> rejected`
- `accepted -> converted_to_invoice`

## Invoices / Factures

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/invoices` | List invoices | `invoices.read` |
| `POST` | `/invoices` | Create invoice | `invoices.write` |
| `GET` | `/invoices/{id}` | Read invoice | `invoices.read` |
| `PATCH` | `/invoices/{id}` | Update draft invoice | `invoices.write` |
| `DELETE` | `/invoices/{id}` | Delete draft invoice | `invoices.write` |
| `POST` | `/invoices/{id}/issue` | Assign number and issue invoice | `invoices.issue` |
| `POST` | `/invoices/{id}/cancel` | Cancel issued invoice | `invoices.cancel` |
| `POST` | `/invoices/{id}/payments` | Record payment | `payments.write` |
| `GET` | `/invoices/{id}/payments` | List payments | `payments.read` |
| `POST` | `/invoices/{id}/pdf` | Generate/regenerate PDF | `documents.render` |
| `POST` | `/invoices/{id}/send` | Send invoice email | `invoices.send` |
| `POST` | `/invoices/{id}/create-delivery-note` | Create delivery note | `delivery_notes.write` |

Invoice payment status:

- `issued` can become `unpaid` after issue if no payment is recorded.
- `unpaid -> partial` when confirmed payment is less than balance.
- `partial -> paid` when paid amount reaches total.
- `issued`, `unpaid`, `partial` can become `cancelled` with permission and audit reason.

## Delivery Notes / Bons De Livraison

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/delivery-notes` | List delivery notes | `delivery_notes.read` |
| `POST` | `/delivery-notes` | Create delivery note | `delivery_notes.write` |
| `GET` | `/delivery-notes/{id}` | Read delivery note | `delivery_notes.read` |
| `PATCH` | `/delivery-notes/{id}` | Update draft delivery note | `delivery_notes.write` |
| `DELETE` | `/delivery-notes/{id}` | Delete draft delivery note | `delivery_notes.write` |
| `POST` | `/delivery-notes/{id}/deliver` | Mark delivered and post stock out | `delivery_notes.deliver` |
| `POST` | `/delivery-notes/{id}/pdf` | Generate/regenerate PDF | `documents.render` |
| `POST` | `/delivery-notes/{id}/send` | Send delivery note | `delivery_notes.send` |

Delivery transition:

- `draft -> delivered`

If tenant setting says stock leaves on delivery, `deliver` posts `sale_out` stock movements.

## Purchase Orders / Bons De Commande

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/purchase-orders` | List POs | `purchase_orders.read` |
| `POST` | `/purchase-orders` | Create PO | `purchase_orders.write` |
| `GET` | `/purchase-orders/{id}` | Read PO | `purchase_orders.read` |
| `PATCH` | `/purchase-orders/{id}` | Update draft PO | `purchase_orders.write` |
| `DELETE` | `/purchase-orders/{id}` | Delete draft PO | `purchase_orders.write` |
| `POST` | `/purchase-orders/{id}/send` | Send PO to supplier | `purchase_orders.send` |
| `POST` | `/purchase-orders/{id}/receive` | Receive stock against PO | `purchase_orders.receive` |
| `POST` | `/purchase-orders/{id}/cancel` | Cancel PO | `purchase_orders.cancel` |
| `POST` | `/purchase-orders/{id}/pdf` | Generate/regenerate PDF | `documents.render` |

Receiving stock should:

1. Validate line quantities.
2. Increment `quantity_received`.
3. Post `purchase_in` stock movements.
4. Set PO status to `partial` or `received`.

## Rental Assets And Bookings

### Assets

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/rental-assets` | List assets | `rentals.read` |
| `POST` | `/rental-assets` | Create asset | `rentals.manage` |
| `GET` | `/rental-assets/{id}` | Read asset | `rentals.read` |
| `PATCH` | `/rental-assets/{id}` | Update asset | `rentals.manage` |
| `DELETE` | `/rental-assets/{id}` | Retire/soft delete asset | `rentals.manage` |
| `POST` | `/rental-assets/{id}/maintenance` | Add maintenance block | `rentals.manage` |
| `GET` | `/rental-assets/{id}/calendar` | Asset booking calendar | `rentals.read` |

### Availability

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/rentals/availability` | Search available assets by date/product/category | `rentals.read` |

Example:

`GET /api/v1/rentals/availability?product_id=<uuid>&start_at=2026-08-01T08:00:00Z&end_at=2026-08-05T18:00:00Z`

### Bookings

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/rental-bookings` | List bookings | `rentals.read` |
| `POST` | `/rental-bookings` | Create draft booking | `rentals.manage` |
| `GET` | `/rental-bookings/{id}` | Read booking | `rentals.read` |
| `PATCH` | `/rental-bookings/{id}` | Update draft booking | `rentals.manage` |
| `POST` | `/rental-bookings/{id}/reserve` | Reserve asset dates | `rentals.manage` |
| `POST` | `/rental-bookings/{id}/checkout` | Mark active/rented | `rentals.manage` |
| `POST` | `/rental-bookings/{id}/return` | Return assets | `rentals.manage` |
| `POST` | `/rental-bookings/{id}/cancel` | Cancel booking | `rentals.manage` |
| `POST` | `/rental-bookings/{id}/convert-to-invoice` | Create invoice | `invoices.write` |

Booking transitions:

- `draft -> reserved`
- `reserved -> active`
- `active -> returned`
- `draft/reserved -> cancelled`

## Attachments

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `POST` | `/attachments/upload-url` | Create upload URL or upload token | `attachments.write` |
| `POST` | `/attachments` | Register uploaded file metadata | `attachments.write` |
| `GET` | `/attachments/{id}` | Read metadata | `attachments.read` |
| `GET` | `/attachments/{id}/download-url` | Get authorized download URL | `attachments.read` |
| `DELETE` | `/attachments/{id}` | Soft delete attachment | `attachments.write` |

Owner linking:

`POST /attachments` should accept `owner_type` and `owner_id`, then validate tenant ownership.

## Document Templates And Generated PDFs

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/document-templates` | List templates | `settings.read` |
| `POST` | `/document-templates` | Create/upload template | `settings.manage` |
| `GET` | `/document-templates/{id}` | Read template | `settings.read` |
| `PATCH` | `/document-templates/{id}` | Update mapping/default status | `settings.manage` |
| `DELETE` | `/document-templates/{id}` | Archive template | `settings.manage` |
| `POST` | `/document-templates/{id}/test-render` | Test render with sample data | `settings.manage` |
| `GET` | `/document-sequences` | List numbering settings | `settings.read` |
| `PATCH` | `/document-sequences/{id}` | Update numbering config | `settings.manage` |

Generated documents are usually accessed through their owner:

- `/quotes/{id}/documents`
- `/invoices/{id}/documents`
- `/delivery-notes/{id}/documents`
- `/purchase-orders/{id}/documents`

## Notifications

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/notification-logs` | List notification logs | `notifications.read` |
| `GET` | `/notification-logs/{id}` | Read notification log | `notifications.read` |
| `POST` | `/notification-logs/{id}/retry` | Retry failed notification | `notifications.manage` |

## Audit Logs

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/audit-logs` | List audit logs | `audit.read` |
| `GET` | `/audit-logs/{id}` | Read audit event | `audit.read` |

Filters:

- `entity_type`
- `entity_id`
- `actor_user_id`
- `action`
- `from`
- `to`

## Reporting Endpoints

MVP reporting endpoints should read from database views or optimized queries:

| Method | Endpoint | Purpose | Permission |
| --- | --- | --- | --- |
| `GET` | `/reports/sales-summary` | Sales by period | `reports.read` |
| `GET` | `/reports/invoice-aging` | Unpaid/partial invoice aging | `reports.read` |
| `GET` | `/reports/stock-low` | Low-stock products | `reports.read` |
| `GET` | `/reports/stock-valuation` | Stock value | `reports.read` |
| `GET` | `/reports/rental-utilization` | Rental asset usage | `reports.read` |

## Public MATOS Website Integration

Do not hardcode MATOS in API behavior. Use tenant/domain resolution.

Recommended public flow:

1. `matosets.com` form submits to public request endpoint with tenant slug or domain.
2. API resolves tenant from domain/slug.
3. API creates `customer_requests` with `source = website`.
4. Internal users receive notification.
5. Sales user qualifies request.
6. Sales user converts request to quote.

Endpoint:

`POST /api/v1/public/{tenant_slug}/customer-requests`

Alternative:

`POST /api/v1/public/customer-requests` with `Origin` or `X-Tenant-Domain`, if frontend and API are same-domain aware.

## Idempotent Actions

Require or accept `Idempotency-Key` for:

- Quote send.
- Quote conversion to invoice.
- Invoice issue.
- Invoice payment creation.
- Delivery note delivery.
- Purchase order receipt.
- Stock movement posting.
- Rental reservation.
- Rental checkout and return.
- PDF generation.
- Email send/retry.

The API should store idempotency keys scoped by tenant, user, endpoint, and request body hash.

## Webhooks And Events - Later

Not required for MVP, but the architecture should support an internal event/outbox table for:

- `quote.sent`
- `quote.accepted`
- `invoice.issued`
- `invoice.paid`
- `delivery_note.delivered`
- `purchase_order.received`
- `stock.low`
- `rental.booking_reserved`
- `rental.asset_returned`

These events can later drive webhooks, analytics, and integrations.
