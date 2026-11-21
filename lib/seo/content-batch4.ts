import type { SeoGuide } from "./types";

// Batch 4: high-volume AEO clusters — definition and comparison queries that
// win featured snippets and AI citations. Reuses existing guide styles only.
export const batch4: SeoGuide[] = [
  {
    slug: "carpet-area-vs-built-up-vs-super-built-up",
    keyword: "carpet area vs built up vs super built up area",
    title: "Carpet Area vs Built-Up vs Super Built-Up (With Loader Example)",
    description:
      "You pay per sqft of super built-up but live in carpet area — often 25–35% less. Definitions, the RERA carpet-area rule, a worked 1,000 sqft loader example and how to compare prices honestly.",
    h1: "Carpet area vs built-up vs super built-up: what you're really paying for",
    answer:
      "Carpet area is the floor you can actually use (walls-to-walls inside the flat). Built-up adds walls and balcony (~10–15% more). Super built-up adds your share of lobby, lifts, corridors and amenities (~25–35% more than carpet). RERA forces builders to quote carpet area on agreements — so always divide the all-in price by carpet area, not super built-up, when comparing two flats.",
    sections: [
      {
        heading: "The three areas, defined once",
        body: "Carpet area: net usable floor inside the external walls (RERA defines it precisely — including internal walls and balcony, excluding external walls, service shafts, lifts, corridors, terrace). Built-up: carpet + internal and external walls + balcony — typically 10–15% above carpet. Super built-up: built-up + your proportionate share of common areas (lobby, lift shafts, corridors, clubhouse, sometimes even amenities across the project) — 25–35% above carpet in most towers, more where lobbies and clubhouses are grand. The 'loading' is that gap.",
      },
      {
        heading: "A 1,000 sqft (super built-up) loader example",
        body: "At 30% loading, carpet is ~770 sqft. If the builder quotes ₹15,000/sqft on super built-up: ₹1.5 crore headline, but you're really paying ₹19,480/sqft of carpet. The tower across the road quoting ₹16,200/sqft at 20% loading (carpet 833 sqft) works out to ₹19,440/sqft of carpet — the 'more expensive' builder is effectively cheaper. This single computation kills most misleading launch comparisons, and it is exactly how the Comparison Desk normalizes price per sqft.",
      },
      {
        heading: "The RERA rule and the resale caveat",
        body: "Since RERA (2016), agreements must state carpet area, and any shortfall over 3% must be refunded with interest — buyers have real protection on new launches. Resale deals have no such floor: sellers quote whatever they like, so measure or demand the actual carpet figure. Property tax, maintenance per sqft and stamp duty bases also vary by which area the authority uses — never assume they all match.",
      },
    ],
    stats: [
      { label: "Typical loading", value: "25–35% (super → carpet)" },
      { label: "RERA protection", value: "3% carpet shortfall → refund" },
      { label: "Compare on", value: "Price ÷ carpet area" },
      { label: "Example gap", value: "₹15,000 super ≈ ₹19,500 carpet" },
    ],
    faqs: [
      {
        q: "What is carpet area in simple words?",
        a: "The floor area you can actually use inside the flat's walls — where your carpet would lie. RERA defines it to include internal walls and balcony but exclude external walls, shafts, lifts and corridors.",
      },
      {
        q: "How much bigger is super built-up than carpet area?",
        a: "Typically 25–35% in Indian towers — more where clubhouses and lobbies are large. Ask the builder for the loading percentage; RERA agreements must disclose carpet area directly.",
      },
      {
        q: "Which area should I compare prices on?",
        a: "Carpet area, always. Dividing all-in price by carpet area is the only honest per-sqft comparison between two projects with different loadings.",
      },
      {
        q: "Does the builder have to refund if carpet area is less than promised?",
        a: "Yes — under RERA, if the carpet area delivered is less than promised by more than 3%, the builder must refund the excess with interest (within set timelines).",
      },
    ],
    related: ["all-in-cost-of-buying-a-flat-in-india", "gst-on-under-construction-property-india", "construction-linked-payment-plan-vs-down-payment"],
  },
  {
    slug: "rera-possession-delay-compensation",
    keyword: "rera possession delay compensation",
    title: "Builder Delayed Possession? Your RERA Rights & Compensation",
    description:
      "Missed possession date = monthly interest refund under RERA Section 18, or exit with full money + interest. The complaint process, the timelines that apply, and the clauses to check before booking.",
    h1: "Delayed possession in India: the compensation RERA gives you",
    answer:
      "If the builder misses the possession date on the agreement, RERA Section 18 gives you two choices: hold on and collect interest (typically the EMI rate + 2–3%) for every month of delay, or exit and get the full money back with that interest within 45 days of the order. You file with the state RERA authority (form + fee, mostly online); buyers have also won 2× interest in consumer forum cases for 'unfair trade practice' delays.",
    sections: [
      {
        heading: "What the law actually gives you",
        body: "Section 18: if the promoter fails to complete or give possession on the agreed date, the buyer may (a) withdraw and get full refund plus prescribed interest within 45 days of the order, or (b) stay invested and receive the prescribed interest for every month of delay until possession. The prescribed rate varies by state — commonly the SBI highest home-loan rate + 2 to 3 points. Note the date that counts: the possession date in your RERA-registered agreement, not a 'subject to approvals' brochure line.",
      },
      {
        heading: "Filing the complaint, realistically",
        body: "File on your state RERA portal (or the relevant authority for the project's state): buyer details, project RERA number, agreement, payment proof, the missed date, and relief sought. Fees are small (₹1,000–5,000); most states run e-hearings. Typical outcomes run 6–18 months from filing. Keep paying your EMIs during the case (defaulting hurts your case and your CIBIL), keep every demand letter, and cite the builder's own delay notices — RERA also forces builders to extend dates formally with reasons, and unapproved date shifts strengthen your case.",
      },
      {
        heading: "The prevention, for the next purchase",
        body: "Before booking: check the project's RERA page for its original completion date and any extensions (each extension is public record and a delay pattern is visible), check the builder's delivered projects, and prefer CLP schedules that keep your money low while construction lags. A tower that has already filed two RERA extensions is a pricing signal, not a footnote — delay history is a core ProofBar check for exactly this reason.",
      },
    ],
    stats: [
      { label: "Legal basis", value: "RERA Section 18" },
      { label: "Interest", value: "≈ Loan rate + 2–3% / month" },
      { label: "Refund window", value: "45 days after order" },
      { label: "Filing cost", value: "₹1,000–5,000 + mostly online" },
    ],
    faqs: [
      {
        q: "How much compensation can I get for delayed possession?",
        a: "Usually the prescribed interest for every month of delay (state-set; commonly home-loan rate plus 2–3%), either monthly while you hold, or with a full refund if you exit. Consumer forums have also awarded compensation beyond interest in egregious cases.",
      },
      {
        q: "Can I withdraw and get a full refund for a delayed flat?",
        a: "Yes — Section 18 lets you exit with the entire amount paid plus interest, payable within 45 days of the RERA order. That right applies even mid-construction if the agreed date has passed.",
      },
      {
        q: "Where do I file a RERA complaint for delay?",
        a: "With the Real Estate Regulatory Authority of the state where the project is located — most states accept online filings with the project RERA number, agreement copy and payment proofs.",
      },
      {
        q: "The builder sent an extension letter. Does that kill my claim?",
        a: "Not automatically. Unilaterally imposed date changes without RERA force majeure justification are frequently rejected; formal, approved extensions with reasons are the builder's defense. Check whether the extension was registered with RERA.",
      },
    ],
    related: ["how-to-verify-property-title-online-in-india", "gst-on-under-construction-property-india", "construction-linked-payment-plan-vs-down-payment"],
  },
  {
    slug: "oc-and-cc-meaning-flat",
    keyword: "occupancy certificate and completion certificate meaning",
    title: "OC and CC Full Form: Occupancy Certificate vs Completion Certificate",
    description:
      "OC = building is safe and legal to occupy; CC = construction matches the sanctioned plan. Why buying without OC risks water/power connections, penalties and demolition — and how to check it.",
    h1: "OC and CC on a flat: what they mean and why buying without OC is a trap",
    answer:
      "The Completion Certificate (CC) says construction matches the sanctioned plan; the Occupancy Certificate (OC) says the finished building is fit to live in and legally habitable. No OC = the flat is legally not livable: civic authorities can deny water, electricity and sewage connections, treat occupancy as unauthorized, levy penalties or even order demolition of illegal portions. Ready flats without OC should be bought only at a steep discount with eyes open — and financing is harder.",
    sections: [
      {
        heading: "The two certificates, precisely",
        body: "CC (Completion Certificate): the civic body certifies construction was completed per the sanctioned plan — floor count, FAR/FSI, setbacks, parking. OC (Occupancy/Certificate of Completion and Occupancy): issued after inspection of the finished building — safety, fire compliance, drainage — certifying it's fit for occupation. CC comes first; OC follows. In many cities both are now issued together as a combined certificate. RERA requires projects to obtain OC before handing over possession, and buyers should make OC a payment-release condition on final instalments.",
    },
      {
        heading: "What goes wrong without an OC",
        body: "Life without OC: municipal water/sewer connections denied or provisional, power often on builder's temporary connection, property tax assessed at penal 'unauthorized' rates, insurance complicated, and resale harder because banks refuse or discount loans on OC-less flats. Deviations (extra floors, reduced setbacks, unapproved commercial use) can attract compounding fees or, in the extreme, demolition notices of unauthorized portions. Generations of buyers have 'managed' without OC — that is survivorship bias, not safety.",
      },
      {
        heading: "How to check, before you pay",
        body: "Ask for the OC copy and verify with the civic body (municipal corporation portals list issued certificates; RERA filings show OC status too). For under-construction: make OC handover a contractual condition before the last instalment. For resale without OC: price in the compounding/regularization cost, confirm the deviation is compoundable (structural deviations often aren't), and expect thinner financing. OC status is one of the seven ProofBar checks — the fastest deal-breaker in the audit.",
      },
    ],
    stats: [
      { label: "CC", value: "Construction matches plan" },
      { label: "OC", value: "Fit and legal to occupy" },
      { label: "Without OC", value: "Connections/tax/loan risk" },
      { label: "Check", value: "Municipal portal + RERA filing" },
    ],
    faqs: [
      {
        q: "What is the full form of OC and CC in flats?",
        a: "OC = Occupancy Certificate; CC = Completion Certificate. CC certifies construction per sanctioned plan; OC certifies the building is fit and legal to occupy. OC is the one you must have before moving in.",
      },
      {
        q: "Can I take possession without an OC?",
        a: "Physically yes, legally no. Without OC, occupancy is technically unauthorized — municipal connections, tax treatment, insurance and resale financing all carry risk.",
      },
      {
        q: "Can I get a home loan for a flat without OC?",
        a: "Most lenders refuse or heavily discount OC-less properties since collateral legality is impaired. Some finance with regularization evidence; expect harder terms.",
      },
      {
        q: "Can an OC be issued after construction deviations?",
        a: "Only if deviations are compoundable — many cities allow compounding minor FAR/setback deviations with fees. Structural and multi-floor deviations often cannot be regularized.",
      },
    ],
    related: ["how-to-verify-property-title-online-in-india", "all-in-cost-of-buying-a-flat-in-india", "rera-possession-delay-compensation"],
  },
  {
    slug: "documents-required-to-buy-resale-flat",
    keyword: "documents required to buy resale flat",
    title: "Documents Required to Buy a Resale Flat (Full Checklist)",
    description:
      "The 12-document resale checklist: title deed chain, EC 30 years, society NOC, share certificate, tax receipts, OC, sanctioned plan, RERA, seller's loan status — who provides what and what kills deals.",
    h1: "Buying a resale flat: the document checklist that prevents every classic scam",
    answer:
      "Collect and verify: 30-year title deed chain (or 13-year minimum bank-grade), Encumbrance Certificate, society share certificate and NOC, latest property-tax and maintenance receipts, sanctioned plan and OC, RERA details, seller's ID/PAN, loan closure or outstanding-claim letter, and the registered agreement to sell. Two checks stop most frauds: the deed chain proves the seller owns the flat, and the NOC plus dues receipts prove nobody else has a claim on it.",
    sections: [
      {
        heading: "Title and encumbrance papers",
        body: "1) Title deed chain — every registered transfer from the developer to the seller (or 30-year search). 2) Encumbrance Certificate covering at least 13 years. 3) If the seller's original purchase had a home loan: the loan closure letter and discharge of mortgage from the registry, or the bank's outstanding-letter plus a plan to close at transfer (loan payoff happens at/before registration from your payment). 4) Seller's PAN and address proof — TDS 1% applies above ₹50 lakh and you must file Form 26QB.",
      },
      {
        heading: "Society and building papers",
        body: "5) Share certificate (society membership) with transfer endorsement. 6) Society NOC for transfer — confirming no dues and first-right process followed. 7) Latest maintenance dues clearance. 8) Property-tax receipts (latest years). 9) OC/CC and sanctioned plan — the deal-breaker set; no OC, no bank financing, real risk. 10) RERA registration if the building was sold under RERA. 11) Utility bills and meter transfer documents. 12) Registered Agreement to Sell + sale deed draft vetted by your lawyer — never sign the builder/seller's own draft unreviewed.",
      },
      {
        heading: "The three checks that kill most bad deals",
        body: "One: name on the title deed chain matches the seller exactly (or a registered, stamped PoA governs). Two: EC shows no live mortgage or the closure plan is documented with the bank. Three: OC exists and tax/maintenance dues are zero. Everything else is negotiable; those three are walk-aways. Bundle them as a pre-payment audit — this is the ProofBar checklist in manual form, and running it before token money is the cheapest insurance in property.",
      },
    ],
    stats: [
      { label: "Title search depth", value: "13 yrs min / 30 yrs ideal" },
      { label: "TDS trigger", value: "1% if price > ₹50 lakh" },
      { label: "Deal-breakers", value: "Deed chain, EC, OC" },
      { label: "Always", value: "Lawyer-vetted draft deed" },
    ],
    faqs: [
      {
        q: "What documents should the seller give me for a resale flat?",
        a: "Original title deed chain, EC, share certificate, society NOC, tax and maintenance clearance, OC/CC and sanctioned plan, utility receipts, loan closure documents, and ID/PAN. Then a lawyer-vetted registered sale deed at transfer.",
      },
      {
        q: "Is a society NOC mandatory for resale transfer?",
        a: "In cooperative-society buildings, effectively yes — the society's transfer process and NOC confirm dues are clear and membership transfers properly. Apartments under RERA-managed associations differ slightly; your lawyer will confirm the local rule.",
      },
      {
        q: "The seller's home loan is still running. Can I still buy?",
        a: "Yes — the standard route: bank receives your payment (or a loan-transfer) to close the mortgage and release the original deeds at/before registration. Never pay the seller directly against a mortgaged flat without the bank in the loop.",
      },
      {
        q: "How many years of title documents do I need?",
        a: "Banks typically require a 13-year search; 30 years is the safer standard. Older allottment/lease documents (DDA, MHADA, cooperative schemes) substitute for older deeds where the system began with allotment.",
      },
    ],
    related: ["how-to-verify-property-title-online-in-india", "oc-and-cc-meaning-flat", "capital-gains-tax-on-property-sale-in-india"],
  },
  {
    slug: "is-dubai-property-a-good-investment",
    keyword: "is dubai property a good investment",
    title: "Is Dubai Property a Good Investment? The Honest 2026 Answer",
    description:
      "Yields 5–8% gross, zero property/income tax, easy Golden Visa — against supply waves, service charges, episodic liquidity and developers' cycles. The honest case, the risks, and who should buy.",
    h1: "Is Dubai property a good investment? The honest case and the honest risks",
    answer:
      "For the right buyer: yes, with conditions. The case — 5–8% gross yields (2–3 points above Indian metros), no property or capital-gains tax, stable currency (AED pegged to USD), easy ownership and a 10-year Golden Visa at AED 2M. The risks — cyclical supply waves that crush rents, high service charges, episodic liquidity in corrections, and developer quality variance. Dubai rewards cash-flow investors with 5+ year horizons and punishes short-term speculators.",
    sections: [
      {
        heading: "The honest case for",
        body: "Net yields of 3.5–6% in cash (versus ~2–3% gross in Indian metros), zero annual property tax and zero capital-gains tax on exit, a pegged hard currency, full freehold ownership for foreigners, and residency (Golden Visa at AED 2M) attached to the asset. Transaction costs (~7%) are lower than India's 8–12%. For an Indian buyer, Dubai is also the only major market where rent arrives in a hard currency while the purchase can be funded through LRS.",
      },
      {
        heading: "The honest risks",
        body: "Dubai real estate moves in waves — handover surges in 2009, 2015-19 and likely this decade's supply calendar can compress rents 10–20% in affected districts. Service charges (AED 10–30+/sqft) and quality variance between developers are real yield drags. Liquidity is episodic: selling fast in a soft market means discounting. And Indian tax residents owe Indian capital-gains tax at exit despite the UAE's zero — 'tax-free' is a UAE statement, not yours.",
      },
      {
        heading: "Who should buy, and the decision rule",
        body: "Good fit: cash-flow investors with 5+ year horizons, Golden-Visa seekers, hard-currency income savers who want an inflation-pegged asset, and end-users splitting time with India. Bad fit: anyone expecting to flip within 2 years, or who cannot absorb a 15% drawdown without selling. Decision rule: buy in supply-disciplined districts, top-tier or verified developers, after checking three years of service charges and DLD transaction prices — and compare net-to-net against your Indian alternative, gross-to-gross lies.",
      },
    ],
    stats: [
      { label: "Gross yields", value: "≈ 5–8%" },
      { label: "Property tax", value: "0%" },
      { label: "Golden Visa", value: "AED 2M, 10 years" },
      { label: "Main risk", value: "Supply waves + liquidity" },
    ],
    faqs: [
      {
        q: "Is Dubai property worth investing in for Indians?",
        a: "Often yes — hard-currency rents, zero property tax, freehold ownership and Golden Visa eligibility, funded through LRS. Weigh against supply-cycle risk and the fact that Indian capital-gains tax still applies to you at exit.",
      },
      {
        q: "What are the biggest risks of Dubai property?",
        a: "Supply waves compressing rents in specific districts, high service charges, episodic liquidity in corrections, and developer delivery/quality variance.",
      },
      {
        q: "Does Dubai property give residency?",
        a: "Yes — AED 2M+ property qualifies for the 10-year renewable Golden Visa, including with certain mortgaged structures. See the Golden Visa guide for the full file.",
      },
      {
        q: "Is Dubai better than Indian real estate for yield?",
        a: "On yield, generally yes — 5–8% gross versus 2–3% in Indian metros. On appreciation cycles, Dubai is more volatile. Compare net-to-net, not gross-to-gross.",
      },
    ],
    related: ["dubai-property-rental-yields", "mumbai-vs-dubai-property-investment", "dubai-golden-visa-property-investment"],
  },
  {
    slug: "mumbai-vs-dubai-property-investment",
    keyword: "mumbai vs dubai property investment",
    title: "Mumbai vs Dubai Property: Where Should an Indian Invest in 2026?",
    description:
      "Mumbai: 2–3% yields, 7% transfer costs, rupee asset, deep liquidity. Dubai: 5–8% gross yields, ~7% costs, USD-pegged, zero property tax. Full side-by-side: yield, tax, liquidity, currency, exit.",
    h1: "Mumbai vs Dubai property: the side-by-side an Indian buyer actually needs",
    answer:
      "Mumbai: ₹8–12% all-in transfer costs, gross yields ~2–3%, rupee income, deep and permanent liquidity, long-term capital growth with RERA protection. Dubai: ~7% transfer costs, 5–8% gross yields (3.5–6% net), USD-pegged rent, zero property tax, Golden Visa at AED 2M, but cyclical supply risk. Yield and hard currency favor Dubai; familiarity, self-use optionality, rupee-match and liquidity favor Mumbai. Many families do both: home to live in India, income in Dubai.",
    sections: [
      {
        heading: "The numbers side by side",
        body: "Transfer costs: Mumbai ~7–8% (6% stamp + capped registration + extras); Dubai ~6.5–7%. Yields: Mumbai 2–3% gross (net barely 1.5–2.5% after society charges and vacancy); Dubai 5–8% gross, 3.5–6% net. Tax on rent: India taxes both (Dubai rent is taxable in India for residents; UAE takes no income tax). Appreciation: Mumbai compounds steadily in absolute rupees; Dubai swings in cycles but in a USD-pegged currency. Ticket sizes: A decent Mumbai 2BHK (~₹3–4.5 crore) buys a premium Dubai 1–2BR plus a Golden Visa.",
      },
      {
        heading: "What only matters to you",
        body: "Currency match: if your expenses are in INR, a rupee asset removes FX anxiety; if you save in USD or plan UAE life, AED income is natural. Self-use: an owned Mumbai flat is an option to live near family; a Dubai flat is a rental plus holiday-home. Management distance: Dubai as an NRI landlord means property managers (5%) and DEWA nuances; Mumbai self-management is easier. Liquidity: Mumbai's buyer pool never disappears; Dubai's thins in corrections — your exit horizon decides how much that matters.",
      },
      {
        heading: "The verdict rule",
        body: "Maximize cash flow in hard currency → Dubai (yield districts, verified developer, service-charge-checked). Long-horizon rupee compounding with self-use optionality → Mumbai (or your home metro), bought on all-in cost and title proof. The allocation logic — income asset abroad, life asset at home — is why the Comparison Desk shows both markets' true all-in costs in one place: the honest comparison is never on sticker price.",
      },
    ],
    stats: [
      { label: "Mumbai yields", value: "≈ 2–3% gross" },
      { label: "Dubai yields", value: "≈ 5–8% gross" },
      { label: "Transfer costs", value: "≈ 7–8% vs ~7%" },
      { label: "Dubai bonus", value: "Golden Visa at AED 2M" },
    ],
    faqs: [
      {
        q: "Is Dubai cheaper than Mumbai for property?",
        a: "Per sqft of comparable quality, often yes — AED 1,500–2,500/sqft (₹3.4–5.6 lakh) in prime Dubai versus ₹5–15 lakh/sqft in prime Mumbai. But total returns depend on yields and cycles, not entry price.",
      },
      {
        q: "Do I pay Indian tax on Dubai rental income?",
        a: "As an Indian tax resident, yes — global income is taxable in India, with DTAA credit for anything UAE-withheld. The UAE itself takes no income tax on it.",
      },
      {
        q: "Which is safer: Mumbai or Dubai property?",
        a: "Different risks: Mumbai offers permanent liquidity and RERA-backed protection with lower yields; Dubai offers higher yields and hard currency with supply-cycle and liquidity risk. 'Safer' depends on your horizon.",
      },
      {
        q: "Can I buy in both markets with one ₹4 crore budget?",
        a: "Frequently yes — a ₹2.5–3 crore home metro flat plus a Dubai income unit above the Golden-Visa threshold is a common family allocation. Model each on all-in cost and net yield before splitting.",
      },
    ],
    related: ["is-dubai-property-a-good-investment", "all-in-cost-of-buying-a-flat-in-india", "dubai-property-rental-yields"],
  },
  {
    slug: "rental-yield-indian-cities",
    keyword: "rental yield in indian cities",
    title: "Rental Yields in Indian Cities: Which City Pays the Most?",
    description:
      "Indian metros yield 2–3.5% gross: Bangalore and Pune lead (~3.5%), Mumbai and Delhi trail (2–2.5%). Net after society charges, tax and vacancy — and the honest Dubai comparison.",
    h1: "Rental yields across Indian cities: where the rent actually pays",
    answer:
      "Indian residential yields are the world's lowest among major markets: roughly 2–3.5% gross. Bangalore and Pune lead (~3–3.5%) on tech rental demand; Hyderabad and Chennai sit mid-band; Mumbai, Delhi NCR and Kolkata trail (2–2.5%) because capital values outrun rents. Net of society charges, property tax, vacancy and tax on rent, expect 1.5–3%. Indian property is a capital-appreciation play with a small income coupon — yield investors look abroad.",
    sections: [
      {
        heading: "City bands, honestly",
        body: "Bangalore: ~3–3.5% gross — IT corridors (Whitefield, Sarjapur, Bellandur) rent strongly against moderate capital values. Pune: ~3–3.5% — Hinjewadi/Kharadi demand plus mid-priced entry. Hyderabad: ~3% in the west corridor. Chennai: ~2.5–3%. Kolkata: ~2.5–3% with low entry prices. Mumbai and Gurugram/Delhi: ~2–2.5% — premium capital values with capped rents. Commercial and co-living products yield more (6–9%) but are different risk classes entirely.",
      },
      {
        heading: "From gross to net: the Indian haircut",
        body: "Subtract society/maintenance charges (₹2–5/sqft/month, sometimes far more in premium towers), property tax, brokerage on tenant turnover (~1 month per cycle), vacancy (1 month a year = ~8% of rent), and income tax on rent after the 30% standard deduction. A 3% gross Mumbai-adjacent flat routinely nets 1.8–2.2%. Versus Dubai's 3.5–6% net, the income gap is structural: Indian capital values are high relative to local rents, and that is a decades-long feature, not a bug.",
      },
      {
        heading: "How to use yield in an Indian decision",
        body: "Within India, yield is a tiebreaker, not a strategy: pick the city/job-market you understand, then among shortlisted towers let net yield, all-in cost and builder record decide — a 3.4% vs 2.8% gross gap between two Gurugram towers flips once society charges and registry value enter. If income is your actual goal, run the same computation on Dubai stock (the Comparison Desk's outflow schedule does this per property) instead of chasing the best of a low-yield market.",
      },
    ],
    stats: [
      { label: "Bangalore / Pune", value: "≈ 3–3.5% gross" },
      { label: "Mumbai / NCR", value: "≈ 2–2.5% gross" },
      { label: "Typical net", value: "1.5–3%" },
      { label: "Vacancy cost", value: "≈ 8% of rent / month" },
    ],
    faqs: [
      {
        q: "Which Indian city has the highest rental yield?",
        a: "In recent cycles, Bangalore and Pune lead at roughly 3–3.5% gross, driven by tech-corridor rental demand against moderate capital values.",
      },
      {
        q: "Why are Indian rental yields so low?",
        a: "Capital values are high relative to local rents — a structural feature of Indian metros. Expect 2–3.5% gross, and 1.5–3% net after charges, vacancy and tax.",
      },
      {
        q: "Is rental income enough to justify Indian property?",
        a: "Rarely on its own. Indian residential is a capital-appreciation play with a small income coupon. If income is the goal, compare net-to-net with Dubai or commercial products.",
      },
      {
        q: "How do I compute net rental yield correctly?",
        a: "(Annual rent − society charges − property tax − vacancy allowance − brokerage amortization − tax) ÷ all-in acquisition cost including stamp duty, registration and interiors. Never divide gross rent by sticker price.",
      },
    ],
    related: ["all-in-cost-of-buying-a-flat-in-india", "mumbai-vs-dubai-property-investment", "is-dubai-property-a-good-investment"],
  },
  {
    slug: "documents-required-for-nri-home-loan",
    keyword: "documents required for nri home loan",
    title: "Documents Required for an NRI Home Loan (Complete Checklist)",
    description:
      "NRI home-loan file: passport/visa, overseas address proof, income documents (salary slips/tax returns, NRE/NRO statements), PoA, property papers and the credit checks lenders actually run.",
    h1: "NRI home loan documents: the complete file lenders ask for",
    answer:
      "Keep ready: passport + visa/OCI, overseas residence proof, income proof (6 months' salary slips or 2–3 years' tax returns, employment contract), 6–12 months' NRE/NRO statements, Indian credit checks (CIBIL; some banks pull overseas bureau), the property's title chain and RERA details, your PoA if not signing in person, and processing-fee cheque. Salaried NRIs clear fastest; self-employed need fuller business documentation.",
    sections: [
      {
        heading: "Identity, income, banking",
        body: "Identity: passport (all pages), valid visa or OCI card, PAN (apply if absent — needed for the loan and later TDS filings), overseas address proof (utility bill/bank statement/employee letter). Income for salaried: latest 6 months' payslips or salary certificates, employment contract or appointment letter, and 6–12 months of statements showing salary credits. Self-employed: 2–3 years of tax returns, financials, business proof. Banking: NRE/NRO/FCNR statements — lenders want to see your cash-flow discipline, not just income.",
      },
      {
        heading: "Legal and property papers",
        body: "The lender runs its own title search, but your file speeds it: the property's title deed chain, EC, sanctioned plan, OC (or delivery schedule for UC), RERA registration, and the builder's/ seller's details. If you will not travel: the specific Power of Attorney — executed before the consulate, adjudicated in India — is part of the loan file itself, since the loan agreement and mortgage deed are signed by your holder. Add post-dated ECS/NACH mandates on your NRE/NRO account for EMIs.",
      },
      {
        heading: "What lenders quietly check",
        body: "CIBIL (an empty Indian credit history slows approval — a secured card or small loan history helps), your employer's country and stability, remaining working years vs tenure, and country-of-residence risk lists (some banks restrict certain jurisdictions). Rejections are usually income-documentation format (overseas payslips not on letterhead), not credit. A pre-approval with complete file takes 1–3 weeks; it is worth doing before you choose the flat — it also strengthens your negotiating position.",
      },
    ],
    stats: [
      { label: "Income proof", value: "6 mo slips / 2–3 yr returns" },
      { label: "Bank statements", value: "6–12 months NRE/NRO" },
      { label: "Credit check", value: "CIBIL (+ overseas bureau)" },
      { label: "Pre-approval time", value: "≈ 1–3 weeks" },
    ],
    faqs: [
      {
        q: "What documents does an NRI need for a home loan in India?",
        a: "Passport + visa/OCI, PAN, overseas address proof, 6 months' payslips or 2–3 years' tax returns, 6–12 months' NRE/NRO statements, the property's title chain and RERA details, and the PoA if signing remotely.",
      },
      {
        q: "Do NRIs need a PAN card for a home loan?",
        a: "Yes — PAN is required for the loan processing and for the TDS/registration paperwork around the purchase. Apply through the overseas PAN process if you don't have one.",
      },
      {
        q: "Is CIBIL required for NRIs?",
        a: "Lenders pull your CIBIL; a thin Indian history is manageable but slows things. Some banks also assess overseas bureau reports where your country allows it.",
      },
      {
        q: "Can I get an NRI home loan without visiting India?",
        a: "Yes — with a specific Power of Attorney executed at the consulate and adjudicated in India, the entire loan (agreement, mortgage deed, disbursement) can complete remotely.",
      },
    ],
    related: ["nri-home-loan-india-rules", "power-of-attorney-property-purchase-nri", "nri-buying-property-in-india-rules"],
  },
];
