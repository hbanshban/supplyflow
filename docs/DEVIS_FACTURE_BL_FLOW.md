# Devis, Facture, BL Flow

## Devis

Backend:

- `GET /api/v1/quotations`
- `GET /api/v1/quotations/:id`
- `POST /api/v1/quotations`
- `POST /api/v1/quotations/:id/send`
- `POST /api/v1/quotations/:id/accept`
- `POST /api/v1/quotations/:id/reject`
- `POST /api/v1/quotations/:id/convert-to-invoice`

Creation calculates totals server-side and generates a quotation number from `document_sequences`.

Frontend:

- `/admin/devis` lists DB quotations when API/auth are available.
- The create modal supports one initial line item for the MVP.
- After creation, the UI opens `/admin/documents/:id`.

## Facture

Backend:

- `GET /api/v1/invoices`
- `GET /api/v1/invoices/:id`
- Accepted quotations can be converted to invoices through the quotation route.
- Invoice numbers are generated from `document_sequences`.

Frontend:

- `/admin/factures` reads DB invoices when available.
- Printable invoice preview includes MATOS payment details from company settings/branding.

## Bon De Livraison

Backend:

- `GET /api/v1/delivery-notes`
- `GET /api/v1/delivery-notes/:id`
- `POST /api/v1/delivery-notes`

BL creation accepts `invoiceId` or `quotationId`, copies item descriptions/quantities, and omits prices.

Frontend:

- `/admin/bons-livraison` reads DB delivery notes when available.
- Printable BL preview has no price columns.

## Remaining Work

- Multi-line devis editor.
- UI actions for send/accept/reject/convert.
- Dedicated invoice and BL creation buttons.
- Payment tracking.
- Optional stock exit on delivered BL behind `stockExitTrigger`.
