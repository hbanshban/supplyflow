# Technical Architecture - Generic Business Management Platform

## Purpose

This platform is a reusable, multi-tenant business-management system for companies that sell spare parts or industrial materials, manage inventory, generate commercial documents, and optionally rent engines or equipment.

MATOS / matosets.com is tenant 1. MATOS-specific behavior must exist only as tenant seed data, configuration, templates, branding, numbering settings, and enabled feature flags.

## Core Principles

- Generic first: domain models are reusable across tenants.
- Client-configurable second: tenant behavior is driven by settings, templates, permissions, feature flags, and workflow configuration.
- No hardcoded MATOS logic in application services.
- Every business record is tenant-scoped unless explicitly global.
- Role-based access control is enforced at API and service levels.
- Audit logging is mandatory for sensitive operations.
- Stock is tracked through an append-only movement ledger.
- Documents use tenant-configurable numbering and templates.
- Rental availability is computed from asset status, bookings, and maintenance blocks.

## Suggested High-Level Stack

The final implementation can be adapted to the existing project stack, but the recommended architecture is:

- API backend: modular service API, preferably NestJS or another structured backend framework.
- Database: PostgreSQL.
- Cache and queue: Redis for jobs, locks, and asynchronous document/email processing.
- Object storage: S3-compatible bucket or local-compatible abstraction for attachments, images, and generated PDFs.
- PDF generation: server-side document rendering service using tenant templates.
- Email provider: pluggable SMTP or transactional email provider.
- Frontend: tenant-aware admin/business web app.
- Observability: structured logs, metrics, request tracing, job failure monitoring.

## Deployment Shape

For MVP, use a single shared application and a single shared PostgreSQL database:

- One application runtime serves all tenants.
- A tenant is resolved by authenticated membership, selected company, domain, or subdomain.
- All tenant-owned tables include `tenant_id`.
- PostgreSQL row-level security can be added later, but tenant filtering must already be enforced in the service layer.
- Background workers process PDFs, notifications, stock recalculations, and imports.

Future scale options:

- Read replicas for reporting.
- Dedicated worker pools for PDF generation.
- Per-tenant storage prefixes.
- Enterprise tenants can later move to dedicated schemas or dedicated databases if required.

## Logical Components

### 1. Tenant And Company Management

Responsibilities:

- Tenant creation and activation.
- Company profile, legal details, address, tax identifiers, currency, timezone, language.
- Tenant-level settings and feature flags.
- Tenant branding and document header/footer data.
- Tenant domains such as `matosets.com`.

Tenant 1 seed:

- Tenant name: MATOS.
- Domain: `matosets.com`.
- Business profile: spare parts, industrial materials, engine/equipment rental.
- Enabled modules: sales, inventory, purchasing, rental, document generation.

### 2. Identity, Users, Roles, And Permissions

Responsibilities:

- User authentication.
- Tenant membership.
- Role assignment per tenant.
- Permission checks per module/action.
- Optional employee profile metadata.

Recommended default roles:

- Owner/Admin: full tenant control.
- Manager: operational configuration, sales, stock, purchasing, rental.
- Sales: customers, requests, quotes, invoices, delivery notes.
- Stock Manager: products, locations, stock movements, purchase receiving.
- Rental Manager: assets, bookings, returns, maintenance.
- Accountant: invoices, payments, exports.
- Viewer: read-only access.

Permissions should use stable codes:

- `customers.read`
- `customers.write`
- `products.write`
- `stock.adjust`
- `quotes.approve`
- `invoices.issue`
- `rentals.manage`
- `settings.manage`

### 3. CRM: Customers And Suppliers

Customers and suppliers are tenant-owned business parties.

Customers support:

- Individuals and companies.
- Contact details and addresses.
- Tax identifiers.
- Credit/payment notes.
- Request history.
- Quote, invoice, delivery, and rental history.

Suppliers support:

- Company contact details.
- Purchase order history.
- Supplier references.
- Lead times and purchase notes.

### 4. Product Catalog

The product catalog is shared by sales, purchasing, stock, and rental modules.

Product types:

- `stockable`: spare parts or materials with inventory.
- `service`: non-stock line item such as labor or transport.
- `rental_asset_model`: rentable equipment/engine model.
- `bundle`: optional future packaged product.

