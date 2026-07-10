# Document Print MVP

SupplyFlow uses browser print for MVP PDF output.

## Chosen Approach

Browser print/PDF is implemented now. Server-side PDF generation is deferred.

Why:

- Fastest reliable MVP path.
- Lets MATOS preview documents immediately.
- Avoids premature PDF infrastructure while templates are still evolving.

## Documents

Printable preview supports:

- Devis
- Facture
- Bon de livraison
- Bon de commande demo fallback

The preview includes:

- MATOS logo
- company name, address, phone, email
- NIF when configured
- document number and date
- customer/supplier block
- item table
- totals in MRU
- legacy MRO display where configured
- payment block on invoices
- BL without prices
- signature areas
- footer

## Usage

Open `/admin/documents/:id` and use the print button.

In the browser print dialog, choose "Save as PDF".

## Remaining Work

- Server-side PDF endpoint.
- Template versioning.
- Stored generated PDFs.
- Email attachment workflow.
