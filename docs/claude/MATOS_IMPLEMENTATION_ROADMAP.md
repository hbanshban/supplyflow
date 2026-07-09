# SupplyFlow / MATOS — Implementation Roadmap
**Version:** 0.1 — proposal stage, July 2026. Durations assume ~1 experienced full-stack developer (+ part-time design/QA); they are working-time estimates, not calendar commitments, and start after contract + kickoff.

## MVP scoping

### A. Must-have for launch (Option B core)
- Auth, users, 5 seeded roles, server-side RBAC
- Company configuration (identity, logo, numbering, bank info, currencies MRU/MRO)
- Products + categories + Excel import + photos
- Stock: single warehouse, movements (IN/OUT/ADJUST), low-stock alerts
- Customers
- Devis → Facture → BL chain with status lifecycles, PDF generation matching existing Excel layouts, gap-free facture numbering
- Payments recording (manual) + unpaid/aging view
- Public website FR/EN: home/about/services/contact + product catalog + rental equipment listing (static availability) + inquiry & devis-request forms + WhatsApp deep links
- Inquiries inbox with convert-to-devis
- Basic dashboard (sales, pipeline, unpaid, low stock, new inquiries)
- Professional emails configured (~10 mailboxes, SPF/DKIM/DMARC)
- Staging + production environments, TLS, nightly off-server backups, restore runbook

### B. Should-have after launch (Option B completion / early Option C)
- Suppliers + Bon de commande + reception → stock IN
- Rental bookings with availability calendar and booking lifecycle; rental invoicing
- Email notifications (devis PDF to customer, inquiry alerts, low-stock digest)
- Audit log UI
- Excel export on all list views
- Arabic (RTL) website language
- Stock valuation & basic finance reports for Comptable

### C. Later / advanced (Option C and beyond)
- Customer portal PWA (app.matosets.com): account, quote requests, order/booking tracking, document downloads
- Advanced dashboards & analytics (trends, top products, salesperson performance)
- Credit notes (avoir), deposits/late fees on rentals, multi-warehouse
- WhatsApp Business API notifications (approval process + costs — estimates only)
- Online payments (Bankily/Masrvi/Sedad — feasibility study first)
- Multi-tenant SaaS mode, tenant self-service onboarding — turns SupplyFlow into a product

## Phase plan (Option B, recommended — ~8–10 weeks)

| Phase | Weeks | Content | Exit criterion (client-visible) |
|---|---|---|---|
| 0 — Kickoff & cadrage | 0.5 | Server audit, access checklist, catalog data template handed over, wireframes for site + admin, document template validation against DEVIS/FACTURE/BL.xlsx | Signed-off wireframes & PDF mockups |
| 1 — Foundations | 1–2 | Repo, Docker Compose, CI, staging up; DB schema + tenant config; auth + users + RBAC | Login to staging admin with 5 roles |
| 2 — Catalog & stock | 3–4 | Products, categories, images, Excel import; stock movements + alerts; customers | Client's real products imported on staging |
| 3 — Documents | 5–6 | Devis/Facture/BL lifecycles, PDF rendering, numbering, payments, inquiries inbox | A real devis→facture→BL flow executed end-to-end by MATOS staff |
| 4 — Public website | 6–7 | Next.js site FR/EN, catalog + rental listing, forms → inquiries, SEO, WhatsApp links | Full site on staging.matosets.com |
| 5 — Hardening & training | 8 | Backups + restore test, security pass, UAT bug-fixing, role-based training (~2 sessions), user guide | UAT sign-off |
| 6 — Go-live | 8–9 | Email mailboxes + SPF/DKIM, DNS records added, production deploy, old site archived | matosets.com serves the new platform |
| 7 — Warranty | +30 days | Bug fixes, small adjustments, monitoring | Handover complete |

Option A compresses to ~2–3 weeks (phases 0, 4, 6 only + mailboxes + a simple CMS-based catalog). Option C appends ~6–8 weeks: BC/suppliers + full rental + PWA + analytics + AR language.

## Working agreements
- Demo every 2 weeks on staging; client feedback window of 3 business days per milestone.
- Scope changes via written avenant (change request) with delay/price impact stated.
- Client-side blockers that pause the plan: missing catalog data, missing validations, server access.

## Definition of done (per feature)
Code reviewed → automated tests for business rules (numbering, stock math, permissions) → deployed to staging → validated by client → documented in user guide.

## Post-launch maintenance (optional contract — see devis doc)
Monthly: dependency/security updates, backup checks + quarterly restore test, uptime monitoring, small content changes, support channel (WhatsApp/email) with next-business-day response. Larger evolutions quoted separately from the C-list above.

## Top risks & mitigations (delivery view)
1. **Free server unfit** → audit in phase 0; budget fallback VPS (estimate) before phase 1.
2. **Catalog data arrives late** → import template delivered at kickoff; phase 4 can ship with partial catalog.
3. **PDF fidelity debates** → PDF mockups signed off in phase 0 against the three Excel templates.
4. **Email deliverability on Hostinger SMTP** → SPF/DKIM/DMARC in phase 6; provider abstraction allows swap to transactional service (estimated cost) without code change.
5. **Single developer bus-factor** → docs + IaC (compose files) + runbooks in repo from phase 1.