Product categories are hierarchical and tenant-defined.

Product records should support:

- SKU/internal code.
- Manufacturer part number.
- Brand.
- Barcode.
- Unit of measure.
- Sale price.
- Purchase cost.
- Tax rate.
- Reorder thresholds.
- Images and attachments.

### 5. Inventory And Stock Ledger

Inventory must be ledger-based. Physical quantity changes are represented as immutable stock movement records.

Movement types:

- `purchase_in`: stock received from supplier.
- `sale_out`: stock delivered/sold to customer.
- `manual_adjustment`: correction after count, damage, loss, or admin action.
- `reservation`: stock reserved for quote/order.
- `reservation_release`: reservation cancelled or expired.
- `transfer_out`: stock moved out of one location.
- `transfer_in`: stock moved into another location.
- `return_in`: customer return.

Stock balances are derived from movements and may be cached in `stock_balances`.

Rules:

- Do not edit posted movements. Void/reverse using compensating movements.
- Every movement references a source document when applicable.
- Negative stock can be controlled by tenant setting.
- Reservations reduce available stock but not on-hand stock.

### 6. Sales Documents

Supported documents:

- Devis / quotations.
- Factures / invoices.
- Bons de livraison / delivery notes.
- Bons de commande / purchase orders.

Each document has:

- Tenant-specific number.
- Status lifecycle.
- Customer or supplier.
- Lines.
- Taxes and totals.
- PDF generation history.
- Attachments.
- Audit events.

Quote lifecycle:

`draft -> sent -> accepted -> rejected -> converted_to_invoice`

Invoice lifecycle:

`draft -> issued -> unpaid -> partial -> paid -> cancelled`

Delivery note lifecycle:

`draft -> delivered`

Purchase order lifecycle:

`draft -> sent -> partial -> received -> cancelled`

Status transitions must be enforced centrally, not scattered across UI code.

### 7. Document Numbering

Numbering is tenant-configurable per document type.

Example pattern:

`{PREFIX}-{YYYY}-{SEQ4}`

Examples:

- Quote: `DEV-2026-0001`
- Invoice: `FAC-2026-0001`
- Delivery note: `BL-2026-0001`
- Purchase order: `BC-2026-0001`

Requirements:

- Atomic sequence generation in database transactions.
- Separate counters by tenant, document type, and reset period.
- Optional yearly reset.
- Generated number stored permanently on the document.
- Draft documents may use temporary internal IDs until issued/sent.

### 8. PDF And Template Service

Documents should render from tenant-specific templates.

MATOS initial templates:

- `DEVIS.xlsx`
- `FACTURE.xlsx`
- `BL.xlsx`

Template strategy:

- Store uploaded template files as tenant document templates.
- Map platform fields to template placeholders.
- Generate PDFs asynchronously through a worker.
- Store generated PDF as attachment with version metadata.
- Keep generated PDFs immutable after issue/delivery unless explicitly regenerated as a new version.

Recommended rendering flow:

1. User sends/prints document.
2. API validates document state and required fields.
3. Document number is assigned if needed.
4. PDF generation job is queued.
5. Worker loads tenant template and document data.
6. Worker renders PDF and stores it.
7. Notification/email job may send the PDF.

### 9. Rental Assets And Availability

Rental is optional per tenant and enabled by feature flag.

Concepts:

- Product model: generic model of engine/equipment.
- Rental asset: physical rentable unit with serial number, asset code, location, and status.
- Booking: reservation/rental period for one or more assets.
- Maintenance block: unavailable period due to service or repair.

Rental asset statuses:

- `available`
- `reserved`
- `rented`
- `returned`
- `maintenance`
- `retired`

Booking statuses:

- `draft`
- `reserved`
- `active`
- `returned`
- `cancelled`

Availability is calculated from:

- Asset active status.
- Existing non-cancelled bookings with overlapping dates.
- Maintenance windows.
- Tenant business rules such as minimum rental duration.

### 10. Customer Request Workflow

Customer requests capture website/contact-form demand before a quote exists.

Workflow:

`new -> qualified -> quoted -> won -> lost -> cancelled`

Responsibilities:

- Capture source, customer details, requested products, images, notes.
- Assign request to employee.
- Convert qualified request to quote.
- Link all later documents to the original request.
- Notify customer and internal users.

