# SupplyFlow — Functional Specification
**Working title:** SupplyFlow (candidates: TradeOps, StockFlow, SupplyFlow — final name TBD, trademark/domain check required)
**First tenant:** ETS MATOS FOURNITURES (matosets.com)
**Version:** 0.1 — proposal stage, July 2026

## 1. Product vision

A **generic, configurable commerce & stock management platform** for spare-parts dealers, retail/wholesale traders, and equipment-rental businesses. One codebase; each client (tenant) gets their own configuration: branding, company identity, roles, document templates, enabled modules, currencies, languages.

MATOS is the first deployment. Nothing MATOS-specific may be hard-coded: everything below marked ⚙ is tenant configuration.

### Genericity principles
- **Company config over code:** name, logo, address, NIF, phones, bank details, footer texts ⚙.
- **Module flags:** rental, purchasing, e-commerce catalog, customer portal can each be switched on/off ⚙.
- **Document templates:** header/footer, field labels, numbering scheme, currencies are template data, not code ⚙.
- **Role definitions:** roles are named permission sets stored in DB; the 5 MATOS roles are seed data, not enums.
- **i18n everywhere:** UI strings and catalog content translatable (FR/EN at launch; AR = RTL support planned) ⚙.
- **Deployment model:** MVP = single-tenant instance per client (cheapest, isolated). Schema carries `tenant_id` from day one so a multi-tenant SaaS mode remains possible without migration pain.

## 2. Actors and roles (MATOS seed configuration)

| Permission area | Super Admin | Manager | Comptable | Resp. Magasin | Agent commercial |
|---|---|---|---|---|---|
| Company settings, modules, templates | CRUD | read | — | — | — |
| Users & roles | CRUD | read | — | — | — |
| Products & categories | CRUD | CRUD | read | CRUD | read |
| Stock movements / adjustments | CRUD | CRUD | read | CRUD | read |
| Customers | CRUD | CRUD | read | read | CRUD |
| Suppliers & purchase orders (BC) | CRUD | CRUD | read | CRUD | — |
| Devis (quotations) | CRUD | CRUD + validate | read | read | create/edit own |
| Factures (invoices) | CRUD | CRUD | CRUD + payments | read | read own |
| Bons de livraison (BL) | CRUD | CRUD | read | create/confirm | read |
| Rental equipment & bookings | CRUD | CRUD | read (billing) | availability | CRUD |
| Website content & inquiries | CRUD | CRUD | — | — | respond |
| Dashboard | full | full | finance | stock | own sales |
| Audit log | read | read | — | — | — |

Rules: permissions are checked server-side per endpoint; UI hides what a role can't do. "Own" = records where the user is the assigned salesperson.

## 3. Modules

### 3.1 Company configuration ⚙
Legal identity (name, address, NIF, RC, phones, emails), logo, bank accounts (e.g., BPM — N° 1002949 as in current FACTURE template), currencies (primary **MRU**, optional legacy **MRO** display ×10 as in current templates), default VAT/tax settings, document numbering patterns (e.g., `DEV-{YYYY}-{seq}`), enabled modules, languages.

### 3.2 Users & roles
CRUD users (~10 at MATOS), assign role, activate/deactivate, force password reset, last-login visibility. Roles = named permission sets (see §2), editable by Super Admin.

### 3.3 Products & categories
- Product: SKU/reference, name (multilingual), description, category (tree), brand, compatible machines/vehicles (free tags), unit, purchase price, selling price, min-stock threshold, photos, published-on-website flag, price-visibility flag (public / on request).
- Categories: hierarchical (e.g., Pièces moteur > Filtres), per-category image for website.
- Bulk import/export via Excel (template provided).

### 3.4 Stock
- Multi-location capable (MVP: 1 warehouse ⚙).
- Movements: IN (purchase reception), OUT (delivery/BL), ADJUST (inventory correction, reason required). Every movement is journaled — stock level is always derivable.
- Low-stock alerts (dashboard + optional email).
- Stock valuation (purchase price based) for Comptable/Manager.

### 3.5 Suppliers & purchase orders (Bon de commande)
Supplier directory (contacts, terms). BC lifecycle: `draft → sent → partially received → received → closed/cancelled`. Reception creates stock IN movements. PDF export.

### 3.6 Customers
Companies and individuals: name, NIF, addresses, contacts, assigned salesperson, notes, document history (devis/factures/BL/bookings), outstanding balance.

### 3.7 Sales pipeline
`Inquiry (website/WhatsApp/phone) → Devis → [validation] → Bon de commande client (optional) → BL → Facture → Payment`.
Each document can be created from the previous one (lines carried over). Statuses drive the pipeline board on the dashboard.

