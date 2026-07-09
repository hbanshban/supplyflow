# MVP Backlog - Generic SaaS Platform With MATOS As Tenant 1

## MVP Goal

Deliver a usable business-management platform for MATOS while keeping the product reusable for future tenants that sell products, manage stock, generate documents, and optionally rent equipment.

## Non-Goals For MVP

- No code deployment as part of this documentation task.
- No tenant-specific MATOS logic outside seed/config.
- No advanced accounting ledger.
- No complex multi-warehouse optimization.
- No marketplace/e-commerce checkout.
- No mobile app unless separately requested.
- No migration of unrelated Vamos/Google Play work.

## MVP Success Criteria

- MATOS can log in and manage users with roles.
- MATOS can create customers, suppliers, categories, products, and stock locations.
- MATOS can receive stock, adjust stock, reserve stock, and view stock balances.
- MATOS can create quotes, invoices, delivery notes, and purchase orders.
- MATOS can generate PDFs using tenant templates for Devis, Facture, and BL.
- MATOS can manage rental assets and bookings with date availability checks.
- MATOS can capture website quotation requests and convert them into quotes.
- All core actions are tenant-scoped and audit logged.

## Phase 0 - Foundation

### Epic: Project And Architecture Setup

Priority: P0

Tasks:

- Confirm backend framework and module boundaries.
- Confirm PostgreSQL migration tooling.
- Define environment variables for database, storage, mail, and JWT/session secrets.
- Create architecture decision records for multi-tenancy, document rendering, and stock ledger.
- Define coding conventions for tenant-scoped services.

Acceptance criteria:

- New modules can be added without hardcoding MATOS.
- Every service has a clear tenant context input.
- Local development can run with PostgreSQL.

### Epic: Tenant Seed And Company Profile

Priority: P0

Tasks:

- Create tenant/company schema migrations.
- Seed MATOS as tenant 1.
- Store `matosets.com` as primary domain.
- Add tenant settings and feature flags.
- Add company profile fields used in documents.

Acceptance criteria:

- MATOS appears as an active tenant.
- Tenant settings can be read and updated.
- MATOS-specific values are seed/config only.

### Epic: Authentication And RBAC

Priority: P0

Tasks:

- Implement user login and token/session flow.
- Implement tenant membership.
- Implement roles, permissions, role assignments.
- Seed default permissions.
- Seed default MATOS roles.
- Add route and service authorization checks.

Acceptance criteria:

- Users can belong to a tenant.
- Users can have one or more roles.
- APIs deny access without required permissions.
- Role changes are audit logged.

## Phase 1 - Core Master Data

### Epic: Customers

Priority: P0

Tasks:

- CRUD customers.
- Search/filter customers.
- Customer contacts.
- Customer timeline read model.
- Soft delete support.

Acceptance criteria:

- Sales user can create and find customers.
- Customer cannot be accessed across tenants.
- Customer changes are audit logged.

### Epic: Suppliers

Priority: P0

Tasks:

- CRUD suppliers.
- Search/filter suppliers.
- Supplier contacts.
- Supplier purchase history.

Acceptance criteria:

- Stock/purchase users can manage suppliers.
- Suppliers are tenant-scoped.

### Epic: Product Categories And Products

Priority: P0

Tasks:

- CRUD hierarchical product categories.
- CRUD products with SKU, category, pricing, stock flags, and rental flags.
- Product images/attachments.
- Product search by name, SKU, barcode, part number, and brand.

Acceptance criteria:

- MATOS can catalog spare parts and industrial materials.
- SKUs are unique per tenant.
- Product records can support stockable, service, and rental asset model types.

## Phase 2 - Inventory

### Epic: Stock Locations

Priority: P0

Tasks:

- CRUD stock locations.
- Support warehouse/store/vehicle/virtual types.
- Seed default MATOS main stock location.

Acceptance criteria:

- Products can be stocked by location.
- Inactive/deleted locations cannot receive new stock movements.

### Epic: Stock Movement Ledger

Priority: P0

Tasks:

- Implement append-only `stock_movements`.
- Implement cached `stock_balances`.
- Implement purchase stock in.
- Implement sale stock out.
- Implement manual adjustment.
- Implement stock transfer.
- Implement stock reservation and release.
- Implement balance rebuild job.

Acceptance criteria:

- Every quantity change creates a movement.
- Balances match movement history.
- Manual adjustment requires reason and audit log.
- Negative stock behavior follows tenant setting.

### Epic: Low Stock Visibility

Priority: P1

Tasks:

- Add low-stock report.
- Add product reorder thresholds.
- Add basic low-stock notification event.

Acceptance criteria:

- Stock manager can see products below reorder point.

## Phase 3 - Sales Documents

### Epic: Document Numbering

Priority: P0

Tasks:

- Implement tenant document sequence configuration.
- Support pattern tokens `{PREFIX}`, `{YYYY}`, `{MM}`, `{SEQ4}`, `{SEQ5}`.
- Ensure atomic number allocation.
- Seed MATOS sequence patterns.

Acceptance criteria:

- Concurrent document creation cannot create duplicate numbers.
- Numbers are scoped by tenant and document type.

### Epic: Quotes / Devis

Priority: P0

Tasks:

- CRUD draft quotes.
- Quote lines with product snapshot data.
- Totals calculation.
- Quote lifecycle actions: send, accept, reject, convert to invoice.
- Optional stock reservation from quote.
- PDF generation using quote template.

Acceptance criteria:

- Quote supports `draft -> sent -> accepted/rejected -> converted_to_invoice`.
- Sent quote receives permanent document number.
- Quote conversion creates invoice without duplicate conversions.

### Epic: Invoices / Factures

Priority: P0

Tasks:

- CRUD draft invoices.
- Create invoice from quote.
- Issue invoice with number.
- Track invoice payment status.
- Record payments.
- Cancel invoice with reason.
- PDF generation using invoice template.

Acceptance criteria:

- Invoice supports `draft -> issued/unpaid/partial/paid/cancelled`.
- Payments update paid amount and balance due.
- Issued invoices are audit logged and protected from unsafe edits.

### Epic: Delivery Notes / BL

Priority: P0

Tasks:

- CRUD draft delivery notes.
- Create delivery note from invoice or quote.
- Mark delivered.
- Post stock out on delivery when enabled.
- PDF generation using BL template.

Acceptance criteria:

- Delivery note supports `draft -> delivered`.
- Delivered BL can post `sale_out` stock movements.
- BL PDF uses tenant template.

### Epic: Purchase Orders / Bons De Commande

Priority: P1

Tasks:

- CRUD draft purchase orders.
- Send purchase order.
- Receive full or partial stock.
- Update line-level received quantities.
- Post `purchase_in` stock movements.
- PDF generation for purchase order.

Acceptance criteria:

- PO supports `draft -> sent -> partial/received/cancelled`.
- Receiving PO updates stock balances.

## Phase 4 - Templates, PDF, And Attachments

### Epic: Attachment Storage

Priority: P0

Tasks:

- Implement attachment metadata table.
- Configure storage provider abstraction.
- Upload/download authorization.
- Link attachments to products, customers, documents, rental assets, and requests.

Acceptance criteria:

- Files are stored outside the database.
- Attachment access is tenant-restricted.

### Epic: Document Templates

Priority: P0

Tasks:

- Store document templates per tenant.
- Upload MATOS `DEVIS.xlsx`, `FACTURE.xlsx`, and `BL.xlsx`.
- Define placeholder mapping format.
- Add template versioning.
- Add test render endpoint.

Acceptance criteria:

- MATOS templates are active for quote, invoice, and delivery note.
- Future tenants can upload different templates without code changes.

### Epic: PDF Generation

Priority: P0

Tasks:

- Add PDF generation worker/job.
- Render quote, invoice, and delivery note PDFs.
- Store generated PDF in attachments.
- Add generated document history.
- Add retry on render failure.

Acceptance criteria:

- PDFs can be generated from tenant templates.
- Generated PDFs are linked to source documents.
- Render errors are visible to admin users.

## Phase 5 - Customer Requests

### Epic: Request Intake

Priority: P0

