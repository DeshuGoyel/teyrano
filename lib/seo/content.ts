import type { SeoGuide } from "./types";
import { moreGuides } from "./content-more";
import { batch3 } from "./content-batch3";
import { batch4 } from "./content-batch4";
import { batch5 } from "./content-batch5";
import { batch6 } from "./content-batch6";
import { batch7 } from "./content-batch7";
import { batch8 } from "./content-batch8";
import { batch9 } from "./content-batch9";

export type { SeoGuide, Faq } from "./types";

const base: SeoGuide[] = [
  {
    slug: "buy-property-in-dubai-from-india",
    keyword: "buy property in dubai from india",
    title: "How to Buy Property in Dubai from India (2026): 8–10% Extra Costs, Steps & Rules",
    description:
      "Full ownership, no sponsor needed. The real budget: price + 8–10% (4% DLD, 2% agency, trustee, mortgage) + LRS $250k/yr funding route — with every step and check.",
    h1: "Buying property in Dubai from India: the complete cost and process guide",
    answer:
      "Indians can buy property in Dubai designated freehold areas with full ownership — no local partner or residency required. Budget 8–10% on top of the price for the 4% DLD transfer fee, ~2% agency fee, trustee office charges and mortgage costs, then transfer funds through banking channels (LRS allows $250,000 per financial year per person).",
    sections: [
      {
        heading: "What you can own and where",
        body: "Since 2002, UAE law allows foreign freehold ownership in designated areas — Dubai Marina, Downtown, Business Bay, JVC, Palm Jumeirah and most new-launch communities. Freehold gives you title registered with the Dubai Land Department in your name, renewable in perpetuity. Leasehold (10–99 years) exists but freehold is what resale buyers and lenders want. Check the project on DLD's Trakheesi system before paying any booking amount.",
      },
      {
        heading: "The real cost stack Indians miss",
        body: "The sticker price is not the cost. Add: 4% DLD transfer fee + AED 580–4,250 registration admin, 2% agency fee (+5% VAT on it), AED 4,000+ trustee office fee, and if financing, ~0.25% mortgage registration plus a valuation fee. On a AED 2,000,000 apartment that is roughly AED 170,000–200,000 above price. Run both properties through an all-in comparison before choosing — a 5% cheaper sticker price can still be the more expensive buy.",
      },
      {
        heading: "Moving the money legally",
        body: "Under India's Liberalised Remittance Scheme you may remit up to $250,000 per financial year per person — a married couple buying jointly gets two limits. Use banking channels only; hawala routes create FEMA problems and destroy your exit. Keep the purchase agreement, DLD title deed (Oqood/Makani) and fee receipts — they matter for Indian tax treatment of later gains.",
      },
    ],
    stats: [
      { label: "DLD transfer fee", value: "4% of price" },
      { label: "Agency fee", value: "2% + 5% VAT" },
      { label: "LRS limit", value: "$250,000 / year / person" },
      { label: "True overhead", value: "8–10% above price" },
    ],
    faqs: [
      {
        q: "Can an Indian citizen buy property in Dubai without residency?",
        a: "Yes. Freehold ownership in designated areas is open to all nationalities, with or without a UAE residence visa. Ownership itself can even support a residency application at higher investment thresholds.",
      },
      {
        q: "How much does it really cost above the Dubai property price?",
        a: "Budget 8–10%: 4% DLD transfer fee, about 2% agency, trustee and registration admin charges, and mortgage registration if financing. On a AED 2M flat that is roughly AED 170,000–200,000.",
      },
      {
        q: "How much money can I send from India to buy Dubai property?",
        a: "Under LRS, $250,000 per financial year per resident individual. Joint buyers combine limits. Funds must move through banking channels to stay FEMA-compliant.",
      },
      {
        q: "Do I pay tax in India on Dubai property income or gains?",
        a: "As an Indian resident, your global income is taxable in India. Rental income and capital gains from Dubai property must be reported; the India–UAE DTAA prevents double taxation — keep DLD and fee records for both filings.",
      },
    ],
    related: ["hidden-costs-when-buying-property-in-dubai", "dubai-golden-visa-property-investment", "all-in-cost-of-buying-a-flat-in-india"],
  },
  {
    slug: "stamp-duty-and-registration-charges-in-mumbai",
    keyword: "stamp duty and registration charges in mumbai",
    title: "Mumbai Stamp Duty 2026: 6% + 1% Cess, ₹30k Cap & a ₹1 Cr Example",
    description:
      "Exact stack: 6% (5% + 1% metro cess) + 1% registration capped at ₹30,000 = ₹7.3 lakh on ₹1 crore. Woman-owner concession and the ready-reckoner trap, explained.",
    h1: "Stamp duty and registration charges in Mumbai, worked out on a real budget",
    answer:
      "In Mumbai you pay 6% stamp duty (5% duty + 1% metro cess) plus 1% registration fee capped at ₹30,000 for homes above ₹30 lakh — about ₹7 lakh on a ₹1 crore flat. Women pay no concession in Mumbai city limits, and duty is charged on the higher of agreement value or the government ready reckoner value.",
    sections: [
      {
        heading: "The rates, line by line",
        body: "Mumbai (BMC limits): 5% stamp duty + 1% metro cess = 6%, with 1% registration capped at ₹30,000. Buyers of under-construction homes also absorb 1% GST without input credit. Occasionally the state announces limited-window rebates for women buyers or specific bands — verify the current notification before you sign, because these change with budgets.",
      },
      {
        heading: "The ready reckoner trap",
        body: "Duty is computed on the higher of your agreement value or the ready reckoner (circle rate) for that building. In older societies where last registry prices lag asking prices, this can add lakhs. This is exactly the 'registry price fair' check in Teyrano's ProofBar audit — asking 5–7% above recent registries in the same society is a negotiating signal, not just a tax note.",
      },
      {
        heading: "A ₹1 crore Chembur example",
        body: "₹1,00,00,000 agreement value: stamp duty ₹6,00,000, registration ₹30,000 (capped), GST 1% if under construction ₹1,00,000. All-in transfer cost ≈ ₹7.3 lakh before agency and legal fees. Compare that cash-out timing too — duty and registration are due at registration, months before possession.",
      },
    ],
    stats: [
      { label: "Stamp duty", value: "5% + 1% metro cess" },
      { label: "Registration", value: "1% (cap ₹30,000)" },
      { label: "On ₹1 crore", value: "≈ ₹7.3 lakh" },
      { label: "Due at", value: "Registration, pre-possession" },
    ],
    faqs: [
      {
        q: "Is there a stamp duty concession for women in Mumbai?",
        a: "Unlike some other districts in Maharashtra, Mumbai (BMC limits) charges women the full 6%. Concessional windows have been announced in past budgets — always check the latest state notification.",
      },
      {
        q: "Why am I charged duty on a value higher than my agreement?",
        a: "Stamp duty applies on the higher of agreement value or the government ready reckoner value for the building. If the reckoner is above your price, you pay duty on the reckoner value.",
      },
      {
        q: "Is the registration fee really capped at ₹30,000?",
        a: "Yes, in Mumbai the 1% registration charge is capped at ₹30,000 for properties valued above ₹30 lakh. Below that, it is a straight 1%.",
      },
      {
        q: "When do I have to pay stamp duty and registration?",
        a: "At the time of registration of the agreement — usually within weeks of booking for under-construction homes, long before possession. Plan that cash outflow, it is one of the biggest early payments in your schedule.",
      },
    ],
    related: ["all-in-cost-of-buying-a-flat-in-india", "how-to-verify-property-title-online-in-india", "nri-buying-property-in-india-rules"],
  },
  {
    slug: "hidden-costs-when-buying-property-in-dubai",
    keyword: "hidden costs when buying property in dubai",
    title: "14 Hidden Costs When Buying Property in Dubai (2026, All Priced)",
    description:
      "4% DLD, 2% agency, trustee, 0.25% mortgage registration, AED 10–30/sqft service charges, DEWA deposits, chiller fees — the full 14-item list, each with a number.",
    h1: "Every hidden cost in a Dubai property purchase — priced and explained",
    answer:
      "Dubai's visible extras are the 4% DLD transfer fee, 2% agency fee and trustee charges. The ones buyers miss: annual service charges (AED 10–30+ per sqft, forever), DEWA deposits, chiller/AC fees in district-cooled buildings, mortgage registration 0.25%, valuation fees, and developer launch premiums over resale. On a 10-year hold these can exceed the transfer fees several times over.",
    sections: [
      {
        heading: "One-time costs at transfer",
        body: "4% DLD transfer fee + AED 580–4,250 admin; agency 2% + VAT; trustee office ~AED 4,000–5,250; mortgage registration 0.25% of loan + AED 290; property valuation AED 2,500–3,500 if financing. For cash buyers, transfer-day overhead is about 6.5–7% of price. For financed buyers it approaches 7–8% plus arrangement fees of 0.5–1% of the loan.",
      },
      {
        heading: "Recurring costs that decide your yield",
        body: "Service charges are the silent killer of Dubai rental yields: AED 10–30+ per sqft per year depending on the tower — on a 1,200 sqft apartment that is AED 12,000–36,000 annually, deducted before you compute net yield. Add district cooling consumption charges, DEWA housing fee (5% of annual rent once you rent it out), and property management ~5% if you are an overseas owner.",
      },
      {
        heading: "Exit costs",
        body: "Selling costs 2% agency + a DLD admin fee; there is no capital gains tax in the UAE today, but as an Indian tax resident your gains are still taxable in India under DTAA rules. Mortgage early-settlement fees (1% of outstanding, often) can also bite if you sell early. Model the full hold, not the purchase day.",
      },
    ],
    stats: [
      { label: "Transfer-day overhead", value: "6.5–7% (cash)" },
      { label: "Service charges", value: "AED 10–30+ / sqft / yr" },
      { label: "Mortgage registration", value: "0.25% of loan" },
      { label: "Sell-side agency", value: "2%" },
    ],
    faqs: [
      {
        q: "What is the biggest hidden cost in Dubai property?",
        a: "Annual service charges. At AED 10–30+ per sqft per year they recur forever and can swing net rental yield by 1–2 percentage points between comparable towers. Always read the tower's service charge history before buying.",
      },
      {
        q: "Is there capital gains tax when selling Dubai property?",
        a: "Not in the UAE today. But Indian tax residents are taxed on global gains under the India–UAE DTAA, so keep all purchase and transfer records for your Indian filing.",
      },
      {
        q: "Do I pay the 4% DLD fee on off-plan purchases too?",
        a: "Yes — on off-plan, the DLD fee (often 4%, sometimes discounted in launches) plus admin is payable on the Oqood registration, typically at first installments, not just on ready resale transfers.",
      },
      {
        q: "What is the DEWA housing fee?",
        a: "A 5% of annual rent charge added to the tenant's DEWA bill once the property is rented. Owner-occupiers don't pay it, but yield models for overseas landlords must include it.",
      },
    ],
    related: ["buy-property-in-dubai-from-india", "construction-linked-payment-plan-vs-down-payment", "dubai-golden-visa-property-investment"],
  },
  {
    slug: "how-to-verify-property-title-online-in-india",
    keyword: "how to verify property title online in india",
    title: "How to Verify a Property Title Online in India (State by State)",
    description:
      "Check title, encumbrances, RERA registration and tax dues online before you book: registry portals, EC search, RERA lookup and bank-lien checks — the exact steps, state by state.",
    h1: "Verify a property's title online before you pay a rupee: the working checklist",
    answer:
      "In most Indian states you can verify ownership and encumbrances online: download the Encumbrance Certificate from the state registration portal, cross-check the owner name against the latest sale deed, look up the project on RERA (rera.gov.in links every state), and pull the society's tax-dues status. A clean online trail does not replace a 30-year legal title search — it tells you whether to spend on one.",
    sections: [
      {
        heading: "The five checks, in order",
        body: "1) Encumbrance Certificate (EC) from the state registration portal — Maharashtra (igrmaharashtra), Karnataka (kaveri), Telangana (registration.telangana.gov.in) — covering at least 13, ideally 30 years. 2) Match the seller's name on the latest registered deed. 3) RERA lookup: project number, registration validity, complaints. 4) Municipal property-tax dues receipt. 5) Bank lien: a mortgage shows as a recorded charge in the EC; if the seller claims it is cleared, demand the discharge deed.",
      },
      {
        heading: "What online checks cannot see",
        body: "Pending litigation, undischarged inheritance claims, joint-owner disputes and OC/CC status often surface only in a lawyer's title search and society records. That is why a ProofBar-style audit bundles seven checks: title, RERA, registry-price sanity, lien/NOC, tax clearance, occupancy certificate and builder delivery record. Two of those — OC status and tax arrears — are among the most common deal-breakers in resale Mumbai and Gurugram, and both are checkable before booking.",
      },
      {
        heading: "Red flags that should stop the payment",
        body: "Seller name mismatch between EC and deed; 'power of attorney sale' without registered PoA; tax arrears for past years; project RERA expired or never registered; OC pending on a tower being sold as ready. Each one is a walk-away or price-cut signal — not a legal fixable later.",
      },
    ],
    stats: [
      { label: "Minimum search depth", value: "13 years (30 ideal)" },
      { label: "RERA check", value: "rera.gov.in → state portal" },
      { label: "Top deal-breaker", value: "Tax arrears / pending OC" },
      { label: "Cost of full search", value: "₹10,000–35,000 (lawyer)" },
    ],
    faqs: [
      {
        q: "Can I check property ownership online in India?",
        a: "Yes — every state's registration department portal lets you view registered deeds and download an Encumbrance Certificate for a small fee. Ownership = seller name matching the latest registered deed chain, not a broker's claim.",
      },
      {
        q: "How many years of title search are enough?",
        a: "Banks typically require 13 years; a 30-year search is the safer standard for freehold resale. Older 'collector land' or converted-agriculture plots can need deeper searches.",
      },
      {
        q: "How do I check if a flat's RERA registration is genuine?",
        a: "Go to rera.gov.in, open the state RERA portal, and search the project name or number. Genuine projects show registration validity, promoter details, sanctioned plan and quarterly progress filings.",
      },
      {
        q: "Does a clean Encumbrance Certificate guarantee a clear title?",
        a: "No. An EC shows registered encumbrances only. Unregistered claims, litigation and inheritance disputes need a lawyer's search. Treat a clean EC as permission to commission the full search, not as its substitute.",
      },
    ],
    related: ["all-in-cost-of-buying-a-flat-in-india", "nri-buying-property-in-india-rules", "stamp-duty-and-registration-charges-in-mumbai"],
  },
  {
    slug: "nri-buying-property-in-india-rules",
    keyword: "can nri buy property in india",
    title: "Can NRIs Buy Property in India? Rules, Funding & Taxes (2026)",
    description:
      "NRIs can buy residential and commercial property in India without RBI approval — but not agricultural land. Funding via NRE/NRO/FCNR, TDS on purchase, repatriation limits and tax on resale.",
    h1: "NRI property purchase in India: what you can buy, how to fund it, what you'll pay",
    answer:
      "NRIs and OCIs can buy any number of residential or commercial properties in India without RBI permission — but not agricultural land, plantations or farmhouses. Pay through NRE/NRO/FCNR accounts, register the same way as residents (full stamp duty), and note that buying from another NRI triggers a 20%+ TDS withholding on the seller's gains.",
    sections: [
      {
        heading: "What you can and cannot buy",
        body: "Allowed: unlimited residential and commercial property, jointly or singly, no RBI approval needed. Not allowed: agricultural land, plantation property and farmhouses — those need specific RBI permission, granted rarely. There is no visa or residency condition, and you can hold property through resident relatives via properly documented gifts.",
      },
      {
        heading: "Funding and repatriation",
        body: "Pay from your NRE, NRO or FCNR account, or via inward remittance. Repatriation of sale proceeds is allowed up to USD 1 million per financial year (two properties' worth per lifetime rules apply for older purchases), with a CA's certificate (Form 15CA/CB). If you bought with NRE/FCNR funds, the principal can be repatriated beyond the $1M cap in many cases — keep every wire record.",
      },
      {
        heading: "The TDS trap when buying from another NRI",
        body: "If the seller is an NRI, the buyer must withhold tax: 20%+ (plus cess/surcharge) on capital gains — effectively often on the whole price unless the seller secures a lower/nil certificate under section 197. Resident-to-resident sales only need 1% TDS above ₹50 lakh. Overseas buyers routinely budget for duty and fees but forget seller-TDS escrow mechanics — it delays registrations by weeks when unhandled.",
      },
    ],
    stats: [
      { label: "Agricultural land", value: "Not permitted" },
      { label: "RBI approval", value: "Not needed (resi/commercial)" },
      { label: "Repatriation", value: "USD 1M / financial year" },
      { label: "TDS, NRI seller", value: "20%+ on gains" },
    ],
    faqs: [
      {
        q: "Can an NRI buy agricultural land in India?",
        a: "No, not without specific RBI permission, which is granted only in exceptional cases. Residential and commercial property need no approval at all.",
      },
      {
        q: "Does an NRI pay higher stamp duty than a resident?",
        a: "No. Stamp duty and registration are identical for NRIs and residents in every state. Power-of-attorney execution costs a little more (PoA must be registered and, if signed abroad, attested/consularised).",
      },
      {
        q: "How much sale proceeds can an NRI send abroad after selling?",
        a: "Generally up to USD 1 million per financial year after taxes, with Form 15CA/CB certification. Proceeds of property bought with NRE/FCNR funds may be repatriated beyond that cap — confirm with your CA.",
      },
      {
        q: "I'm buying a resale flat from an NRI seller. What must I do?",
        a: "Deduct TDS at 20%+ on the capital gains (not the whole price if the seller obtains a 197 certificate), deposit it, and file the corresponding returns. Getting this wrong makes the buyer liable for the seller's tax.",
      },
    ],
    related: ["how-to-verify-property-title-online-in-india", "stamp-duty-and-registration-charges-in-mumbai", "all-in-cost-of-buying-a-flat-in-india"],
  },
  {
    slug: "dubai-golden-visa-property-investment",
    keyword: "dubai golden visa property investment 2 million aed",
    title: "Dubai Golden Visa Through Property: The AED 2M Rule Explained",
    description:
      "A 10-year Dubai Golden Visa needs AED 2M in property — mortgaged counts with conditions, off-plan counts with completed % rules. Requirements, documents, costs and the yield math.",
    h1: "Dubai property Golden Visa: eligibility, mortgages, off-plan and the true cost",
    answer:
      "Invest AED 2 million or more in UAE property — single or combined titles — and you qualify for the 10-year renewable Golden Visa. A mortgaged property qualifies with a down payment of AED 2M or a bank no-objection; off-plan counts if it meets completion/developer conditions. Budget the standard 6.5–7% transfer overhead plus AED ~900 visa processing.",
    sections: [
      {
        heading: "Who qualifies, exactly",
        body: "The property (or properties) must be valued at AED 2M+ by DLD standards — a valuation certificate is part of the file. Mortgaged property is eligible if either AED 2M is paid down or the bank issues an NOC; off-plan purchases can qualify with conditions on completion stage and approved developers. The visa covers spouse and children, and unlike older rules there is no minimum stay requirement.",
      },
      {
        heading: "The yield math people skip",
        body: "Chasing the AED 2M threshold in the wrong tower is how buyers end up with a visa and a bad asset. Two AED 2M comparable apartments can differ by AED 20,000+/year in service charges alone. Before you commit, compare net-of-costs yield and the developer's delivery record — the visa is 10 years; the building is longer.",
      },
      {
        heading: "Documents and costs",
        body: "Title deed(s) (or Oqood for off-plan), DLD valuation certificate, mortgage NOC if financed, passport, Emirates ID application, medical and biometrics. Government fees total roughly AED 900–1,500 for the visa itself; your real cost is the property transfer stack already described — 4% DLD, 2% agency, trustee fees.",
      },
    ],
    stats: [
      { label: "Threshold", value: "AED 2,000,000" },
      { label: "Visa length", value: "10 years, renewable" },
      { label: "Mortgaged?", value: "Yes, with NOC / AED 2M paid" },
      { label: "Visa fees", value: "≈ AED 900–1,500" },
    ],
    faqs: [
      {
        q: "Can I get the Dubai Golden Visa with a mortgaged property?",
        a: "Yes. Either pay AED 2M of the price from your own funds, or obtain a no-objection letter from the bank. The DLD valuation must still show AED 2M+.",
      },
      {
        q: "Does off-plan property count for the Golden Visa?",
        a: "It can, subject to conditions on completion percentage and developer standing, using the Oqood registration. Confirm current DLD rules for your specific project before relying on it.",
      },
      {
        q: "Is the AED 2M per property or combined?",
        a: "Combined values on multiple titled properties can meet the threshold; the valuation certificate must support the total. Rules on combining have tightened — verify with DLD or an AMGF centre.",
      },
      {
        q: "Do I need to live in the UAE to keep the Golden Visa?",
        a: "No minimum-stay requirement applies to the property investor category — a key advantage over residency-by-investment schemes elsewhere.",
      },
    ],
    related: ["buy-property-in-dubai-from-india", "hidden-costs-when-buying-property-in-dubai", "construction-linked-payment-plan-vs-down-payment"],
  },
  {
    slug: "construction-linked-payment-plan-vs-down-payment",
    keyword: "construction linked payment plan vs down payment plan",
    title: "Construction-Linked vs Down-Payment Plans: Which Costs You Less?",
    description:
      "CLP staggers payments with construction (lower interest risk); down-payment plans discount 5–10% but front-load your cash. Worked comparison of total outflow, interest and risk.",
    h1: "CLP or down-payment plan? The outflow math that decides it",
    answer:
      "A construction-linked plan (CLP) releases 10–20% tranches as slabs rise, keeping ~30% for possession: less interest paid during build, but zero discount. Down-payment plans (20:80, 10:90) ask most of your cash early — in exchange for a 5–10% discount or 'guaranteed rent'. If you finance, CLP usually wins on interest; if you pay cash and trust the builder, the discount can win. Compare the full outflow schedule, never the sticker price.",
    sections: [
      {
        heading: "How the cash flows differ",
        body: "A typical Mumbai CLP: 10% booking, 10% plinth, 15% per major slab, 30% possession — your money enters the project over 30–42 months. A 20:80 plan moves 20% at booking and demands 80% (or its loan disbursement) early, meaning EMIs or opportunity cost from month one, years before you get keys. On ₹4 crore, three extra years of EMI on ₹3 crore at 8.5% is ₹70+ lakh of interest the CLP buyer never pays.",
      },
      {
        heading: "What the discount must cover",
        body: "Down-payment discounts of 5–10% are compensation for two risks: your capital locked during construction, and completion risk. Price them honestly — if the builder's delivery record shows delays (2 of last 6 projects late, for example), a 7% discount does not cover 18 months of rent-plus-EMI. That delivery-record check is part of the ProofBar audit, and it should swing this decision more than the discount does.",
      },
      {
        heading: "The verdict rule",
        body: "Financing? CLP, almost always — interest saved beats the discount. All cash with a strong-delivery builder? Take the discount only if it exceeds ~ (delay-risk months × monthly rent + lost interest on the early tranche). Run both payment schedules side by side with actual dates and amounts; the difference between the 'cheaper' sticker and the cheaper outflow is routinely ₹20–50 lakh.",
      },
    ],
    stats: [
      { label: "CLP possession tranche", value: "~30%" },
      { label: "Down-payment discount", value: "5–10%" },
      { label: "Interest saved (CLP, ₹3cr loan)", value: "₹70L+ over build" },
      { label: "Deciding factor", value: "Builder delivery record" },
    ],
    faqs: [
      {
        q: "What is a construction-linked payment plan (CLP)?",
        a: "A payment schedule tied to construction milestones — booking, plinth, each major slab, possession — so you pay as the building rises, typically keeping ~30% for possession. Standard on under-construction Indian projects and common on Dubai off-plan.",
      },
      {
        q: "Why do builders offer 20:80 or 10:90 down-payment plans?",
        a: "They pull the builder's cash forward and transfer construction-funding risk to you (or your bank), in exchange for a 5–10% discount or headline 'guaranteed rent'. The discount is the price of your early capital and risk.",
      },
      {
        q: "Which plan is cheaper if I take a home loan?",
        a: "Usually CLP: the lender disburses in tranches, so interest accrues only on amounts released. Three extra years of full-loan EMI under a down-payment plan can add ₹50–70 lakh of interest on a ₹3 crore loan.",
      },
      {
        q: "Is a subvention scheme (no EMI till possession) safe?",
        a: "They were largely banned by RBI after builder defaults left buyers paying EMIs and risking bad credit. If offered anything similar today, treat the structure itself as a red flag and check the builder's delivery record first.",
      },
    ],
    related: ["hidden-costs-when-buying-property-in-dubai", "all-in-cost-of-buying-a-flat-in-india", "buy-property-in-dubai-from-india"],
  },
  {
    slug: "all-in-cost-of-buying-a-flat-in-india",
    keyword: "hidden charges when buying a flat in india",
    title: "Hidden Charges When Buying a Flat in India (Beyond the Price)",
    description:
      "Stamp duty 5–7%, GST 1%/5%, registration, society charges, legal fees, brokerage, parking, floor rise — the complete list of hidden flat-buying costs with a ₹1 crore worked example.",
    h1: "The true all-in cost of a flat in India: every charge beyond the price",
    answer:
      "Budget 8–12% above a flat's price: stamp duty and registration (5–7% + 1%), GST (1% under-construction, 5% on affordable), brokerage (~1%), legal vetting, society/clubhouse and corpus charges, parking, floor-rise and amenities, plus loan charges (processing, 0.3–0.5% stamp on mortgage). On a ₹1 crore flat that is ₹8–12 lakh — due mostly before possession.",
    sections: [
      {
        heading: "Government charges",
        body: "Stamp duty varies 4–7% by state (Mumbai 6%, Gurugram 5–7% by gender and urban status), registration ~1%, GST 1% on under-construction non-affordable and 5% affordable, plus 0.3–0.5% stamp on the mortgage deed and loan processing 0.25–0.5% of the loan. None of these finance into the base price — they are cash due at registration or early disbursement.",
      },
      {
        heading: "Builder and society charges",
        body: "The invoice lines buyers discover late: clubhouse/membership (₹1–5 lakh in premium projects), corpus fund and sinking fund, advance maintenance (12–24 months), external development charges, parking (often ₹3–10 lakh 'voluntary'), floor-rise (₹20–60/sqft per floor), and preferential-location charges. Ask for the complete cost sheet before booking — builders legally must disclose it, and the gap between two 'same price' towers can be ₹15–20 lakh here.",
      },
      {
        heading: "Professional and post-purchase costs",
        body: "Legal title vetting ₹10,000–35,000; society transfer charges on resale (capped around ₹25,000 in Maharashtra); interiors blown past budget. Then possessions-based outflows: 12–24 months' advance maintenance at ₹3–8/sqft/month. This is why comparing on sticker price is broken — two flats can differ by ₹34 lakh all-in at the same headline price. That difference is exactly what an all-in comparison surfaces.",
      },
    ],
    stats: [
      { label: "All-in overhead", value: "8–12% of price" },
      { label: "Stamp duty band", value: "4–7% by state" },
      { label: "GST (UC)", value: "1% / 5% affordable" },
      { label: "Parking (premium)", value: "₹3–10 lakh" },
    ],
    faqs: [
      {
        q: "What are the total extra costs on a ₹1 crore flat in India?",
        a: "Roughly ₹8–12 lakh: ~₹6–7 lakh stamp duty and registration, ₹1 lakh GST if under construction, brokerage, legal, society corpus and advance maintenance, plus parking in premium towers.",
      },
      {
        q: "Do I pay GST on a ready-to-move flat?",
        a: "No GST on completed projects with the completion/occupancy certificate. Under-construction buys attract 1% (non-affordable) or 5% (affordable) — one reason 'ready' vs 'UC' isn't a pure price comparison.",
      },
      {
        q: "Can the builder charge separately for parking?",
        a: "Builders can charge for covered parking in many states, but it must be part of the disclosed cost sheet; forced 'voluntary donations' for parking are challengeable under RERA.",
      },
      {
        q: "What society charges apply at possession?",
        a: "Typically a corpus/sinking fund, clubhouse membership, and 12–24 months' advance maintenance. Premium projects: ₹2–8 lakh combined. Demand the schedule before booking, not at the possession desk.",
      },
    ],
    related: ["stamp-duty-and-registration-charges-in-mumbai", "how-to-verify-property-title-online-in-india", "construction-linked-payment-plan-vs-down-payment"],
  },
];

export const guides: SeoGuide[] = [
  ...base,
  ...moreGuides,
  ...batch3,
  ...batch4,
  ...batch5,
  ...batch6,
  ...batch7,
  ...batch8,
  ...batch9,
];

export function getGuide(slug: string): SeoGuide | undefined {
  return guides.find((g) => g.slug === slug);
}
