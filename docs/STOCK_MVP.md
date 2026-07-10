# Stock MVP

## Principles

- Stock is derived from the movement ledger.
- Product rows do not store current stock directly.
- Invoice creation does not reduce stock.
- Preferred future stock exit trigger: delivered BL, controlled by config.

## Current Backend

- `GET /api/v1/stock-locations`
- `GET /api/v1/stock-movements`
- `POST /api/v1/stock-movements`
- `POST /api/v1/stock-movements/:id/void`
- `GET /api/v1/stock-movements/summary`

`summary` calculates current quantity per product by summing posted movements:

- inbound: `purchase_in`, `transfer_in`, `return_in`, `reservation_release`
- outbound: `sale_out`, `transfer_out`, `reservation`
- adjustment: raw signed quantity

## Current Frontend

- `/admin/stock`
- Reads movement journal from API when logged in.
- Reads stock summary from API when logged in.
- Shows low-stock warnings from movement-derived quantities.

## Remaining Work

- Wire stock adjustment modal to `POST /stock-movements`.
- Add explicit UI movement types:
  - initial stock
  - adjustment in
  - adjustment out
  - purchase in
  - delivery out
- Add delivered-BL stock exit behavior behind config.
