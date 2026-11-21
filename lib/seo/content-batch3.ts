import type { SeoGuide } from "./types";

// Third batch: Chennai, Kolkata, Delhi, Noida (India) + Dubai process, Downtown
// costs, Palm Jumeirah, stamp-duty-on-Dubai? -> Dubai-side equivalents.
// Rates are commonly cited bands; verify against official notifications.
export const batch3: SeoGuide[] = [
  {
    slug: "stamp-duty-in-chennai",
    keyword: "stamp duty and registration charges in chennai",
    title: "Stamp Duty & Registration Charges in Chennai (2026)",
    description:
      "Chennai charges 7% stamp duty + 4% registration (1% + 3% uplift in Chennai city) — among India's heaviest. Worked example on a ₹1 crore flat, guideline-value notes and women's rates.",
    h1: "Stamp duty and registration charges in Chennai, worked out",
    answer:
      "Chennai is one of India's costliest registration markets: about 7% stamp duty plus 4% registration (the registration fee is 1% state-wide, but Chennai city adds a 3% uplift) — roughly ₹11 lakh on a ₹1 crore flat, payable by men and women alike. Duty is charged on the higher of deal value or the guideline value published by the registration department.",
    sections: [
      {
        heading: "The Tamil Nadu stack",
        body: "Tamil Nadu's base is 7% stamp duty (including 2% cess) plus 1% registration. In Chennai city (and a few other municipal corporations) the registration line is lifted to 4% under the Tamil Nadu Urban Land Ceiling Act-related uplift — making the effective transfer cost about 11%. Border areas (Avadi, Tambaram, Ambattur municipalities) can carry different combinations; the exact stack depends on the property's administrative zone, so check it before you budget.",
      },
      {
        heading: "Guideline value mechanics",
        body: "The Registration Department's guideline value (its ready-reckoner equivalent) sets the duty floor. In prime Chennai — Boat Club Road, Besant Nagar, Alwarpet — guideline values track market closely; in fast-growing corridors (Perumbakkam, Guduvancheri, Oragadam) the gaps swing both ways. Since duty is on the higher value, pull the specific survey number's guideline value before agreeing the price; a guideline value above your price is a direct cash-overrun you can negotiate with.",
      },
      {
        heading: "A ₹1 crore OMR example",
        body: "On the IT corridor at 7% + 4%: ₹11 lakh transfer cost — over a tenth of the purchase. Under-construction adds 1% GST. This is heavy enough that the payment-plan choice matters: duty and registration are due at registration, which on a CLP schedule comes early and in cash. Charge it into the outflow schedule before comparing two projects — a project with a later registration date can beat a 'cheaper' sticker.",
      },
    ],
    stats: [
      { label: "Stamp duty", value: "7% incl cess" },
      { label: "Registration (Chennai city)", value: "4%" },
      { label: "On ₹1 crore", value: "≈ ₹11 lakh" },
      { label: "Duty base", value: "Higher of deal vs guideline" },
    ],
    faqs: [
      {
        q: "Why is registration 4% in Chennai but 1% elsewhere in Tamil Nadu?",
        a: "Chennai city (and select municipal corporations) carry a 3% urban uplift on the registration fee, taking it from 1% to 4%. Neighbouring municipalities may differ — confirm the zone of your property.",
      },
      {
        q: "Do women pay less stamp duty in Chennai?",
        a: "No. Tamil Nadu charges men and women the same stamp duty, unlike Delhi, Haryana or Karnataka.",
      },
      {
        q: "Where do I check guideline value in Tamil Nadu?",
        a: "On the Registration Department's TNREGINET portal — search by zone, street or survey number. Duty is charged on the higher of your price and this value.",
      },
      {
        q: "Is stamp duty the same for resale and new flats in Chennai?",
        a: "Yes — duty applies to every registered transfer. Under-construction purchases additionally carry 1% GST, and joint development/plot-plus-construction deals have their own computation splits.",
      },
    ],
    related: ["all-in-cost-of-buying-a-flat-in-india", "stamp-duty-and-registration-charges-in-mumbai", "how-to-verify-property-title-online-in-india"],
  },
  {
    slug: "stamp-duty-in-kolkata",
    keyword: "stamp duty and registration charges in kolkata",
    title: "Stamp Duty & Registration Charges in Kolkata (2026)",
    description:
      "Kolkata charges about 6% stamp duty + 1% registration (7% within KMC, with a 2% women's concession in some bands). Circle-rate (DBMS) notes and a worked ₹80 lakh example.",
    h1: "Stamp duty and registration charges in Kolkata, worked out",
    answer:
      "Within the Kolkata Municipal Corporation area, budget about 7%: roughly 6% stamp duty plus 1% registration, with women historically paying 2 percentage points less on stamp duty in many bands. Duty is charged on the higher of the deal value or the circle rate set by the state's valuation board. Outside KMC, district rates are somewhat lower.",
    sections: [
      {
        heading: "The West Bengal stack",
        body: "West Bengal's stamp duty in KMC and Howrah Municipal Corporation areas runs about 6%, stepping down by municipal band (notified areas, other areas) to around 4–5% at the lowest tier, plus 1% registration. The women's concession (2 points on stamp duty) has applied in recent years — registering in a woman's name is a real saving on a Kolkata purchase. Budgets change the numbers; verify the current schedule.",
      },
      {
        heading: "Circle rates and the registration trap",
        body: "The state's market-value determinations (the DBMS/Nabanita-era valuation system) set a floor per location and property type. Kolkata's southern fringe — Rajarhat/New Town, Behala, Garia — has seen circle-rate revisions that overshoot real transaction prices in softer phases, meaning duty on more than you paid. Like Delhi's gap problem, an inflated circle rate also distorts your resale cost base, so check it before pricing the deal.",
      },
      {
        heading: "A ₹80 lakh New Town example",
        body: "At 6% + 1%: ₹5.6 lakh transfer cost for a man; a woman saves about ₹1.6 lakh at the 2-point concession. Under-construction adds 1% GST. West Bengal also levies a separate municipal tax transfer (mutation) layer after registration — small money, but part of the true all-in schedule that sticker comparisons miss.",
      },
    ],
    stats: [
      { label: "KMC stamp duty", value: "≈ 6%" },
      { label: "Registration", value: "1%" },
      { label: "Women's concession", value: "≈ 2 points on duty" },
      { label: "On ₹80 lakh", value: "≈ ₹5.6 lakh (man)" },
    ],
    faqs: [
      {
        q: "What is the stamp duty in Kolkata?",
        a: "About 6% within KMC plus 1% registration — around 7% all-in, with lower bands outside the municipal corporation. Women have received a 2-point concession on stamp duty.",
      },
      {
        q: "Do women pay less stamp duty in West Bengal?",
        a: "Yes — historically 2 percentage points less on stamp duty in most bands, which on a ₹80 lakh flat saves roughly ₹1.6 lakh. Confirm the current schedule before registering.",
      },
      {
        q: "What is the circle rate system in West Bengal?",
        a: "The state valuation board sets market-value floors per locality. Duty is charged on the higher of deal value or this floor, so a revised circle rate above your price raises your duty.",
      },
      {
        q: "Are rates different in New Town vs Kolkata city?",
        a: "New Town (Rajarhat) sits under its own authority but follows the same stamp schedule bands; differences come from the municipal band and the circle rate for the specific plot.",
      },
    ],
    related: ["stamp-duty-and-registration-charges-in-mumbai", "all-in-cost-of-buying-a-flat-in-india", "how-to-verify-property-title-online-in-india"],
  },
  {
    slug: "stamp-duty-in-delhi",
    keyword: "stamp duty charges in delhi",
    title: "Stamp Duty Charges in Delhi (2026): Rates, Women's Concession, Worked Example",
    description:
      "Delhi charges 6% for men, 4% for women, on the higher of circle rate or deal value. Category A–H rates, registration 1%, worked ₹2 crore example and the 90%-of-circle-rate rule.",
    h1: "Stamp duty charges in Delhi: the rates and the circle-rate rule",
    answer:
      "Delhi stamps at 6% for men and 4% for women plus 1% registration, computed on the higher of circle rate or declared value. Declared values below 90% of circle rate trigger duty on the circle rate plus a 30% penalty on the shortfall. On a ₹2 crore flat that is ₹14 lakh (man) or ₹10 lakh (woman) before registration.",
    sections: [
      {
        heading: "Rates and computation",
        body: "The male/female split (6%/4%) is one of Delhi's defining features — and joint registration is a legitimate planning tool for families. Circle rates are set per category A–H and per property type (flat, plot, builder floor). The 2020 amendment penalizes declared values more than 10% below circle rate, so under-declaration is effectively dead; the real planning question is the circle-rate-vs-market gap in the other direction.",
      },
      {
        heading: "A ₹2 crore Dwarka example",
        body: "At 6%: ₹12 lakh + 1% registration (₹2 lakh, no cap in Delhi at this band — registration is 1% of value) = ₹14 lakh all-in for a man; ₹10 lakh + ₹2 lakh for a woman. If the flat is under construction, add GST separately. Delhi's uncapped registration is why high-value Delhi deals cost more at transfer than Mumbai's capped ₹30,000 line.",
      },
      {
        heading: "Co-ownership and the concession",
        body: "Registering jointly (e.g., 50% with the woman) applies the 4% rate to her share. Note Delhi also demands the seller's dues picture: outstanding dues on leasehold properties (DDA/L&DO conversion status, freehold conversion certificates) gate registration. Leasehold-to-freehold conversion costs are a classic hidden Delhi line item — check the property's tenure status before booking, as the ProofBar title check does.",
      },
    ],
    stats: [
      { label: "Men / women", value: "6% / 4%" },
      { label: "Registration", value: "1%, uncapped" },
      { label: "On ₹2 crore (man)", value: "≈ ₹14 lakh" },
      { label: "<90% of circle rate", value: "Penalty applies" },
    ],
    faqs: [
      {
        q: "How much is stamp duty in Delhi for women?",
        a: "4%, versus 6% for men — a 2-point concession. Joint registration splits the rates across shares.",
      },
      {
        q: "What is the registration fee in Delhi?",
        a: "1% of the transaction value, with no cap. High-value Delhi deals therefore carry a heavier registration line than Mumbai (capped at ₹30,000).",
      },
      {
        q: "What happens if I register below circle rate in Delhi?",
        a: "Below 90% of the circle rate, duty is computed on the circle rate plus a 30% penalty on the shortfall — the amendment effectively closed the under-declaration route.",
      },
      {
        q: "Is DDA flat registration the same duty?",
        a: "Yes — the same 6%/4% schedule applies to DDA transfers, and leasehold properties additionally need the dues-clearance/conversion picture in place before registration.",
      },
    ],
    related: ["circle-rate-vs-market-value-delhi", "stamp-duty-and-registration-charges-in-mumbai", "capital-gains-tax-on-property-sale-in-india"],
  },
  {
    slug: "stamp-duty-in-noida-greater-noida",
    keyword: "stamp duty charges in noida",
    title: "Stamp Duty & Registration Charges in Noida & Greater Noida (2026)",
    description:
      "Noida charges 7% for men, 6% for women (₹10 lakh cap on women's concession) plus 1% registration. Authority leasehold, transfer-charge quirks and a worked ₹1.5 crore example.",
    h1: "Stamp duty and registration in Noida and Greater Noida, worked out",
    answer:
      "In Gautam Budh Nagar (Noida, Greater Noida, Yamuna Expressway zones), stamp duty is 7% for men and 6% for women (the women's concession is capped — about ₹10 lakh of relief), plus 1% registration. Nearly all apartments sit on Authority leasehold land, so check the lease deed and any outstanding dues — the lease terms ride along with your title.",
    sections: [
      {
        heading: "The UP stack in GB Nagar",
        body: "Uttar Pradesh's stamp duty is 7%, with a 1-point concession for women capped in rupee terms (recently around ₹10 lakh relief). Registration adds 1%. A ₹1.5 crore flat costs a man about ₹12 lakh in duty and registration; a woman about ₹1 lakh less at the cap. Greater Noida's industrial/IT units carry different schedules — residential is the common case.",
      },
      {
        heading: "The Authority leasehold reality",
        body: "Unlike Delhi's DDA or Mumbai's collector land, Noida's entire residential stock is leasehold from the Authority (Noida Authority, GNIDA, YEIDA). Your 'title' is a sub-lease of the Authority's lease — check the lease period, breach clauses and dues before buying. Transfer of Authority dues and the society's land dues (farmhouse/lease-rent arrears have hit several projects) can block registration or occupy your money; these are exactly the encumbrances a ProofBar-style lien check looks for.",
      },
      {
        heading: "A ₹1.5 crore Sector 150 example",
        body: "7% duty = ₹10.5 lakh + 1% registration = ₹1.5 lakh: about ₹12 lakh all-in. Add 1% GST if under construction. Registry-value gaps in Noida have run wide in soft phases (authority rates above market), so pull the circle rate for the sector before fixing the price — and remember possession-date delay interest is often settled separately in Noida deals, which the outflow schedule should show.",
      },
    ],
    stats: [
      { label: "Duty (men / women)", value: "7% / 6% (capped)" },
      { label: "Registration", value: "1%" },
      { label: "On ₹1.5 crore (man)", value: "≈ ₹12 lakh" },
      { label: "Land tenure", value: "Authority leasehold" },
    ],
    faqs: [
      {
        q: "What is the stamp duty in Noida?",
        a: "7% for men, 6% for women with the concession capped around ₹10 lakh, plus 1% registration — about 8% all-in for men.",
      },
      {
        q: "Are Noida apartments freehold?",
        a: "No — they are leasehold sub-leases of Noida Authority/GNIDA land. Check the lease deed, remaining period and any Authority dues before purchase.",
      },
      {
        q: "How much is the women's concession worth in UP?",
        a: "One percentage point of stamp duty, subject to a rupee cap (recently about ₹10 lakh). On a ₹1.5 crore flat it saves about ₹1 lakh.",
      },
      {
        q: "Do I pay duty on the Authority's transfer memo too?",
        a: "The transfer-charge/transfer-memo process (for resale of Authority-allocated units) carries its own fees separate from stamp duty — budget it in resale purchases.",
      },
    ],
    related: ["stamp-duty-in-gurgaon-gurugram", "circle-rate-vs-market-value-delhi", "all-in-cost-of-buying-a-flat-in-india"],
  },
  {
    slug: "gst-on-under-construction-property-india",
    keyword: "gst on under construction property india",
    title: "GST on Under-Construction Property in India: 1% vs 5% Explained",
    description:
      "Under-construction flats attract 1% GST (non-affordable) or 5% (affordable) without input credit; ready flats with CC/OC attract none. What counts as affordable, when it applies, and planning notes.",
    h1: "GST on under-construction property: which rate, when it applies, how to plan",
    answer:
      "Buy a flat under construction and GST applies: 1% for non-affordable residential (charged inside your payment schedule) or 5% for affordable housing — both without input credit since 2019. No GST on fully completed buildings with the occupancy/completion certificate, nor on plotted land sales. 'Affordable' means carpet area ≤ 60/90 sqm (non-metro/metro) and price ≤ ₹45 lakh.",
    sections: [
      {
        heading: "When GST applies and which rate",
        body: "GST attaches to construction-service payments on under-construction (UC) units: 1% of the agreement value for non-affordable residential (5% without ITC technically, effective 1% after the 2019 concession for the segment most buyers use), 5% for affordable. It disappears on ready properties once the Completion/Occupancy Certificate is issued — the same CC/OC that the ProofBar audit treats as a go/no-go check. Pure plotted land and 'joint development' owner-share transfers are outside GST.",
      },
      {
        heading: "The affordable definition — checked against your flat",
        body: "Affordable = carpet area up to 60 sqm (metro cities: 90 sqm) AND consideration up to ₹45 lakh. Both conditions must hold. A 1,100 sqft (102 sqm) Gurugram 3BHK at ₹1.2 crore is non-affordable; a 645 sqft Mumbai MMR flat at ₹44 lakh can qualify. Builders sometimes show GST as a separate invoice line, sometimes inside the cost sheet — ask which, because 1% of ₹1.5 crore is ₹1.5 lakh of real money in your outflow schedule.",
      },
      {
        heading: "Ready vs UC, with GST in the math",
        body: "The UC flat's 1% GST (plus earlier registration, plus builder risk) is part of why 'ready at 8% premium' is often the better deal once you count rent paid during the UC period. Run the full comparison: UC price + GST + registration earlier + rent till possession, versus ready price + immediate possession. The difference between the 'cheaper' UC and the ready flat is frequently ₹10–25 lakh on metro purchases — invisible until you put dates on the cash flows.",
      },
    ],
    stats: [
      { label: "Non-affordable UC", value: "1% (effective)" },
      { label: "Affordable UC", value: "5%" },
      { label: "Ready with CC/OC", value: "No GST" },
      { label: "Affordable cap", value: "₹45 lakh + carpet-area test" },
    ],
    faqs: [
      {
        q: "Do I pay GST on a ready-to-move flat?",
        a: "No — once the building has its Completion/Occupancy Certificate, the sale is out of GST. Only under-construction purchases attract it.",
      },
      {
        q: "What is the GST rate on under-construction flats?",
        a: "Effectively 1% of the agreement value for non-affordable residential and 5% for affordable housing, charged within your payment schedule without input credit.",
      },
      {
        q: "What counts as affordable housing for GST?",
        a: "Carpet area up to 60 sqm (90 sqm in metros) AND price up to ₹45 lakh — both conditions, measured on carpet area, not saleable.",
      },
      {
        q: "Is GST charged on the land component too?",
        a: "The 1%/5% applies to the composite under-construction agreement as notified — the one-third abatement for land is built into the effective rates. Pure plot purchases carry no GST.",
      },
    ],
    related: ["all-in-cost-of-buying-a-flat-in-india", "construction-linked-payment-plan-vs-down-payment", "stamp-duty-and-registration-charges-in-mumbai"],
  },
  {
    slug: "how-to-buy-property-in-dubai-step-by-step",
    keyword: "how to buy property in dubai step by step",
    title: "How to Buy Property in Dubai: Step-by-Step Process (2026)",
    description:
      "The full Dubai purchase flow: budget, DLD-verified shortlist, MOU/Form F, 10% deposit, NOC, DLD transfer and title deed — with every fee and the failure points at each step.",
    h1: "Buying property in Dubai, step by step: from budget to title deed",
    answer:
      "The standard resale flow: agree price and sign Form F (MOU) with a 10% deposit; buyer arranges financing/mortgage if any; developer/landlord applies for NOC (~5–14 days); both parties complete DLD transfer and the buyer pays the balance plus the 4% DLD fee, 2% agency and trustee charges; the title deed issues the same day. Off-plan differs: booking, Oqood registration, construction-linked instalments, handover, then title.",
    sections: [
      {
        heading: "Resale: the seven steps",
        body: "1) Budget with the full cost stack (price + ~7% transfer overhead + service-charge reality). 2) Shortlist with DLD data: verify the project is freehold, pull transaction prices for the tower. 3) Offer accepted → Form F signed, 10% deposit to the escrow/trustee. 4) Mortgage pre-approval/valuation (add 2–4 weeks if financing). 5) Seller's developer/management issues NOC confirming no dues. 6) DLD transfer at the trustee office: all funds move, 4% fee paid, title deed issued. 7) Register DEWA/Ejari and take handover.",
      },
      {
        heading: "Off-plan: where it differs",
        body: "Booking form + passport → booking receipt; sales purchase agreement signed; Oqood (off-plan title register) registration with the 4% DLD fee; instalments per the construction-linked schedule; then handover with building snagging, and title deed at completion. The critical protections: the project's escrow account (funds released against construction milestones) and RERA registration of the project and developer. Both are checkable on the DLD portal before you pay a dirham.",
      },
      {
        heading: "Where deals die",
        body: "The failure points in order: financing falls through after Form F (deposit at risk), NOC delayed by seller's service-charge dues, buyer's funds not in place in cleared form on transfer day, and off-plan buyers who never verified escrow/RERA status. Every one is preventable in step 2 — verification before deposit is the whole game. It is the same principle the ProofBar audit enforces on Indian purchases: proof before money.",
      },
    ],
    stats: [
      { label: "Deposit at Form F", value: "10%" },
      { label: "DLD transfer fee", value: "4%" },
      { label: "NOC timing", value: "≈ 5–14 days" },
      { label: "Title deed", value: "Same day as transfer" },
    ],
    faqs: [
      {
        q: "How long does a Dubai property purchase take?",
        a: "A cash resale: 2–4 weeks. With a mortgage: 4–8 weeks. Off-plan runs to handover on the construction schedule, typically 2–4 years from launch.",
      },
      {
        q: "What is Form F in Dubai property?",
        a: "The Memorandum of Understanding (MOU) on the DLD's standard form — it fixes price, deposit, transfer date and conditions, and is legally binding once signed with the 10% deposit.",
      },
      {
        q: "What is an NOC and why does it matter?",
        a: "The developer/Owners' Association's no-objection certificate confirming the seller has no outstanding dues (service charges, chiller). Without it the DLD transfer cannot complete.",
      },
      {
        q: "Can I buy Dubai property without visiting the UAE?",
        a: "Yes — via PoA or the fully digital Dubai REST journey for many DLD transactions. Off-plan booking especially can be done remotely with passport and payment through banking channels.",
      },
    ],
    related: ["buy-property-in-dubai-from-india", "freehold-areas-in-dubai-for-foreigners", "hidden-costs-when-buying-property-in-dubai"],
  },
  {
    slug: "downtown-dubai-property-costs",
    keyword: "buying property in downtown dubai costs",
    title: "Buying Property in Downtown Dubai: Real Costs & Yields",
    description:
      "Downtown Dubai entry: roughly AED 2,000–3,000+/sqft with service charges among the city's highest (AED 20–30+/sqft). Realistic yields 4–5%, liquidity excellent. Full cost stack.",
    h1: "Downtown Dubai: what it really costs to own, and what it really yields",
    answer:
      "Downtown Dubai entry sits around AED 2,000–3,000+ per sqft (Burj-facing towers higher), with service charges among the city's highest at roughly AED 20–30+ per sqft per year. Gross yields run about 4–5%; net, after Downtown-level service charges and management, closer to 3–4%. The payoff is liquidity and capital preservation — Downtown has one of Dubai's deepest resale and short-stay markets.",
    sections: [
      {
        heading: "The entry price, tower by tower",
        body: "Older Downtown stock (Burj Residences, South Ridge, Claren) trades materially below the newer address towers (Act One, Opera District, Forte). Burj Khalifa-facing premiums are steep and stable; inner-road-facing and low-floor units discount meaningfully. Per sqft is the honest comparison unit — two 'Downtown' apartments can differ 40% on price per sqft and look identical in photos.",
      },
      {
        heading: "The service-charge burden",
        body: "Downtown's Emaar-managed community charges sit at the top of the Dubai range — AED 20–30+/sqft is common, with chiller consumption on district cooling billed separately. On a 1,200 sqft apartment that is AED 24,000–36,000+ before a single month of vacancy. Against Downtown rents (AED 160k–300k+ for 1–2BR), that is 12–18% of gross rent — the difference between a 5% gross and a 3.5–4% net.",
      },
      {
        heading: "Who Downtown suits",
        body: "Downtown is a capital-preservation and liquidity play with a floor of tourist/short-stay demand (subject to DET permits for holiday homes). It suits buyers who want the deepest exit market, Golden-Visa-threshold tickets, and prestige; it does not suit pure yield chasers — JVC-style corridors net more. Before booking any tower: three years of service-charge history, recent DLD transaction prices (not asking), and real rent evidence for your unit type — then run the all-in outflow schedule against the sticker.",
      },
    ],
    stats: [
      { label: "Entry", value: "≈ AED 2,000–3,000+ /sqft" },
      { label: "Service charges", value: "AED 20–30+ /sqft /yr" },
      { label: "Gross yield", value: "≈ 4–5%" },
      { label: "Liquidity", value: "Among Dubai's deepest" },
    ],
    faqs: [
      {
        q: "How much does an apartment in Downtown Dubai cost?",
        a: "Recently roughly AED 2,000–3,000+ per sqft — a 1BR commonly lands around AED 1.8–2.6M depending on tower, view and floor. Verify live DLD transaction prices, not asking rates.",
      },
      {
        q: "What are Downtown Dubai service charges?",
        a: "Among the city's highest: roughly AED 20–30+ per sqft per year plus district-cooling consumption, which is why net yields run 1–1.5 points under gross.",
      },
      {
        q: "Is Downtown Dubai a good investment?",
        a: "For capital preservation, liquidity and holiday-home income — often yes. For maximum net yield, affordable corridors like JVC net more. Match the area to your goal.",
      },
      {
        q: "Can I do short-term rentals in Downtown Dubai?",
        a: "Generally yes with a DET holiday-homes permit; some towers restrict it. Confirm building policy and permit economics (management takes 15–25% of short-stay revenue) before relying on it.",
      },
    ],
    related: ["dubai-marina-service-charges-guide", "best-area-to-buy-property-in-dubai-for-investment", "dubai-property-rental-yields"],
  },
  {
    slug: "palm-jumeirah-property-investment",
    keyword: "palm jumeirah property investment",
    title: "Palm Jumeirah Property Investment: Prices, Service Charges & Exit",
    description:
      "Palm Jumeirah entry: apartments from roughly AED 2.5M, villas far higher; service charges up to AED 30+/sqft; yields 3.5–5%. Frond vs trunk vs Crescent — liquidity, premiums and the exit plan.",
    h1: "Palm Jumeirah as an investment: what you pay, what you earn, how you exit",
    answer:
      "Palm Jumeirah is Dubai's prestige address: apartments from roughly AED 2.5M (trunk towers), signature villas on the Fronds at multiples of that. Gross yields run 3.5–5% with the city's highest service charges (up to AED 30+/sqft) on some buildings. The investment case is capital preservation and scarcity, not yield — and the exit depends heavily on which part of the Palm you own.",
    sections: [
      {
        heading: "The three Palms",
        body: "The Trunk (Shoreline, Golden Mile, Palm Tower): apartments, relative liquidity, entry from ~AED 2.5M. The Fronds: signature and garden homes — ultra-prime, thin market, huge ticket sizes, price driven by plot/renovation quality. The Crescent (Atlantis-side hotels/residences): branded and hotel-serviced stock with distinct service-charge structures. Each is a different market with a different buyer pool — 'Palm Jumeirah' as one area is how buyers misprice exits.",
      },
      {
        heading: "Costs that swing the return",
        body: "Service charges up to AED 30+/sqft (among the city's highest), private-pool and beach upkeep on villas, chiller arrangements, and on the Fronds, community/maintenance obligations that can run to six figures a year on larger plots. Rent evidence is similarly split: trunk apartments let steadily to professionals and tourists; frond villas let thinly at very high rates with long voids. The net gap between best and worst Palm purchases routinely exceeds 1.5 percentage points.",
      },
      {
        heading: "The exit plan before the entry",
        body: "Palm liquidity is episodic: strong in boom phases, thin in corrections, and entirely dependent on the sub-market. Golden-Visa-threshold tickets (AED 2M+) are easy here; fast exits at fair prices are not, on the Fronds. Before buying: check the building's or frond's actual transaction history on DLD records, three years of service charges, and short-stay permission where relevant. Scarcity preserves capital; it does not guarantee a buyer when you need one.",
      },
    ],
    stats: [
      { label: "Apartment entry", value: "≈ AED 2.5M+ (trunk)" },
      { label: "Service charges", value: "Up to AED 30+ /sqft" },
      { label: "Gross yield", value: "≈ 3.5–5%" },
      { label: "Exit market", value: "Episodic; sub-market matters" },
    ],
    faqs: [
      {
        q: "Is Palm Jumeirah a good investment?",
        a: "For capital preservation, prestige and Golden-Visa-qualifying tickets, historically yes. For net yield, no — service charges and episodic liquidity eat returns versus mid-market corridors.",
      },
      {
        q: "How much do Palm Jumeirah apartments cost?",
        a: "Trunk apartments have recently started around AED 2.5M; Frond signature villas run into the tens of millions. Verify current DLD transactions for the specific building or frond.",
      },
      {
        q: "What are the service charges on the Palm?",
        a: "Among Dubai's highest — up to AED 30+ per sqft on some buildings, plus villa community costs that can reach six figures annually on larger plots.",
      },
      {
        q: "Which part of the Palm is easiest to resell?",
        a: "The trunk apartment towers have the deepest buyer pool. Frond villas are thin-market ultra-prime: exits take longer and depend on the year.",
      },
    ],
    related: ["downtown-dubai-property-costs", "best-area-to-buy-property-in-dubai-for-investment", "dubai-golden-visa-property-investment"],
  },
];
