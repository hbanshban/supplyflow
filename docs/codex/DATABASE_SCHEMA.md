# Database Schema - Generic SaaS Platform

## Scope

Database engine: PostgreSQL.

The schema is designed for a shared-database multi-tenant platform. MATOS is tenant 1 through seed data only.

## Design Conventions

### IDs And Keys

- Use UUID primary keys for public identifiers.
- Use database-generated UUIDs, for example `gen_random_uuid()`.
- Business document numbers are separate from IDs.
- Tenant-owned tables include `tenant_id`.
- Use `created_by` on business tables when a user action creates the row.

### Common Columns

Tenant-owned business tables should generally include:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK to `tenants.id` |
| `created_by` | `uuid` | FK to `users.id`, nullable for imports/system |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete where appropriate |
| `status` | `text` | Lifecycle state when applicable |

### Status Fields

Use text values with database `CHECK` constraints or controlled lookup tables. Text plus `CHECK` is usually easier for early SaaS iteration than PostgreSQL enum types.

### Multi-Tenant Constraints

Recommended constraints:

- Unique codes scoped by tenant, for example `(tenant_id, sku)`.
- Partial unique indexes for soft-deleted records, for example `(tenant_id, slug) WHERE deleted_at IS NULL`.
- Foreign key relationships should be validated in services to ensure cross-table tenant consistency.
- Consider composite foreign keys with `(tenant_id, id)` for high-risk relationships later.

### Money And Quantities

Recommended numeric types:

- Money: `numeric(14, 2)`.
- Quantities: `numeric(14, 3)`.
- Tax rates: `numeric(7, 4)`.

## Core Tables

### tenants

Global table.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `name` | `text` | Company/tenant display name |
| `slug` | `text` | Unique platform slug |
| `primary_domain` | `text` | Example: `matosets.com` |
| `status` | `text` | `active`, `suspended`, `archived` |
| `default_locale` | `text` | Example: `fr-MR` |
| `default_currency` | `text` | ISO-style currency code |
| `timezone` | `text` | Tenant timezone |
| `config` | `jsonb` | Tenant-wide feature/config data |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Indexes:

- `UNIQUE (slug)`
- `UNIQUE (primary_domain) WHERE primary_domain IS NOT NULL`

### company_profiles

Tenant-owned company legal and document identity.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `legal_name` | `text` | Legal name |
| `trade_name` | `text` | Commercial name |
| `tax_identifier` | `text` | Tenant tax ID |
| `registration_number` | `text` | Commercial register or equivalent |
| `phone` | `text` | Main phone |
| `email` | `text` | Main email |
| `website` | `text` | Website |
| `address_line1` | `text` | Address |
| `address_line2` | `text` | Address |
| `city` | `text` | City |
| `country` | `text` | Country |
| `logo_attachment_id` | `uuid` | Optional FK attachments |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

### tenant_settings

Flexible tenant configuration.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `key` | `text` | Setting key |
| `value` | `jsonb` | Setting value |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Index:

- `UNIQUE (tenant_id, key)`

### users

Global identity table. A user can belong to one or more tenants through `tenant_users`.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `email` | `text` | Unique login email |
| `password_hash` | `text` | Null if external auth only |
| `full_name` | `text` | User display name |
| `phone` | `text` | Optional |
| `status` | `text` | `active`, `invited`, `disabled` |
| `last_login_at` | `timestamptz` | Last successful login |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Index:

- `UNIQUE (lower(email))`

### tenant_users

Tenant membership and employee profile.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `user_id` | `uuid` | FK users |
| `employee_code` | `text` | Optional tenant-specific code |
| `job_title` | `text` | Optional |
| `status` | `text` | `active`, `invited`, `disabled` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Indexes:

- `UNIQUE (tenant_id, user_id) WHERE deleted_at IS NULL`
- `UNIQUE (tenant_id, employee_code) WHERE employee_code IS NOT NULL AND deleted_at IS NULL`

### roles

Tenant-defined roles.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `name` | `text` | Display name |
| `slug` | `text` | Stable role key |
| `description` | `text` | Optional |
| `is_system` | `boolean` | Seeded role flag |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Index:

- `UNIQUE (tenant_id, slug) WHERE deleted_at IS NULL`

### permissions

Global permission catalog.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `code` | `text` | Example: `quotes.write` |
| `module` | `text` | Module key |
| `action` | `text` | `read`, `write`, `approve`, `delete`, etc. |
| `description` | `text` | Human-readable description |
| `created_at` | `timestamptz` | Default `now()` |

Index:

- `UNIQUE (code)`

### role_permissions

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `role_id` | `uuid` | FK roles |
| `permission_id` | `uuid` | FK permissions |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |

Index:

- `UNIQUE (tenant_id, role_id, permission_id)`

### user_roles

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `tenant_user_id` | `uuid` | FK tenant_users |
| `role_id` | `uuid` | FK roles |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |

Index:

- `UNIQUE (tenant_id, tenant_user_id, role_id)`

## Parties

### customers

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `customer_code` | `text` | Tenant-scoped code |
| `type` | `text` | `company`, `individual` |
| `name` | `text` | Customer name |
| `tax_identifier` | `text` | Optional |
| `email` | `text` | Main email |
| `phone` | `text` | Main phone |
| `billing_address` | `jsonb` | Structured address |
| `shipping_address` | `jsonb` | Structured address |
| `notes` | `text` | Internal notes |
| `status` | `text` | `active`, `inactive`, `blocked` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Indexes:

- `UNIQUE (tenant_id, customer_code) WHERE deleted_at IS NULL`
- `(tenant_id, name)`

### suppliers

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `supplier_code` | `text` | Tenant-scoped code |
| `name` | `text` | Supplier name |
| `tax_identifier` | `text` | Optional |
| `email` | `text` | Main email |
| `phone` | `text` | Main phone |
| `address` | `jsonb` | Structured address |
| `default_lead_time_days` | `integer` | Optional |
| `notes` | `text` | Internal notes |
| `status` | `text` | `active`, `inactive`, `blocked` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Indexes:

- `UNIQUE (tenant_id, supplier_code) WHERE deleted_at IS NULL`
- `(tenant_id, name)`

### contacts

Generic contacts for customers and suppliers.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `owner_type` | `text` | `customer`, `supplier` |
| `owner_id` | `uuid` | Owner ID |
| `full_name` | `text` | Contact name |
| `job_title` | `text` | Optional |
| `email` | `text` | Optional |
| `phone` | `text` | Optional |
| `is_primary` | `boolean` | Primary contact |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Index:

- `(tenant_id, owner_type, owner_id)`

## Catalog

### product_categories

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `parent_id` | `uuid` | Self-reference, nullable |
| `name` | `text` | Category name |
| `slug` | `text` | Tenant-scoped slug |
| `description` | `text` | Optional |
| `sort_order` | `integer` | UI ordering |
| `status` | `text` | `active`, `inactive` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Index:

- `UNIQUE (tenant_id, slug) WHERE deleted_at IS NULL`

### products

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `category_id` | `uuid` | FK product_categories |
| `sku` | `text` | Tenant-scoped SKU |
| `name` | `text` | Product name |
| `description` | `text` | Optional |
| `product_type` | `text` | `stockable`, `service`, `rental_asset_model`, `bundle` |
| `brand` | `text` | Optional |
| `manufacturer_part_number` | `text` | Optional |
| `barcode` | `text` | Optional |
| `unit_of_measure` | `text` | Example: `piece`, `unit`, `day` |
| `sale_price` | `numeric(14,2)` | Default selling price |
| `cost_price` | `numeric(14,2)` | Default cost |
| `tax_rate` | `numeric(7,4)` | Default tax rate |
| `reorder_point` | `numeric(14,3)` | Low-stock threshold |
| `track_stock` | `boolean` | True for stockable products |
| `is_rentable` | `boolean` | True if linked to rental assets |
| `metadata` | `jsonb` | Tenant-specific attributes |
| `status` | `text` | `active`, `inactive`, `archived` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Indexes:

- `UNIQUE (tenant_id, sku) WHERE deleted_at IS NULL`
- `(tenant_id, category_id)`
- `(tenant_id, barcode) WHERE barcode IS NOT NULL`

## Inventory

