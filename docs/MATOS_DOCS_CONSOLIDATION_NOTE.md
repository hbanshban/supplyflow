# MATOS Docs Consolidation Note

## Context

The implementation project is now located at:

`C:\Users\mouls\Documents\Data\mouls\docs\Firma\EcoTras\Projects\Matos\supplyflow`

Previous Codex documentation was created in the wrong RecouvIA path:

`C:\Users\mouls\Documents\Data\mouls\docs\Firma\EcoTras\Projects\SNDE\RecouvIA\backend\docs\matos`

Those files were copied into this project for reference only. Nothing was deleted from RecouvIA.

## Claude-Originated Docs

The following files were already present in the correct MATOS project folder and are treated as Claude-originated planning/reference documents. They were copied to `docs/claude/`:

- `MATOS_DEVIS_OPTIONS_FR.md`
- `MATOS_FUNCTIONAL_SPEC.md`
- `MATOS_IMPLEMENTATION_ROADMAP.md`
- `MATOS_PROJECT_PROPOSAL_FR.md`
- `MATOS_TECHNICAL_ARCHITECTURE.md`

## Codex-Originated Docs

The following files were copied from the incorrect RecouvIA path into `docs/codex/`:

- `API_DESIGN.md`
- `DATABASE_SCHEMA.md`
- `GENERIC_SAAS_STRATEGY.md`
- `MVP_BACKLOG.md`
- `TECHNICAL_ARCHITECTURE.md`

## Templates

The MATOS document templates were copied into `templates/matos/`:

- `DEVIS.xlsx`
- `FACTURE.xlsx`
- `BL.xlsx`
- `logo.jpeg`

`hostinger.jpeg` was intentionally not copied because Hostinger credentials must not be used or exposed in this implementation foundation.

## Rule Going Forward

Use `supplyflow/` as the implementation root. Do not continue MATOS work inside the SNDE/RecouvIA path.
