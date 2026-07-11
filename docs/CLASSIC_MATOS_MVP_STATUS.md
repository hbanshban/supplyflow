# Classic MATOS MVP Status

This branch implements the classic ERP-light path in parallel with CAI validation.

> **Update 2026-07-10 (`feat/matos-demo-polish`):** the full classic flow was
> re-validated end-to-end against a real local DB (login → devis → send → accept →
> convert-to-invoice → BL, stock summary), fixed 10 merge-introduced TS build
> errors and a real 500→400 validation bug, and added regression tests
> (45 tests green). CAI stays hidden/OFF. See
> [demo/MATOS_IMPLEMENTATION_PROGRESS_FR.md](demo/MATOS_IMPLEMENTATION_PROGRESS_FR.md).

## Implemented

- Isolated branch/worktree: `feat/matos-classic-mvp`
- Local PostgreSQL via Docker Compose
- Prisma migrate/generate/validate path
- MATOS tenant bootstrap idempotency
- Local admin auth/RBAC MVP
- API-backed admin reads for:
  - products
  - customers
  - suppliers
  - stock movements and stock summary
  - quotations
  - invoices
  - delivery notes
  - company settings
- API-backed creation for:
  - products
  - customers
  - suppliers
  - quotations/devis
- Browser-print document preview for DB-backed quotations, invoices, and BLs where endpoints exist
- Deterministic AI/CAI assistant remains local-only and feature-flagged

## Demo Flow

1. Start Postgres.
2. Run Prisma migrate.
3. Bootstrap MATOS with local admin env vars.
4. Start API.
5. Start web.
6. Log in at `/admin/login`.
7. Create a customer.
8. Create a product.
9. Create a devis from `/admin/devis`.
10. Open the document preview and use browser print to PDF.

## Known Limitations

- Local MVP auth uses `localStorage`; production must use hardened sessions.
- Product/customer/supplier edit forms are not fully polished yet.
- Invoice conversion exists in the API from accepted quotations; full invoice UI actions are still light.
- BL creation endpoint exists from invoice or quotation; full BL UI creation action is still light.
- Stock adjustments are listed and summarized; adjustment modal still needs a write handler.
- Server-side PDF generation is intentionally deferred.
- WhatsApp API integration is intentionally not implemented.


---

## Mise à jour — branche feat/matos-demo-polish (juillet 2026)

Parcours classiques finalisés et vérifiés en base réelle. Voir
[demo/MATOS_DEMO_POLISH_CHANGES_FR.md](./demo/MATOS_DEMO_POLISH_CHANGES_FR.md) pour le détail :
validation API 400 (au lieu de 500), ajustement de stock, actions de statut facture,
livraison BL avec sortie de stock (idempotente), indicateurs de tableau de bord réels,
et flux public « Demande de devis » (voir [PUBLIC_INQUIRY_MVP.md](./PUBLIC_INQUIRY_MVP.md)).
CAI reste masqué et désactivé par défaut.