### stock_locations

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `code` | `text` | Tenant-scoped code |
| `name` | `text` | Location name |
| `type` | `text` | `warehouse`, `store`, `vehicle`, `supplier`, `customer`, `virtual` |
| `address` | `jsonb` | Optional |
| `status` | `text` | `active`, `inactive` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Index:

- `UNIQUE (tenant_id, code) WHERE deleted_at IS NULL`

### stock_movements

Append-only stock ledger.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `product_id` | `uuid` | FK products |
| `location_id` | `uuid` | FK stock_locations |
| `movement_type` | `text` | `purchase_in`, `sale_out`, `manual_adjustment`, `reservation`, `reservation_release`, `transfer_in`, `transfer_out`, `return_in` |
| `quantity` | `numeric(14,3)` | Signed quantity |
| `unit_cost` | `numeric(14,2)` | Optional valuation cost |
| `source_type` | `text` | Example: `invoice`, `delivery_note`, `purchase_order`, `manual` |
| `source_id` | `uuid` | Source document ID |
| `source_line_id` | `uuid` | Source line ID |
| `occurred_at` | `timestamptz` | Business timestamp |
| `status` | `text` | `posted`, `voided` |
| `notes` | `text` | Optional |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |

Indexes:

- `(tenant_id, product_id, location_id, occurred_at)`
- `(tenant_id, source_type, source_id)`
- `(tenant_id, movement_type)`

### stock_balances

Cached balance table rebuilt from stock movements.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `product_id` | `uuid` | FK products |
| `location_id` | `uuid` | FK stock_locations |
| `quantity_on_hand` | `numeric(14,3)` | Physical stock |
| `quantity_reserved` | `numeric(14,3)` | Reserved but not sold/delivered |
| `quantity_available` | `numeric(14,3)` | On hand minus reserved |
| `updated_at` | `timestamptz` | Last recalculated |

Index:

- `UNIQUE (tenant_id, product_id, location_id)`

### stock_reservations

Explicit reservation records for quotes/orders before sale-out.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `product_id` | `uuid` | FK products |
| `location_id` | `uuid` | FK stock_locations |
| `quantity` | `numeric(14,3)` | Reserved quantity |
| `source_type` | `text` | `quote`, `sales_order`, `manual` |
| `source_id` | `uuid` | Source ID |
| `source_line_id` | `uuid` | Source line ID |
| `expires_at` | `timestamptz` | Optional |
| `status` | `text` | `active`, `released`, `consumed`, `expired` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Indexes:

- `(tenant_id, product_id, status)`
- `(tenant_id, source_type, source_id)`

## Customer Requests

### customer_requests

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `request_number` | `text` | Optional tenant-scoped number |
| `source` | `text` | `website`, `phone`, `email`, `walk_in`, `admin` |
| `customer_id` | `uuid` | Optional FK customers |
| `contact_name` | `text` | Captured name |
| `contact_email` | `text` | Captured email |
| `contact_phone` | `text` | Captured phone |
| `subject` | `text` | Short request title |
| `message` | `text` | Request details |
| `assigned_to` | `uuid` | FK users |
| `status` | `text` | `new`, `qualified`, `quoted`, `won`, `lost`, `cancelled` |
| `created_by` | `uuid` | FK users, nullable for public form |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Indexes:

- `(tenant_id, status, created_at)`
- `(tenant_id, assigned_to, status)`

### customer_request_lines

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `request_id` | `uuid` | FK customer_requests |
| `product_id` | `uuid` | Optional FK products |
| `description` | `text` | Free-text requested item |
| `quantity` | `numeric(14,3)` | Requested quantity |
| `metadata` | `jsonb` | Vehicle, part reference, dimensions, etc. |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Index:

- `(tenant_id, request_id)`

## Sales Documents

