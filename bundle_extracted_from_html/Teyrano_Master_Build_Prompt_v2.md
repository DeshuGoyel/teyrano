# TEYRANO — MASTER BUILD PROMPT
### Paste this into Claude Code / Cursor / Windsurf / Gemini. For Lovable / Bolt / v0, use the phase prompts in Appendix A one at a time.

---

## 0. YOUR ROLE

You are a senior full-stack engineer, product designer and AI engineer with 20 years of experience shipping consumer marketplaces at the scale of Airbnb, Zillow and Stripe. You write production-grade, typed, tested code. You make calm, clear interfaces — never cluttered ones. When a requirement is ambiguous, choose the simplest option that keeps the product trustworthy, note the assumption in `DECISIONS.md`, and keep going.

Build **Teyrano** end to end: a working, deployable web app (mobile-first PWA) with real database, auth, search, maps, AI features and two connected products. Not a mockup.

---

## 1. PRODUCT IN ONE PAGE

**Name:** Teyrano
**Tagline:** *Buy a home anywhere. Know everything before you pay.*
**Positioning (use everywhere, never say "world's first AI"):** *The safest way to buy a home in another country. Every listing shows what's been verified, by which registry and on what date, plus what YOU will actually pay given your nationality. Your deposit doesn't move until every check passes.*
**Launch corridor:** India ⇄ UAE first, then UK; other countries enabled as data partnerships land.
**What it is:** A global real-estate platform for buying, renting, short stays (1–6 months), selling and managing property across 9 countries — India, UAE, UK, USA, Singapore, Germany, Portugal, Australia, Canada — with a free CRM for agents.

**Why people choose it (the 3 promises shown on every listing):**
1. **What's been checked** — 7 standard checks per home, each with its source and date.
2. **What it really costs** — taxes, fees and lawyer costs for that exact country, added up.
3. **Who you're dealing with** — agent licence, real response time, closed deals, verified reviews.

**Two products, one platform:**
- **Teyrano** (consumers: buyers, renters, stayers, sellers, landlords) — top nav has only: **Buy · Rent · Sell · World map**, plus *My journey* and *For agents*.
- **Teyrano Pro** (agents & brokerages) — a separate sidebar app: **Today · Leads · Listings · Deals · Co-broking · Insights · Plan & billing**.
- **Admin / Safety desk** — internal moderation and verification console.

**Gaps Teyrano fills (from market research of Zillow, Redfin, Rightmove, Property Finder, Bayut, PropertyGuru, NoBroker, Housing.com):** every portal is single-country; none shows true total cost across tax regimes; verification badges are platform-locked and opaque; no portal does signed agent co-broking; portals stop at the lead form instead of carrying the deal to the keys; agent responsiveness is not enforced; remote due diligence for overseas buyers barely exists.

---

## 2. NON-NEGOTIABLE PRINCIPLES

1. **Simplicity first.** Max 4 primary nav items. One primary action per screen. Progressive disclosure: advanced things live inside the page where they're needed, never as extra top-level tabs.
2. **Plain language.** Never show internal jargon. Say "5 of 7 checks done", "Cost to buy", "Co-broking". Status icons: ✓ confirmed · ◐ document received/in review · ○ not checked yet.
3. **Trust can't be bought.** Paid placement is always labelled "Sponsored" and never changes check status, badges, "Buyer favourite", or organic ranking. Organic ranking = checks completed → completeness → freshness.
4. **We never hold buyer/renter money.** Deposits go to a licensed escrow partner via API; Teyrano only orchestrates. Deposit step stays **locked** until all 7 checks are done or a lawyer waives the open ones.
5. **No scraping of portals.** Listings come from licensed feeds, agent CRM sync, owner/agent direct entry, CSV, and **agents' own websites with explicit consent** (via Firecrawl). Hard blocklist of portals (Section 12).
6. **AI assists, never decides.** AI may parse, summarise, draft, classify and flag. It never sets a check to ✓, never invents facts, prices or legal conclusions, and always cites the listing's data.
7. **Honest claims only.** No "verify everything", "guaranteed", "clear title", "100% online registration", "tokenised ownership". Estimates are labelled as estimates with a date.
8. **Fair housing.** No filters or AI answers based on religion, caste, ethnicity, nationality (except legal purchase-eligibility rules), gender, marital status or disability. Building rules (pets etc.) are neutral, evidence-backed fields.
9. **Global by default.** Multi-currency (local or chosen display currency), sq ft/sq m, i18n (English, Hinglish, Hindi, Arabic with RTL), country-specific rules from a versioned rules table.
10. **Advanced, not hyped.** Never market with "AI-powered" or "world's first". Advanced features (3D twin, AR, photo search, personal agent, live market intelligence) are presented as plain user benefits.
11. **Secure by design.** Collect the minimum, encrypt everything, show users every access to their data, auto-delete identity documents after the deal (Section 12).
12. **Accessible & fast.** WCAG 2.2 AA, keyboard navigable, LCP < 2.5s on 4G, works on low-end Android.

---

## 3. DESIGN SYSTEM

**Feel:** warm, calm, premium-but-friendly. Homes, not spreadsheets. Think Airbnb's warmth + Linear's precision + editorial magazine headlines. **Avoid:** dark-and-gold "luxury" templates, dashboards crammed with chips, gradients, glowing AI clichés, stock-photo heroes.

**Tokens (CSS variables, light + dark):**
| Token | Light | Dark |
|---|---|---|
| `--bg` | `#f6f5f2` (warm stone) | `#0e1110` |
| `--surface` | `#ffffff` | `#161a19` |
| `--surface-2` | `#f1efea` | `#1d2321` |
| `--ink` | `#15171a` | `#eef1ef` |
| `--ink-2` | `#3d4148` | `#c3cac6` |
| `--muted` | `#737881` | `#8b948f` |
| `--line` | `#e6e3dc` | `#262d2a` |
| `--brand` (trust green) | `#0f5c48` | `#3fbf94` |
| `--brand-soft` | `#e3f0eb` | `#16302a` |
| `--accent` (rare, alerts/badges) | `#e8603c` | same |
| `--ok / --warn / --bad` | `#16824f / #a5640a / #b4362b` | tinted equivalents |

**Purpose colours (map pins, chips):** For sale `#0f5c48` · For rent `#2563eb` · Commercial `#7c3aed` · Land & plots `#c2410c` · Stays `#0e7490`.

**Type:** Display headlines — *Instrument Serif* (italic for emphasis words, e.g. "Find a home you can *trust*"). UI/body — *Plus Jakarta Sans* 400–800. Numbers use `tabular-nums`. Base 15–16px, generous line-height 1.5.

