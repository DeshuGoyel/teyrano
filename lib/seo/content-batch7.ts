import type { SeoGuide } from "./types";

// Batch 7: Dubai — practical ownership mechanics (10 pages).
export const batch7: SeoGuide[] = [
  {
    slug: "dubai-property-tax-for-foreigners",
    keyword: "dubai property tax for foreigners",
    title: "Dubai Property Tax for Foreigners: What You Actually Pay",
    description:
      "Dubai charges no annual property tax and no capital gains tax — the real costs are one-time (4% DLD, 2% agency) and recurring (housing fee 5% of rent, service charges). The full list, line by line.",
    h1: "Dubai property taxes for foreigners: the honest line-by-line",
    answer:
      "There is no annual property tax and no capital gains tax on Dubai real estate — that's the headline. The real charges: one-time 4% DLD transfer fee + 2% agency + trustee fees (~6.5–7% total at purchase); recurring 5% 'housing fee' on annual rent (charged on the tenant's DEWA bill), service charges AED 10–30+/sqft, and 5% VAT on commercial/first-supply situations. Your home country may still tax you — for Indians, global income including Dubai rent/gains is taxable in India under DTAA rules.",
    sections: [
      {
        heading: "What Dubai does not charge",
        body: "No annual municipal property tax on residential ownership. No capital gains tax when you sell (UAE-side). No inheritance tax, though inheritance itself follows UAE/sharia-informed succession rules without a registered will — foreigners should register a DIFC will or equivalent to control succession of UAE assets. No wealth tax. This zero-recurrence structure is a core part of the Dubai yield story versus Indian metros' property-tax-plus-rupee environment.",
      },
      {
        heading: "What you do pay",
        body: "One-time: 4% DLD transfer fee + admin, ~2% agency + VAT on it, trustee office AED 4–5k, mortgage registration 0.25% of loan if financed — roughly 6.5–7% all-in. Recurring: the 5% 'housing fee' (municipality fee) added to the tenant's DEWA bill once rented; service charges AED 10–30+/sqft/year per tower; property management ~5% if you use one; DEWA connection costs at handover. VAT nuances: residential resales are VAT-exempt; first supply of new residential within 3 years can carry 5% VAT recoverable by developers; commercial carries VAT.",
      },
      {
        heading: "Your home country still counts",
        body: "Indian tax residents: rental income and capital gains from Dubai property are taxable in India (DTAA relief for anything UAE-withheld — usually nothing, since the UAE doesn't tax it), and foreign-asset disclosure applies in your ITR (Schedule FA for residents). UK/other-country owners: their home rules similarly follow the person. 'Tax-free' is a statement about the UAE, never about you. Keep every DLD receipt, service-charge statement and rent record — they're the documentation your home-country filing needs.",
      },
    ],
    stats: [
      { label: "Annual property tax", value: "0%" },
      { label: "Capital gains (UAE)", value: "0%" },
      { label: "Purchase overhead", value: "≈ 6.5–7%" },
      { label: "Housing fee", value: "5% of annual rent" },
    ],
    faqs: [
      {
        q: "Does Dubai have property tax?",
        a: "No annual property tax on residential ownership. The recurring charges are the 5% housing fee on rent and service charges; the big cost is the one-time ~7% purchase overhead.",
      },
      {
        q: "Do I pay tax in my home country on Dubai property?",
        a: "Usually yes — most countries (including India for residents) tax worldwide income. The UAE charges nothing, so there's nothing to credit; disclose and pay per your home rules.",
      },
      {
        q: "What is the Dubai housing fee?",
        a: "A 5% municipality fee on annual rent, added to the tenant's DEWA bill once the property is rented. Owner-occupiers don't pay it; yield models for landlords must include it.",
      },
      {
        q: "Is there inheritance tax on Dubai property?",
        a: "No inheritance tax, but succession of UAE assets follows local rules unless you've registered a DIFC will or equivalent — the standard advice for foreign owners.",
      },
    ],
    related: ["hidden-costs-when-buying-property-in-dubai", "buy-property-in-dubai-from-india", "nri-buying-property-in-india-rules"],
  },
  {
    slug: "rent-vs-buy-dubai-calculator",
    keyword: "rent vs buy property dubai",
    title: "Rent vs Buy in Dubai: The Math Behind the Decision",
    description:
      "Dubai rents yield ~6–7% of prices, so the rent-vs-buy break-even is closer than most cities. Total-cost comparison: rent + 5% fee + moving vs ownership: 7% costs, service charges, opportunity cost. When each wins.",
    h1: "Rent or buy in Dubai? The total-cost math, not the gut feeling",
    answer:
      "Dubai is unusual: rents run 6–7% of purchase prices, so renting is relatively expensive versus other global cities. Buy if you'll stay 3+ years, have the ~7% transfer costs liquid, and value fixed housing costs; rent if your horizon is short, your job is mobile, or you'd otherwise take an EMI above 40% of income. The break-even math: annual ownership cost (interest/opportunity cost + service charges + maintenance) vs annual rent — when they're close, ownership's appreciation and currency story decides.",
    sections: [
      {
        heading: "The total-cost comparison",
        body: "Renting costs: annual rent + 5% agency fee on new contracts (Dubai custom) + Ejari + periodic moves. Owning costs: the capital tied up (opportunity cost at, say, 4–5% on deposits/bonds), service charges (AED 10–30+/sqft), occasional maintenance, and the one-time ~7% purchase overhead amortized over your holding years. Example: AED 1.4M apartment renting at AED 95k. Ownership annual cost ≈ opportunity cost AED 60k + service charge AED 18k + maintenance ≈ AED 78–85k — roughly at par with rent before appreciation. That thin gap is why Dubai ownership wins on horizon more than most cities.",
      },
      {
        heading: "When renting wins",
        body: "Stays under ~2–3 years (the 7% round-trip cost can't amortize); careers still moving between emirates or countries; savings earning meaningfully above the implied yield; or towers where service charges run hot (some older Marina/Downtown stock) — renting those is mathematically kinder. Also: if buying would mean a mortgage above 40–45% of household income, rent until the deposit grows. Dubai's rental market is deep and liquid — flexibility is genuinely cheap here relative to London or Mumbai.",
      },
      {
        heading: "When buying wins",
        body: "Horizon 3+ years with stable life plans; cash or large deposit where opportunity cost is modest; Golden-Visa intent (AED 2M+); and in buildings where your service-charge diligence found fair numbers. Add the appreciation/currency layer: AED-pegged asset, historically appreciating districts, and rent-inflation hedging — your housing cost freezes while the city's rents move. The rule of thumb: run the total-cost table for your specific tower (this is the outflow-schedule discipline the Comparison Desk applies), then let horizon and certainty decide.",
      },
    ],
    stats: [
      { label: "Implied yield", value: "Rents ≈ 6–7% of price" },
      { label: "Round-trip cost", value: "≈ 7% in, ~2–3% out" },
      { label: "Buy when horizon", value: "3+ years" },
      { label: "Break-even driver", value: "Service charges + opportunity cost" },
    ],
    faqs: [
      {
        q: "Is it cheaper to rent or buy in Dubai?",
        a: "For stays over ~3 years, buying often edges ahead because Dubai rents are high relative to prices (6–7% yields) — but only after service charges and the 7% purchase overhead are in the math. Short horizons favor renting.",
      },
      {
        q: "What does it cost to move rentals in Dubai?",
        a: "Typically 5% agency on the new contract, Ejari fees, deposit churn and moving costs — recurring friction that ownership avoids.",
      },
      {
        q: "Does buying a Dubai flat always beat renting financially?",
        a: "No — in towers with heavy service charges, or if you sell within 2 years, renting can win. The service-charge history check before buying is what protects the math.",
      },
      {
        q: "How does the Golden Visa change rent vs buy?",
        a: "If AED 2M+ ownership gets you the 10-year visa, ownership carries an extra non-cash benefit that materially shifts the rent-vs-buy answer for long-term UAE-planned families.",
      },
    ],
    related: ["dubai-marina-service-charges-guide", "dubai-property-rental-yields", "dubai-golden-visa-property-investment"],
  },
  {
    slug: "ejari-registration-meaning-guide",
    keyword: "ejari registration dubai",
    title: "Ejari Registration in Dubai: What It Is & Why It Matters",
    description:
      "Ejari = DLD's mandatory rental-contract registration in Dubai. It gates DEWA, visa sponsorship, RHQ disputes and chiller accounts. Fees (~AED 175–220), renewal duty, and what happens unregistered.",
    h1: "Ejari explained: registering your Dubai tenancy the right way",
    answer:
      "Ejari is the Dubai Land Department's mandatory registration of every tenancy contract. Without it: no DEWA account in your name, no visa sponsorship for family, no rental-dispute standing, and often no chiller/district-cooling account. Cost is small (≈AED 175–220 via app/centers), done online with the tenancy contract, DEWA premise number and Emirates ID/passport. Renew at every renewal — unregistered renewals break the chain that all those services hang on.",
    sections: [
      {
        heading: "What Ejari does",
        body: "It records the tenancy in the DLD's rental index: contract, rent, dates, parties. That record powers the rental index caps (renewal increases are benchmarked against the index), rental-dispute center standing, and the government services stack — DEWA, district cooling, Emirates ID sponsorship of dependents, even some school admissions. For landlords, an unregistered tenant is effectively invisible to the system; for tenants, Ejari is the proof of residence that Dubai life runs on.",
      },
      {
        heading: "Process, costs and renewals",
        body: "Register on the Dubai REST app or an Ejari trust center: tenancy contract (standard form), title deed, DEWA premise number, tenant's Emirates ID/passport/visa, and fees (≈AED 175–220 incl. VAT, plus typing-center charges if used). Approval is usually same-day to a few days. Renewal: re-register every renewed contract — landlords commonly shift this duty to tenants in practice, but the legal obligation sits with the landlord. Disputes: the Rental Dispute Center requires Ejari; an unregistered contract can sink an otherwise-strong case on increases, deposits or evictions.",
      },
      {
        heading: "Landlord-side notes for investors",
        body: "Yield models should include Ejari fees as trivial but real; the bigger landlord duty is ensuring the contract used for Ejari matches the actual agreed rent (index caps bind on the registered number). If you buy a tenanted property: the tenancy continues (Ejari transfers/amends to the new owner), existing deposits hand over, and you inherit the registered rent — which the rental index then benchmarks your increases against. Buying with below-market registered rent means waiting out the contract or negotiating exit; check Ejari before pricing any tenanted purchase.",
      },
    ],
    stats: [
      { label: "What it is", value: "DLD tenancy registration" },
      { label: "Cost", value: "≈ AED 175–220" },
      { label: "Gates", value: "DEWA, visas, rent disputes" },
      { label: "Renew", value: "Every contract renewal" },
    ],
    faqs: [
      {
        q: "What is Ejari in Dubai?",
        a: "The mandatory DLD registration of every Dubai tenancy contract — the record that powers DEWA accounts, visa sponsorship, rental-index caps and rental-dispute cases.",
      },
      {
        q: "How much does Ejari cost?",
        a: "About AED 175–220 including VAT via the Dubai REST app or trust centers, plus typing-center help if used.",
      },
      {
        q: "Can I get DEWA without Ejari?",
        a: "No — DEWA requires a registered tenancy (or ownership proof) for an account in your name. District cooling and chiller accounts similarly hang off Ejari.",
      },
      {
        q: "What happens if my tenancy isn't registered?",
        a: "You can't access the services above and have weak standing in rental disputes — including challenges to unfair increases or deposit seizures. Register at signing, renew at renewal.",
      },
    ],
    related: ["dubai-property-tax-for-foreigners", "rent-vs-buy-dubai-calculator", "dubai-property-rental-yields"],
  },
  {
    slug: "top-dubai-developers-track-record",
    keyword: "best property developers in dubai",
    title: "Dubai's Top Developers: Track Records & How to Vet Any Builder",
    description:
      "Emaar, Nakheel, Meraas/Dubai Holding, Sobha, Damac, Nakheel, Ellington, Binghatti — delivery reputations differ sharply. What RERA/DLD records reveal, and the 5-point builder audit before any off-plan booking.",
    h1: "Dubai's major developers: who delivers, and how to audit any of them",
    answer:
      "Reputation tiers are real: master-developer anchors (Emaar, Nakheel, Meraas/Dubai Holding) deliver with high reliability on flagship communities; quality-focused private names (Sobha, Ellington) score well on finishing; volume players (Damac, Binghatti and many others) range widely by project and cycle. Don't buy a name — audit the project: RERA registration, escrow account, construction-stage progress vs promised schedule, the developer's last 5 launches' delivery dates, and snagging reputation. The DLD/RERA portals expose most of this for free.",
    sections: [
      {
        heading: "The landscape, honestly",
        body: "Emaar: master developer of Downtown, Dubai Hills, Creek — strongest delivery record and community management, priced at a premium. Nakheel: Palm/Deira islands master developer; delivery generally solid on infrastructure-heavy land. Meraas/Dubai Holding: City Walk, Bluewaters-tier design assets. Sobha: backward-integrated contractor-developer, finishing quality consistently praised. Ellington: boutique quality-focused. Damac, Binghatti and other volume names: aggressive pricing and launch cadence; delivery and finish quality vary project to project — audit each launch, not the brand.",
      },
      {
        heading: "The 5-point builder audit",
        body: "1) RERA project registration + escrow account verified on the DLD portal (funds must flow through escrow, released against construction). 2) The developer's last 5 projects: promised vs actual handover dates (buyers' forums and RERA filings expose chronic slip). 3) Current project's construction progress vs the marketing schedule (site visits; completion %). 4) Snagging/reputation signals: recent handover reviews, defect-response behavior. 5) Financial standing signals: launch cadence vs delivery capacity — developers launching 20 projects while delivering 3 are stretching. Every point is checkable before a dirham moves.",
      },
      {
        heading: "How much a good builder is worth",
        body: "Same-district price gaps between a top-tier and a volume developer (AED 100–300/sqft) look like savings until delivery: delayed handover costs rent (a year's delay on a AED 110k rent is AED 110k), quality snags cost fixes and vacancies, and weak developers' resale discounts persist. On a 10-year hold, the 'expensive' developer is often cheaper per year of actual use. In India the same logic drives the ProofBar's builder-track-record check; Dubai buyers should run the identical discipline with DLD/RERA data.",
      },
    ],
    stats: [
      { label: "Anchor master devs", value: "Emaar / Nakheel / Meraas" },
      { label: "Quality boutique", value: "Sobha / Ellington" },
      { label: "Audit", value: "Last 5 launches' dates" },
      { label: "Protection", value: "RERA escrow verification" },
    ],
    faqs: [
      {
        q: "Who is the most reliable developer in Dubai?",
        a: "On delivery consistency and community management, Emaar leads the master developers; Sobha and Ellington score well on finishing quality. But audit the specific project — records vary within every brand.",
      },
      {
        q: "How do I verify a Dubai developer before booking off-plan?",
        a: "On the DLD/RERA portals: project registration, escrow account, construction progress. Then check the developer's last 5 launches for promised-vs-actual handover dates.",
      },
      {
        q: "Is it safe to buy off-plan in Dubai?",
        a: "With escrow-verified projects and reputable developers, the framework protects buyers well — funds release against construction milestones. The risks are delay and quality, which the developer audit addresses.",
      },
      {
        q: "Why are Emaar flats more expensive than similar-sized ones nearby?",
        a: "Delivery reliability, community management and resale liquidity carry a persistent premium — often cheaper per year of actual use once delay and quality risks are priced.",
      },
    ],
    related: ["off-plan-vs-ready-property-dubai", "how-to-buy-property-in-dubai-step-by-step", "best-area-to-buy-property-in-dubai-for-investment"],
  },
  {
    slug: "buying-property-in-abu-dhabi-for-foreigners",
    keyword: "buying property in abu dhabi for foreigners",
    title: "Buying Property in Abu Dhabi as a Foreigner: Freehold Areas & Costs",
    description:
      "Abu Dhabi allows foreign ownership in investment zones (Saadiyat, Yas, Al Reem, Al Raha). Costs mirror Dubai (~2% ADREC + agency), yields similar, liquidity thinner. Comparison with Dubai for investors.",
    h1: "Abu Dhabi property for foreigners: ownership areas, costs and the Dubai comparison",
    answer:
      "Foreigners (all nationalities, since 2019) can own property in Abu Dhabi's designated investment zones — Saadiyat, Yas Island, Al Reem, Al Raha Beach, Saadiyat's cultural district being the prestige tier. Mechanics mirror Dubai: 2% transfer fee to ADREC, ~2% agency, no annual property tax, Golden-Visa thresholds at AED 2M. Yields run similar (5–7%); the trade-off is thinner resale liquidity and a smaller tenant pool than Dubai. Cultural-tourism catalysts (Louvre, Guggenheim-tier projects) drive the Saadiyat story.",
    sections: [
      {
        heading: "Where foreigners can own",
        body: "The emirate designates 'investment zones' with full foreign freehold: Saadiyat Island (beachfront, cultural district), Yas Island (entertainment/sports), Al Reem (city-adjacent towers), Al Raha, Hydra, and parts of Khalifa City among others. Outside these zones, the old 99-year usufruct/leasehold structures apply. Title registers with the Abu Dhabi Municipality/ADREC system (not Dubai's DLD) — same idea, different registry. Check the specific project's zone status before booking; developers market 'Abu Dhabi freehold' loosely.",
      },
      {
        heading: "Costs and yields vs Dubai",
        body: "Purchase: 2% transfer fee (ADREC) + ~2% agency — slightly lighter than Dubai's 4% DLD; no annual property tax; 5% housing-fee-equivalent applies on tenancies. Service charges vary by community (Saadiyat premium). Yields: comparable bands — city towers and Yas/Saadiyat stock commonly 5–7% gross. The structural difference is liquidity: Abu Dhabi's resale market is smaller and slower; exit horizons must be longer. Government employment base gives steady tenancy demand, but the expat churn is less rental-dynamic than Dubai's.",
      },
      {
        heading: "Dubai or Abu Dhabi?",
        body: "Choose Dubai for maximum liquidity, rental churn and the deepest exit market; choose Abu Dhabi for newer-stock quality, cultural-corridor upside (Saadiyat), quieter family living, and marginally lower transfer costs. Golden Visa works in both (AED 2M+). For a UAE-planned family, one asset in each emirate is a common allocation; for a pure yield investor, Dubai's depth usually wins; for a Saadiyat-conviction buyer, the cultural-district build-out is the thesis — and towers, service charges and developer records matter exactly as much as in Dubai.",
      },
    ],
    stats: [
      { label: "Ownership", value: "Investment zones, all nationalities" },
      { label: "Transfer fee", value: "2% (ADREC)" },
      { label: "Yields", value: "≈ 5–7% gross" },
      { label: "Trade-off", value: "Thinner resale liquidity" },
    ],
    faqs: [
      {
        q: "Can foreigners buy property in Abu Dhabi?",
        a: "Yes — since 2019, all nationalities can own freehold in designated investment zones (Saadiyat, Yas, Al Reem, Al Raha and others). Outside those zones, leasehold/usufruct structures apply.",
      },
      {
        q: "What are the purchase costs in Abu Dhabi?",
        a: "About 4–5% all-in: 2% transfer fee to ADREC plus ~2% agency — slightly lighter than Dubai's ~6.5–7% stack.",
      },
      {
        q: "Is Abu Dhabi cheaper than Dubai for property?",
        a: "Often per sqft for comparable new stock, yes — and yields are similar. The discount partly prices in Abu Dhabi's thinner resale liquidity.",
      },
      {
        q: "Does Abu Dhabi property give the Golden Visa?",
        a: "Yes — AED 2M+ property qualifies for the 10-year Golden Visa under the same federal framework.",
      },
    ],
    related: ["freehold-areas-in-dubai-for-foreigners", "best-area-to-buy-property-in-dubai-for-investment", "dubai-golden-visa-property-investment"],
  },
  {
    slug: "dubai-holiday-home-permit-short-term-rental",
    keyword: "dubai short term rental permit holiday homes",
    title: "Dubai Holiday Homes: Short-Term Rental Permits & Economics",
    description:
      "Short-term rentals need a DET holiday-homes permit per unit. Gross nightly rates can double long-term rent, but management takes 15–25%, furnishing costs, and regulation varies by building. The real math.",
    h1: "Dubai holiday homes: permit, costs and whether short-term beats yearly rent",
    answer:
      "Short-term letting in Dubai requires a DET (Department of Economy and Tourism) holiday-homes permit per unit — available for apartments in most (not all) buildings and villas. Gross nightly income can run 1.5–2.5× yearly rent in tourist-strong locations, but management companies take 15–25%, furnishing costs AED 60–150k+, utility/bill volatility, and occupancy seasonality. Net-net, short-term usually beats yearly rent only in prime tourist zones with professional management — and some buildings' bylaws or landlords' associations restrict it.",
    sections: [
      {
        heading: "Permit and compliance",
        body: "Register the unit with DET's holiday-homes system (via a licensed operator or as an individual after tourism-Dirham training requirements): unit permit, classification, and the tourism dirham fee charged per night (AED 10–15 for most units) passed to guests. Buildings matter: some towers/communities restrict short stays; check the OA/building bylaws and your building's history before buying a 'short-term strategy' flat. Tenancy angle: if you're a tenant subletting short-term, you need the landlord's written consent plus the permit — doing it otherwise risks eviction and fines.",
      },
      {
        heading: "The economics, honestly",
        body: "The upside: prime-zone ADRs (Marina, Downtown, Palm, JBR) mean gross yields 8–12%+ in good seasons versus 5–7% yearly. The haircut: management 15–25% of revenue, furnishing capital (AED 60–150k+ for a 1BR to hotel standard), utilities paid by host, DET/tourism dirham, platform commissions (~15%), maintenance churn, and seasonality (event spikes, summer troughs). Occupancy realistically 70–85% with good operators. Net: often lands near or modestly above yearly rent — with double the work — unless the unit is genuinely prime, well-furnished and well-run.",
      },
      {
        heading: "Who should run short-term",
        body: "Owners of prime-location units (walk-to-beach/attraction), who either use a strong operator (audit their occupancy claims and revenue reports of comparable units) or commit to hosting seriously themselves. Investors buying specifically for STR: model with 75% occupancy, mid-season ADRs, full cost stack, and a stress year. And keep the fallback: units should also rent yearly at decent yields — the best STR purchases are ones whose yearly-rent math already worked. This is an operations business bolted onto a property; price your time honestly.",
      },
    ],
    stats: [
      { label: "Permit", value: "DET holiday homes, per unit" },
      { label: "Management", value: "15–25% of revenue" },
      { label: "Furnishing (1BR)", value: "AED 60–150k+" },
      { label: "Occupancy (good ops)", value: "70–85%" },
    ],
    faqs: [
      {
        q: "Do I need a permit for Airbnb in Dubai?",
        a: "Yes — a DET holiday-homes permit per unit (individual or via a licensed operator), plus the per-night tourism dirham fee. Buildings can also restrict short-term lets.",
      },
      {
        q: "How much more does short-term rental earn in Dubai?",
        a: "Gross can be 1.5–2.5× yearly rent in prime tourist zones. After management (15–25%), furnishing, utilities and seasonality, net often lands close to yearly rent — prime, well-run units earn meaningfully more.",
      },
      {
        q: "Can my tenant run short-term rentals in my flat?",
        a: "Only with your written consent and their own DET permit. Unconsented subletting is an eviction-level breach — landlords should check listing platforms for their units.",
      },
      {
        q: "Which Dubai areas work best for holiday homes?",
        a: "Walkable tourist zones — Marina/JBR, Downtown, Palm Jumeirah, Business Bay near attractions — where nightly rates and occupancy both run high.",
      },
    ],
    related: ["dubai-marina-service-charges-guide", "dubai-property-rental-yields", "downtown-dubai-property-costs"],
  },
  {
    slug: "verify-dubai-title-deed-oqood-makani",
    keyword: "verify dubai title deed online",
    title: "How to Verify a Dubai Title Deed Online (DLD, Oqood, Makani)",
    description:
      "Check any Dubai property on the DLD's Dubai REST platform: title deed verification, Oqood for off-plan, Makani geolocation, transaction price history and permits. The verification steps before any payment.",
    h1: "Verifying Dubai property documents online: DLD, Oqood and the pre-payment checks",
    answer:
      "Dubai's verification stack is excellent: the Dubai REST app/DLD portal verifies title deeds (owner-shadowed checks via permitted services), Oqood covers off-plan registrations, Makani pins exact geolocation, and transaction-price data shows what units actually sold for. Before paying anything: verify the title deed number and owner name, confirm the unit's Oqood status if off-plan, match the Makani location, and pull recent transaction prices for the tower. Sellers/brokers can run title-verification services; insist on DLD-issued documents, never PDFs of PDFs.",
    sections: [
      {
        heading: "The verification stack",
        body: "Title deed: a unique DLD-issued number with owner, unit, area, and site plan; brokers/owners can generate verification reports — cross-check the deed number on the Dubai REST app. Oqood: the interim off-plan register — confirms the unit exists in the developer's project, the buyer's stage of payment, and DLD fee payment; resale of off-plan is an Oqood assignment. Makani: the government geolocation app — every building/unit has a Makani number; a mismatch between listing photos and Makani location is the oldest bait-and-switch. Transaction data: DLD's price data shows actual transfer prices — the honest comparable against asking prices.",
      },
      {
        heading: "Pre-payment checklist for resale",
        body: "1) Title deed number + owner name match the seller's ID (or PoA chain). 2) Makani location matches the actual unit/building. 3) DLD transaction prices for the tower/floor plan vs the asking price. 4) Service-charge history from the OA/Meraas-equivalent. 5) NOC readiness from the developer (no dues). 6) If mortgaged: the bank's outstanding letter and payoff mechanics at transfer. Each step is minutes on official portals — and together they eliminate the classic Dubai resale frauds: fake deeds, wrong units, phantom owners.",
      },
      {
        heading: "Off-plan specifics",
        body: "For off-plan: verify the project's RERA registration and escrow account, the unit's Oqood entry (with your name once registered), the developer's approved payment plan as filed (not the brochure's), and construction progress against the promised schedule. The Oqood registration with the 4% DLD fee is what makes your off-plan unit 'real' in the system — a booking receipt alone is a developer promise. This same verify-before-money discipline is what the ProofBar audit enforces on Indian purchases; Dubai's portals just make it faster.",
      },
    ],
    stats: [
      { label: "Title check", value: "Dubai REST / DLD" },
      { label: "Off-plan register", value: "Oqood" },
      { label: "Location truth", value: "Makani number" },
      { label: "Price truth", value: "DLD transaction data" },
    ],
    faqs: [
      {
        q: "How do I verify a Dubai title deed?",
        a: "Via the DLD's Dubai REST app/portal — title-verification services confirm deed number, owner and unit details. Insist on DLD-issued verification, not seller-made PDFs.",
      },
      {
        q: "What is Oqood in Dubai property?",
        a: "The DLD's interim register for off-plan units — it records your unit in the project with your name and payment stage until the final title deed issues at handover.",
      },
      {
        q: "What is a Makani number?",
        a: "Dubai's official geolocation code for every building/entrance — the truth test that a listed unit is where the listing claims. Check it before site visits.",
      },
      {
        q: "Can I see what a Dubai flat actually sold for?",
        a: "DLD transaction data (via Dubai REST and market-data services) shows actual transfer prices — always benchmark asking prices against real transfers for the same tower/type.",
      },
    ],
    related: ["how-to-buy-property-in-dubai-step-by-step", "off-plan-vs-ready-property-dubai", "how-to-verify-property-title-online-in-india"],
  },
  {
    slug: "dubai-escrow-account-off-plan-protection",
    keyword: "dubai escrow account off plan protection",
    title: "Dubai Escrow Accounts: How Off-Plan Buyers Are Protected",
    description:
      "Law 8 of 2007: all off-plan payments go into project escrow accounts, released against construction certification. What it protects (insolvency, misuse), what it doesn't (delays, quality), and how to verify the account.",
    h1: "Dubai escrow accounts: the off-plan protection every buyer must verify",
    answer:
      "Dubai Law 8 of 2007 requires developers to park all off-plan buyer payments in a project-specific escrow account with an approved bank, released against certified construction progress — not on demand. This protects you from fund misuse and developer insolvency diverting your money. It does not protect from delays or poor quality. Verify before booking: the project's registered escrow account details (trustee bank, account name) on the DLD/RERA systems, and insist receipts show payments into that escrow account — never a developer's operating account.",
    sections: [
      {
        heading: "What escrow actually does",
        body: "Every dirham you pay for an off-plan unit must flow to the project's escrow account held with an approved trustee bank. Withdrawals require certification of construction progress (engineer/authority certification) — the developer can't use Tower A's money to start Tower B. The framework (Law 8/2007, plus RERA's trust-account regulations) killed the worst pre-2008 practice of financing new launches with old launches' buyers' money. At handover, escrow closes and funds settle to the developer; on cancellation, regulated refund rules apply.",
      },
      {
        heading: "What escrow does not do",
        body: "It doesn't make projects finish on time — delays still happen and your remedy is contractual/RERA, not the escrow. It doesn't police quality — snagging is yours. It doesn't apply to some structures: certain '1% monthly' post-handover plans and some re-sales sit outside the classic escrow flow — understand your plan's mechanics. And it doesn't help if you paid off-escrow: a booking receipt showing payment to a developer's marketing account, not the trust account, weakens your position badly. The protection exists only if your money actually went where the law says.",
      },
      {
        heading: "Verify before you book",
        body: "1) On the DLD/RERA portals, confirm the project is registered and note the trustee bank/account for escrow. 2) Insist the booking/invoice names that account. 3) Ask for the escrow account statement trail at each instalment (good developers share; evasive ones tell you something). 4) Cross-check construction progress against the certifications that release funds — a slow-moving escrow balance matches a slow building. This is the Dubai mirror of India's RERA 70%-escrow rule; same principle, same buyer duty: verify the account before the money moves.",
      },
    ],
    stats: [
      { label: "Law", value: "Law 8/2007 + RERA trust rules" },
      { label: "Releases", value: "Against certified construction" },
      { label: "Protects", value: "Fund misuse / insolvency" },
      { label: "Doesn't protect", value: "Delays and quality" },
    ],
    faqs: [
      {
        q: "Are off-plan payments protected in Dubai?",
        a: "Yes — Law 8/2007 requires all off-plan payments into a project escrow account, released only against certified construction progress. Verify the account and pay into it, always.",
      },
      {
        q: "What happens if a Dubai developer goes bankrupt?",
        a: "Escrow ring-fences project funds from the developer's creditors; RERA can intervene, reschedule or re-tender completion. Your money in escrow is far safer than money paid outside it.",
      },
      {
        q: "How do I check a project's escrow account?",
        a: "DLD/RERA project records show registration and the trustee details; your booking documents should name the escrow account, and receipts must show payments into it.",
      },
      {
        q: "Does escrow guarantee on-time delivery?",
        a: "No — it protects the money, not the calendar. Delays are contractual matters; check the developer's delivery history before booking.",
      },
    ],
    related: ["off-plan-vs-ready-property-dubai", "top-dubai-developers-track-record", "verify-dubai-title-deed-oqood-makani"],
  },
  {
    slug: "dubai-mortgage-fixed-vs-variable",
    keyword: "fixed vs variable mortgage dubai",
    title: "Fixed vs Variable Dubai Mortgages: Which Structure Fits You?",
    description:
      "Dubai options: fixed-rate terms (1–5yr, then reprice), variable EIBOR+margin, or hybrid. Rate differences of 0.5–1.5%, break costs on fixes, EIBOR volatility, and how non-residents should choose.",
    h1: "Fixed or variable mortgage in Dubai: choosing the structure deliberately",
    answer:
      "Dubai mortgages come as fixed terms (1–5 years at a premium of ~0.5–1.5% over variable), variable (EIBOR-linked, repricing every 3–12 months), or hybrids. Fixed buys payment certainty and rate-cycle insurance; variable is cheaper on average but moves with EIBOR. Choose fixed for tight EMI headroom or peak-rate-cycle hedges; variable when rates look set to fall or you'll prepay early (fixes carry break costs calculated on the bank's lost interest). Non-residents get both, usually at slightly higher margins.",
    sections: [
      {
        heading: "The structures",
        body: "Variable: EIBOR (the Emirates interbank benchmark) + margin (typically 1–2.5%); reprices at agreed intervals — cheap when rates fall, exactly mirrors hikes. Fixed: a set rate for a fixed term (commonly 1–5 years), then converts to variable or re-fixes; the premium is the bank's rate-risk insurance you're buying. Hybrid: fixed early years then variable — suits handover-to-rental income ramps on off-plan. Watch the true costs: arrangement fees (0.5–1%), valuation, life insurance (mandatory), and fixed-term break costs — prepaying a fixed loan can trigger compensation calculated on the bank's lost interest over the remaining term.",
      },
      {
        heading: "Choosing deliberately",
        body: "Rate view: if you believe rates are peaking, variable lets you ride them down; if you fear hikes, fixed caps your exposure for the term. Cash-flow reality: if a 1% EMI rise would break your budget, fixed is insurance you need regardless of the rate view. Horizon: selling within the fixed term triggers break costs — short horizons favor variable or short fixes. Prepayment intent: heavy early prepayment favors variable (no break costs). Non-residents: expect margins ~0.25–0.75% over resident pricing; the structure logic is identical.",
      },
      {
        heading: "The reset discipline (same as home loans anywhere)",
        body: "At every repricing, choose explicitly: keep EMI (tenure absorbs the change) or adjust EMI. Tenure-absorption silently stretches loans in high-rate cycles — see the repo-link guide for the same mechanism in India. Annual sanity checks: your rate vs new-customer offers (a conversion/balance transfer every few years keeps margins honest), and amortization position — early fixed-term prepayments (within the 20–30% free allowances most lenders give) before break costs bite. The Comparison-Desk discipline applies to debt too: run the full outflow schedule, not the headline rate.",
      },
    ],
    stats: [
      { label: "Fixed premium", value: "≈ 0.5–1.5% over variable" },
      { label: "Variable base", value: "EIBOR + margin (1–2.5%)" },
      { label: "Fixed break cost", value: "On bank's lost interest" },
      { label: "Free prepayment", value: "20–30%/yr typical allowance" },
    ],
    faqs: [
      {
        q: "Should I get a fixed or variable mortgage in Dubai?",
        a: "Fixed if a 1% EMI rise would strain you or you want certainty through a rate cycle; variable if you expect falling rates, plan early prepayments, or may sell within the term. The premium for fixed runs about 0.5–1.5%.",
      },
      {
        q: "What is EIBOR on a Dubai mortgage?",
        a: "The Emirates interbank offered rate — the variable benchmark your margin adds to. Your repricing frequency (typically 3–12 months) determines how fast EIBOR moves reach your EMI.",
      },
      {
        q: "Are there penalties for prepaying a Dubai mortgage?",
        a: "Variable loans typically allow free prepayments up to an annual allowance (often 20–30%). Fixed-term prepayments can trigger break costs based on the bank's lost interest — check your sanction letter.",
      },
      {
        q: "Can non-residents get fixed-rate Dubai mortgages?",
        a: "Yes — banks offer fixed terms to non-residents at slightly higher margins; structure choice matters more than the small non-resident differential.",
      },
    ],
    related: ["dubai-mortgage-for-non-residents", "repo-rate-link-home-loan-impact", "buy-property-in-dubai-from-india"],
  },
  {
    slug: "dubai-property-market-outlook-2026",
    keyword: "dubai property market forecast 2026",
    title: "Dubai Property Market Outlook 2026: Supply, Rates & Districts",
    description:
      "The 2026 setup: large handover pipeline concentrated in specific districts, rate direction driving mortgage demand, population growth absorbing stock, and the district-level divergence that beats any city-level forecast.",
    h1: "Dubai property in 2026: the forces that decide prices and rents",
    answer:
      "Honest framework for 2026: (1) Supply — a heavy handover pipeline lands, concentrated in specific corridors (Dubai South, JVC-adjacent, waterfront extensions); district-level supply matters more than city totals. (2) Rates — mortgage demand tracks EIBOR/Fed direction; cuts support, hikes cool. (3) Population and residency demand — visa reforms keep net inflows positive, absorbing stock at the quality end. (4) The split market — prime/limited-supply districts behave differently from high-pipeline ones. Forecast, honestly: divergence, not a single number — buy the district's supply math, not the headline.",
    sections: [
      {
        heading: "Force 1: the supply pipeline",
        body: "Dubai's handovers cluster: multi-year launch booms deliver in waves, and rents/prices soften in the districts receiving towers — while supply-disciplined areas hold. Check the pipeline for your specific district (RERA project registrations, completion dates) before buying: 3,000 units landing near your tower in 2026-27 is a rent forecast. Historically, supply waves compressed affected-district rents 10–20% even in boom years. This is the single most predictive local variable, and it's public data.",
      },
      {
        heading: "Forces 2 and 3: rates and people",
        body: "Rates: Dubai mortgages price off EIBOR, which tracks the Fed's dollar policy (AED peg). Rate cuts pull mortgage demand and prices up; hikes do the reverse — 2022's hike phase showed the mechanism. Population: Dubai's residency reforms (Golden Visa, remote-work, retirement visas) keep net inflows structurally positive, and employment growth fills rentals. The demand floor is higher than pre-2019 — but demand is not uniformly distributed: it concentrates where schools, commute and lifestyle work, which is why quality-community stock holds value while commodity towers in oversupplied corridors don't.",
      },
      {
        heading: "How to act on the outlook",
        body: "Don't buy a forecast — buy a district's math: supply pipeline for your tower's district, service-charge trajectory, developer delivery record, and price-vs-DLD-transaction sanity. Prefer supply-disciplined districts or genuinely scarce product (low-rise, prime waterfront, branded residences with real service differentiation) if your horizon is short; tolerate pipeline if your yield math works at today's rents with buffer. And stress-test at +1% rates and one vacant month. City-level forecasts are entertainment; district-level math is investing.",
      },
    ],
    stats: [
      { label: "Supply risk", value: "District-level, not city-level" },
      { label: "Rate link", value: "EIBOR tracks the Fed (AED peg)" },
      { label: "Demand floor", value: "Visa reforms → net inflows" },
      { label: "Stress test", value: "+1% rate, 1 vacant month" },
    ],
    faqs: [
      {
        q: "Will Dubai property prices fall in 2026?",
        a: "No honest single answer exists: districts with heavy handover pipelines may see rent/price softness while supply-disciplined prime areas hold. District-level supply math beats city-level forecasts.",
      },
      {
        q: "Which Dubai areas face oversupply risk?",
        a: "Historically, high-launch corridors with commodity product. Check RERA registrations and completion dates for your specific district — the pipeline is public data.",
      },
      {
        q: "How do US interest rates affect Dubai property?",
        a: "The AED peg means UAE rates track the Fed: hikes raise mortgage costs and cool demand; cuts do the reverse. Mortgage-dependent segments feel it first.",
      },
      {
        q: "Is 2026 a good time to buy in Dubai?",
        a: "Depends on district, product and horizon: quality stock in supply-disciplined areas with verified all-in math remains a sound long-hold; commodity towers in heavy-pipeline corridors deserve a yield discount.",
      },
    ],
    related: ["dubai-property-rental-yields", "best-area-to-buy-property-in-dubai-for-investment", "is-dubai-property-a-good-investment"],
  },
];