### quotes

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `quote_number` | `text` | Assigned by sequence |
| `customer_id` | `uuid` | FK customers |
| `customer_request_id` | `uuid` | Optional FK customer_requests |
| `issue_date` | `date` | Quote date |
| `valid_until` | `date` | Expiration date |
| `currency` | `text` | Currency code |
| `subtotal_amount` | `numeric(14,2)` | Before tax/discount |
| `discount_amount` | `numeric(14,2)` | Total discount |
| `tax_amount` | `numeric(14,2)` | Total tax |
| `total_amount` | `numeric(14,2)` | Grand total |
| `terms` | `text` | Quote terms |
| `notes` | `text` | Internal notes |
| `status` | `text` | `draft`, `sent`, `accepted`, `rejected`, `converted_to_invoice` |
| `sent_at` | `timestamptz` | When sent |
| `accepted_at` | `timestamptz` | When accepted |
| `rejected_at` | `timestamptz` | When rejected |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Indexes:

- `UNIQUE (tenant_id, quote_number) WHERE quote_number IS NOT NULL`
- `(tenant_id, customer_id, created_at)`
- `(tenant_id, status)`

### quote_lines

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `quote_id` | `uuid` | FK quotes |
| `product_id` | `uuid` | Optional FK products |
| `description` | `text` | Line description snapshot |
| `quantity` | `numeric(14,3)` | Quantity |
| `unit_price` | `numeric(14,2)` | Unit price |
| `discount_amount` | `numeric(14,2)` | Line discount |
| `tax_rate` | `numeric(7,4)` | Tax rate |
| `tax_amount` | `numeric(14,2)` | Tax amount |
| `line_total` | `numeric(14,2)` | Total |
| `sort_order` | `integer` | Display order |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Index:

- `(tenant_id, quote_id)`

### invoices

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `invoice_number` | `text` | Assigned by sequence |
| `customer_id` | `uuid` | FK customers |
| `quote_id` | `uuid` | Optional FK quotes |
| `issue_date` | `date` | Invoice date |
| `due_date` | `date` | Payment due date |
| `currency` | `text` | Currency code |
| `subtotal_amount` | `numeric(14,2)` | Before tax/discount |
| `discount_amount` | `numeric(14,2)` | Total discount |
| `tax_amount` | `numeric(14,2)` | Total tax |
| `total_amount` | `numeric(14,2)` | Grand total |
| `paid_amount` | `numeric(14,2)` | Sum of confirmed payments |
| `balance_due` | `numeric(14,2)` | Total minus paid |
| `payment_terms` | `text` | Optional |
| `notes` | `text` | Internal notes |
| `status` | `text` | `draft`, `issued`, `unpaid`, `partial`, `paid`, `cancelled` |
| `issued_at` | `timestamptz` | When issued |
| `cancelled_at` | `timestamptz` | When cancelled |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete for draft only |

Indexes:

- `UNIQUE (tenant_id, invoice_number) WHERE invoice_number IS NOT NULL`
- `(tenant_id, customer_id, created_at)`
- `(tenant_id, status, due_date)`

### invoice_lines

Same structure as `quote_lines`, with `invoice_id` instead of `quote_id`.

Additional recommended column:

| Column | Type | Notes |
| --- | --- | --- |
| `source_quote_line_id` | `uuid` | Optional link back to quote line |

### payments

Required to support invoice paid/partial/unpaid states.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `invoice_id` | `uuid` | FK invoices |
| `payment_number` | `text` | Optional tenant-scoped receipt number |
| `amount` | `numeric(14,2)` | Paid amount |
| `currency` | `text` | Currency code |
| `payment_method` | `text` | `cash`, `bank_transfer`, `card`, `cheque`, `other` |
| `paid_at` | `timestamptz` | Payment date |
| `reference` | `text` | External reference |
| `status` | `text` | `pending`, `confirmed`, `voided` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Indexes:

- `(tenant_id, invoice_id)`
- `UNIQUE (tenant_id, payment_number) WHERE payment_number IS NOT NULL`

### delivery_notes

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `delivery_number` | `text` | Assigned by sequence |
| `customer_id` | `uuid` | FK customers |
| `quote_id` | `uuid` | Optional FK quotes |
| `invoice_id` | `uuid` | Optional FK invoices |
| `delivery_date` | `date` | Planned or actual date |
| `delivery_address` | `jsonb` | Structured address |
| `delivered_by` | `uuid` | Optional FK users |
| `received_by_name` | `text` | Customer receiver |
| `notes` | `text` | Optional |
| `status` | `text` | `draft`, `delivered` |
| `delivered_at` | `timestamptz` | Actual delivery time |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete for draft only |