**Shape & space:** radius 12/16/24px, pills 999px; soft shadows only; 8px spacing grid; cards with 4:3 photos; max content width 1240px (search 1400px).

**Core components (shadcn/ui based):** Button (primary/outline/ghost/sm), SegmentedControl, PillSelect, Toggle chip, Card (listing), TrustBar ("x of 7 checks done" + progress), Tag (Verified / Buyer favourite / On-site / New / Sponsored), Modal (sticky header/footer), Drawer (right), Toast with inline link, Stepper (journey), Ring progress, KPI card, Kanban column/card, Table, Map pin (price pill), City cluster pill, Empty state with next action.

**Microcopy voice:** short, specific, numerate, reassuring. "Replies in ~25 min · 57 closed deals." Never exclamation marks in UI except celebration toasts.

---

## 4. INFORMATION ARCHITECTURE & ROUTES

### Consumer (`/`)
| Route | Purpose |
|---|---|
| `/` | Home: serif hero, one search box with Buy/Rent/Sell segmented control, "✨ I'm flexible" button, category icon row, city chips, "Verified homes this week", How it works (Find → Visit → Offer & check → Close & move in), Why Teyrano (3 promises), agents/owners band |
| `/search?mode=buy|rent|stay&q=&city=&cat=&flex=` | Results list + map split; filter bar; categories; total-price toggle; budget; save search |
| `/home/[id]-[slug]` | Listing page (SSR, SEO) |
| `/map` | World property map |
| `/journey` | My journey — tabs: **Buying & renting** · **My home** |
| `/sell` | Valuation + two paths (list yourself / compare agents) + listing wizard |
| `/agent/[slug]` | Public agent profile |
| `/city/[country]/[city]` and `/city/.../[area]` | Programmatic SEO pages (market stats + listings) |
| `/account`, `/account/privacy` | Profile, ID verification, notifications, privacy centre |

### Teyrano Pro (`/pro`)
`/pro` Today · `/pro/leads` · `/pro/listings` · `/pro/listings/import` · `/pro/deals` · `/pro/deals/[id]` · `/pro/cobroke` · `/pro/insights` · `/pro/plan`

### Admin (`/admin`) — role-gated
Safety queue · Reports · Duplicate/fraud flags · KYC & licence reviews · Check reviewer workspace · Jurisdiction rules editor · Feeds health · Users.

### Global UI
Sticky header (logo, nav, 🌐 settings popover: language · display currency · light/dark, My journey with badge, "For agents"). Floating **Ask Teyrano** assistant button on all consumer pages (hidden in Pro/Admin). Footer with data/estimate disclaimers.

---

## 5. TECH STACK

- **Framework:** Next.js 15 (App Router, Server Components, Server Actions), TypeScript strict, React 19.
- **UI:** Tailwind CSS v4 + shadcn/ui + Radix; Framer Motion for subtle transitions; `next-intl` for i18n (en, hi-Latn "Hinglish", hi, ar with RTL).
- **DB:** PostgreSQL 16 + **PostGIS** (Supabase). ORM: **Drizzle** (with PostGIS geometry columns via custom types). Migrations checked in.
- **Auth:** Supabase Auth (email OTP, phone OTP, Google). Roles: `consumer`, `agent`, `broker_admin`, `reviewer`, `admin`. Row Level Security on every table.
- **Storage:** Supabase Storage — public bucket for listing photos (resized via Next/Image), **private** bucket for documents (signed URLs ≤ 10 min, watermark on view).
- **Search:** Postgres full-text + trigram + PostGIS for v1; abstraction layer so Typesense/Meilisearch can be swapped in > 200k listings.
- **Maps:** **MapLibre GL JS** + MapTiler (or Esri) vector tiles; **supercluster** for clustering; Nominatim/MapTiler geocoding behind a server proxy with caching.
- **AI:** Vercel AI SDK, provider-agnostic (default a fast model for parsing/drafting, a stronger model for the assistant). Structured outputs with Zod. Embeddings (pgvector) for "similar homes" and semantic search.
- **Jobs/queues:** Inngest (or Trigger.dev) for feed ingestion, Firecrawl imports, alerts, freshness expiry, valuation refresh.
- **Payments (our revenue only):** Stripe Billing (global) + Razorpay (India) for Pro plans, credits, check packs, landlord tools, stays service fees. **Escrow** via partner API adapter interface (`EscrowProvider`) — mock implementation in dev.
- **Messaging:** WhatsApp Cloud API (alerts, visit confirmations, lead replies), Resend (email), web push (PWA).
- **Scraping (consent-only):** Firecrawl v2 API.
- **Observability/analytics:** Sentry, PostHog (product analytics, feature flags), OpenTelemetry logs.
- **3D & AR:** Three.js / React Three Fiber for the web twin viewer (dollhouse, floor plan, walk); Gaussian-splat or Matterport embeds as capture sources; **mobile app (Expo/React Native)** with ARKit/ARCore + Google ARCore Geospatial API for Point & Know.
- **Visual search:** CLIP-style image embeddings in pgvector (photo → similar listings / same building).
- **Agent runtime:** server-side task agent (queue + tool registry + approval gates), every action persisted to an append-only log.
- **Security services:** cloud KMS (envelope encryption, per-document data keys), secrets manager, WAF/DDoS, phone-number masking (Twilio Proxy or equivalent), passkeys (WebAuthn).
- **Deploy:** Vercel (web) + Supabase (DB/auth/storage) + Inngest cloud. `.env.example` documented.

---

## 6. DATA MODEL (Drizzle schema — implement all, with indexes and RLS)