For MATOS, matosets.com quote requests should create `customer_requests` with source `website`.

### 11. Attachments And Images

Attachments are generic and can belong to:

- Product.
- Customer.
- Supplier.
- Quote.
- Invoice.
- Delivery note.
- Purchase order.
- Rental asset.
- Rental booking.
- Customer request.

Files are stored outside PostgreSQL. Database records store metadata, storage key, owner type, owner ID, and visibility.

### 12. Notifications And Email Logs

Notifications are tenant-aware and auditable.

Log every outgoing message:

- Recipient.
- Channel.
- Related entity.
- Template key.
- Provider response.
- Status.
- Error details.

This allows support staff to answer questions like "Was the invoice sent?" without relying on provider dashboards.

### 13. Audit Log

Audit logs are required for:

- Login/security events.
- User and role changes.
- Settings changes.
- Document status changes.
- Price and tax changes.
- Stock movements.
- Rental booking changes.
- Template changes.

Audit records should include:

- Tenant.
- Actor.
- Action.
- Entity type and ID.
- Before/after JSON when safe.
- Request metadata.
- Timestamp.

## Cross-Cutting Concerns

### Multi-Tenancy

Tenant isolation is mandatory:

- All queries for tenant-owned data filter by `tenant_id`.
- All write operations validate that referenced records belong to the same tenant.
- Unique business codes are unique per tenant, not globally.
- Storage keys include tenant prefix.
- Jobs carry tenant context.

### RBAC

Authorization should happen in two layers:

- Route/API guard validates authentication and required permission.
- Service layer validates ownership, tenant scope, status transitions, and business rules.

### Auditability

Every state-changing service should emit an audit event in the same transaction or through an outbox pattern.

### Idempotency

Critical endpoints should support idempotency keys:

- Create invoice from quote.
- Issue invoice.
- Generate document PDF.
- Send email.
- Post stock movement.
- Create payment.

### Background Jobs

Use jobs for:

- PDF rendering.
- Email sending.
- Image processing.
- Stock balance rebuilding.
- Import/export.
- Notification retries.

### Reporting

MVP reports should be read models or SQL views:

- Sales by period.
- Invoice status aging.
- Stock value and low-stock products.
- Purchase orders pending receipt.
- Rental asset utilization.

## Module Dependencies

```mermaid
flowchart LR
    Tenants["Tenants / Settings"] --> Users["Users / RBAC"]
    Tenants --> Catalog["Products / Categories"]
    Catalog --> Inventory["Stock Ledger"]
    Customers["Customers"] --> Quotes["Quotes"]
    Quotes --> Invoices["Invoices"]
    Quotes --> Delivery["Delivery Notes"]
    Suppliers["Suppliers"] --> PurchaseOrders["Purchase Orders"]
    PurchaseOrders --> Inventory
    Invoices --> Inventory
    Delivery --> Inventory
    Catalog --> RentalAssets["Rental Assets"]
    RentalAssets --> RentalBookings["Rental Bookings"]
    Templates["Document Templates"] --> PDFs["PDF Generation"]
    Quotes --> PDFs
    Invoices --> PDFs
    Delivery --> PDFs
    PurchaseOrders --> PDFs
    Requests["Customer Requests"] --> Quotes
    Attachments["Attachments"] --> Catalog
    Notifications["Notification Logs"] --> Customers
    Audit["Audit Log"] --> Tenants
```

## MATOS Tenant 1 Seed Configuration

Seed data should include:

- Tenant: MATOS.
- Domain: `matosets.com`.
- Default currency: configurable, likely `MRU` or tenant-confirmed currency.
- Default language: French.
- Default document labels: Devis, Facture, Bon de livraison, Bon de commande.
- Default numbering patterns: `DEV-{YYYY}-{SEQ4}`, `FAC-{YYYY}-{SEQ4}`, `BL-{YYYY}-{SEQ4}`, `BC-{YYYY}-{SEQ4}`.
- Enabled modules: customers, suppliers, products, stock, quotes, invoices, delivery notes, purchase orders, rental, attachments, notifications.
- Uploaded templates: `DEVIS.xlsx`, `FACTURE.xlsx`, `BL.xlsx`.
- Default roles and permissions.

Anything beyond this seed/config boundary should remain generic.
