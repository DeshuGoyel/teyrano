import type { SeoGuide } from "./types";

// Verify current rates against each state's official notification before
// treating any number here as advice; figures are the commonly cited bands.
export const moreGuides: SeoGuide[] = [
  // ---------- INDIA ----------
  {
    slug: "stamp-duty-charges-in-bangalore-karnataka",
    keyword: "stamp duty and registration charges in bangalore",
    title: "Stamp Duty & Registration Charges in Bangalore (2026)",
    description:
      "Bangalore property costs about 6.6% above price: 5.6% stamp duty (with cess) plus 1% registration, with a concession band for women buyers. Worked example on a ₹1.5 crore flat.",
    h1: "Stamp duty and registration charges in Bangalore, worked out",
    answer:
      "In Bangalore (urban Karnataka) budget roughly 6.6% above price: about 5.6% stamp duty including cess plus 1% registration on properties above ₹45 lakh, with slightly lower bands below that. Karnataka has historically offered a 1% stamp concession to women buyers within value limits — verify the current notification before registering.",
    sections: [
      {
        heading: "The bands",
        body: "Karnataka computes duty in value slabs: the top band (above ₹45 lakh) carries about 5.6% stamp duty including cess and 1% registration. Mid and lower bands are marginally cheaper. Registration above ₹45 lakh is 1% with no cap — on a ₹3 crore apartment that is ₹3 lakh on registration alone, unlike Mumbai's ₹30,000 cap.",
      },
      {
        heading: "The guidance-value trap",
        body: "Karnataka's version of the ready reckoner is the guidance value published by the Inspector General of Registration. Duty applies on the higher of agreement value or guidance value, and guidance values jumped sharply in several corridors after recent revisions. Pull the building's guidance value on the Kaveri portal before negotiating — if it sits above your price, your duty bill is computed on it.",
      },
      {
        heading: "A ₹1.5 crore Whitefield example",
        body: "At 5.6% + 1%: stamp duty ₹8.4 lakh, registration ₹1.5 lakh = ₹9.9 lakh of transfer cost, plus GST if under construction. The registration line is uncapped in Karnataka, so high-value buyers pay materially more than the equivalent Mumbai purchase — a genuine all-in comparison difference most buyers never compute.",
      },
    ],
    stats: [
      { label: "Stamp duty (> ₹45L)", value: "≈ 5.6% incl cess" },
      { label: "Registration", value: "1%, uncapped" },
      { label: "On ₹1.5 crore", value: "≈ ₹9.9 lakh" },
      { label: "Guidance value", value: "Kaveri portal" },
    ],
    faqs: [
      {
        q: "What is the stamp duty in Bangalore for flats above ₹45 lakh?",
        a: "About 5.6% including cess, plus 1% registration — roughly 6.6% all-in. Lower bands apply below ₹45 lakh.",
      },
      {
        q: "Do women pay less stamp duty in Karnataka?",
        a: "Karnataka has historically given women a 1% concession within value limits. The rules change with budgets — check the current notification or the Kaveri portal before registering.",
      },
      {
        q: "Where do I check a property's guidance value in Bangalore?",
        a: "On the Kaveri Online Services portal — search by district, taluk and the property details. Duty is charged on the higher of your price and this value.",
      },
      {
        q: "Is the registration fee capped in Bangalore?",
        a: "No. Unlike Mumbai's ₹30,000 cap, Karnataka charges a full 1% at the top band, which is why high-value Bangalore purchases carry a heavier registration line.",
      },
    ],
    related: ["all-in-cost-of-buying-a-flat-in-india", "circle-rate-vs-market-value-delhi", "nri-buying-property-in-india-rules"],
  },
  {
    slug: "stamp-duty-in-gurgaon-gurugram",
    keyword: "stamp duty charges in gurgaon",
    title: "Stamp Duty & Registration Charges in Gurugram (2026)",
    description:
      "Gurugram property transfer costs about 7% in urban areas: stamp duty plus municipal charges and 1% registration, with a 1–2% concession for women. Worked example and ready-reckoner notes.",
    h1: "Stamp duty and registration in Gurugram: the urban-rate stack",
    answer:
      "In Gurugram's municipal limits expect roughly 6–7% all-in: 5% stamp duty plus municipal/urban charges and 1% registration (capped around ₹50,000 in some municipal bands). Women buyers get a 1% concession on stamp duty in Haryana. Duty is charged on the higher of the deal value or the collector rate.",
    sections: [
      {
        heading: "Urban vs rural rates",
        body: "Haryana differentiates: rural areas sit at the base 5% stamp duty, while urban municipal areas (which includes nearly all Gurugram's residential market) add municipal charges on top. The buyer's line items are stamp duty + registration 1% (capped in the ₹50,000 range for higher values in municipal areas) — confirm the exact stack for your sector, because licensed-colony and builder-floor deals are assessed differently from plots.",
      },
      {
        heading: "Collector rates in Gurugram",
        body: "Haryana publishes collector rates per sector and even per colony/category (licensed colony, HUDA, builder floor). Gurugram's collector rates for builder floors in popular sectors often sit above actual transacted prices, meaning buyers pay duty on the higher government value. Check the district revenue portal before pricing the purchase — this is the registry-fairness check in Teyrano's ProofBar audit.",
      },
      {
        heading: "A ₹2.5 crore builder floor example",
        body: "At ~7% urban stack: roughly ₹17.5 lakh of transfer cost, of which registration is capped at ₹50,000 but stamp duty is uncapped. Add 1% GST if under construction. Note that in Gurugram's resale market, the registry-value gap is a standard negotiation lever — sellers asking cash-above-registry create both a tax problem and a title-paper problem.",
      },
    ],
    stats: [
      { label: "Urban stack", value: "≈ 6–7%" },
      { label: "Women concession", value: "1% on stamp duty" },
      { label: "Registration cap", value: "≈ ₹50,000" },
      { label: "On ₹2.5 crore", value: "≈ ₹17.5 lakh" },
    ],
    faqs: [
      {
        q: "What is the total stamp duty and registration in Gurugram?",
        a: "About 6–7% in urban municipal areas — 5% base stamp duty plus municipal charges and 1% registration (capped around ₹50,000). Confirm your sector's exact stack on the district portal.",
      },
      {
        q: "Do women get a concession in Haryana?",
        a: "Yes, women pay 1% less stamp duty than men in Haryana. A property registered in a woman's name can save meaningful money on high-value deals.",
      },
      {
        q: "Why is my duty computed above my purchase price?",
        a: "Haryana's collector rates in many Gurugram sectors exceed real transaction prices, and duty is charged on the higher value. Check the collector rate before you agree the deal.",
      },
      {
        q: "Is a sale agreement alone enough in Gurugram?",
        a: "No. Only registration transfers (or creates enforceable rights in) the property. Unregistered agreements are common in builder-floor deals and are a recurring source of litigation — always register.",
      },
    ],
    related: ["stamp-duty-and-registration-charges-in-mumbai", "capital-gains-tax-on-property-sale-in-india", "how-to-verify-property-title-online-in-india"],
  },
  {
    slug: "stamp-duty-in-pune",
    keyword: "stamp duty charges in pune",
    title: "Stamp Duty & Registration Charges in Pune (2026)",
    description:
      "Pune charges about 6% stamp (5% + 1% metro cess) plus 1% registration capped at ₹30,000, with a 1% concession for women buyers. Worked example and metro-cess notes.",
    h1: "Stamp duty and registration charges in Pune, worked out",
    answer:
      "Pune follows Maharashtra rates: about 6% stamp duty (5% + 1% metro cess) plus 1% registration capped at ₹30,000 — around ₹6.3 lakh on a ₹1 crore flat. Women buyers have received a 1% concession in recent years, subject to current notifications. Duty applies on the higher of agreement value or the ready reckoner value.",
    sections: [
      {
        heading: "The Pune stack",
        body: "Same family as Mumbai: 5% stamp duty, 1% metro cess, 1% registration capped at ₹30,000. Some periods have carried an additional temporary cess (for example housing or disaster funds) — the total has hovered between 6% and 7% depending on the year. Check the current IGR notification for the active stack before you budget.",
      },
      {
        heading: "The women's concession",
        body: "Maharashtra has applied a 1% concession for women buyers in Pune and other non-Mumbai areas in recent notifications. Registering in the woman's name (or jointly with the woman as first owner) is therefore a real saving on a ₹1 crore-plus purchase — and it also matters for the holding structure later, since the owner's tax residency drives the exit tax story.",
      },
      {
        heading: "Punawale-to-Kharadi example: ₹80 lakh",
        body: "At 6% + capped registration: stamp ₹4.8 lakh, registration ₹30,000 = ₹5.1 lakh, plus 1% GST (₹80,000) if under construction. Under-construction buyers in Pune should also check the builder's RERA quarterly filings — delays in the PCMC and PMRDA corridors make the payment-plan choice (CLP vs down-payment) matter as much as the duty stack.",
      },
    ],
    stats: [
      { label: "Stamp duty", value: "≈ 6% incl cess" },
      { label: "Registration", value: "1% (cap ₹30,000)" },
      { label: "Women concession", value: "≈ 1% (notification-based)" },
      { label: "On ₹80 lakh", value: "≈ ₹5.1 lakh" },
    ],
    faqs: [
      {
        q: "Is stamp duty in Pune the same as Mumbai?",
        a: "The base stack is the same (5% + 1% metro cess + capped registration), but temporary cesses and concession windows have differed between Mumbai and the rest of Maharashtra. Check the current notification.",
      },
      {
        q: "Do women pay less stamp duty in Pune?",
        a: "Maharashtra has offered women a 1% concession outside Mumbai in recent years. Verify the current notification before relying on it.",
      },
      {
        q: "What is the metro cess?",
        a: "A 1% addition to stamp duty funding metro projects, applied across Maharashtra's urban areas including Pune. It is part of why the headline rate went from 5% to 6%.",
      },
      {
        q: "How is duty computed on under-construction flats in Pune?",
        a: "On the agreement value (or ready reckoner value, whichever is higher) at registration of the agreement — which happens early, long before possession. Add 1% GST separately.",
      },
    ],
    related: ["stamp-duty-and-registration-charges-in-mumbai", "construction-linked-payment-plan-vs-down-payment", "all-in-cost-of-buying-a-flat-in-india"],
  },
  {
    slug: "stamp-duty-in-hyderabad",
    keyword: "stamp duty charges in hyderabad",
    title: "Stamp Duty & Registration Charges in Hyderabad (2026)",
    description:
      "Hyderabad (Telangana) charges about 6% total: 4% stamp duty, 1.5% transfer duty and 0.5% registration — among the simpler stacks in India. Worked example and Dharani-portal notes.",
    h1: "Stamp duty and registration charges in Hyderabad, worked out",
    answer:
      "Telangana keeps it simple: about 6% on top of price — 4% stamp duty, 1.5% transfer duty and 0.5% registration, with no meaningful gender concession. On a ₹1.2 crore flat that is about ₹7.2 lakh. Verify the market value (sub-registrar rates) on the Dharani/registration portal before you close.",
    sections: [
      {
        heading: "The Telangana stack",
        body: "Unlike Maharashtra's single stamp line, Telangana splits it: 4% stamp duty, 1.5% transfer of property duty and 0.5% registration — about 6% combined, applying equally to men and women. The registration line is genuinely low (0.5%, uncapped), which matters for high-value deals versus Mumbai or Bangalore.",
      },
      {
        heading: "Market value vs deal value",
        body: "The sub-registrar's market value table (published on the Telangana registration portal) sets the floor for duty. In fast-repricing corridors — Kokapet, Tellapur, Kollur — market values have trailed asking prices, so buyers often pay duty on deal value; in older localities the reverse happens. Pull the unit's market value before finalizing price, exactly as the ProofBar registry check does.",
      },
      {
        heading: "A ₹1.2 crore Gachibowli example",
        body: "4% stamp (₹4.8 lakh) + 1.5% transfer duty (₹1.8 lakh) + 0.5% registration (₹60,000) = ₹7.2 lakh, plus 1% GST if under construction. Hyderabad's flat 6% with no caps makes all-in comparisons unusually clean — and it is one reason the city's effective transfer cost sits below Mumbai's and Bangalore's.",
      },
    ],
    stats: [
      { label: "Stamp duty", value: "4%" },
      { label: "Transfer duty", value: "1.5%" },
      { label: "Registration", value: "0.5%" },
      { label: "On ₹1.2 crore", value: "≈ ₹7.2 lakh" },
    ],
    faqs: [
      {
        q: "What is the total transfer cost in Hyderabad?",
        a: "About 6%: 4% stamp duty + 1.5% transfer duty + 0.5% registration. There is no meaningful women's concession in Telangana.",
      },
      {
        q: "Where do I check sub-registrar market value in Telangana?",
        a: "On the state registration department's portal (Dharani for agricultural; the market-value search for urban properties). Duty is charged on the higher of deal value and this table.",
      },
      {
        q: "Is registration cheap in Hyderabad?",
        a: "Yes — 0.5% and uncapped, which makes high-value Hyderabad purchases cheaper at transfer than Bangalore (1% uncapped) despite similar headline rates.",
      },
      {
        q: "Do I pay GST on flats in Hyderabad?",
        a: "Only on under-construction purchases: 1% non-affordable, 5% affordable. Ready-to-move with occupancy certificate carries no GST.",
      },
    ],
    related: ["all-in-cost-of-buying-a-flat-in-india", "nri-buying-property-in-india-rules", "stamp-duty-charges-in-bangalore-karnataka"],
  },
  {
    slug: "circle-rate-vs-market-value-delhi",
    keyword: "circle rate vs market value delhi",
    title: "Circle Rate vs Market Value in Delhi: The Duty Gap Explained",
    description:
      "Delhi charges 6% stamp duty (4% for women) on the higher of circle rate or deal value. Category A–H circle rates, the 90% deal-value rule and how the gap creates black-money pressure.",
    h1: "Circle rate vs market value in Delhi: what you actually pay duty on",
    answer:
      "Delhi stamps property at 6% for men and 4% for women, computed on the higher of the circle rate (government minimum value by locality category A–H) or your deal value — and since 2020 the declared value cannot be more than 10% below circle rate without a duty penalty. The circle-rate gap is why Delhi deals so often involve a cash component, and why that is both illegal and risky.",
    sections: [
      {
        heading: "How Delhi computes value",
        body: "Circle rates are set per category (A through H, from premium colonies to resettlement areas) and per property type. Duty = higher of circle rate or agreement value. The 2020 amendment added a twist: if your declared value is more than 10% below the circle rate, duty is calculated on the circle rate plus a 30% penalty on the shortfall. There is no cheap way around the circle rate — the legal play is negotiating the price closer to it, or walking away.",
      },
      {
        heading: "Why the gap exists and what it does",
        body: "Circle rates in many Delhi localities have not tracked real prices in years. In pockets of South Delhi, real values sit far above circle rates; in others, below. Where the circle rate is above the market, buyers overpay duty; where below, sellers press for cash. Both distort the deal — and a cash-above-registry purchase destroys your later capital-gains position, because your documented cost base is only the registered value.",
      },
      {
        heading: "A ₹3 crore Defence Colony example",
        body: "If the circle rate implies ₹3.3 crore and you agree ₹3 crore, you pay duty on ₹3.3 crore (₹19.8 lakh at 6%) — not on your price. Your resale cost base is also the registered value, so the gap compounds at exit. Model circle rate, duty and future gains together before closing; that is the registry-fairness line in the ProofBar audit.",
      },
    ],
    stats: [
      { label: "Duty (men / women)", value: "6% / 4%" },
      { label: "Duty base", value: "Higher of circle rate or deal" },
      { label: "<90% of circle rate", value: "Penalty: duty on CR + 30%" },
      { label: "Categories", value: "A–H by locality" },
    ],
    faqs: [
      {
        q: "What is the stamp duty on property in Delhi?",
        a: "6% for men, 4% for women, on the higher of circle rate or your declared deal value.",
      },
      {
        q: "Can I register below circle rate in Delhi?",
        a: "Only within 10% of it. Below that threshold, duty is charged on the circle rate plus a 30% penalty on the gap — registering far below circle rate is effectively blocked.",
      },
      {
        q: "Which Delhi localities have the highest circle rates?",
        a: "Category A areas — Amrita Shergill Marg, Golf Links, Defence Colony, Greater Kailash and similar premium colonies. Rates step down through categories B to H.",
      },
      {
        q: "How does the circle-rate gap hurt me at resale?",
        a: "Your documented cost is the registered value. If you paid cash above it, that money has no paper trail — capital gains tax at exit is computed on the registered base, so you pay tax on gains you partly never documented.",
      },
    ],
    related: ["capital-gains-tax-on-property-sale-in-india", "stamp-duty-and-registration-charges-in-mumbai", "how-to-verify-property-title-online-in-india"],
  },
  {
    slug: "nri-home-loan-india-rules",
    keyword: "nri home loan india",
    title: "NRI Home Loans in India: Eligibility, LTV, Repayment & Taxes",
    description:
      "Banks lend NRIs up to ~75–80% of property value with 10–20 year tenures, repaid from NRE/NRO accounts via a local POA. Documents, margin, interest and the tax benefits you can still claim.",
    h1: "NRI home loans in India: what banks actually offer and require",
    answer:
      "Indian banks lend to NRIs for residential and commercial property at up to about 75–80% loan-to-value, with tenures typically capped near 20 years and EMIs repaid from NRE/NRO/FCNR accounts. Because you are abroad, most banks require a registered power of attorney to a resident relative or the bank's own documents desk. Interest runs close to resident rates; Section 24 interest deduction and 80C principal benefits still apply.",
    sections: [
      {
        heading: "Eligibility and structure",
        body: "Lenders assess your overseas income, employer stability, credit history (Indian CIBIL plus sometimes overseas bureau), age and remaining work years — which is why tenures rarely stretch beyond 20 years for older applicants. Loan-to-value for NRIs is often a notch tighter than residents (about 75–80% on value, sometimes lower on resale). The loan agreement is signed by your PoA holder; signatures happen at the consulate or on your visit.",
      },
      {
        heading: "Repayment and currency logic",
        body: "EMIs must be paid from your NRE/NRO/FCNR accounts — never from a resident's account on your behalf. Servicing from NRE keeps the repatriation story clean at exit: sale proceeds that repay an NRE-funded loan are easier to move abroad. If rental income (paid into NRO) covers part of the EMI, keep those records too; NRO outflows have separate documentation.",
      },
      {
        heading: "Tax benefits you keep as an NRI",
        body: "Section 24(b) lets you deduct up to ₹2 lakh of home-loan interest on a self-occupied property (none of the cap limits on let-out property, where full interest offsets rent), and Section 80C covers principal up to ₹1 lakh-share of the limit. If you rent the flat out, note the tenant must deduct TDS at ~31% on rent paid to an NRI landlord — see the rental-income guide for the workaround.",
      },
    ],
    stats: [
      { label: "Typical LTV", value: "75–80%" },
      { label: "Tenure", value: "Up to ~20 years" },
      { label: "Repayment from", value: "NRE / NRO / FCNR only" },
      { label: "Signing", value: "Registered PoA" },
    ],
    faqs: [
      {
        q: "How much loan can an NRI get on Indian property?",
        a: "Typically 75–80% of the property value, subject to your income assessment. Tenures are shorter than resident loans — usually up to 20 years — because lenders count your remaining working years abroad.",
      },
      {
        q: "Do NRIs get the same interest rates as residents?",
        a: "Close to it — usually a small markup of 0.25–0.5% over resident rates at some banks. Shop across lenders; the spread varies more than the base rate.",
      },
      {
        q: "Can I take the loan jointly with my parent in India?",
        a: "Yes, and it is common: the resident co-borrower (usually a parent) signs locally, while you are a co-applicant. The property and repayment still need to fit FEMA's NRI rules.",
      },
      {
        q: "What documents does an NRI home loan need?",
        a: "Passport and visa/OCI, overseas address proof, income proof (salary slips or tax returns), NRE/NRO account details, the property's title chain and RERA details, plus the registered PoA if you are not signing in person.",
      },
    ],
    related: ["nri-buying-property-in-india-rules", "power-of-attorney-property-purchase-nri", "tds-on-property-purchase-from-nri-seller"],
  },
  {
    slug: "power-of-attorney-property-purchase-nri",
    keyword: "power of attorney for property purchase by nri",
    title: "Power of Attorney for Property Purchase by NRIs (The Safe Way)",
    description:
      "NRIs buy Indian property through a PoA when they can't fly in: it must be specific (not general), signed before the Indian consulate, and adjudicated in India within 3 months. Full checklist.",
    h1: "Power of attorney for buying property in India as an NRI — done right",
    answer:
      "Use a specific power of attorney (SPA) limited to one transaction — not a general PoA. Sign it before the Indian consulate in your country of residence (or a notary + apostille where allowed), courier it to India, and have your PoA holder get it adjudicated with stamp duty within 3 months of arrival. A sloppy PoA is one of the most common reasons an NRI purchase gets stuck at registration or challenged later.",
    sections: [
      {
        heading: "Specific PoA, never general",
        body: "A general PoA (authority to buy, sell, mortgage anything at any time) is both dangerous and increasingly refused by sub-registrars and banks. A specific PoA names the property, the agreed price range, and the exact powers: to execute and register the sale deed, pay stamp duty, receive documents, sign the home-loan papers if financed. Grant only what the transaction needs — and never hand over the original title documents with a wide PoA in force.",
      },
      {
        heading: "Execution and the 3-month clock",
        body: "Sign before the consular officer at the Indian Embassy/Consulate (the cleanest route), or before a local notary with apostille where India accepts it. Send the signed instrument to India; your holder must get it adjudicated (stamped) before the sub-registrar within 3 months of its arrival in India. Miss that window and the PoA can be treated as insufficiently stamped — which stalls registration at the worst moment.",
      },
      {
        heading: "Who should hold it",
        body: "A trusted family member is normal; a professional (CA or lawyer) is safer for large or contested deals. Photograph every page, keep the consular attestation receipt, and revoke in writing once the transaction closes — revocation should be registered the same way. Buyers running the ProofBar audit should also verify the seller-side PoA the same way: an unregistered or unstamped seller PoA is a title defect you inherit.",
      },
    ],
    stats: [
      { label: "Instrument type", value: "Specific (SPA), not general" },
      { label: "Sign before", value: "Indian consulate / apostille" },
      { label: "Adjudicate in India", value: "Within 3 months" },
      { label: "After closing", value: "Registered revocation" },
    ],
    faqs: [
      {
        q: "Can an NRI buy property in India without visiting India?",
        a: "Yes — through a properly executed and adjudicated specific power of attorney. Payment still flows through your NRE/NRO accounts, and registration happens via the PoA holder.",
      },
      {
        q: "What is the difference between GPA and SPA in property deals?",
        a: "A general PoA covers all property actions; a specific PoA covers one transaction. Courts and lenders now treat wide GPAs with deep suspicion — always use an SPA naming the property and powers.",
      },
      {
        q: "Does the PoA need to be stamped in India?",
        a: "Yes. After it arrives in India, the holder must have it adjudicated (stamp duty paid) before the sub-registrar within 3 months, or its validity at registration can be challenged.",
      },
      {
        q: "I'm buying from a seller who is abroad with a PoA holder. What do I check?",
        a: "Verify the PoA is specific to this property, properly consularised and adjudicated, still in force, and that the seller is alive and has not revoked it. A defective seller PoA is a title defect — it is part of the ProofBar audit for exactly this reason.",
      },
    ],
    related: ["nri-buying-property-in-india-rules", "tds-on-property-purchase-from-nri-seller", "how-to-verify-property-title-online-in-india"],
  },
  {
    slug: "tds-on-property-purchase-from-nri-seller",
    keyword: "tds on purchase of property from nri seller",
    title: "TDS When Buying Property from an NRI Seller: The Buyer's Duty",
    description:
      "Buying from an NRI seller? You must deduct ~20%+ TDS on capital gains (often on the full price without a certificate) under Section 195 — and the liability is yours, not the seller's.",
    h1: "TDS when buying property from an NRI seller: rates, certificates, mechanics",
    answer:
      "Under Section 195, a buyer purchasing Indian property from a non-resident seller must deduct TDS on the seller's capital gains — long-term gains at about 12.5% (post-July 2024 rates) and short-term gains at slab rates, with cess and surcharge on top. In practice, without a lower-deduction certificate the parties often withhold on the whole price. If you fail to deduct, the tax becomes your liability plus interest and penalty.",
    sections: [
      {
        heading: "Why it hits the whole price",
        body: "The law says TDS applies to gains, not price — but the buyer cannot compute the seller's gains. Sellers obtain either a lower/nil deduction certificate from their Assessing Officer (Section 197, takes weeks) or a certificate under Section 195/197 confirming gains and withholding. Without one, buyers commonly deduct TDS on the entire consideration and escrow it. The practical fix: start the certificate process the week the deal is agreed, not at registration.",
      },
      {
        heading: "The mechanics, step by step",
        body: "1) Obtain the seller's PAN and Tan. 2) Apply for/await the 197 or 195 certificate if the seller wants gains-based withholding. 3) Deduct TDS from the consideration at the applicable rate. 4) Deposit by the 7th of next month using Form 26QB-equivalent Challan-cum-statement (for NRI sellers it is Form 27Q quarterly TDS return, not 26QB). 5) Issue Form 16A so the seller can claim credit. 6) File 15CA/15CB chain for the seller's remittance abroad.",
      },
      {
        heading: "What goes wrong without planning",
        body: "Registrations get postponed while certificates pend; buyers who released full payment to the seller then get demand notices; and escrow arrangements collapse when the seller needs funds abroad fast. Budget a 4–8 week runway for the TDS layer on any NRI-seller deal, and put the certificate obligation in the agreement itself. Resident-to-resident purchases (1% TDS above ₹50 lakh) are far simpler — know which regime your deal is in.",
      },
    ],
    stats: [
      { label: "LTCG TDS rate", value: "≈ 12.5% + cess/surcharge" },
      { label: "Without certificate", value: "Often on full price" },
      { label: "Deposit + return", value: "Challan + Form 27Q" },
      { label: "Runway needed", value: "4–8 weeks" },
    ],
    faqs: [
      {
        q: "How much TDS do I deduct when buying from an NRI?",
        a: "On long-term gains, about 12.5% plus cess and surcharge; on short-term gains, slab rates. Without a lower-deduction or gains certificate, practice is often to withhold on the entire price.",
      },
      {
        q: "What happens if I pay the NRI seller without deducting TDS?",
        a: "The tax, interest and penalty can be recovered from you as the buyer. TDS on non-resident payments is the buyer's statutory duty — it cannot be waived by agreement.",
      },
      {
        q: "Which form does the buyer file for TDS on an NRI property sale?",
        a: "Deposit via the TDS challan and file quarterly Form 27Q (not Form 26QB, which is for resident sellers), then issue Form 16A to the seller.",
      },
      {
        q: "Can the NRI seller reduce the TDS?",
        a: "Yes — with a Section 197 lower-deduction certificate or a specific certificate from the AO confirming the gains figure. Apply early; it is the difference between withholding on gains and withholding on the whole price.",
      },
    ],
    related: ["nri-buying-property-in-india-rules", "capital-gains-tax-on-property-sale-in-india", "nri-home-loan-india-rules"],
  },
  {
    slug: "capital-gains-tax-on-property-sale-in-india",
    keyword: "capital gains tax on sale of property india",
    title: "Capital Gains Tax on Property Sale in India (2026 Rules)",
    description:
      "Long-term gains on property are taxed at 12.5% without indexation (post-July 2024) for transfers after that date; short-term gains at slab rates. Exemptions under 54, 54EC, 54F and the TDS rules at sale.",
    h1: "Capital gains tax when selling property in India: rates, exemptions, worked example",
    answer:
      "Sell after holding 24+ months and the gain is long-term: taxed at 12.5% without indexation for transfers from 23 July 2024 (properties bought before that date get the better of 12.5% no-indexation vs 20% with indexation for gains up to 22 July 2024 rules — compute both). Hold less and gains are taxed at your slab rate. Reinvest under Sections 54/54EC/54F to reduce or zero the tax.",
    sections: [
      {
        heading: "The rate structure",
        body: "Since the 2024 Budget, long-term gains on immovable property are taxed at 12.5% without indexation for transfers on or after 23 July 2024. For property acquired before that date, resident individuals/HUFs may opt for the grandfathered computation (20% with indexation) if it yields lower tax on gains accrued up to 22 July 2024. Short-term gains (under 24 months) are simply added to income. Your cost base also includes purchase stamp duty and registration, and improvement costs — document every rupee.",
      },
      {
        heading: "The exemptions that can zero the bill",
        body: "Section 54: reinvest the gain in one residential house (buy 1 year before to 2 years after; build within 3) — capped at ₹10 crore. Section 54EC: park the gain in NHAI/REC bonds within 6 months, up to ₹50 lakh. Section 54F: sell a non-house asset (shares, plot) and buy a house. CGAS accounts hold unconsumed proceeds until reinvestment. Combining these, many family sellers pay little or no long-term tax — but the reinvestment windows are strict.",
      },
      {
        heading: "A worked ₹2 crore sale",
        body: "Bought in 2018 for ₹1 crore (plus ₹80k duty). Sale in 2026 at ₹2 crore: LTCG ₹1 crore, tax at 12.5% + cess ≈ ₹13.1 lakh. Reinvest the gain in bonds under 54EC within 6 months and the bill drops to roughly nil. Miss the window and the tax is due with your return — advance-tax instalments may already apply. Buyers of your flat will also deduct 1% TDS above ₹50 lakh; NRI sellers face the harsher regime in the TDS guide.",
      },
    ],
    stats: [
      { label: "LTCG rate", value: "12.5% (no indexation)" },
      { label: "Holding period", value: "> 24 months" },
      { label: "54EC bonds cap", value: "₹50 lakh, 6 months" },
      { label: "54 house cap", value: "₹10 crore" },
    ],
    faqs: [
      {
        q: "What is the capital gains tax rate on property sold in 2026?",
        a: "12.5% without indexation on long-term gains (transfer after 23 July 2024). Property bought before that date may compute under the grandfathered 20%-with-indexation method where it yields lower tax on pre-cutoff gains.",
      },
      {
        q: "How do I avoid capital gains tax on property sale?",
        a: "Reinvest: Section 54 into a house, 54EC into notified bonds within 6 months (₹50L cap), or 54F when the asset sold was not a house. Use a CGAS account if reinvestment will outlast the return year.",
      },
      {
        q: "What is the holding period for long-term gains on property?",
        a: "More than 24 months. Two years and a day makes the gain long-term and moves it from slab-rate taxation to the 12.5% regime.",
      },
      {
        q: "Do buyers deduct TDS when I sell my property?",
        a: "Resident buyers deduct 1% if the price exceeds ₹50 lakh (Form 26QB). If the seller is an NRI, the withholding regime is much harsher — see the TDS-on-NRI-sale guide.",
      },
    ],
    related: ["tds-on-property-purchase-from-nri-seller", "nri-buying-property-in-india-rules", "circle-rate-vs-market-value-delhi"],
  },
  {
    slug: "nri-rental-income-tax-india",
    keyword: "tax on rental income in india for nri",
    title: "Tax on Rental Income in India for NRIs: TDS, Deductions & DTAA",
    description:
      "Tenants must deduct ~31% TDS on rent paid to NRI landlords. Your taxable income is rent minus 30% standard deduction and municipal taxes. DTAA credit, lower-deduction certificates and the tenant-workaround.",
    h1: "NRI rental income in India: what the tenant withholds, what you keep",
    answer:
      "When an NRI owns rented property, the tenant must deduct TDS at 30% plus cess (≈31.2%) on rent and deposit it — regardless of your actual profit. Your taxable income is computed under 'income from house property': municipal taxes paid minus, then a flat 30% standard deduction, then home-loan interest in full for let-out property. File an Indian return to claim the true liability and credit the TDS; a Section 197 lower-deduction certificate can cut the tenant's withholding to near-zero.",
    sections: [
      {
        heading: "The tenant-side TDS you must plan for",
        body: "A resident tenant paying rent to an NRI owner must withhold 30% + applicable cess and deposit it against your PAN — corporate tenants handle this well; individual tenants often don't know the rule, which creates compliance risk for you. The clean setups: a property manager or co-owner resident files it monthly, or you obtain a Section 197 certificate reducing withholding to an estimated-nil figure and give the tenant a copy.",
      },
      {
        heading: "How your actual tax is computed",
        body: "Gross rent minus municipal taxes, minus a flat 30% standard deduction (maintenance, repairs — nothing to prove), minus full home-loan interest for let-out property (no ₹2 lakh cap). At typical yields, rent minus 30% minus interest often lands near zero taxable income — far below the 31% withheld — which is why filing the return and claiming a refund is where the money comes back. DTAA with your country of residence determines where the income is taxable and gives credit mechanics.",
      },
      {
        heading: "Worked example: ₹60,000/month rent",
        body: "Annual rent ₹7.2 lakh. Tenant withholds ≈ ₹2.24 lakh. Taxable: ₹7.2L − municipal taxes − 30% (₹2.16L) − interest (say ₹1.9L) ≈ ₹3.1L — below the basic exemption. Filing the return refunds essentially the entire TDS. Skip the return and that refund money is gone. Keep rent credits flowing into NRO, and remember repatriating NRO balances uses the $1M/year channel with Form 15CA/CB.",
      },
    ],
    stats: [
      { label: "Tenant TDS", value: "≈ 31.2% on rent" },
      { label: "Standard deduction", value: "Flat 30%" },
      { label: "Loan interest", value: "Fully deductible (let-out)" },
      { label: "Refund channel", value: "File return, claim credit" },
    ],
    faqs: [
      {
        q: "How much TDS does my tenant deduct on rent paid to me as an NRI?",
        a: "30% plus cess — about 31.2% — on every payment, against your PAN. A Section 197 lower-deduction certificate can reduce this to an estimated figure near zero.",
      },
      {
        q: "Is the 30% standard deduction available to NRIs?",
        a: "Yes — it applies to all let-out house property, resident or NRI. You don't need to prove any expenses; it is a flat 30% of annual value after municipal taxes.",
      },
      {
        q: "Can I deduct home-loan interest against NRI rental income?",
        a: "Fully, for let-out property — there is no ₹2 lakh cap on let-out house property. That plus the standard deduction often takes taxable rent close to zero.",
      },
      {
        q: "What if my individual tenant refuses to deduct TDS?",
        a: "The obligation is the tenant's under Section 195, but your cleaner paths are a professional property manager as the withholding agent, or making the property manager your tenant-of-record. Get advice — non-withholding creates risk for both sides.",
      },
    ],
    related: ["nri-buying-property-in-india-rules", "nri-home-loan-india-rules", "capital-gains-tax-on-property-sale-in-india"],
  },
  // ---------- DUBAI ----------
  {
    slug: "freehold-areas-in-dubai-for-foreigners",
    keyword: "freehold areas in dubai for foreigners",
    title: "Freehold Areas in Dubai: Where Foreigners Can Own Property",
    description:
      "Foreigners can own property outright in Dubai's 70+ designated freehold areas — Marina, Downtown, JVC, Palm Jumeirah, Business Bay and more. What freehold means, what it doesn't, and how to pick.",
    h1: "Freehold areas in Dubai: where foreigners get full ownership",
    answer:
      "Dubai's designated freehold areas — 70+ districts including Dubai Marina, Downtown, Business Bay, JVC, Palm Jumeirah, Dubai Hills and most new-launch communities — give foreigners full, DLD-registered ownership with no residency requirement. Outside these zones, foreigners can only take leaseholds (typically 10–99 years). Always confirm the district is freehold on the DLD before paying any booking amount.",
    sections: [
      {
        heading: "What freehold actually gives you",
        body: "Freehold means title to the unit (and an undivided share of the land) registered in your name at the Dubai Land Department, in perpetuity, freely sellable, mortgageable and rentable. It is what lenders lend against, what Golden Visa applications are built on, and what makes resale liquid. Leasehold — common in older or non-designated areas — devalues as the term runs down and has a far thinner resale market.",
      },
      {
        heading: "The main zones, by buyer goal",
        body: "Yield-first buyers look at JVC, Arjan, Dubailand and Dubai South (lower entry, ~6–8% gross yields, heavier service-charge variance). Prestige and liquidity: Dubai Marina, Downtown, Palm Jumeirah (higher entry, 4–6% gross, deepest resale market). Family/end-use: Dubai Hills, Arabian Ranches, MBR City. The 'best' freehold area is the one that matches your exit timeline — an area you cannot resell in is never a bargain.",
      },
      {
        heading: "Checks before you book any unit",
        body: "1) Confirm the project/district is freehold on the DLD portal. 2) Check the developer's RERA registration and the project's escrow account. 3) Pull the tower's service-charge history. 4) Compare the quoted price per sqft against recent DLD transactions nearby. These four checks take an afternoon and eliminate most of the ways Dubai buyers get burned — they are the DLD half of the ProofBar audit.",
      },
    ],
    stats: [
      { label: "Freehold districts", value: "70+ designated" },
      { label: "Ownership", value: "DLD title, perpetuity" },
      { label: "Residency needed", value: "No" },
      { label: "Outside zones", value: "Leasehold 10–99 yrs" },
    ],
    faqs: [
      {
        q: "Can foreigners own property in Dubai?",
        a: "Yes — full freehold ownership in designated areas, with title registered at the DLD in your name. No UAE residency or local partner is required.",
      },
      {
        q: "Is JVC freehold?",
        a: "Yes, Jumeirah Village Circle is one of Dubai's most popular freehold districts, especially for yield-focused buyers at lower entry prices.",
      },
      {
        q: "What happens outside freehold areas?",
        a: "Foreigners can generally only hold leasehold interests (10–99 years) outside designated zones. Leaseholds are harder to finance and resell — most overseas buyers should stay inside freehold zones.",
      },
      {
        q: "How do I verify a Dubai project is freehold before paying?",
        a: "Search the project on the DLD's official portal (Dubai REST / Trakheesi): it shows the freehold designation, developer RERA registration and escrow status.",
      },
    ],
    related: ["buy-property-in-dubai-from-india", "dubai-property-rental-yields", "best-area-to-buy-property-in-dubai-for-investment"],
  },
  {
    slug: "dubai-marina-service-charges-guide",
    keyword: "dubai marina service charges",
    title: "Dubai Marina Service Charges: Real Numbers by Tower Type",
    description:
      "Dubai Marina service charges run roughly AED 15–30+ per sqft per year — on a 1,200 sqft apartment that's AED 18k–36k annually. What drives the spread and how to verify a tower before you buy.",
    h1: "Dubai Marina service charges: what you'll really pay, tower by tower",
    answer:
      "Expect roughly AED 15–30+ per sqft per year in Dubai Marina depending on the tower's amenities, chiller setup and management quality — AED 18,000–36,000+ annually on a typical 1,200 sqft apartment. The spread between comparable towers is one of the biggest hidden drivers of net rental yield in the Marina, and it is checkable before you buy.",
    sections: [
      {
        heading: "Why the spread is so wide",
        body: "Three factors: amenities (pools, gyms, concierge add cost), chiller/cooling arrangement (district-cooled towers pass through high consumption charges separately, air-cooled towers bundle it), and management quality (poorly run Owners' Associations overspend). Two visually identical Marina towers can differ by AED 10/sqft/year — AED 12,000 on the same apartment — purely on operations.",
      },
      {
        heading: "How it hits your yield",
        body: "At Marina rents of AED 130k–180k for a 1–2BR, a AED 24,000 service-charge bill consumes 13–18% of gross rent. Move from a AED 15/sqft tower to a AED 28/sqft tower and your net yield drops by well over a percentage point — often the entire gap between 'good' and 'mediocre' Dubai investments. Service charges also rise with building age; a 2010-built tower with deferred maintenance is a bill waiting to land.",
      },
      {
        heading: "Verify before you buy",
        body: "Ask the broker for the tower's last three years of service-charge rates and the service-charge history by project on the DLD's official channels. Check whether cooling is included or district-cooled (chiller consumption billed separately), and read the Owners' Association financials where available. In an all-in comparison, service charges belong in the outflow schedule — they are the largest recurring cost you cannot negotiate away.",
      },
    ],
    stats: [
      { label: "Typical range", value: "AED 15–30+ / sqft / yr" },
      { label: "1,200 sqft apartment", value: "AED 18k–36k / yr" },
      { label: "Share of gross rent", value: "13–18%" },
      { label: "Check", value: "3-year rate history (DLD)" },
    ],
    faqs: [
      {
        q: "How much are service charges in Dubai Marina?",
        a: "Roughly AED 15–30+ per sqft per year depending on the tower. On a 1,200 sqft apartment that is AED 18,000–36,000+ annually.",
      },
      {
        q: "Is district cooling included in Dubai service charges?",
        a: "Usually not — district-cooled towers bill chiller consumption separately (capacity + usage), which can add materially to your annual cost. Always ask which arrangement the tower uses.",
      },
      {
        q: "Can service charges increase after I buy?",
        a: "Yes — the Owners' Association and Meraas/DLD-approved service providers set rates annually. Old towers with deferred maintenance tend to see the sharpest increases.",
      },
      {
        q: "How do service charges affect rental yield?",
        a: "Directly: they come out of gross rent before your net return. A 10 AED/sqft difference between two towers can move net yield by a full percentage point or more.",
      },
    ],
    related: ["hidden-costs-when-buying-property-in-dubai", "dubai-property-rental-yields", "jvc-vs-dubai-marina-property-investment"],
  },
  {
    slug: "jvc-vs-dubai-marina-property-investment",
    keyword: "jvc vs dubai marina investment",
    title: "JVC vs Dubai Marina: Where Should You Invest?",
    description:
      "JVC: ~AED 1,000–1,300/sqft entry, ~6–8% gross yields, thinner resale. Marina: ~AED 1,800–2,500/sqft, ~4–6% yields, deepest liquidity. Full comparison: yield, costs, tenant profile, exit.",
    h1: "JVC vs Dubai Marina: yield, liquidity and who each area suits",
    answer:
      "JVC buys you entry around AED 1,000–1,300 per sqft and gross yields near 6–8%, at the cost of a thinner resale market and long service-charge variance. Dubai Marina costs roughly AED 1,800–2,500 per sqft for 4–6% gross yields but has Dubai's deepest resale and rental liquidity. Yield investors with a 5+ year horizon lean JVC; capital-preservation and easy-exit buyers lean Marina.",
    sections: [
      {
        heading: "The yield story",
        body: "JVC studios and 1BRs routinely gross 6–8% because entry prices are low while rents track family demand. Marina's premium pricing compresses gross yields to 4–6%. But net of costs the gap narrows: JVC's service charges (AED 10–20/sqft) eat less absolute money than Marina's (AED 15–30+/sqft), and vacancy in JVC has risen as new towers complete — an empty month costs a JVC investor proportionally more of their margin.",
      },
      {
        heading: "The exit story",
        body: "Liquidity is the Marina's structural advantage: hundreds of active listings and buyers mean you can sell at market within weeks. JVC listings take longer to move, and in soft phases sellers compete on price cuts. If your plan includes a possible exit inside 3 years — or a Golden-Visa resale later — the Marina's bid depth is worth the lower yield. If you are a hold-and-collect investor, JVC's cash flow usually wins.",
      },
      {
        heading: "Tenant profiles and risk",
        body: "Marina tenants: professionals, shorter tenancies, higher churn but stronger rents per sqft. JVC tenants: young families and sharers, longer stays, more price-sensitive. Both are fine — the mistake is buying JVC expecting Marina liquidity or buying Marina expecting JVC yield. Compare the two towers' full outflow schedules (service charges, chiller, parking) side by side before you decide; the sticker comparison lies.",
      },
    ],
    stats: [
      { label: "JVC entry", value: "≈ AED 1,000–1,300 /sqft" },
      { label: "Marina entry", value: "≈ AED 1,800–2,500 /sqft" },
      { label: "Gross yields", value: "JVC 6–8% vs Marina 4–6%" },
      { label: "Deciding factor", value: "Exit horizon" },
    ],
    faqs: [
      {
        q: "Is JVC a good investment in Dubai?",
        a: "For cash-flow investors, often yes: low entry prices and 6–8% gross yields with strong family rental demand. The trade-offs are resale liquidity and rising supply as new towers complete.",
      },
      {
        q: "Which has better rental yields, JVC or Dubai Marina?",
        a: "Gross, JVC — typically 6–8% versus the Marina's 4–6%. Net of service charges and vacancy, the gap narrows but usually still favours JVC on yield.",
      },
      {
        q: "Which area is easier to resell?",
        a: "Dubai Marina. It has one of Dubai's deepest resale markets; JVC moves slower and soft phases force price cuts. Plan your exit horizon before choosing.",
      },
      {
        q: "What entry budget do I need for each?",
        a: "JVC studios have recently started around AED 500–700k; Marina 1BRs typically start near AED 1.2–1.5M. Verify live prices — both areas move with supply cycles.",
      },
    ],
    related: ["freehold-areas-in-dubai-for-foreigners", "dubai-marina-service-charges-guide", "dubai-property-rental-yields"],
  },
  {
    slug: "off-plan-vs-ready-property-dubai",
    keyword: "off plan vs ready property dubai",
    title: "Off-Plan vs Ready Property in Dubai: Cost, Risk & Exit Compared",
    description:
      "Off-plan: lower entry, staged payment plans, 2–4 year delivery wait, developer risk. Ready: immediate rent, known service charges, higher entry. DLD fees, Oqood vs title deed, exit math.",
    h1: "Off-plan or ready property in Dubai? The full comparison",
    answer:
      "Off-plan means lower entry prices, developer payment plans staged over construction (2–4 years), and delivery risk; you pay the 4% DLD fee on the Oqood registration and can resell with an assignment before handover (subject to developer's rules and minimum-paid thresholds). Ready means immediate rent, known service charges and a title deed — at a 15–30% premium in strong markets. Investors chasing yield buy ready; those building capital with a horizon buy off-plan from top-tier developers only.",
    sections: [
      {
        heading: "The cash-flow comparison",
        body: "Off-plan: 10–20% down, then instalments as construction milestones pass — your capital is staged, and in strong markets the same unit on handover can be worth 15–30% over launch. Ready: full price (or mortgage) on day one, but rent starts immediately and the tower's real service charges are known history rather than developer promises. Off-plan wins on capital efficiency; ready wins on certainty and income.",
      },
      {
        heading: "The risk stack, honestly",
        body: "Off-plan risks: delay (routine), specification dilution, developer solvency, and oversupply at handover (the classic Dubai trap — entire delivery waves landing together). Mitigate: top-tier developers, projects past 40–50% construction, escrow-verified, and check the developer's last 5 launches for on-time delivery. Ready risks are price-paid and hidden building costs (service charges, deferred maintenance) — all checkable from DLD records before you buy.",
      },
      {
        heading: "Exit options differ too",
        body: "Off-plan resale is an Oqood assignment — often allowed after 30–40% paid, sometimes with a developer transfer fee (AED 5,000–50,000+). Ready resale is a normal DLD transfer with the deepest buyer pool. If your plan may require liquidity before handover, that developer's assignment terms matter as much as the price — check them before booking. Both routes should end in the same all-in math: DLD 4%, agency 2%, trustee fees, and your holding costs till exit.",
      },
    ],
    stats: [
      { label: "Off-plan entry", value: "10–20% down, staged" },
      { label: "Ready premium", value: "≈ 15–30% in strong markets" },
      { label: "DLD fee", value: "4% (both routes)" },
      { label: "Off-plan resale", value: "Oqood assignment, 30–40% paid" },
    ],
    faqs: [
      {
        q: "Is it cheaper to buy off-plan in Dubai?",
        a: "Entry price is lower and payment is staged, which can beat ready pricing at handover in rising markets. But delivery wait, risk and assignment fees are real costs — the comparison must be on timeline-adjusted outflow, not sticker.",
      },
      {
        q: "Can I sell an off-plan property before handover in Dubai?",
        a: "Usually yes, as an Oqood assignment, typically after paying 30–40% of the price. Developers set their own rules and transfer fees — check them before you book.",
      },
      {
        q: "Do I pay the 4% DLD fee on off-plan too?",
        a: "Yes — it is collected on the Oqood registration, usually early in the payment schedule, exactly like the transfer fee on ready property.",
      },
      {
        q: "How do I check a Dubai developer's track record?",
        a: "DLD/RERA records show registered projects; look at the developer's last launches for on-time delivery and completion quality. Delivery record is a core ProofBar check for both Dubai and India.",
      },
    ],
    related: ["construction-linked-payment-plan-vs-down-payment", "freehold-areas-in-dubai-for-foreigners", "hidden-costs-when-buying-property-in-dubai"],
  },
  {
    slug: "dubai-property-rental-yields",
    keyword: "dubai property rental yields",
    title: "Dubai Rental Yields 2026: Gross vs Net by Area",
    description:
      "Dubai gross yields run ~5–8% — JVC and Dubailand at the top, Marina and Downtown lower. Net of service charges, management and vacancy, realistic net yields are 2–3 points lower. The full math.",
    h1: "Dubai rental yields: the gross numbers, the net truth, and the areas that pay",
    answer:
      "Dubai's gross rental yields average about 5–8%: JVC, Dubailand and Dubai South sit at the top; Marina, Downtown and Palm at the lower end. Net yields are 2–3 points lower after service charges (AED 10–30+/sqft), management (~5%), DEWA housing fee and vacancy. Compare net-to-net against Mumbai's 2–3% gross — but never compare Dubai gross against Mumbai net.",
    sections: [
      {
        heading: "Gross yields by area band",
        body: "Affordable-family corridors (JVC, Arjan, Dubailand, Dubai South): roughly 6–8% gross. Mid-market (Business Bay, Al Barsha, JLT): about 5–7%. Premium waterfront (Marina, Downtown, Palm, Dubai Hills): about 4–6%. Yields compress when capital values run ahead of rents — as they have in recent waves — so check the current year's numbers rather than evergreen blog figures.",
      },
      {
        heading: "The net-yield haircut",
        body: "Start with gross, then subtract: service charges (the biggest line — AED 12k–36k on a typical apartment), property management ~5% of rent for overseas owners, the 5% DEWA housing fee on rented units, district-cooling charges where applicable, and vacancy (one month a year is a 8% haircut on rent). Net yields on premium towers can land at 3–4% — still multiples of Indian metro yields, but far from the brochure 8%.",
      },
      {
        heading: "How to compare two towers honestly",
        body: "Same-unit-type, same-rent assumptions, different towers: compute rent minus (service charges + cooling + management + one month vacancy) over your all-in purchase cost. A AED 1.1M JVC studio at 7.5% gross and AED 12/sqft charges can genuinely out-yield a AED 2.2M Marina 1BR at 5.5% gross and AED 26/sqft charges — by 2+ points net. This is the exact computation the Comparison Desk runs on Indian data; run it on Dubai before you commit.",
      },
    ],
    stats: [
      { label: "Dubai gross band", value: "≈ 5–8%" },
      { label: "Typical net", value: "2–3 pts below gross" },
      { label: "Biggest haircut", value: "Service charges" },
      { label: "Vacancy cost", value: "≈ 8%/yr per month empty" },
    ],
    faqs: [
      {
        q: "What rental yield can I expect in Dubai?",
        a: "Gross yields of about 5–8% depending on area, with affordable corridors (JVC, Dubailand) at the top and premium waterfront at the bottom. Net yields are typically 2–3 points lower after service charges and costs.",
      },
      {
        q: "Are Dubai yields better than Indian cities?",
        a: "Generally yes — Mumbai and Delhi gross yields sit near 2–3%, versus Dubai's 5–8% gross. But compare net-to-net: Dubai's service charges and management costs are significant.",
      },
      {
        q: "What costs come out of Dubai rent?",
        a: "Service charges, the 5% DEWA housing fee on rented units, property management (~5%), district-cooling charges in some towers, and vacancy periods.",
      },
      {
        q: "Which Dubai area has the highest rental yield?",
        a: "In recent cycles, affordable high-demand districts — JVC, Arjan, Dubailand and Dubai South — lead on gross yield. Verify current numbers; supply waves change the ranking year to year.",
      },
    ],
    related: ["dubai-marina-service-charges-guide", "jvc-vs-dubai-marina-property-investment", "hidden-costs-when-buying-property-in-dubai"],
  },
  {
    slug: "dubai-mortgage-for-non-residents",
    keyword: "dubai mortgage for non residents",
    title: "Dubai Mortgages for Non-Residents: LTV, Rates & Approval",
    description:
      "Non-residents can get Dubai mortgages at roughly 50–80% LTV depending on residency and income currency, at rates around 4–6%. Documents, income multiples, DLD mortgage registration and the Golden Visa angle.",
    h1: "Dubai mortgages for non-resident buyers: what banks actually approve",
    answer:
      "UAE banks lend to non-residents at roughly 50–60% LTV (up to ~80% for UAE residents), on 15–25 year terms, at rates around 4–6% depending on profile and rate type. Approval hinges on provable overseas income, typically 2.5–3× annual income in loan value, age under ~65–70 at maturity. Budget the 0.25% DLD mortgage registration fee plus bank arrangement fees (0.5–1%) on top of the purchase stack.",
    sections: [
      {
        heading: "What non-residents actually get",
        body: "Without UAE residency, expect 50–60% LTV from the mainstream lenders that serve expats abroad, tighter income multiples, and slightly higher rates than residents. UAE-resident buyers get up to 80% (first property under threshold rules). Some lenders restrict by country of income, so a strong passport-region income with clean documentation matters. Pre-approval before you choose a tower changes your negotiating position materially.",
      },
      {
        heading: "The cost stack on top",
        body: "Mortgage registration at the DLD: 0.25% of the loan + AED 290. Bank arrangement fee: typically 0.5–1% of the loan. Valuation AED 2,500–3,500. Life insurance is usually required. And remember the Golden Visa angle: a mortgaged property still qualifies for the 10-year visa if AED 2M is paid down or the bank issues an NOC — mortgage structure and visa planning should be decided together, not sequentially.",
      },
      {
        heading: "Ready vs off-plan financing",
        body: "Non-resident mortgages are easiest on ready, completed properties; off-plan financing depends on the developer's approved-lender relationships and construction stage, and post-handover payment plans are a different product family. If you are financing and choosing off-plan, confirm the lender will fund that specific project before booking — otherwise your 'staged payment plan' quietly becomes an all-cash schedule.",
      },
    ],
    stats: [
      { label: "Non-resident LTV", value: "≈ 50–60%" },
      { label: "Rates", value: "≈ 4–6% (profile-based)" },
      { label: "Income multiple", value: "≈ 2.5–3× annual income" },
      { label: "Mortgage registration", value: "0.25% of loan" },
    ],
    faqs: [
      {
        q: "Can a non-resident get a mortgage in Dubai?",
        a: "Yes — select UAE banks lend to overseas buyers at about 50–60% LTV with full income documentation, on ready properties primarily. UAE residents get higher LTVs.",
      },
      {
        q: "What income do I need for a Dubai mortgage?",
        a: "Lenders typically underwrite to 2.5–3× your annual income in loan value, with minimum income floors (often around AED 15–25k/month) that vary by bank and nationality of income.",
      },
      {
        q: "What extra costs come with a Dubai mortgage?",
        a: "0.25% DLD mortgage registration + AED 290, bank arrangement fee 0.5–1%, valuation AED 2,500–3,500, and usually mandatory life insurance.",
      },
      {
        q: "Does a mortgaged property still qualify for the Golden Visa?",
        a: "Yes, if AED 2M of the value is paid down or your bank issues a no-objection letter, and the DLD valuation shows AED 2M+. See the Golden Visa guide for the full file.",
      },
    ],
    related: ["buy-property-in-dubai-from-india", "dubai-golden-visa-property-investment", "hidden-costs-when-buying-property-in-dubai"],
  },
  {
    slug: "best-area-to-buy-property-in-dubai-for-investment",
    keyword: "best area to buy property in dubai for investment",
    title: "Best Areas to Buy Property in Dubai for Investment (2026)",
    description:
      "A decision framework, not a hot list: yield zones (JVC, Dubailand), capital-growth zones (Downtown, Palm), balance zones (Dubai Hills, Business Bay) — and the four checks that pick your tower.",
    h1: "The best area to buy in Dubai for investment depends on your exit — here's the framework",
    answer:
      "There is no single best area — there are three zones. Yield: JVC, Arjan, Dubailand, Dubai South (6–8% gross, thin resale). Growth/prestige: Downtown, Palm Jumeirah, Bluewaters (lower yields, deepest liquidity). Balance: Dubai Hills, Business Bay, MBR City. Pick the zone by your exit horizon and whether you need income or appreciation, then apply four tower-level checks — service-charge history, developer record, DLD transaction prices, and rent evidence — to pick the specific building.",
    sections: [
      {
        heading: "Zone 1 — yield",
        body: "JVC, Arjan, Dubailand, Dubai South: entry from AED 500k–1M, gross yields 6–8%, strong family-tenant demand, but the thinnest resale liquidity and rising supply. Right for: investors collecting cash flow for 5+ years who can wait out slow exits. Watch: service-charge variance between towers and handover waves compressing rents.",
      },
      {
        heading: "Zone 2 — growth and liquidity",
        body: "Downtown, Palm Jumeirah, Bluewaters, Emirates Hills: entry AED 2M+ (often Golden Visa territory), gross yields 4–5.5%, but Dubai's deepest buyer pools and strongest appreciation history. Right for: capital preservation, Golden Visa buyers, and anyone who may need to exit within a few years. Watch: service charges (the Palm and Marina lead the city) eating the yield gap.",
      },
      {
        heading: "Zone 3 — balance, and the tower-level checks",
        body: "Dubai Hills, Business Bay, MBR City, Al Barsha: mid-entry, 5–6.5% yields, decent liquidity, family-plus-professional demand — the pragmatic default for first-time Dubai investors. Whatever the zone, the tower beats the district: check 3-year service charges, developer delivery record, recent DLD transaction prices per sqft (not asking prices), and real rental evidence for your unit type. Those four checks — plus the all-in outflow schedule — are what the Comparison Desk automates for Indian listings and what you should replicate on Dubai data.",
      },
    ],
    stats: [
      { label: "Yield zone", value: "JVC / Dubailand: 6–8%" },
      { label: "Growth zone", value: "Downtown / Palm: 4–5.5%" },
      { label: "Balance zone", value: "Hills / Business Bay" },
      { label: "Tower beats district", value: "4 checks before booking" },
    ],
    faqs: [
      {
        q: "Which area in Dubai gives the best rental yield?",
        a: "In recent cycles the affordable family districts — JVC, Arjan, Dubailand, Dubai South — lead with 6–8% gross. Net yields narrow the gap once service charges are counted.",
      },
      {
        q: "Which Dubai area has the best capital appreciation?",
        a: "Historically the premium waterfront and Downtown zones lead in strong phases, but they also fall harder in corrections. Appreciation chasing is timing risk disguised as location choice.",
      },
      {
        q: "Is Dubai Hills a good investment?",
        a: "It is the archetypal balance zone: mid-premium entry, family demand, reasonable liquidity and yields near 5–6%. Strong choice for end-use-plus-investment buyers.",
      },
      {
        q: "How do I pick between two towers in the same area?",
        a: "Compare service-charge history, developer delivery record, actual DLD transaction prices and real rent evidence — then run the all-in outflow schedule for each. The tower decision is an operations decision, not a map decision.",
      },
    ],
    related: ["freehold-areas-in-dubai-for-foreigners", "dubai-property-rental-yields", "jvc-vs-dubai-marina-property-investment"],
  },
];