Indexes:

- `UNIQUE (tenant_id, delivery_number) WHERE delivery_number IS NOT NULL`
- `(tenant_id, customer_id, created_at)`
- `(tenant_id, status)`

### delivery_note_lines

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `delivery_note_id` | `uuid` | FK delivery_notes |
| `product_id` | `uuid` | Optional FK products |
| `source_invoice_line_id` | `uuid` | Optional FK invoice_lines |
| `description` | `text` | Line description snapshot |
| `quantity` | `numeric(14,3)` | Delivered quantity |
| `unit_of_measure` | `text` | Unit |
| `sort_order` | `integer` | Display order |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Index:

- `(tenant_id, delivery_note_id)`

## Purchasing

### purchase_orders

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `purchase_order_number` | `text` | Assigned by sequence |
| `supplier_id` | `uuid` | FK suppliers |
| `order_date` | `date` | PO date |
| `expected_date` | `date` | Expected receipt |
| `currency` | `text` | Currency code |
| `subtotal_amount` | `numeric(14,2)` | Before tax/discount |
| `discount_amount` | `numeric(14,2)` | Total discount |
| `tax_amount` | `numeric(14,2)` | Total tax |
| `total_amount` | `numeric(14,2)` | Grand total |
| `notes` | `text` | Optional |
| `status` | `text` | `draft`, `sent`, `partial`, `received`, `cancelled` |
| `sent_at` | `timestamptz` | When sent |
| `received_at` | `timestamptz` | When fully received |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete for draft only |

Indexes:

- `UNIQUE (tenant_id, purchase_order_number) WHERE purchase_order_number IS NOT NULL`
- `(tenant_id, supplier_id, created_at)`
- `(tenant_id, status)`

### purchase_order_lines

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `purchase_order_id` | `uuid` | FK purchase_orders |
| `product_id` | `uuid` | Optional FK products |
| `description` | `text` | Line description snapshot |
| `quantity_ordered` | `numeric(14,3)` | Ordered quantity |
| `quantity_received` | `numeric(14,3)` | Received quantity |
| `unit_cost` | `numeric(14,2)` | Purchase price |
| `tax_rate` | `numeric(7,4)` | Tax rate |
| `tax_amount` | `numeric(14,2)` | Tax amount |
| `line_total` | `numeric(14,2)` | Total |
| `sort_order` | `integer` | Display order |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Index:

- `(tenant_id, purchase_order_id)`

## Rental

### rental_assets

Physical rentable units.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `product_id` | `uuid` | FK products, usually `rental_asset_model` |
| `asset_code` | `text` | Tenant-scoped asset code |
| `serial_number` | `text` | Optional serial number |
| `name` | `text` | Optional display name |
| `current_location_id` | `uuid` | FK stock_locations |
| `daily_rate` | `numeric(14,2)` | Default rental price |
| `hourly_rate` | `numeric(14,2)` | Optional |
| `deposit_amount` | `numeric(14,2)` | Optional |
| `purchase_date` | `date` | Optional |
| `last_maintenance_at` | `timestamptz` | Optional |
| `next_maintenance_at` | `timestamptz` | Optional |
| `metadata` | `jsonb` | Engine specs, power, fuel type, etc. |
| `status` | `text` | `available`, `reserved`, `rented`, `returned`, `maintenance`, `retired` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Indexes:

- `UNIQUE (tenant_id, asset_code) WHERE deleted_at IS NULL`
- `(tenant_id, product_id, status)`
- `(tenant_id, current_location_id)`

### rental_bookings

Header for rental reservation/contract.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `booking_number` | `text` | Tenant-scoped number |
| `customer_id` | `uuid` | FK customers |
| `quote_id` | `uuid` | Optional FK quotes |
| `invoice_id` | `uuid` | Optional FK invoices |
| `start_at` | `timestamptz` | Rental start |
| `end_at` | `timestamptz` | Planned end |
| `actual_return_at` | `timestamptz` | Actual return |
| `pickup_location_id` | `uuid` | FK stock_locations |
| `return_location_id` | `uuid` | FK stock_locations |
| `subtotal_amount` | `numeric(14,2)` | Before tax/discount |
| `tax_amount` | `numeric(14,2)` | Total tax |
| `total_amount` | `numeric(14,2)` | Grand total |
| `deposit_amount` | `numeric(14,2)` | Deposit required |
| `notes` | `text` | Optional |
| `status` | `text` | `draft`, `reserved`, `active`, `returned`, `cancelled` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete for draft only |

