# matosets.com — Website Content Audit (Sprint 2)

Audited July 2026. Purpose: identify what to reuse for the new SupplyFlow-based site.

## Pages found

| Page | URL | State |
|---|---|---|
| Home | https://matosets.com/ | English-only WordPress landing |
| About | https://matosets.com/about-us | Company story, founder mention |
| Services | https://matosets.com/services | 6 services + 4-step process |
| Contact | https://matosets.com/contact | Form, no visible phone/email on homepage |

No catalog, no rental page, no French/Arabic versions, no legal/privacy page.

## Text content worth reusing (translated/adapted to French)

- **Positioning:** "reliable industrial supplies, spare parts and logistics solutions for the mining, oil and energy sectors" (since 2014, Nouakchott, West Africa) → reused as the FR hero/intro baseline.
- **Six services:** industrial & mining spare parts · piping & technical materials · lubricants, tires & batteries · procurement & project logistics · local stock & fast delivery · technical support → reused as the services grid (translated in `docs/MATOS_PUBLIC_SITE_COPY_FR.md`).
- **4-step process** (needs assessment → sourcing → logistics → follow-up) → reused on À propos ("Notre méthode").
- **"Why choose Matos"** bullets → adapted, with unverifiable superlatives removed.

## Rewritten rather than reused

- All copy translated to **French first** (site was English-only).
- Marketing claims toned down: no "best/leading/#1", no client names without authorization.
- Contact details surfaced site-wide (the old homepage hid phone/email).

## Replaced

- WordPress theme/layout → new Next.js site (hero, domain cards, category strip, CTA band).
- Old JPEG logo usage → refreshed logo set (`assets/brand/matos/`).

## Images found and copied

Source: MATOS's own WordPress uploads (`matosets.com/wp-content/uploads/2025/11/`).
Originals archived in `assets/source/matosets/`; curated, resized, renamed copies in
`apps/web/public/images/matos/` (no hotlinking).

| Source file | Curated name | Content | Used on |
|---|---|---|---|
| 2-1.jpg | pipes-banner.jpg | Steel pipes | Home domain card, Services |
| 2.jpg | mining-site.jpg | Aerial mining site | Hero background, À propos |
| 3.jpg | haul-truck.jpg | Haul truck in mine | Location banner, Home card |
| 4.jpg | procurement-team.jpg | Planning/blueprint table | (reserve) |
| 5-1.jpg | warehouse-logistics.jpg | Warehouse worker | Home, Services, À propos |
| 5-2.jpg | warehouse-forklift.jpg | Forklift in warehouse | Home "Pourquoi" |
| Diseno…-1.jpg | partnership.jpg | Handshake | À propos |
| Diseno…-10.jpg | mining-operations.jpg | Miner overlooking pit | Home card, Services |
| Diseno…-11.jpg | field-inspection.jpg | Technical field inspection | Home, Services |
| Diseno…-8.jpg | port-logistics.jpg | Port containers | Home card, Services |
| Diseno…-9.jpg | heavy-tires.jpg | Haul-truck tires close-up | CTA band, Services |
| Imagen1.jpg | auto-parts.jpg | Car suspension parts | Home "Pièces automobiles" card |
| Matos-ETS-800-x-800-px-1.svg | (archived only) | **Alternative navy/blue MATOS wordmark** used on the current site | not used — see open question |

Not curated: `Diseno…-12.jpg` (generic coding stock, off-topic), `Diseno…-13.jpg` ("Contact us" keyboard key, dated stock look). `3-1.jpg` failed to download (thumbnail variant; full-size 3.jpg retrieved).

### ⚠ Licensing note
These images appear to be **stock photos** (Canva-style exports) chosen by whoever built the
WordPress site. They are reused here on MATOS's own behalf, for the replacement of their own
site, which is the safest possible reuse — but MATOS should confirm they hold the license
(e.g., Canva Pro of their web agency). Real photos of MATOS's warehouse, counter, stock and
equipment would be both safer and far more convincing — requested below.

## Missing content needed from the client

1. **Logo decision** — the website currently uses a *navy/light-blue* "MATOS" wordmark (SVG),
   while documents use the classic red/yellow/blue oval. Which identity is the official one
   going forward? (Sprint 2 refreshed the classic oval as instructed.)
2. Real photos: storefront/warehouse/counter, team, rental fleet, delivered orders.
3. Product list with references for the initial catalog (import template available).
4. Rental fleet list (machines, specs, availability).
5. Founder/team bios + photo authorization for À propos.
6. Confirmation of opening hours, and of `contact@matosets.com` as public email.
7. Stock-photo license confirmation (see above).
8. Any client references/logos we are allowed to display.
