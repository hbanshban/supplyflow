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


---

## Mise à jour — branche feat/matos-demo-polish (juillet 2026)

Parcours classiques finalisés et vérifiés en base réelle. Voir
[demo/MATOS_DEMO_POLISH_CHANGES_FR.md](./demo/MATOS_DEMO_POLISH_CHANGES_FR.md) pour le détail :
validation API 400 (au lieu de 500), ajustement de stock, actions de statut facture,
livraison BL avec sortie de stock (idempotente), indicateurs de tableau de bord réels,
et flux public « Demande de devis » (voir [PUBLIC_INQUIRY_MVP.md](./PUBLIC_INQUIRY_MVP.md)).
CAI reste masqué et désactivé par défaut.
