# Teyrano Buyer App page map

Legend: P = page id · Build = which phase creates it · Auth · Source of data.

Honesty note: no buyer/listing backend exists, so every page below renders from the
typed sample file `src/data/sample.ts` (every row `is_sample: true`, `SAMPLE` badge,
`Estimate` figures). Pages marked "needs backend" are shipped as honest sample/stub
states, not working features, because the backend is not modified in this pass.

| P | Route | Page | Main components | Build | Auth | Data |
|---|---|---|---|---|---|---|
| P01 | #/ | Home (hero, search, categories, verified grid, map teaser, check showcase, cost teaser, cities, steps, agent band) | HeroSearch, CategoryRow, ListingCard, MapView, CostBreakdown, CityTile | D2 | public | sample.ts |
| P02 | #/search | Results: grid + map split, filters, sort, "Only what I can buy" | ListingCard, MapView, filters | D2 | public | sample.ts |
| P03 | #/home/:id-:slug | Listing detail: gallery, facts, 7 checks, PriceBox, can-I-buy, similar | Gallery, CheckRow, PriceBox, EligibilityChip | D2 | public | sample.ts |
| P05 | #/costs | Cost calculator (standalone) | CostBreakdown | D2 | public | pure cost fn |
| P06 | #/can-i-buy | Can-I-buy checker | EligibilityChip | D2 | public | pure eligibility fn |
| P23 | #/how-we-verify, #/about, #/partners, #/press, #/contact | Trust pages | content | D2 | public | static |
| P24 | #/help | FAQ | content | D2 | public | static |
| P25 | #/legal/:doc | Terms, Privacy, Cookies, Not-a-broker, Refund, Grievance | content | D2 | public | static |
| P26 | #/404, offline, error | System states | EmptyState | D1/D2 | public | static |
| P04 | #/buy/:city | City SEO page | CityTile, ListingCard | later (prerender/SEO) | public | sample |
| P07 | (modal) | Sign in + onboarding | Modal | needs backend | public | — |
| P08 | #/account | Profile, notifications, privacy | forms | needs backend | signed in | — |
| P09 | #/journey | Saved · Visits · Offers · Watch | ListingCard, status chips | needs backend | signed in | — |
| P10 | (modal) | Book a visit | Modal | needs backend | signed in | — |
| P11 | (modal) | Make an offer (escrow message) | Modal | needs backend | signed in | — |
| P12 | #/sell | Owner listing wizard | wizard | needs backend | owner | — |
| P13–P17 | #/pro/* | Agent onboarding/dashboard/listings/billing/import | various | needs backend | agent | — |
| P18–P22 | #/admin/* | Ops, safety, rules, agents, analytics | tables, charts | needs backend | admin | — |

Rule: a page is "done" only when it has loading, empty, error, signed-out and mobile
(375px) states, and matches `docs/DESIGN_BUYER.md`.