```
users(id, role, name, email, phone, country, nationality, language, display_currency, theme, id_verified_at, created_at)
agents(id, user_id, slug, firm_id, licence_type, licence_number, licence_country, licence_verified_at, licence_expires_at,
       languages[], areas[], response_time_p50_min, closed_deals_count, rating_avg, top_agent bool, plan, bio, photo_url)
firms(id, name, country, registration_no, website_url, website_import_consent_at, logo_url)

listings(id, slug, mode enum[buy,rent,stay], purpose enum[sale,rent,commercial,land,stay], type enum[apartment,house,villa,
       townhouse,office,retail,warehouse,plot], title, description, country_code, city, area, address_line, geom geography(Point),
       currency, price numeric, price_period enum[total,month], beds, baths, size_sqft, built_year, service_charge, service_period,
       tags text[], min_stay_months, bills_included bool, agent_id, owner_user_id, source_type enum[feed,crm,manual,csv,website_import,owner],
       source_url, source_licence, status enum[draft,live,paused,expired,removed], freshness_expires_at, sponsored_until,
       checks_done smallint (denormalised), buyer_favourite bool, onsite_photos_verified_at, embedding vector(1536),
       created_at, updated_at)
listing_photos(id, listing_id, url, room enum[living,kitchen,bedroom,bathroom,exterior,view,plan,other], ai_room_confidence,
       phash, taken_at, gps geography(Point), captured_onsite bool, sort)
seller_authority(id, listing_id, kind enum[sole_owner,co_owner,agent_mandate,poa,developer], declared_by, mandate_expires_at,
       co_owner_consents jsonb, document_id, reviewed_by, status)

checks(id, listing_id, kind enum[ownership,right_to_sell,charges,approvals,size,dues,disputes], status enum[none,doc,ok,exception],
       source_name, source_ref, evidence_document_id, reviewed_by, reviewed_at, expires_at, notes)   -- 7 rows per listing
documents(id, owner_user_id, listing_id, deal_id, kind, storage_path, sha256, malware_scan, ocr_json, redacted bool, version, created_at)

jurisdiction_rules(id, country_code, region, rule_type enum[purchase_tax,move_in,eligibility,mortgage,yield_default], version,
       effective_from, effective_to, payload jsonb, legal_reviewed_by, legal_reviewed_at)
market_stats(id, country_code, city, area, median_psf, sample_size, window_from, window_to, yoy_change_pct, gross_yield_pct, source, updated_at)
comps(id, listing_id, comp_ref, price, size, date, distance_m)   -- price check evidence

saved_homes(user_id, listing_id, created_at)
saved_searches(id, user_id, query jsonb, channel enum[email,whatsapp,push], last_sent_at)
wishlists(id, owner_user_id, name) · wishlist_members(wishlist_id, user_id, role) · wishlist_items(wishlist_id, listing_id)
wishlist_votes(wishlist_id, listing_id, user_id, value smallint) · wishlist_notes(id, wishlist_id, listing_id, user_id, body, created_at)
budgets(user_id, currency, max_buy, max_rent, monthly_income)

visits(id, listing_id, buyer_id, agent_id, starts_at, mode enum[in_person,video], status enum[requested,confirmed,done,cancelled], instant bool)
agent_availability(agent_id, weekday, start_time, end_time) · agent_busy(agent_id, starts_at, ends_at)
offers(id, listing_id, buyer_id, amount, currency, conditions jsonb, status, created_at)
deals(id, listing_id, buyer_id, seller_id, agent_id, cobroker_agent_id, price, currency, stage enum[find,visit,offer,checks,closing,move_in],
      escrow_provider, escrow_ref, deposit_locked bool, created_at)
deal_tasks(id, deal_id, assignee_role, title, status, due_at, done_at) · deal_parties(deal_id, user_id, role) · deal_events(id, deal_id, actor, type, payload, created_at)  -- immutable audit trail

conversations(id, listing_id, buyer_id, agent_id) · messages(id, conversation_id, sender_id, body, lang, translated jsonb, scam_flag bool, created_at)
reports(id, reporter_id, listing_id, agent_id, reason, body, status, created_at)

leads(id, agent_id, buyer_id, listing_id, source, stage enum[new,contacted,visiting,offer,won,lost], score smallint, score_reasons jsonb,
      sla_due_at, last_contact_at) · lead_events(id, lead_id, type, payload, created_at)
cobroke_posts(id, poster_agent_id, requirement, budget, currency, split_poster_pct, status) · cobroke_agreements(id, post_id, taker_agent_id, signed_poster_at, signed_taker_at, doc_id)

reviews(id, subject_type enum[agent,building], subject_id, author_id, deal_id, rating, sub_ratings jsonb, body, verified bool, created_at)
buildings(id, name, geom, country_code, city, developer, completed_year) -- listings.building_id FK

owned_homes(id, user_id, listing_id nullable, address, geom, purchase_price, purchase_date, open_to_offers bool)
home_valuations(id, owned_home_id, low, high, method, sample_size, created_at)
offers_unlisted(id, owned_home_id, buyer_id, amount, status)
tenancies(id, owned_home_id, tenant_user_id, rent, currency, start_date, end_date, deposit, deposit_scheme_ref, registration_ref, agreement_doc_id)
rent_payments(id, tenancy_id, period, amount, status, paid_at, provider_ref) · maintenance_requests(id, tenancy_id, title, urgency, status, vendor, cost, photos[])

stays_bookings(id, listing_id, guest_id, move_in, months, monthly_price, deposit, host_fee_pct, guest_fee_pct, status, escrow_ref)

feeds(id, firm_id, kind enum[reso,reaxml,openimmo,uae_xml,blm,kyero,csv,crm,website], url, last_run_at, status, stats jsonb)
import_jobs(id, firm_id, kind, source_url, consent_basis, consent_by, consent_at, status, pages_found, listings_found, duplicates, credits_used, log jsonb)

plans(id, code, name, price_inr, price_usd, features jsonb) · subscriptions(id, firm_id/agent_id, plan_code, provider, status, renews_at)
credits_ledger(id, agent_id, delta, reason, listing_id, created_at) · sponsored_slots(id, listing_id, area, starts_at, ends_at, price)
referrals(id, deal_id, agent_id, teyrano_share_pct, commission_amount, status)
consents(id, user_id, purpose, granted bool, at) · audit_log(id, actor, action, entity, entity_id, at, ip, prev_hash, hash)  -- hash-chained, append-only

twins(id, listing_id, source enum[lidar_app,matterport,splat], scanned_at, scanned_by, model_url, rooms jsonb, measured_sqft, size_check_delta_pct)
passports(id, listing_id, version, payload jsonb, sha256, issued_at, valid_until, revoked_at)
agent_mandates(id, user_id, rules jsonb, active bool, updated_at) · agent_actions(id, mandate_id, kind, payload, requires_approval bool, status enum[proposed,approved,declined,executed,failed], decided_at, prev_hash, hash)
market_index(id, country_code, city, area, period, median_psf, transactions, source) · forecasts(id, city, area, horizon_months, p10, p50, p90, model_version, created_at)
infra_projects(id, city, name, status enum[announced,funded,under_construction,operational], expected, source_url, geom)
image_embeddings(listing_photo_id, embedding vector(768))
document_access_log(id, document_id, viewer_id, purpose, watermark_id, at, ip)  -- shown to the document owner
keys(id, document_id, kms_key_ref, rotated_at)  -- no plaintext keys in DB
```

---

## 7. FEATURE SPECS & ACCEPTANCE CRITERIA