### 3.8 Devis (quotation)
Fields mirror the existing DEVIS.xlsx: date, devis n°, client, validity (days), INCOterms, lines (item, description, reference, qty, unit price, total), total MRU (+ MRO display), delivery delay note, additional information. Statuses: `draft → sent → accepted / rejected / expired`. Accepted devis → one-click convert to facture and/or BL. PDF matches MATOS layout ⚙.

### 3.9 Facture (invoice)
Mirrors FACTURE.xlsx: adds commande n°, payment information block (bank, account holder, account n°), totals HT (+ tax line if enabled ⚙). Statuses: `draft → sent → partially paid → paid → cancelled`. Payments recorded manually by Comptable (date, amount, method: cash / bank transfer / Bankily / cheque — list ⚙). No online payment in MVP.

### 3.10 Bon de livraison (BL)
Mirrors BL.xlsx: no prices, quantities + references, linked commande/facture, signature area on PDF. Confirming a BL posts stock OUT movements. Statuses: `draft → delivered → signed`.

### 3.11 Rental equipment & bookings
- Equipment registry: name, category, photos, specs, daily/weekly/monthly rate ⚙, status (available / rented / maintenance).
- Booking request (from website or manual): equipment, period, customer, site/location.
- Booking lifecycle: `requested → confirmed → active → returned → invoiced`.
- Availability calendar; conflicts prevented.
- Rental invoice generated from booking (Option C: pro-rata, deposits, late fees).

### 3.12 Website (public)
- FR/EN (AR-ready), pages: home, about, services, products catalog (search + category filters), rental equipment, contact.
- Product/equipment detail pages with "Demander un devis" / "Réserver" buttons feeding structured inquiries into the admin.
- Contact + inquiry forms (anti-spam), WhatsApp click-to-chat (`wa.me` deep link with pre-filled message — practical, no API dependency).
- SEO: meta, sitemap, structured data; reuse existing site's copy as content baseline.

### 3.13 Inquiries inbox
All website submissions (contact, devis request, booking request) land in an admin inbox: assign to salesperson, convert to customer + devis/booking, status `new → in progress → converted / closed`. Email notification to a configurable address ⚙ on each submission.

### 3.14 Dashboard
Per-role home: sales this month, devis pipeline by status, unpaid invoices & aging, low-stock items, active/upcoming rentals, recent inquiries. Advanced analytics (trends, top products, salesperson performance) = Option C.

### 3.15 Audit log
Who did what when: logins, document create/update/status changes, stock adjustments, permission changes. Read-only for Super Admin/Manager. Retention ⚙.

### 3.16 Documents & exports
- PDF for devis/facture/BL/BC, layout templated per tenant ⚙, inspired by the existing Excel templates (logo header, company block left / client block right, lines table, totals, footer).
- Excel export of any list view (products, stock, customers, invoices…).
- Generated documents stored and re-downloadable (immutable once sent).

### 3.17 Notifications
Email (SMTP): new inquiry, devis sent to customer (PDF attached), booking confirmations, low-stock digest (optional). WhatsApp outbound = deep links only in MVP; WhatsApp Business API = later phase (cost/approval process, estimate to be validated).

### 3.18 Customer portal / PWA (later — Option C)
Customer login: browse catalog, request quotes, track devis/order/booking status, download documents. Built as PWA (installable, offline-tolerant) on app.matosets.com; native wrapper possible later.

## 4. Key business rules
1. Document numbers are sequential per type per year, gap-free for factures; numbering pattern ⚙.
2. A facture becomes immutable once marked `sent`; corrections via credit note (avoir) — Option C — or cancellation with reason (audited).
3. Stock never edited directly — only via movements.
4. Prices on website respect the per-product visibility flag.
5. Currency: MRU primary; MRO display is a computed convenience (×10) shown on documents as today ⚙.
6. All destructive actions are soft-delete + audit-logged.

## 5. Non-functional requirements
- **Languages:** UI FR + EN at launch; architecture RTL-ready for AR.
- **Performance:** admin usable on modest connections (paginated lists, lightweight payloads).
- **Security:** RBAC server-side, hashed passwords (argon2/bcrypt), HTTPS only, rate-limited public forms, session/JWT expiry.
- **Backups:** nightly DB + uploaded files, retention ≥ 14 days, restore procedure documented and tested.
- **Availability target:** business-hours availability; single-server deployment accepted for MVP (see architecture doc for the free-server risk).
- **Data ownership:** all data exportable (Excel/SQL dump) — client owns their data.
