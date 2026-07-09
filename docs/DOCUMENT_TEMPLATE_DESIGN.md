# Document Template Design — Devis / Facture / BL / BC

Source of truth: MATOS's existing Excel templates (`templates/matos/DEVIS.xlsx`,
`FACTURE.xlsx`, `BL.xlsx`). The web preview (`DocumentPreview.tsx`) reproduces their
structure; the future server-side PDF must render the **same HTML/CSS**.

## Anatomy (all four documents)

```
┌───────────────────────────────────────────────┐
│ [LOGO]                        DEVIS            │  ← title in brand primary color
│                               ┌──────────────┐ │
│                               │ DATE         │ │  ← meta box (top right)
│                               │ DEVIS N°     │ │
│                               │ CLIENT ID    │ │
│                               │ VALIDITÉ     │ │
│                               └──────────────┘ │
│ ┌───────────────┐  ┌───────────────────────┐  │
│ │ ETS MATOS      │  │ CLIENT / FOURNISSEUR  │  │  ← two info blocks
│ │ ADRESSE        │  │ NOM                   │  │
│ │ E-MAIL         │  │ ADRESSE               │  │
│ │ NIF            │  │ NIF                   │  │
│ │ TEL            │  │ TEL / INCOTERMS       │  │
│ └───────────────┘  └───────────────────────┘  │
│ ┌─────────────────────────────────────────┐   │
│ │ ITEM │ DESCRIPTION │ RÉF │ QTÉ │ PU │ PT │   │  ← item table, header row in
│ │  …   │     …       │  …  │  …  │  … │  … │   │    brand primary, filler rows
│ └─────────────────────────────────────────┘   │    to fixed height (à la Excel)
│                     TOTAL MRU  │   12 345      │
│                     TOTAL MRO  │  123 450      │  ← legacy display ×10 (config)
│ DÉLAI / INFORMATION DE PAIEMENT / notes        │
│ [signature client]        [signature MATOS]    │
│ footer: legal line (name, address, tel, NIF)   │
└───────────────────────────────────────────────┘
```

## Per-document differences

| Element | Devis | Facture | Bon de livraison | Bon de commande |
|---|---|---|---|---|
| Meta box extra | VALIDITÉ (jours) | COMMANDE N° | COMMANDE N° | — |
| Partner block | CLIENT | CLIENT | CLIENT | FOURNISSEUR |
| Price columns (PU/PT) | ✔ | ✔ | ✘ (quantités seulement) | ✔ |
| Totals MRU/MRO | ✔ | ✔ (TOTAL HT) | ✘ | ✔ |
| Payment info block (Banque/BPM, titulaire, n° compte) | ✘ | ✔ | ✘ | ✘ |
| DÉLAI line | ✔ | ✘ | ✘ | ✘ |
| INCOterms row | ✔ (si renseigné) | ✔ | ✔ | ✔ |
| Signature area | client + société | client + société | **réception client (nom, date, signature)** + société | société + fournisseur |

## Data → template mapping

Everything company-side comes from `branding.json`: legal name, address, email, NIF,
phones, bank block, currency + legacy factor, validity default. Nothing is hard-coded —
a different tenant gets its own header, colors, bank info automatically.

Document-side data is a `TradeDocument` (shared types): number, date, partner block,
lines (item / description / référence / qty / PU), status, orderRef, incoterms, notes.
Totals are **computed** (`documentTotalMru`), never stored in the mock.

## PDF strategy

- **Now:** browser print (`PrintButton` + `@media print` CSS in `globals.css`) — the
  preview page prints cleanly to A4/PDF, chrome hidden via `.no-print` and
  `.doc-print-area` visibility rules.
- **Later (API):** render the same React/HTML template with headless Chromium
  (Playwright) server-side, store the PDF immutably per document
  (see `docs/claude/MATOS_TECHNICAL_ARCHITECTURE.md` §3).
- Numbering patterns (`DEV-{YYYY}-{seq}` …) live in branding config; gap-free
  sequences are an API concern (`document_sequences`, row-locked).

## Open design points
1. Arabic/RTL version of documents (phase with AR locale).
2. Tax line (TVA) — currently HT only, matching existing templates; enable via config when clarified.
3. Credit note (avoir) layout — Option C.
4. Watermark "BROUILLON" for draft-status prints (nice-to-have).