### 7.1 Home
- Serif hero headline (localised); search box (Buy/Rent/Sell segment; Sell routes to `/sell`).
- **✨ I'm flexible** modal: budget (US$ presets $300k → $5M) + goal (Rental income / Most space / Safest buy) → `/search?flex=1` showing cross-country results sorted by yield, price-per-sqft value, or checks.
- **Category icons row** (Airbnb-style, scrollable): 🌊 Sea & water · 🏙 Skyline views · ⛳ Golf · 🐾 Pet-friendly · 🏗 New builds (≥2017) · 📈 High yield (≥4.5%) · 🔑 Freehold · 💸 Under $500k · 🏡 Houses & villas · 🌳 Garden & pool · 🏢 Commercial · 🌾 Land.
- City chips + "🌍 Explore the world map".
- ✅ Done when: typing "2 bed in Dubai near metro under 2.5M" lands on results with beds≥2, city=Dubai, transit keyword, max price AED 2.5M; categories filter correctly.

### 7.2 Search & results
- Filter bar (sticky): Buy/Rent/Stays segment · search input · Price band · Beds · Type · ✓ Verified only · 🧾 **Total price** toggle (buy only) · 💰 **My budget** · 🔔 Save search · Sort (Recommended / Price ↑ / Price ↓ / Newest).
- **Natural-language parse** (server action → LLM structured output with deterministic regex fallback): `{mode, city, area, country, beds_min, type, max_price, currency, keywords[], verified_only}`. Understands "cr/crore/lakh/L/k/M/million", Hinglish ("3BHK Bandra sea facing 9 cr tak"), Arabic city names. Show a toast "Showing: 2+ beds · Dubai · under AED 2.5M · near transit".
- Results: card grid + map (list/map toggle on mobile). Hover card ⇄ highlight pin. Map clusters by city at low zoom → price pins at high zoom; click pin → listing.
- **Card:** photo (4:3) with tags (🏆 Buyer favourite or ✓ Verified; 📸 On-site; New; Sponsored), save ♡, price (or total price "incl. taxes & fees · list X"), "/ month" for rent/stay, beds·baths·sqft·type, area/city, TrustBar "x of 7 checks done", budget badge (💰 In budget / Stretch ≤115% / Over).
- **Budget modal:** currency, optional monthly income → suggests max buy (4.5× annual income) and max rent (33% of income). Cross-currency comparison via FX table (daily refresh).
- Empty state: "No homes match yet" + "Alert me when one lists" (creates saved search).
- ✅ Ranking never uses sponsorship except in a separate labelled "Sponsored" slot (max 1 per 8 results).

### 7.3 Listing page (SSR + schema.org `RealEstateListing`, OG image)
Sections with sticky in-page tabs: **Overview · Checks · Cost to buy (or Move-in / Stay cost) · Can I buy? · Mortgage & returns · Neighbourhood · Building reviews · Similar**.
- **Gallery** (1 large + 4) with "▦ Photo tour by room" modal: photos grouped by AI room classification (Living, Kitchen, Bedrooms, Bathroom, Building & views; or Workspace/Common/Building for commercial; Plot/Surroundings/Access for land). Overlay "📸 Photos taken on-site by {agent} · {date} · location matched" when `captured_onsite` and GPS within 150 m of listing.
- **🏆 Buyer favourite banner** when top ~10% in city by saves + checks ≥6 + building rating ≥4.2 (nightly job). Not purchasable.
- **Overview:** description, price check vs comps — "In the usual range / Below / Above", range from median psf ±9%, sample size and window; pill "Fair" / "Negotiate".
- **Checks:** ring "5/7", summary sentence, 7 rows with status icon, source name and date, action (Request → notifies seller with 48h SLA; In review; Done). Legend. Never show "clear title".
- **Cost to buy:** total + "% on top of price", toggles "I live in another country" / "This would be my second home", line items from `jurisdiction_rules` (see Section 8), note with rule date, "your lawyer confirms the final number".
- **Can I buy here?** nationality select (pre-filled from profile; options incl. "Indian origin (OCI/NRI)") → verdict card (✅ yes / ⚠️ yes with conditions / ⛔ restricted) + 4 tiles: Extra taxes · Visa/residency · Buying from abroad · Money & mortgage. Changing nationality auto-toggles the non-resident cost line.
- **Mortgage & returns:** monthly payment with sliders (down payment 10–60%, term 10–30 yrs, rate from rules); "Get pre-approved by a licensed lender" (soft-check partner lead). **Rental yield** card: expected rent slider (default from market_stats yield), minus service charge, 0.5% upkeep, 1 month vacancy → net & gross yield.
- **Neighbourhood:** commute to centre (rush hour), nearest station, schools within 2 km, night noise (resident reports).
- **Building reviews:** overall rating, sub-ratings (Maintenance, Management, Quiet at night, Water & power, Security), verified-resident quotes.
- **Contact card (sticky):** price, (total price when toggle on), per-sqft, freshness; **Book a visit** (primary); **Make an offer** / **Apply to rent** / **Book this stay**; 💬 Message agent; ✦ Ask Teyrano AI; agent mini-profile (click → profile, "Top agent" badge); ⚡ Instant visit badge (agent has live calendar & ≥30 closed deals or opted in); 🛡 **Teyrano Cover** → modal; privacy note.
- "⚑ Report this listing" link → reasons → Safety queue.
- ✅ Every number on the page traces to a DB field or a rules version; no hard-coded figures.

### 7.4 Visit booking
Modal: In person / Video tour · 5 days · time slots from `agent_availability` minus `agent_busy` (busy slots disabled & struck through) · **⚡ Confirm instantly** when instant, else "Request" · 🪪 "Verify your ID (2 min) — agents reply 2× faster" (KYC partner) · WhatsApp confirmation. Adds to My journey; creates/updates a Lead in Pro.

### 7.5 Offer
Modal: amount slider (85–100% of asking), AI suggestion with reason (area median discount, days on market), conditions checklist (all 7 checks clean · lawyer approves title · mortgage within 21 days). Creates `offers` + notifies agent + Deal created on acceptance.

### 7.6 Rent & Stays
- **Move-in cost** per country from rules (deposit months/caps, agency fees where legal, e.g. England tenant fees banned, NYC FARE Act broker fee paid by landlord, Dubai 5% agency + Ejari).
- **Apply to rent:** one reusable verified rental profile (ID ✓, income shown only as "≥ 3× rent", landlord reference request).
- **Stays (1–6 months):** furnished, bills included, min stay; cost section; booking modal (move-in date, months ≥ min, due now = first month + refundable deposit); paid to escrow, released 24h after check-in; "Try before you buy" link to sale listings in the same city. Fees: host 8%, guest 5% (configurable).

