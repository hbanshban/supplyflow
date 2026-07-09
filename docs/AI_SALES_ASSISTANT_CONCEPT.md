# AI Sales Assistant Concept

## Purpose

The AI Sales Assistant is a future SupplyFlow module for helping sales teams answer customer requests, prepare quotations, and search product/stock information faster.

## MVP Placeholder Scope

This Sprint 2 placeholder is concept-only. It does not add model calls, API keys, production credentials, or automated customer messaging.

## Candidate Capabilities

- Summarize incoming customer quote requests.
- Suggest matching products from the catalog.
- Flag missing information before a quotation is created.
- Draft internal sales notes.
- Explain stock availability and alternatives.
- Help convert accepted requests into draft quotations.

## Guardrails

- Human approval is required before sending anything to customers.
- The assistant must respect tenant boundaries.
- The assistant must not expose purchase costs unless the user has permission.
- The assistant must not invent stock availability.
- All generated suggestions should be traceable to catalog, stock, request, or document data.

## Future Integration Points

- `customer_requests`
- `products`
- `stock_movements`
- `quotations`
- `customers`
- `audit_logs`