Tasks:

- Create public request endpoint with tenant/domain resolution.
- Add spam/rate-limit controls.
- Store customer contact details and requested items.
- Support request attachments/images.
- Notify internal users.

Acceptance criteria:

- matosets.com can submit quotation requests.
- Request is created under MATOS tenant.
- Public endpoint does not expose private tenant data.

### Epic: Request Workflow

Priority: P0

Tasks:

- List/filter requests by status and assignee.
- Assign request to employee.
- Qualify request.
- Convert request to quote.
- Close request as won/lost/cancelled.

Acceptance criteria:

- Request supports `new -> qualified -> quoted -> won/lost/cancelled`.
- Converted quote links back to request.

## Phase 6 - Rental

### Epic: Rental Assets

Priority: P1

Tasks:

- CRUD rental assets linked to product models.
- Track asset code, serial number, current location, rates, and status.
- Add maintenance blocks.
- Add asset calendar view endpoint.

Acceptance criteria:

- MATOS can register rentable engines/equipment.
- Assets support available/reserved/rented/returned/maintenance statuses.

### Epic: Rental Bookings

Priority: P1

Tasks:

- Create rental bookings.
- Check availability by date range.
- Reserve booking.
- Checkout asset.
- Return asset with condition notes.
- Convert rental booking to invoice.

Acceptance criteria:

- System prevents overlapping active bookings for same asset.
- Booking supports `draft -> reserved -> active -> returned`.
- Cancelled bookings release availability.

## Phase 7 - Notifications, Audit, And Reporting

### Epic: Email And Notification Logs

Priority: P1

Tasks:

- Configure email provider abstraction.
- Send quote/invoice/delivery note emails.
- Log each notification attempt.
- Retry failed messages.

Acceptance criteria:

- Users can see whether a document email was sent or failed.
- Notification records are tenant-scoped.

### Epic: Audit Log

Priority: P0

Tasks:

- Implement audit log helper/service.
- Log user/role/settings changes.
- Log document status transitions.
- Log stock movement posting.
- Log rental booking changes.
- Add audit log API.

Acceptance criteria:

- Sensitive operations create audit records.
- Audit logs are read-only to normal application flows.

### Epic: MVP Reports

Priority: P1

Tasks:

- Sales summary.
- Invoice aging.
- Stock balances and stock valuation.
- Low-stock products.
- Rental utilization.

Acceptance criteria:

- Managers can monitor sales, unpaid invoices, low stock, and rental usage.

## Phase 8 - Hardening

### Epic: Data Integrity And Tests

Priority: P0

Tasks:

- Unit tests for status transitions.
- Integration tests for tenant isolation.
- Integration tests for document numbering concurrency.
- Integration tests for stock ledger posting.
- Integration tests for rental overlap prevention.

Acceptance criteria:

- Critical workflows have automated coverage.
- Tests prove no cross-tenant reads/writes in core modules.

### Epic: Import And Migration Utilities

Priority: P2

Tasks:

- Product CSV import.
- Customer CSV import.
- Supplier CSV import.
- Initial stock import with movement creation.
- Template import for MATOS files.

Acceptance criteria:

- MATOS can bootstrap catalog and stock without manual row-by-row entry.

## Suggested MVP Release Order

1. Tenant, auth, RBAC, settings.
2. Customers, suppliers, products, categories.
3. Stock locations, movements, balances.
4. Quotes, invoices, delivery notes, numbering.
5. Templates, PDF generation, attachments.
6. Customer requests from website.
7. Purchase orders and receiving.
8. Rental assets and bookings.
9. Notifications, audit visibility, reporting.

## Open Questions Before Implementation

- Confirm MATOS default currency and tax rules.
- Confirm legal company profile fields required on documents.
- Confirm whether stock should leave on invoice issue or delivery note delivery.
- Confirm whether quote stock reservation is automatic or manual.
- Confirm whether invoices can be partially delivered.
- Confirm rental billing units: hourly, daily, weekly, monthly, or fixed.
- Confirm whether public request intake requires CAPTCHA.
- Confirm exact template placeholder strategy for existing XLSX files.