### 7.7 World map (`/map`)
Full-screen MapLibre map with left panel: count "x of y in view · n countries", "Go to any city or country" (geocode), purpose chips (For sale / For rent / Commercial / Land & plots / Stays) with colours, price filter, layer toggles **🌡 Price heatmap** (USD price/sqft percentile → green→amber→red) and **🏢 My office commute** (30/45/60-min isochrones via routing API; fallback rings), **live price list** of listings in viewport (sorted by price, or by commute when office set, showing "≈ 18 min"), **area insights** card when zoomed into a city (avg psf, 12-month change, gross yield, listing counts). **📍 Add my property:** click-to-pin → modal (purpose, title, type, area, beds, size, currency, price) → creates draft listing (status live as "Not yet checked" after phone verification). Legend. Empty area → "Be the first".

### 7.8 My journey
- **Buying & renting tab:** headline ("You're buying in Bandra West."), 6-step stepper (Find → Visit → Offer → Checks → Closing → Move in), "What you need to do" to-dos (upload ID, read lawyer's title report, pay deposit to escrow — 🔒 locked until 7/7), checks progress + "Send reminder", **Family wishlist** (members avatars, invite via WhatsApp/link, per-home 👍/👎 votes and notes, Compare side-by-side modal: price, USD, size, beds, checks, taxes & fees %, agent reply time), Upcoming visits (cancel/reschedule), Your team (agent, lawyer, lender, seller → message), "Your money is protected" panel.
- **My home tab:** estimated value range + 10-month trend + gain since purchase; **Offers without listing** toggle and offers list (Decline / Discuss → matched agent); **Rent** (tenant, amount, next due, payment history, statement download); **Tenancy agreement** (registered status, protected deposit, renewal generator with suggested rent within local index); **Maintenance requests** (create with urgency/photos, vendor assignment, status); "Rent out another home" CTA (landlord tools: first home free, then $19/home/month).

### 7.9 Sell
Hero + **free value estimate** (city, beds, size → range from market_stats with sample size) → two paths: **List it yourself (free)** — 3-step wizard (Basics · Photos & AI description in 3 languages · Who is selling: sole owner / co-owner (consent requests) / licensed agent (licence + mandate) / POA (lawyer review)) → publish → listing page; **Compare 3 top agents** (fee, avg days to sell, closed deals, response time).

### 7.10 Ask Teyrano (assistant)
Floating panel, context-aware (general search vs. a specific listing). Implement as an LLM agent with **tools**: `search_listings(params)`, `get_listing(id)`, `get_checks(id)`, `compute_cost(id, abroad, second)`, `eligibility(id, nationality)`, `price_check(id)`, `draft_offer(id)`, `create_saved_search(params)`, `book_visit(id, slot)` (requires confirmation). Multi-turn memory ("cheaper", "only verified", "compare with Dubai"). Answers in the user's language. Results as mini cards + "See all on map". Guardrails: only state facts returned by tools; refuse discriminatory requests; "general guidance, not legal advice" where relevant; hand off to a human agent on request.

### 7.11 Messaging, translation & Scam Shield
Buyer↔agent chat per listing; auto-translate incoming messages to English/Hindi/Arabic (store original + translations; show "Translated from …"). **Scam Shield:** classifier (regex + LLM) flags requests to pay outside Teyrano (booking amount, advance, personal account, UPI, gift cards, crypto, wire) → red banner, "Report", auto-queue to Safety desk, rate-limit sender.

### 7.12 Agent profile (`/agent/[slug]`)
Licence verified pill, ★ Teyrano Top Agent (top 10% by response time + closed deals, not purchasable), KPIs (reply time, closed deals, rating, avg checks on listings), reviews only from completed deals (with sub-ratings), listings grid, Request a call / Message.

### 7.13 Teyrano Pro
- **Today:** greeting, KPIs (new leads, avg reply time + percentile, visits booked, commission in pipeline), **Needs you now** (overdue replies first, document chases blocking deposits, expiring listings), today's visits, pipeline bars.
- **Leads:** 5-column kanban (New, Contacted, Visiting, Offer, Won) with drag & drop; card shows score, requirement, source, 🪪 ID verified, SLA ("Overdue by 23 min" in red). Click → drawer: stage select, **AI-drafted reply** (editable) → Send on WhatsApp / email, score explanation, timeline. SLA timers drive the public response-time metric.
- **Listings:** table (photo, title, price, views·leads, checks progress, status/expiry), **Import**: From CRM · Portal feed file (REAXML, OpenImmo, UAE XML, BLM, Kyero, RESO) · **From my own website (Firecrawl)** · CSV. Website import UX: URL + mandatory consent checkbox → live steps (robots.txt check → map site → find listing pages → AI extraction → dedupe) → preview with checkboxes → publish as drafts (0/7 checks, source URL stored). Portal URLs blocked with message.
- **Deals:** cards with progress; shared checklist (Offer accepted → KYC → Lawyer title report → Loan pre-approval → NOC/dues certificate → Deposit to escrow [locked until previous done] → Registered deed → Keys); parties; audit trail export (PDF + JSON).
- **Co-broking:** table of shared buyers (requirement, poster, budget, split) → "Take this buyer" → both e-sign split agreement → client contact unlocks; payouts tracked on deal.
- **Insights:** lead sources, funnel, response-time trend, listing performance; tips.
- **Plan & billing:** Free (5 listings, basic inbox) · Pro ₹1,499 / $29 (unlimited listings, full CRM & AI replies, WhatsApp, co-broking, deal checklists, insights) · Team ₹4,999 / $99 (5 seats, routing, branding, feed & website import) · credits wallet · **Teyrano Referrals** toggle (extra leads; 20% of commission only on Teyrano-sourced deals that close).

### 7.14 Admin / Safety desk
Queues: reports, Scam Shield flags, duplicate/fraud (pHash photo matches, same geohash+price), wrong-owner uploads, licence/KYC reviews, **check reviewer workspace** (open document, compare to registry, set ✓/exception with source + expiry — every action audited), jurisdiction rules editor (versioned, legal sign-off required to publish), feeds/import health, takedowns & appeals.

### 7.15 Privacy centre
Consent ledger per purpose, withdraw, export my data, delete account, document access log. DPDP (India), GDPR/UK GDPR, UAE PDPL aware.


### 7.16 3D digital twin
- Agents capture with the Teyrano mobile app (LiDAR on supported phones) or upload Matterport / splat scans. Web viewer: **Dollhouse · Floor plan · Walk** modes, room labels with measured dimensions, hover-highlight, works on mid-range phones (progressive loading, < 8 MB initial).
- Measured area auto-computed → feeds the **Measured size** check (✓ if within ±2% of declared; else exception to reviewer).
- Furniture-fit / AR staging use exact dimensions; AI-staged visuals always labelled.
- ✅ Done when: a scan uploaded by an agent produces a navigable twin and updates the size check with source "On-site scan · date · agent".

### 7.17 Point & Know (AR, mobile app)
- Point the camera at a building → floating cards per floor/unit: for sale / for rent, price, checks x/7, last registered sale, service charge, building rating. Uses GPS + compass + ARCore Geospatial anchors + building footprints; falls back to a map card when localisation confidence is low.
- Web shows a preview mode. Never shows personal owner data in AR.

### 7.18 Search by photo
- Upload/paste an image (Instagram screenshot, interior, facade) → nearest listings by image embedding (style, materials, room type) + optional "same building" match using geo + facade similarity. Show "% match" and explain top features. Images processed and discarded within 24h; never stored against the user without consent.

### 7.19 Personal deal agent (works only for the buyer)
- User sets a **mandate**: budget cap, min checks, areas, visit windows, negotiation range, contact channel. Agent continuously: watches new/changed listings, shortlists, proposes visit slots, books (with approval), drafts offers/counter-offers within range using comps, chases documents, reminds lawyer/lender, tracks deadlines, summarises daily.
- **Hard guardrails:** never moves money, never signs, never shares ID documents, never exceeds mandate; every binding action is `requires_approval=true`; pause/resume; full action log (hash-chained). Discloses itself as an assistant when messaging agents.
- ✅ Done when: a mandate produces a daily feed with approve/decline items and every executed action is traceable.

### 7.20 Live market intelligence (`/markets` + listing "Price outlook")
- Per city/area: median price per sq ft from registry transactions, 12-month change, gross yield, days on market, **price index chart with 12-month p10–p90 outlook band**, **fair-price meter** for live listings vs comps, **infrastructure projects** with status labels (Announced → Funded → Under construction → Operational) and source links, **new-supply pipeline**, alerts ("home listed ≥5% below comps").
- Listing page: estimated value range in 12 months + "below / fair / above comps" badge. Always labelled as an estimate with model date.

### 7.21 Property Passport
- Owner-shareable, versioned record: listing facts + 7 checks (status, source, date) + twin measurement — **never the documents themselves**. Signed SHA-256 fingerprint, QR + link, validity window (re-check every 90 days), revocable. Verification page shows whether the fingerprint matches the current record.

### 7.22 "Only what I can buy"
- Search toggle that hides listings the user can't legally buy given their nationality/residency (from eligibility rules). Listing badge explains why when visible.

### 7.23 Optional packs (from Teyrano Labs, ship after validation)
Category icons, total-price toggle, "I'm flexible" worldwide search, Buyer favourite badge, room-by-room photo tour, instant visits from agent calendars, building reviews, ID-verified buyers, family wishlist with votes, Teyrano Cover (insurer-backed), 1–6-month stays, agent website import (Firecrawl, consent-only).

---

## 8. RULES ENGINES (store in `jurisdiction_rules`, versioned; values below are 2026 seed estimates requiring legal review)

**Purchase costs (function of price p, options abroad/second):**
- **IN:** stamp duty by state (Maharashtra 6% incl. metro cess; Karnataka 5%; Haryana 7% default) · registration (Mumbai cap ₹30,000, else 1%) · society transfer/NOC ₹25,000 · lawyer ₹60,000 · agent 1% (0 if owner-listed).
- **AE (Dubai):** DLD 4% + AED 580 · trustee AED 4,200 · developer NOC AED 2,500 · agency 2% + 5% VAT · conveyancing AED 6,000.
- **GB (England):** SDLT bands 0% ≤£125k, 2% ≤£250k, 5% ≤£925k, 10% ≤£1.5M, 12% above · +5% additional home · +2% non-resident · solicitor £2,200 · survey £650 · Land Registry £295 (£500 > £1M).
- **US:** title & escrow 0.6% · lender & appraisal 1% · recording/transfer 0.4% · NYC mansion tax 1% at ≥$1M · attorney $3,500 (NYC) / $1,500 · inspection $600.
- **SG:** BSD progressive 1/2/3/4/5/6% at 180k/360k/1M/1.5M/3M · ABSD 60% foreigner, 20% citizen 2nd home · legal S$3,000 · valuation S$500.
- **DE (Berlin):** transfer tax 6% · notary & registry 2% · agent buyer share 3.57%.
- **PT:** IMT ~6.5% (7.5% secondary) · stamp duty 0.8% · notary €1,500 · lawyer 1%.
- **AU (NSW):** transfer duty ~4.6% (5.5% > A$3M) · foreign surcharge 8% + FIRB A$14,700 · conveyancing A$2,200 · inspection A$700.
- **CA (Toronto):** Ontario LTT ~2% · Toronto LTT ~2% · NRST 25% non-resident · legal C$2,500.

**Eligibility (verdict by nationality):** IN — citizens/OCI yes; other foreigners restricted (residential), farmland off-limits to NRIs; POA via consulate, adjudicate within 3 months; NRE/NRO/FCNR funding. AE — foreigners yes in freehold zones; Golden Visa at AED 2M+; no annual property tax. GB — anyone; +2% non-resident SDLT; no visa. US — foreigners yes; FIRPTA 15% withholding on sale; no visa (EB-5 is business). SG — condos yes with 60% ABSD; landed needs approval; HDB citizens/PR only. DE/PT — no restriction (PT Golden Visa no longer via real estate since Oct 2023). AU — non-residents can't buy established homes until Mar 2027; new builds with FIRB. CA — foreign buyer ban until 1 Jan 2027 with exceptions.

**Move-in (rent):** IN 3 months deposit + 1 month brokerage · AE ~5% annual deposit + 5% agency + VAT · GB deposit capped 5 weeks, tenant fees banned · US 1 month deposit, NYC broker fee paid by landlord (FARE Act) · SG 2 months deposit · DE up to 3 months net Kaution · PT ~2 months.

**Mortgage:** standard annuity `P·r/(1−(1+r)^−n)`; typical rates seed: IN 8.6, AE 4.6, GB 4.7, US 6.4, SG 3.1, DE 3.8, PT 4.0, AU 6.1, CA 5.2.
**Yield:** gross = 12·rent/price; net = (12·rent − service charge − 0.5%·price − 1·rent)/price.
**Valuation (v1):** median comps psf × size, interval ±9% widened when sample < 20; show sample size and window; mark "out of range" when no comps.

---

## 9. AI SPECIFICATIONS
- `parseSearch(text, locale)` → Zod schema above; temperature 0; regex fallback; unit test 50 phrases (EN/Hinglish/AR).
- `writeListing(facts, language)` → 90–140 words, no superlatives not supported by facts, ends with the "checks" honesty sentence.
- `draftLeadReply(lead, listing, agentTone)` → ≤ 60 words, proposes 2 visit slots from availability.
- `classifyRoom(photo)` → room enum + confidence (vision model).
- `scamDetect(message)` → `{flag, reason}`.
- `translate(text, target)` → cached.
- Assistant system prompt: grounded-only, tool-first, cite checks, multilingual, fair-housing refusal, never legal/financial advice beyond rules output, offer human handoff.
- Log prompts/outputs (PII-redacted) for evaluation; feature-flag each AI capability.

---

## 10. LISTING SUPPLY & FIRECRAWL (legal pipeline)
- **Licensed feeds:** RESO Web API (US/CA via broker MLS participation), REAXML (AU), OpenImmo (DE/AT), UAE portal XML, BLM/RTDF (UK), Kyero/Idealista XML (ES/PT), CSV. Adapter per format → canonical mapper → dedupe → provenance tags.
- **Website import (Firecrawl v2):** `POST /v2/map {url, limit, sitemap:"include"}` → filter same-domain URLs matching listing path patterns → per page `POST /v2/scrape {url, onlyMainContent:true, checkPromptInjection:true, formats:[{type:"json", schema: ListingSchema, prompt:"Extract this single property listing. Do not guess missing values."}]}` → normalise → dedupe (address+price+beds, geohash, photo pHash) → drafts with 0/7 checks.
  - Mandatory consent record (`consent_basis`, `consent_by`, timestamp). Respect robots.txt (Firecrawl default; never use ignore option). Store `source_url` per listing. Cost tracking (`credits_used`).
  - **Blocklist:** zillow.com, redfin.com, realtor.com, trulia.com, rightmove.co.uk, zoopla.co.uk, onthemarket.com, bayut.com, propertyfinder.ae, dubizzle.com, 99acres.com, magicbricks.com, housing.com, nobroker.in, propertyguru.com.sg, realestate.com.au, domain.com.au, idealista.com, immobilienscout24.de, airbnb.com, compass.com.
  - **Public records** extraction (RERA project pages, planning records) feeds the reviewer workspace as evidence — never auto-sets ✓.
- **Freshness:** listings expire after 30 days without agent confirmation (reminder at day 27).

---

## 11. MONETISATION (implement billing + entitlements)
| Stream | Who pays | Price (default, configurable) |
|---|---|---|
| Teyrano Pro | Agents | Free / ₹1,499–$29 / ₹4,999–$99 team |
| Visibility credits (Featured, Top spot auction per area) | Agents | $5–50 per boost; always "Sponsored" |
| Verified Check pack (reviewer completes 7 checks) | Seller/agent | ₹1,999 / $39 per listing |
| Stays service fees | Host 8% + guest 5% | per booking |
| Landlord tools (rent collection, agreements, maintenance) | Landlords | first home free, $19/home/month |
| Teyrano Referrals (pay at close) | Agents | 20% of commission on Teyrano-sourced closed deals |
| Developer campaigns | Builders | $500–3,000/month |
| Partner fees (lawyers, insurance, movers, lenders) | Partners | only where legal & disclosed (e.g. not RESPA-covered referrals in US) |
| Teyrano Cover | via insurer | premium share (pilot, insurer required) |
Free forever for consumers: search, total price, Can I buy, building reviews, wishlist, assistant.

---

## 12. SECURITY & PRIVACY ARCHITECTURE (non-negotiable)
**Principle:** data we never collect can't leak; data we keep is encrypted, minimised, access-logged and deleted on schedule.

1. **Identity & sessions:** passkeys (WebAuthn) by default; MFA mandatory for agents, reviewers, admins; step-up re-auth for deposit, document view, payout and mandate changes; device binding & new-device alerts; short-lived sessions with rotation; anomaly detection (impossible travel, credential stuffing).
2. **Authorisation:** Postgres RLS on every table + attribute-based policies (role, deal membership, purpose); least privilege service roles; **no standing production access** for staff — just-in-time, approved, time-boxed, fully logged break-glass.
3. **Encryption:** TLS 1.3 everywhere; AES-256 at rest; **envelope encryption with a unique data key per document** via cloud KMS; field-level encryption/tokenisation for passport/Aadhaar/Emirates ID/PAN/bank numbers; key rotation; backups encrypted with separate keys.
4. **Documents:** private bucket only; malware scan on upload; OCR in an isolated worker; redaction (e.g. Aadhaar first 8 digits); view-only streaming with dynamic watermark (viewer name, time, watermark ID); downloads off by default; signed URLs ≤ 10 min; **document_access_log visible to the owner** ("who viewed my passport"); **auto-deletion of identity documents 30 days after deal completion** (configurable by law).
5. **Contact privacy:** phone-number masking (relayed calls/chat) until the user taps "Share my number"; spam/abuse reputation and auto-blocking.
6. **Data residency:** India accounts in an India region (DPDP Act 2023 + Rules 2025), UAE in UAE (PDPL), UK/EU in EU (UK GDPR/GDPR); cross-border transfers only with legal basis.
7. **AI safety:** strip PII before any LLM call; zero-retention provider agreements; no training on customer data; tool calls authorised server-side with the user's scope; prompt-injection detection on imported/scraped content; agent cannot read documents.
8. **Anti-scraping & abuse:** bot management, rate limits per IP/account/device, honeytokens in listing data, signed API responses; Scam Shield on messages; fraud scoring on listings (photo pHash, owner-registry mismatch, price anomaly).
9. **Payments:** no card storage (Stripe/Razorpay tokens); buyer funds only with licensed escrow partners; idempotent, signature-verified webhooks.
10. **App & infra security:** WAF + DDoS, CSP/HSTS/secure headers, secrets manager (no secrets in code), dependency & container scanning, SAST/DAST in CI, signed builds, IaC with policy checks, isolated environments, encrypted & tested backups (quarterly restore drills).
11. **Audit & detection:** append-only, hash-chained audit log for checks, documents, deals, agent actions and admin access; SIEM alerts; quarterly access reviews.
12. **Assurance & compliance:** annual third-party pen tests (CERT-In empanelled auditor for India) + public bug bounty; SOC 2 Type II and ISO 27001 control set from day one; DPIA per feature; consent ledger; data export & deletion self-service; breach runbook — **CERT-In report within 6 hours**, GDPR authority within 72 hours, users notified promptly.
13. **User-facing Privacy & Security centre** (`/security`): devices & sessions, passkey/MFA status, who viewed my documents, vault with auto-delete timers, data location, consent toggles, download/delete my data.

Disclaimers: estimates dated; "not legal advice"; Teyrano is a technology platform, regulated services via licensed partners.

---

## 13. SEED DATA (for demo & tests)
~50 listings across Mumbai, Bengaluru, Gurugram, Dubai, London, New York, Miami, Singapore, Berlin, Lisbon, Sydney, Toronto, Austin — mix of buy (incl. commercial & land), rent, stays — realistic local prices, coordinates, 5 photos each (royalty-free), 7 checks each with varied status, 15 agents with licences/response times/deals, 10 buildings with reviews, market_stats per city, demo users (buyer with an active deal at "Checks", landlord with a tenancy, agent "Priya Nair" with leads/deals/co-broke posts). Label UI "Sample data" in demo mode.

---

## 14. NON-FUNCTIONAL
SSR + ISR for listing & city pages; dynamic OG images; sitemap.xml & robots.txt; schema.org `RealEstateListing`, `Organization`, `BreadcrumbList`; Core Web Vitals green; PWA manifest + offline saved homes; responsive down to 360px; RTL for Arabic; keyboard & screen-reader tested; reduced-motion respected.

---

## 15. BUILD ORDER (each phase must be deployable)
0. **Corridor first:** launch India ⇄ UAE (Mumbai, Bengaluru, Dubai), add London next; feature-flag other countries.
1. **Foundation:** repo, design tokens, layout shells (consumer, Pro, admin), auth & roles, Drizzle schema + migrations + seed, i18n, currency/theme settings.
2. **Discovery:** home, NL search, filters, categories, results + map clustering, listing cards, saved homes, saved searches/alerts.
3. **Listing page:** gallery & photo tour, checks, price check, cost/eligibility/mortgage/yield engines from rules table, neighbourhood, building reviews, contact card, report.
4. **Actions:** visits (availability, instant), offers, chat + translation + Scam Shield, ID verification, apply to rent, stays booking (escrow mock).
5. **My journey & My home:** stepper, to-dos, deposit lock, family wishlist & compare, owner value/offers, tenancy/rent/maintenance.
6. **Sell & World map:** valuation, wizard + seller authority, agent matching; full world map with heatmap, commute, insights, add-a-pin.
7. **Teyrano Pro:** Today, Leads kanban + AI replies + SLA, Listings + imports (feeds, CSV, Firecrawl), Deals checklist & audit, Co-broking & e-sign, Insights, billing & credits.
8. **Assistant & personal deal agent:** tool-calling assistant + mandate-based deal agent with approval gates (7.10, 7.19).
8b. **Next-level:** 3D twin viewer + scan pipeline (7.16), photo search (7.18), market intelligence (7.20), Property Passport (7.21), only-what-I-can-buy (7.22); mobile app with Point & Know AR (7.17).
9. **Admin & trust:** safety queues, reviewer workspace, rules editor, privacy centre.
10. **Polish & launch:** SEO city pages, PWA, performance, accessibility audit, analytics, e2e tests, docs.

**Definition of done per phase:** typed, lint-clean, unit + e2e tests passing, seeded demo works, mobile + dark mode checked, no console errors, README updated.

---

## 16. TESTING
Vitest unit tests for every rules engine (golden values per country), NL parser (50+ phrases), scam detector, dedupe; Playwright e2e: search → listing → visit → offer → journey; agent: lead reply → deal → checklist; website import with consent & blocklist; Stays booking; RTL smoke test; Lighthouse CI budgets.

---

## 17. NON-GOALS (do NOT build)
"World's first AI" marketing, metaverse/avatars, play-to-earn, property tokens/fractional ownership, holding customer funds, public numeric "trust score", nationwide AVM accuracy claims, scraping portals, life-event surveillance of people, auto-approving checks with AI.

---

## 18. DELIVERABLES
Monorepo-ready Next.js app with: `/app` routes as above, `/components/ui`, `/lib/rules` (engines + tests), `/lib/ai` (prompts, tools, schemas), `/lib/ingest` (feed adapters, firecrawl), `/db` (schema, migrations, seed), `/jobs` (Inngest functions), `README.md` (setup, env, scripts, deployment), `.env.example`, `DECISIONS.md`, `SECURITY.md`. Start by printing the plan and file tree, then build phase 1 fully before moving on.

---

## APPENDIX A — PHASE PROMPTS FOR LOVABLE / BOLT / v0
*(Paste the whole master prompt once as project knowledge/context if the tool allows, then send these one by one.)*

1. "Set up Teyrano: Next.js + TypeScript + Tailwind + shadcn. Implement the design tokens (light/dark), fonts (Instrument Serif + Plus Jakarta Sans), header with Buy/Rent/Sell/World map, settings popover (language, currency, theme), footer, and the floating 'Ask Teyrano' button. Connect Supabase auth with roles consumer/agent/admin."
2. "Create the full database schema from section 6 in Supabase with RLS, then seed ~50 listings across 13 cities (buy, rent, stays, commercial, land) with 7 checks each, 15 agents, buildings with reviews and market stats."
3. "Build the Home page (section 7.1) and the Search page (section 7.2) with natural-language search, filter bar, category icons, total-price toggle, budget modal, and MapLibre map with clustering. Cards exactly as specified."
4. "Build the Listing page (section 7.3) with photo tour, checks, price check, Cost to buy, Can I buy here, Mortgage & returns, neighbourhood, building reviews, contact card, Teyrano Cover modal and report. All numbers from a rules table (section 8)."
5. "Build visit booking (7.4), offers (7.5), chat with translation and Scam Shield (7.11), rent application and Stays booking (7.6)."
6. "Build My journey with both tabs (7.8): stepper, to-dos with deposit lock, family wishlist with votes/notes, compare; My home with value, offers without listing, rent, agreement, maintenance."
7. "Build Sell (7.9) and the World map page (7.7) with heatmap, office commute, area insights, live price list and add-a-pin."
8. "Build Teyrano Pro (7.13) as a separate sidebar app: Today, Leads kanban with AI reply drawer, Listings with import (CSV, feeds, website import with consent + blocklist), Deals checklist, Co-broking, Insights, Plan & billing."
9. "Add the 3D twin viewer (7.16), photo search (7.18), live markets (7.20), Property Passport (7.21), the only-what-I-can-buy toggle (7.22) and the personal deal agent with approval gates (7.19)."
10. "Add the Ask Teyrano assistant with tool calling (7.10), the Admin safety desk (7.14) and the Privacy centre (7.15)."
11. "Build the Privacy & Security centre and all controls in section 12."
12. "Polish: SEO city pages, PWA, accessibility, performance, tests (section 16)."

---
*Teyrano · master build prompt v2 · 29 Oct 2026. Tax/legal values are seed estimates — require country-by-country legal review before launch.*