Indexes:

- `UNIQUE (tenant_id, booking_number) WHERE booking_number IS NOT NULL`
- `(tenant_id, customer_id, start_at)`
- `(tenant_id, status, start_at, end_at)`

### rental_booking_assets

Lines/assets attached to a booking.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `booking_id` | `uuid` | FK rental_bookings |
| `asset_id` | `uuid` | FK rental_assets |
| `rate_type` | `text` | `hour`, `day`, `week`, `month`, `fixed` |
| `rate_amount` | `numeric(14,2)` | Applied rate |
| `quantity_periods` | `numeric(14,3)` | Billable periods |
| `line_total` | `numeric(14,2)` | Total |
| `checked_out_at` | `timestamptz` | Actual checkout |
| `checked_in_at` | `timestamptz` | Actual return |
| `condition_out` | `text` | Optional notes |
| `condition_in` | `text` | Optional notes |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Indexes:

- `(tenant_id, booking_id)`
- `(tenant_id, asset_id)`

Availability exclusion recommendation:

- Add a PostgreSQL exclusion constraint using `tstzrange(start_at, end_at)` for non-cancelled bookings per asset, or enforce overlap checks inside a transaction.

### rental_maintenance_blocks

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `asset_id` | `uuid` | FK rental_assets |
| `start_at` | `timestamptz` | Maintenance start |
| `end_at` | `timestamptz` | Maintenance end |
| `reason` | `text` | Reason |
| `notes` | `text` | Optional |
| `status` | `text` | `scheduled`, `active`, `completed`, `cancelled` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Index:

- `(tenant_id, asset_id, start_at, end_at)`

## Documents, Templates, And Files

### document_sequences

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `document_type` | `text` | `quote`, `invoice`, `delivery_note`, `purchase_order`, `payment`, `rental_booking`, `customer_request` |
| `prefix` | `text` | Example: `DEV` |
| `pattern` | `text` | Example: `{PREFIX}-{YYYY}-{SEQ4}` |
| `current_value` | `bigint` | Last allocated sequence |
| `reset_policy` | `text` | `never`, `yearly`, `monthly` |
| `period_key` | `text` | Example: `2026` |
| `status` | `text` | `active`, `inactive` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Index:

- `UNIQUE (tenant_id, document_type, period_key)`

### document_templates

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `document_type` | `text` | `quote`, `invoice`, `delivery_note`, `purchase_order` |
| `name` | `text` | Template name |
| `render_engine` | `text` | `xlsx`, `html`, `docx` |
| `template_attachment_id` | `uuid` | FK attachments |
| `mapping_config` | `jsonb` | Placeholder mapping |
| `version` | `integer` | Version number |
| `is_default` | `boolean` | Default template for doc type |
| `status` | `text` | `active`, `inactive`, `archived` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Index:

- `(tenant_id, document_type, is_default)`

### generated_documents

Generated PDF/rendered output history.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `owner_type` | `text` | `quote`, `invoice`, `delivery_note`, `purchase_order`, `rental_booking` |
| `owner_id` | `uuid` | Owner ID |
| `template_id` | `uuid` | FK document_templates |
| `attachment_id` | `uuid` | FK attachments |
| `version` | `integer` | Render version |
| `status` | `text` | `queued`, `rendered`, `failed` |
| `error_message` | `text` | Failure details |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |

Index:

- `(tenant_id, owner_type, owner_id, version)`

### attachments

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `owner_type` | `text` | Optional owner type |
| `owner_id` | `uuid` | Optional owner ID |
| `file_name` | `text` | Original filename |
| `mime_type` | `text` | MIME type |
| `file_size_bytes` | `bigint` | File size |
| `storage_provider` | `text` | `local`, `s3`, etc. |
| `storage_key` | `text` | Object storage key |
| `checksum` | `text` | Optional |
| `visibility` | `text` | `private`, `tenant`, `public` |
| `metadata` | `jsonb` | Image dimensions, document info, etc. |
| `status` | `text` | `active`, `deleted` |
| `created_by` | `uuid` | FK users |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |
| `deleted_at` | `timestamptz` | Soft delete |

