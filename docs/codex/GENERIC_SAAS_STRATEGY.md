# Generic SaaS Strategy - MATOS As Tenant 1

## Product Positioning

Build a generic operational SaaS for businesses that sell physical products, manage stock, generate sales/purchase documents, and optionally rent equipment.

MATOS is the first tenant and the first real implementation target. The product must satisfy MATOS needs without becoming MATOS-specific software.

## Strategy Summary

- Build one reusable platform.
- Represent MATOS as tenant configuration and seed data.
- Keep business modules generic.
- Make labels, numbering, templates, permissions, feature flags, tax behavior, and workflow options configurable.
- Treat every MATOS-specific request as either:
  - a generic feature,
  - a tenant setting,
  - a template change,
  - a seed data change,
  - or an explicit extension point.

## What Must Be Generic

Core domain objects:

- Tenant/company.
- User/role/permission.
- Customer.
- Supplier.
- Product.
- Product category.
- Stock location.
- Stock movement.
- Quote.
- Invoice.
- Delivery note.
- Purchase order.
- Rental asset.
- Rental booking.
- Attachment.
- Notification log.
- Document template.
- Setting.
- Audit log.

Core workflows:

- Customer request to quote.
- Quote to invoice.
- Invoice to delivery note.
- Purchase order to stock receipt.
- Stock reservation to stock release or sale.
- Rental asset availability to booking.
- Booking to invoice.

Core infrastructure:

- Tenant isolation.
- RBAC.
- Audit log.
- Document numbering.
- PDF rendering.
- Attachment storage.
- Notification logging.

## What Can Be Tenant-Configurable

### Branding

- Tenant name.
- Logo.
- Colors.
- Website/domain.
- Document header/footer.
- Legal company details.

### Language And Labels

Examples:

- Quote label: `Devis`.
- Invoice label: `Facture`.
- Delivery note label: `Bon de livraison`.
- Purchase order label: `Bon de commande`.

Future tenants can use other labels without code changes.

### Document Numbering

Configurable per tenant and document type:

- Prefix.
- Pattern.
- Reset policy.
- Sequence length.
- Starting number.

MATOS seed examples:

- `DEV-{YYYY}-{SEQ4}`
- `FAC-{YYYY}-{SEQ4}`
- `BL-{YYYY}-{SEQ4}`
- `BC-{YYYY}-{SEQ4}`

### Document Templates

Each tenant can upload templates for:

- Quote.
- Invoice.
- Delivery note.
- Purchase order.
- Rental agreement later.

MATOS seed templates:

- `DEVIS.xlsx`
- `FACTURE.xlsx`
- `BL.xlsx`

Template mapping must be data-driven. The renderer should receive normalized document data and apply a tenant template.

### Feature Flags

Recommended feature flags:

- `customers`
- `suppliers`
- `products`
- `inventory`
- `quotes`
- `invoices`
- `delivery_notes`
- `purchase_orders`
- `rentals`
- `attachments`
- `notifications`
- `public_requests`
- `reports`

MATOS should enable all required modules, including rental.

### Workflow Settings

Examples:

- Require manager approval before quote send.
- Allow negative stock.
- Reserve stock automatically when quote is sent.
- Release quote reservations after expiration.
- Stock exits on invoice issue or delivery note delivery.
- Allow invoice without delivery note.
- Allow partial delivery.
- Require payment before delivery.
- Rental minimum duration.
- Rental deposit required.

### Tax And Currency

Keep tax and currency rules configurable:

- Default currency.
- Default tax rate.
- Product-level tax overrides.
- Tax-inclusive or tax-exclusive prices.
- Rounding strategy.

Do not embed country-specific tax assumptions in core logic.

## MATOS Boundary

MATOS-specific items allowed:

- Tenant seed row.
- Company profile values.
- Domain `matosets.com`.
- Initial roles and employees.
- Initial categories/products/import data.
- Document templates.
- Numbering configuration.
- Feature flags.
- Default settings.

MATOS-specific items not allowed in core code:

- `if tenant == MATOS` branches.
- Hardcoded MATOS document paths.
- Hardcoded MATOS tax behavior.
- Hardcoded MATOS product categories.
- Hardcoded MATOS rental rules.
- Hardcoded MATOS email text outside templates/settings.

If a MATOS requirement appears unique, convert it into a setting or a reusable extension point.

## Tenant Onboarding Model

New tenant onboarding should be repeatable:

1. Create tenant.
2. Create company profile.
3. Enable feature flags.
4. Upload logo and document templates.
5. Configure document numbering.
6. Configure currency, locale, tax defaults.
7. Seed roles and invite users.
8. Import customers, suppliers, products, and opening stock.
9. Validate PDFs.
10. Go live.

MATOS is simply the first execution of this onboarding model.

## Configuration Hierarchy

Recommended precedence:

1. Request-specific value.
2. Entity-specific value, such as product tax rate.
3. Tenant setting.
4. Platform default.

Example:

- Invoice line tax rate comes from product tax rate if present.
- Otherwise use tenant default tax rate.
- Otherwise use platform default of zero tax.

## Extension Points

### Document Renderer

Input:

- Normalized document JSON.
- Tenant template.
- Mapping configuration.

Output:

- PDF attachment.
- Render metadata.
- Error logs if failed.

This lets each tenant keep its own visual document style.

### Workflow Engine Lite

MVP can use explicit service methods and status transition maps. Later, move to configurable workflows if tenants diverge significantly.

Configurable now:

- Required permissions per action.
- Automatic stock reservation behavior.
- Document numbering timing.
- Stock-out trigger.
- Notification templates.

### Product Metadata

Use `products.metadata` and category-level attribute definitions later for flexible fields:

- Vehicle make/model.
- Engine type.
- Industrial equipment specs.
- Dimensions.
- Compatibility references.

Avoid adding too many MATOS-specific product columns early.

### Rental Rules

Use tenant settings for:

- Minimum rental period.
- Allowed rate types.
- Deposit policy.
- Maintenance buffer.
- Late return calculation later.

## Data Migration And Imports

MVP should support CSV/XLSX imports for:

- Customers.
- Suppliers.
- Products.
- Opening stock.
- Rental assets.

Opening stock must create stock movements, not direct balance edits.

Import principles:

- Validate before committing.
- Show row-level errors.
- Require tenant context.
- Preserve original uploaded file as attachment.
- Audit import summary.

## Template Migration For MATOS

Existing files:

- `DEVIS.xlsx`
- `FACTURE.xlsx`
- `BL.xlsx`

Recommended process:

1. Upload each file as a tenant attachment.
2. Create `document_templates` records.
3. Define placeholder mapping for header, customer, lines, totals, and footer.
4. Generate test PDFs using sample data.
5. Compare output with current MATOS documents.
6. Activate templates after approval.

Do not bake these files into the application image as MATOS-only assets. Treat them as tenant-owned templates.

## Security Strategy

Mandatory controls:

- Tenant scoping on every business query.
- Permission checks on every API route.
- Service-level ownership validation.
- Soft delete for master data.
- Immutable audit log.
- Strong password/session controls.
- Secure attachment download URLs.
- No public access to private tenant files.
- Rate limiting for public request endpoints.

Recommended later:

- PostgreSQL row-level security.
- Two-factor authentication.
- IP allowlists for admin users.
- Per-tenant data export tools.

## Reliability Strategy

Use transactions for:

- Document number assignment.
- Document status transitions.
- Quote to invoice conversion.
- Purchase order receiving.
- Stock movement posting.
- Rental booking reservation.
- Payment recording.

Use jobs for:

- PDF rendering.
- Email sending.
- Import processing.
- Stock balance rebuilding.
- Notification retries.

Use idempotency keys for:

- Anything that creates money, stock, document numbers, or customer-visible messages.

## Reporting Strategy

Start with operational reports:

- Sales summary.
- Invoice aging.
- Low stock.
- Stock valuation.
- Purchase order receipt status.
- Rental utilization.

Keep reporting tenant-scoped. Avoid long-running reports in request/response paths as data grows.

## Roadmap Beyond MVP

Potential future generic features:

- Sales orders as a separate object between quote and invoice.
- Multi-currency with exchange rates.
- Advanced pricing rules and customer-specific discounts.
- Barcode scanning.
- Batch/lot/serial tracking for stockable products.
- Supplier price lists.
- Purchase receipt documents separate from purchase orders.
- Rental contracts and signed return forms.
- Customer portal.
- Public product catalog.
- Webhooks and integrations.
- Accounting exports.
- Advanced analytics dashboards.

## Product Guardrails

When adding features:

- Ask whether the feature benefits multiple tenants.
- Prefer configuration over tenant conditionals.
- Keep workflows explicit until real variation demands abstraction.
- Make templates and labels tenant-owned.
- Keep financial and stock actions auditable.
- Keep generated documents reproducible.
- Keep imports reversible through audit and correction movements.

## Recommended First Tenant Defaults For MATOS

| Area | Default |
| --- | --- |
| Tenant name | MATOS |
| Domain | `matosets.com` |
| Language | French |
| Modules | Sales, inventory, purchasing, rental, documents, attachments, notifications |
| Quote numbering | `DEV-{YYYY}-{SEQ4}` |
| Invoice numbering | `FAC-{YYYY}-{SEQ4}` |
| Delivery note numbering | `BL-{YYYY}-{SEQ4}` |
| Purchase order numbering | `BC-{YYYY}-{SEQ4}` |
| Quote template | `DEVIS.xlsx` |
| Invoice template | `FACTURE.xlsx` |
| Delivery note template | `BL.xlsx` |
| Stock-out trigger | Confirm before implementation: invoice or delivery |
| Quote reservation | Confirm before implementation: manual or automatic |
| Rental billing unit | Confirm before implementation |

## Final Architectural Rule

If removing MATOS seed data from the database would make the platform still function for another tenant, the architecture is on the right path.