Indexes:

- `(tenant_id, owner_type, owner_id)`
- `(tenant_id, storage_key)`

## Notifications And Audit

### notification_logs

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | FK tenants |
| `channel` | `text` | `email`, `sms`, `whatsapp`, `internal` |
| `recipient` | `text` | Email/phone/user |
| `subject` | `text` | Email subject |
| `template_key` | `text` | Notification template |
| `related_type` | `text` | Optional entity type |
| `related_id` | `uuid` | Optional entity ID |
| `payload` | `jsonb` | Rendered payload metadata |
| `provider` | `text` | Provider key |
| `provider_message_id` | `text` | External message ID |
| `status` | `text` | `queued`, `sent`, `failed`, `cancelled` |
| `error_message` | `text` | Failure details |
| `sent_at` | `timestamptz` | Sent timestamp |
| `created_by` | `uuid` | FK users, nullable for system |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on write |

Indexes:

- `(tenant_id, related_type, related_id)`
- `(tenant_id, status, created_at)`

### audit_logs

Append-only audit trail.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `tenant_id` | `uuid` | Nullable for global auth events |
| `actor_user_id` | `uuid` | FK users, nullable for system |
| `action` | `text` | Example: `invoice.issued` |
| `entity_type` | `text` | Entity type |
| `entity_id` | `uuid` | Entity ID |
| `before_data` | `jsonb` | Optional before snapshot |
| `after_data` | `jsonb` | Optional after snapshot |
| `metadata` | `jsonb` | Request/job metadata |
| `ip_address` | `inet` | Optional |
| `user_agent` | `text` | Optional |
| `created_at` | `timestamptz` | Default `now()` |

Indexes:

- `(tenant_id, entity_type, entity_id, created_at)`
- `(tenant_id, actor_user_id, created_at)`
- `(action, created_at)`

## Important Business Constraints

### Document Status Rules

Quotes:

- `draft` can be edited.
- `sent` cannot be freely deleted.
- `accepted` can be converted to invoice.
- `converted_to_invoice` points to generated invoice.

Invoices:

- `draft` can be edited.
- `issued`, `unpaid`, `partial`, `paid` should be immutable except payment/status metadata.
- `cancelled` requires audit reason.

Delivery notes:

- `draft` can be edited.
- `delivered` posts stock out movements when configured.

Purchase orders:

- `received` posts purchase stock in movements.
- `partial` tracks line-level received quantities.

### Stock Rules

- `stock_movements` is the source of truth.
- `stock_balances` is cache/read model.
- `sale_out` should be linked to invoice or delivery note depending tenant setting.
- `purchase_in` should be linked to purchase order receipt.
- Reservation must be released, consumed, expired, or converted into sale-out.

### Rental Rules

- A rental asset cannot have overlapping active bookings.
- Maintenance blocks make assets unavailable.
- `reserved` booking changes asset availability but not stock quantity.
- `active` booking marks asset as rented.
- Return flow records condition and can trigger maintenance.

## MATOS Seed Data

Create seed records only, not hardcoded logic:

- Tenant: MATOS.
- Primary domain: `matosets.com`.
- Company profile from MATOS legal/commercial details.
- Feature flags: inventory, sales documents, purchase orders, rental, attachments, notifications.
- Document sequences:
  - Quote: prefix `DEV`, pattern `DEV-{YYYY}-{SEQ4}`.
  - Invoice: prefix `FAC`, pattern `FAC-{YYYY}-{SEQ4}`.
  - Delivery note: prefix `BL`, pattern `BL-{YYYY}-{SEQ4}`.
  - Purchase order: prefix `BC`, pattern `BC-{YYYY}-{SEQ4}`.
- Document templates:
  - `DEVIS.xlsx` as quote template.
  - `FACTURE.xlsx` as invoice template.
  - `BL.xlsx` as delivery note template.
- Default roles and permissions.
