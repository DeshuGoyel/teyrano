import type { SeoGuide } from "./types";

// Batch 5: India — property transfer, title mechanics, taxes (10 pages).
// Rates are commonly cited bands; verify against current notifications.
export const batch5: SeoGuide[] = [
  {
    slug: "gift-deed-vs-sale-deed-property-transfer",
    keyword: "gift deed vs sale deed property transfer",
    title: "Gift Deed vs Sale Deed: Which Property Transfer Should You Use?",
    description:
      "Gift deed: no consideration, tax-free between specified relatives, but registration + stamp duty (often concessional) still apply. Sale deed: consideration, TDS and capital gains. Which to use, costs and the tax traps.",
    h1: "Gift deed or sale deed? Transferring property the right way",
    answer:
      "Use a gift deed only for genuine family transfers to specified relatives — it carries no income tax for the recipient, but must be registered with stamp duty (often concessional for family in many states, e.g. nominal in Maharashtra for close relatives) and cannot be taken back easily. Use a sale deed whenever money changes hands with non-relatives; it triggers capital gains for the seller, TDS above ₹50 lakh, and stamp duty at full rates.",
    sections: [
      {
        heading: "Gift deed: when it works and what it costs",
        body: "A gift deed transfers ownership without consideration. Under Section 56(2)(x), property received as a gift is tax-free only from 'specified relatives' — parents, spouse, siblings, lineal ascendants/descendants — or above-exemption gifts from others are taxed as income at stamp/value rates. Registration is mandatory (Transfer of Property Act s.123); stamp duty applies, with several states offering steep family concessions. A gift deed is hard to revoke — courts uphold gifts unless proven to be obtained by fraud or undue influence, so this is a final decision, not a parking arrangement.",
      },
      {
        heading: "Sale deed between relatives: when paying is cleaner",
        body: "If the recipient will sell soon, or the family wants a documented price (avoiding future partition disputes), an actual sale at fair market value is often cleaner: the buyer's cost base is documented (crucial for capital gains later), and no future 'this was supposed to be a loan' litigation. Between relatives, the seller's capital-gains liability may be small if the original cost base is old and indexation/inheritance basis applies — run both computations before choosing. Loans on the property, pending society transfer and mortgage release must be settled in either route.",
      },
      {
        heading: "The paperwork either way",
        body: "Both deeds require: draft (lawyer-vetted), stamp duty payment per the state schedule, registration at the sub-registrar with witnesses, society/Authority transfer after, and mutation in municipal records. Add: bank NOC if mortgaged, and for gift deeds from NRIs, the same consular-execution rules as any PoA-signed transfer. Skipping registration is the classic fatal mistake — an unregistered gift or sale deed transfers nothing.",
      },
    ],
    stats: [
      { label: "Tax to recipient", value: "Nil (specified relatives)" },
      { label: "Registration", value: "Mandatory, both deeds" },
      { label: "Stamp duty", value: "Concessional for family (state-based)" },
      { label: "Revocable?", value: "Effectively no" },
    ],
    faqs: [
      {
        q: "Is a gift deed taxable in India?",
        a: "Not for the recipient when received from specified relatives (parents, spouse, siblings, lineal relatives). Gifts from others above the exemption threshold are taxed as income at the property's stamp/market value.",
      },
      {
        q: "Can a gifted property be taken back?",
        a: "Rarely. A registered gift deed is final unless it was induced by fraud, coercion or undue influence. Don't gift property expecting continued control.",
      },
      {
        q: "Do I pay stamp duty on a gift deed?",
        a: "Yes — registration and stamp duty still apply, though many states charge concessional rates for transfers between close family (for example nominal duty in Maharashtra for certain relatives). Check your state's schedule.",
      },
      {
        q: "Should I sell my flat to my son for ₹1 instead of gifting it?",
        a: "Underpriced sales create tax problems for both sides (deemed income for the buyer, undervaluation issues for the seller). A proper gift deed to a specified relative is the cleaner route for genuine family transfers.",
      },
    ],
    related: ["mutation-of-property-meaning-process", "capital-gains-tax-on-property-sale-in-india", "joint-ownership-property-rules-india"],
  },
  {
    slug: "mutation-of-property-meaning-process",
    keyword: "mutation of property meaning",
    title: "Mutation of Property: Meaning, Process & Why It Matters",
    description:
      "Mutation = recording the new owner in municipal/land-revenue records after transfer or inheritance. It doesn't create title but gates property tax, utilities and resale. Process, timelines and the inheritance route.",
    h1: "Mutation of property: what it means and why skipping it bites later",
    answer:
      "Mutation is the local authority recording you as the new owner in its revenue/municipal records after a registered transfer, inheritance or partition. It does not prove title (the registered deed does), but without it you can't get tax records in your name, utility transfers get stuck, and future buyers' banks flag the file. Process: apply at the municipal/revenue office or online portal with the registered deed, indemnity/affidavit and tax receipts; timelines run ~15–45 days by state.",
    sections: [
      {
        heading: "What mutation is — and is not",
        body: "Mutation updates the record of title-holding for tax purposes: the property-tax register (urban) or the record of rights/khata/khatauni/fard (rural). Courts consistently hold mutation entries don't confer title — your registered sale deed does. But every downstream system reads those records: banks verifying collateral, buyers' lawyers, utility transfers, and tax assessments. A registered deed with a stale mutation record is the most common 'paper gap' in resale files, and fixing it takes weeks exactly when you need the sale to close.",
      },
      {
        heading: "The process, state by state flavor",
        body: "Urban: apply to the municipal corporation (most big cities run online mutation) with the registered deed, application, indemnity bond, and latest tax receipt; pay nominal fees. Rural: the revenue office updates the record of rights after notice to interested parties. Inheritance cases (no deed) need the death certificate plus legal-heir certificate/succession certificate, and mutation here can invite objections from other heirs — do it early, not at sale time. Bangalore-specific khata nuances have their own guide.",
      },
      {
        heading: "Why it gates your exit",
        body: "At resale, the buyer's bank title check verifies the mutation chain; a missing link triggers 'collect documents first' conditions that delay registration and can breach the agreement's timeline. For inherited property, mutation in the seller's name before selling avoids the buyer inheriting an heirship mess. Cost is trivial (hundreds to a few thousand rupees); time is the real currency — mutate within weeks of any transfer.",
      },
    ],
    stats: [
      { label: "Confers title?", value: "No — the deed does" },
      { label: "Timeline", value: "≈ 15–45 days" },
      { label: "Inheritance route", value: "Death cert + legal-heir cert" },
      { label: "Cost", value: "Nominal fees" },
    ],
    faqs: [
      {
        q: "What is mutation of property in simple words?",
        a: "Getting the government's tax records to show you as the owner after you buy or inherit — so property tax, utilities and future resale run in your name.",
      },
      {
        q: "Is mutation proof of ownership?",
        a: "No — courts treat it as a fiscal record, not a title document. Your registered deed proves title; mutation makes records consistent with it.",
      },
      {
        q: "How long does mutation take?",
        a: "Typically 15–45 days depending on state and mode (online portals are faster). Inheritance mutations can take longer if notices draw objections.",
      },
      {
        q: "What happens if I don't mutate the property?",
        a: "Tax bills stay in the old owner's name, utility transfers stall, and at resale the buyer's bank flags the gap — delaying or derailing the sale. Mutate within weeks of transfer.",
      },
    ],
    related: ["gift-deed-vs-sale-deed-property-transfer", "documents-required-to-buy-resale-flat", "a-khata-vs-b-khata-bangalore"],
  },
  {
    slug: "a-khata-vs-b-khata-bangalore",
    keyword: "a khata vs b khata bangalore",
    title: "A Khata vs B Khata in Bangalore: The Difference That Decides Resale",
    description:
      "A Khata = legal record with BBMP: full tax, loans, conversions possible. B Khata = tax acknowledgement on unauthorized/unclear property: no bank financing, resale pain. Conversion path and costs explained.",
    h1: "A Khata vs B Khata: what Bangalore buyers must check before paying",
    answer:
      "A Khata is the BBMP's proper record of a legally compliant property — clean tax, bank loans, building permissions all flow from it. B Khata is effectively a tax-collection acknowledgement for properties that fall short of legal requirements (unauthorized layouts, revenue-land conversions pending, bylaw violations). B Khata flats sell cheaper for a reason: most banks won't lend, improvement charges apply for conversion, and resale takes a discount. Always demand the Khata extract and verify it on the BBMP portal before booking.",
    sections: [
      {
        heading: "What each khata actually is",
        body: "Khata is the BBMP account of the property — owner, size, usage, tax assessment. A Khata certifies the property complies with land-revenue and bylaw requirements (converted land, approved layout, dues clear). B Khata (formally an 'amendment B-register' entry) arose as a revenue tool to collect tax from properties lacking full compliance — it acknowledges you pay tax, not that the property is legal. Premium caution: 'e-khata' and 'PID' are digital/assessment identifiers, not equivalents of A Khata legality.",
      },
      {
        heading: "The practical consequences",
        body: "B Khata property: banks routinely refuse loans (collateral legality), building-plan approvals and OC for alterations are hard, trade licence and utility regularization stall, and resale pools shrink to cash buyers at discounts. Conversion to A Khata requires the layout's approval status (DC-converted land, BDA/BMRDA approval where applicable), betterment/improvement charges, penalty payments for deviations, and is impossible where the violation is structural (unauthorized floor, encroachment). Many 'B-to-A conversion included' builder promises never materialize — make it a condition with dates, not a brochure line.",
      },
      {
        heading: "How to check before you pay",
        body: "Pull the khata extract/certificate on the BBMP portal by PID or khata number, cross-check the owner name and property dimensions against the deed, and demand the latest tax paid receipt. Then the title chain and EC as standard. If the seller says 'B Khata but conversion filed', ask for the application acknowledgment and evaluate improvement-charge exposure yourself — price the risk, don't inherit it. This khata check is the Bangalore-specific limb of a ProofBar-style audit.",
      },
    ],
    stats: [
      { label: "A Khata", value: "Legal record: loans, resale OK" },
      { label: "B Khata", value: "Tax ack only; no bank finance" },
      { label: "Conversion", value: "Betterment + penalties, if compoundable" },
      { label: "Verify on", value: "BBMP portal by PID" },
    ],
    faqs: [
      {
        q: "Can I get a bank loan on a B Khata property?",
        a: "Usually no — most banks decline B Khata collateral because it doesn't certify full legal compliance. A few lend against strong profiles at harder terms; expect refinancing pain at resale.",
      },
      {
        q: "Can B Khata be converted to A Khata?",
        a: "If the violations are compoundable — land converted/approved, dues payable — yes, via betterment/improvement charges and penalties. Structural violations (unauthorized floors, encroachments) generally cannot be regularized.",
      },
      {
        q: "Is B Khata property cheaper for a reason?",
        a: "Yes — you're being compensated for financing difficulty, resale discount and regularization cost. If you still buy, price in conversion charges and a cash-buyer exit.",
      },
      {
        q: "How do I verify a khata online?",
        a: "BBMP's portal lets you search khata/extract by PID or khata number. Cross-check owner name and dimensions with the deed, and demand the latest tax receipt.",
      },
    ],
    related: ["stamp-duty-charges-in-bangalore-karnataka", "mutation-of-property-meaning-process", "how-to-verify-property-title-online-in-india"],
  },
  {
    slug: "property-tax-payment-guide-india",
    keyword: "how to pay property tax online india",
    title: "How to Pay Property Tax Online in India (City-by-City Guide)",
    description:
      "Property tax is paid to the municipal corporation annually — online in every major city. How it's computed (URV/ARR/zonal), what documents you need, and why receipts matter for resale and mutation.",
    h1: "Paying property tax in India: computation, portals and the receipts that matter",
    answer:
      "Property tax is an annual municipal levy on the property's assessed value (annual rental value, capital value or zonal unit-area depending on the city). Every major corporation — BBMP, BMC, MCGM successors, GHMC, MCD, PMC — runs online payment: search by khata/PID/property ID, verify assessment, pay, download the receipt. Keep receipts forever: mutation, resale due-diligence and bank checks all demand a clean tax history.",
    sections: [
      {
        heading: "How your tax is computed",
        body: "Cities use one of three bases: Annual Rental Value (Chennai, older Delhi), Capital Value (BMC — a percentage of market value by user category), or Unit Area/Zonal systems (Delhi MCD, BBMP's SAS by zone and usage). Rates differ by occupancy (self/rented), usage (residential/commercial), age, and civic amenities. Exemptions/remissions exist (e.g., modest rebates for self-occupation, senior-owned, or solar installs in some cities). Under-assessment is common on old records — an updated assessment avoids back-demand surprises at resale.",
      },
      {
        heading: "Paying online, step by step",
        body: "1) Find your property on the corporation portal (PID/khata number in Bangalore, zone-ward + property ID in Delhi, ward/zone + account no. in Mumbai). 2) Review the current assessment and dues. 3) Pay by card/netbanking/UPI; many cities offer installment windows and small early-payment rebates. 4) Download the receipt — always, every year. 5) If you've altered the property (extra room, change of use), file the amendment rather than waiting for a survey to find it. Missed years attract interest (1–2%/month typical) and complicate mutation.",
      },
      {
        heading: "Why receipts are a resale asset",
        body: "Buyers' lawyers and banks demand 3–5 years of tax receipts; gaps read as encumbrance risk and stall files. If you bought a resale flat with stale tax records, clear arrears and mutate first (see the mutation guide). For landlords, paid-up tax records also feed your income-from-house-property computation — municipal taxes paid are deductible against rent. And an unbroken tax history is exactly the 'tax clearance' line in the ProofBar audit.",
      },
    ],
    stats: [
      { label: "Basis by city", value: "ARV / capital value / unit area" },
      { label: "Late interest", value: "≈ 1–2% per month" },
      { label: "Keep receipts", value: "Forever (3–5 yrs min for sale)" },
      { label: "Deductible", value: "Against rental income" },
    ],
    faqs: [
      {
        q: "How do I pay property tax online?",
        a: "On your municipal corporation's portal: search the property by its ID (khata/PID/property ID), verify assessment and dues, pay, and download the receipt. Every major Indian city supports online payment.",
      },
      {
        q: "Who pays property tax — owner or tenant?",
        a: "Legally the owner's liability; leases often pass it to tenants in commercial deals. For residential, the owner pays — tenants should verify receipts exist as part of landlord due diligence.",
      },
      {
        q: "What happens if property tax is not paid for years?",
        a: "Interest accrues monthly, the corporation can attach the property eventually, and mutation, utility and resale processes stall on the dues. Clear arrears before selling.",
      },
      {
        q: "Is property tax deductible from rental income?",
        a: "Yes — municipal taxes paid are deducted from gross rental income before the 30% standard deduction in your income-tax computation.",
      },
    ],
    related: ["mutation-of-property-meaning-process", "nri-rental-income-tax-india", "documents-required-to-buy-resale-flat"],
  },
  {
    slug: "sale-agreement-vs-sale-deed-india",
    keyword: "agreement to sell vs sale deed",
    title: "Agreement to Sell vs Sale Deed: The Legal Difference That Matters",
    description:
      "Agreement to sell = promise to transfer on terms (creates rights, not ownership). Sale deed = actual registered transfer of title. Timing, stamp duty, token money safety and the clauses each must carry.",
    h1: "Agreement to sell vs sale deed: which document does what",
    answer:
      "An agreement to sell is a contract: it fixes price, timeline and conditions, and creates enforceable rights — but does not transfer ownership. The sale deed, registered with stamp duty, is the document that actually transfers title. Payment chains run on the agreement (token/advance), but never treat an agreement as ownership: until the deed is registered, the seller can still encumber or sell to someone else, and your remedy is a suit, not possession.",
    sections: [
      {
        heading: "What each document does",
        body: "Agreement to sell (ATS): identifies parties/property, price, payment schedule, possession date, and default clauses; usually stamped lightly (varies by state) and not always registered. It obliges both sides. Sale deed: the registered instrument that conveys title — full stamp duty and registration fees, executed at the sub-registrar with the final payment. Possession may pass earlier by a separate possession letter/handover, but legal ownership moves only on deed registration.",
      },
      {
        heading: "Clauses the ATS must carry",
        body: "1) Exact property identity (survey/flat no., project, khata/PID). 2) Total consideration and schedule tied to milestones (loan sanction, NOC, OC handover). 3) Clear-title representation with penalty for breach. 4) Who pays which transfer costs (stamp duty, society transfer, dues). 5) Default clause: refund with interest if seller backs out — negotiated equal-or-heavier on the seller, since sellers walk more often in rising markets. 6) Possession date and consequences of delay. 7) Dispute-resolution jurisdiction. Never sign the counterparty's own one-pager; get a lawyer's draft — it costs a fraction of the risk.",
      },
      {
        heading: "The gap between the two is where fraud lives",
        body: "Classic loss pattern: buyer pays 'full amount against ATS', seller delays registration for months, then the property gets mortgaged or resold — the buyer is left suing. Protections: keep pre-registration payments minimal, register the ATS itself where the state allows (creates a bar on re-transfer claims), verify EC immediately before the deed, and complete registration promptly. TDS 1% above ₹50 lakh is deposited against the PAN when the deed registers; the deed date also starts your capital-gains holding clock.",
      },
    ],
    stats: [
      { label: "ATS", value: "Contract: rights, not title" },
      { label: "Sale deed", value: "Registered transfer of title" },
      { label: "Stamp duty on", value: "Deed (full rates)" },
      { label: "Protection", value: "Minimal pre-registration payment" },
    ],
    faqs: [
      {
        q: "Does an agreement to sell transfer ownership?",
        a: "No — it creates contractual rights only. Ownership transfers when the sale deed is registered at the sub-registrar.",
      },
      {
        q: "Is registration of the agreement to sell compulsory?",
        a: "Not universally — requirements and stamping vary by state. Registering it where possible adds protection against the seller re-encumbering or re-selling during the gap period.",
      },
      {
        q: "How much money is safe to pay on the agreement itself?",
        a: "Keep it minimal — enough to show commitment (commonly 1–5%). Large pre-registration payments against an unregistered ATS are how buyers lose money when sellers default.",
      },
      {
        q: "Who pays stamp duty — buyer or seller?",
        a: "Customarily the buyer pays stamp duty and registration on the sale deed; the ATS can allocate other costs (society transfer, dues, agency) either way — write it down explicitly.",
      },
    ],
    related: ["documents-required-to-buy-resale-flat", "token-money-when-buying-property-india", "how-to-verify-property-title-online-in-india"],
  },
  {
    slug: "token-money-when-buying-property-india",
    keyword: "token money property purchase india",
    title: "Token Money When Buying Property: How Much Is Safe?",
    description:
      "Token money (1–2%) signals commitment but is recoverable only if your paperwork says so. Payment proof, the receipt clauses that matter, and the scam patterns to avoid before the agreement.",
    h1: "Token money in Indian property deals: safe amounts and the clauses that protect it",
    answer:
      "Token money is the small pre-agreement payment (typically 1–2% of price) that takes a property 'off the market'. Pay it only against a written receipt naming the parties, property, total price and refund conditions; pay by traceable mode (never cash); and move to a full agreement to sell within days. Legally, tokens are usually advance-cum-earnest money — refundable if the sale fails for reasons not your fault, forfeitable if you back out without cause.",
    sections: [
      {
        heading: "How much, and against what paper",
        body: "Amounts: 1–2% is customary for resale; builders take booking amounts (often 5–10%) against an application + allotment letter under RERA. The receipt (or booking form) must state: parties, property identity, total consideration, this payment's amount and mode, and — critically — the refund/forfeiture conditions and a deadline to execute the ATS. A vague 'received token amount' chit is worth little in a dispute; make the receipt explicit or skip the deal.",
      },
      {
        heading: "The refund and forfeiture rules",
        body: "If you withdraw without cause: expect forfeiture (often up to 10% of price is claimed, but reasonable forfeiture ties to actual loss). If the seller withdraws or title defects surface: refund in full, and a well-drafted receipt adds an equal penalty on the seller. If a stated condition fails — loan not sanctioned, OC missing, title cloud — the receipt should return the token in full. Document everything in writing; WhatsApp confirmations help but a signed receipt decides cases.",
      },
      {
        heading: "Scam patterns to walk away from",
        body: "Pressure for large cash tokens 'to block other buyers'; tokens to a 'broker's account' instead of the owner; multiple tokens taken on the same flat; tokens before any document check; and sellers who refuse receipts. Counter-checks: owner name on the deed matches the account receiving the token, EC pulled before paying, and a lawyer's one-page term sheet attached. For under-construction, RERA rules book payments to the project account — insist on that trail, never a personal account.",
      },
    ],
    stats: [
      { label: "Typical token", value: "1–2% of price" },
      { label: "Mode", value: "Traceable only — no cash" },
      { label: "Must state", value: "Refund/forfeiture conditions" },
      { label: "Then", value: "ATS within days" },
    ],
    faqs: [
      {
        q: "Is token money refundable in India?",
        a: "Depends on the written conditions and why the deal failed: refundable if the seller defaults or a stated condition (loan, title, OC) fails; forfeitable if you withdraw without cause. The receipt's wording decides.",
      },
      {
        q: "How much token money should I pay?",
        a: "1–2% is customary for resale. Bigger amounts belong in the agreement to sell after documents are checked, not in the token stage.",
      },
      {
        q: "Should token money be paid in cash?",
        a: "No. Pay by bank transfer/cheque to the owner's account — cash destroys your proof, invites tax questions, and is the hallmark of the scam patterns.",
      },
      {
        q: "What must a token receipt contain?",
        a: "Parties, exact property identity, total price, amount/mode of the token, refund and forfeiture conditions, and a deadline to execute the agreement to sell.",
      },
    ],
    related: ["sale-agreement-vs-sale-deed-india", "documents-required-to-buy-resale-flat", "first-time-home-buyer-mistakes-india"],
  },
  {
    slug: "joint-ownership-property-rules-india",
    keyword: "joint ownership property rules india",
    title: "Joint Ownership of Property in India: Rights, Taxes & Exit",
    description:
      "Joint ownership: co-owners' shares, survivorship vs tenancy-in-common, tax splits by share, who claims 80C/24(b), and how one co-owner can sell without the others (or can't).",
    h1: "Jointly owned property in India: how shares, taxes and sales actually work",
    answer:
      "Joint owners hold either as joint tenants (with survivorship — the surviving owner inherits automatically, common in Hindu family purchases) or tenants-in-common (defined shares pass to heirs). Tax benefits split by share: each co-owner claims interest under 24(b) up to ₹2 lakh (self-occupied) and principal under 80C in proportion to their payment share — both must be actual payers with matching EMIs. Any one co-owner can sell their undivided share, but selling the whole property needs all owners (or a registered PoA).",
    sections: [
      {
        heading: "The two structures and succession",
        body: "Joint tenancy (survivorship): on a co-owner's death, their interest passes to surviving co-owners automatically — outside succession claims — limited in practice to specific family contexts. Tenancy-in-common: each holds a defined share (e.g., 50/50, 60/40) that passes to their legal heirs. Hindu joint-family purchases often blur the two; your deed's wording decides. For married couples, adding a spouse as co-owner is common for loan eligibility and tax-splitting — but remember the income-tax clubbing rule: if the spouse contributed nothing and you pay everything, rental income can be clubbed back to you.",
      },
      {
        heading: "Taxes and loans with two names",
        body: "Deductions follow actual payment and share, not wishful 50/50: each co-borrower who actually pays EMIs claims 24(b) interest (up to ₹2 lakh each on self-occupied) and 80C principal (within the ₹1.5 lakh cap) in their payment proportion. Stamp duty note: some states' women's concessions make majority-share registration to the woman efficient (Delhi 4% for women). Rental income splits by ownership share; TDS on rent above ₹50,000/month applies to the tenant either way.",
      },
      {
        heading: "Selling, exiting, and disputes",
        body: "A co-owner can transfer their undivided share alone — but finding a buyer for a share in a family flat is hard; the practical route is a partition/deed of family settlement, or a buy-out at agreed value. Selling the whole property needs every owner's signature or registered PoA. In disputes, partition suits divide or order sale; Section 19 of the Partition Act lets a co-owner buy out another's share at valuation. Document contribution proportions at purchase — most disputes are actually about money contributed, not sentiment.",
      },
    ],
    stats: [
      { label: "Tax split", value: "By actual payment share" },
      { label: "Each co-owner", value: "24(b): ₹2L cap; 80C within ₹1.5L" },
      { label: "Sell own share", value: "Yes (undivided)" },
      { label: "Sell whole", value: "All owners / registered PoA" },
    ],
    faqs: [
      {
        q: "Can both spouses claim home-loan tax benefits on a jointly owned flat?",
        a: "Yes, in proportion to what each actually pays: interest under 24(b) up to ₹2 lakh each (self-occupied) and principal within 80C's ₹1.5 lakh cap. EMIs must leave each claimant's account.",
      },
      {
        q: "Can one joint owner sell the property alone?",
        a: "Only their undivided share. The whole property needs all owners to sign (or registered PoAs). A buyer paying for the whole on one signature accepts massive risk.",
      },
      {
        q: "What happens to a jointly owned flat when one owner dies?",
        a: "Under survivorship it passes to co-owners; as tenants-in-common it passes to the deceased's heirs. The deed's wording and succession law decide — mutate records after either event.",
      },
      {
        q: "Is it better to add my wife as co-owner?",
        a: "It can double tax deductions (if she genuinely pays), unlock state concessions for women on stamp duty, and aid loan eligibility. Note clubbing: if you fund everything, rental income may still be taxed on you.",
      },
    ],
    related: ["stamp-duty-in-delhi", "capital-gains-tax-on-property-sale-in-india", "nri-rental-income-tax-india"],
  },
  {
    slug: "nri-inheritance-property-india-rights",
    keyword: "nri inheritance property india",
    title: "Inherited Property in India: NRI & OCI Inheritance Rights Explained",
    description:
      "NRIs can inherit residential/commercial property in India (and even agricultural land via inheritance), pay it out or hold it, and repatriate sale proceeds within limits. Succession documents, tax basis and the paperwork chain.",
    h1: "NRI inheritance of Indian property: rights, documents and the tax basis you inherit",
    answer:
      "NRIs and OCIs can inherit any property — including agricultural land, which they couldn't buy — subject to FEMA and any conditions the deceased's own acquisition carried. Your cost basis is the deceased's: holding period and acquisition cost carry over, which matters enormously for capital gains at sale. Paperwork: death certificate, legal-heir/succession certificate (or registered will probated), then mutation, tax record updates and society transfer before any sale.",
    sections: [
      {
        heading: "What you can inherit and under which law",
        body: "Residential and commercial property: no restriction beyond FEMA's general NRI framework. Agricultural land, plantations and farmhouses: NRIs cannot buy them, but can inherit them — they simply cannot farm/hold beyond sale to a resident farmer where state laws restrict. Which succession law applies: Hindus/Sikhs/Jains/Buddhists under the Hindu Succession Act (intestate), others under personal laws/Indian Succession Act; a registered will simplifies everything enormously — probate (mandatory in some cities like Mumbai/Chennai) takes months, so start early.",
      },
      {
        heading: "The document chain",
        body: "1) Death certificate. 2) Will (probated where required) or legal-heir certificate/succession certificate for intestate cases — the latter via court, taking months. 3) Then title transfer: mutation in municipal/revenue records, society share-certificate transfer (indemnities usually demanded), utility changes. 4) If the deceased had a loan, the lender's release/NOC. 5) Keep the deceased's original purchase deed: your cost basis and holding period for capital gains inherit too — an old, low documented cost base means a bigger taxable gain at your sale, planned via the 54/54EC exemptions.",
      },
      {
        heading: "Selling inherited property as an NRI",
        body: "Two extra layers: buyer-side TDS on NRI sellers (20%+ on gains; plan the 197 certificate early), and repatriation of proceeds — up to USD 1M per financial year from NRO after taxes, via Form 15CA/CB, documented with inheritance proof. Special cases: inherited agricultural land generally must be sold to a resident farmer in states that restrict; inherited property that was itself gifted to the deceased carries the giver's basis in some computations — get a CA's computation before agreeing a sale price with the buyer's TDS expectations in mind.",
      },
    ],
    stats: [
      { label: "Agricultural land", value: "Inheritable (not purchasable)" },
      { label: "Cost basis", value: "Deceased's cost + holding period" },
      { label: "Intestate route", value: "Succession certificate (court)" },
      { label: "Repatriation", value: "USD 1M/yr via 15CA/CB" },
    ],
    faqs: [
      {
        q: "Can an NRI inherit agricultural land in India?",
        a: "Yes — inheritance (and gift from a relative) are permitted routes to hold agricultural land that NRIs cannot purchase. Selling may be restricted to resident farmers in some states.",
      },
      {
        q: "What documents does an NRI need to claim inherited property?",
        a: "Death certificate, the will (probated where required) or legal-heir/succession certificate, then mutation, society transfer and lender NOC where relevant.",
      },
      {
        q: "How is capital gains computed on inherited property?",
        a: "With the deceased's acquisition cost and holding period carried over — an old cost base means larger gains at your sale. Plan 54/54EC exemptions before agreeing the sale.",
      },
      {
        q: "How much sale money can an NRI send abroad after selling inherited property?",
        a: "Up to USD 1 million per financial year from NRO balances after taxes, with Form 15CA/CB certification and inheritance documentation.",
      },
    ],
    related: ["capital-gains-tax-on-property-sale-in-india", "nri-selling-property-india-repatriation-taxes", "nri-buying-property-in-india-rules"],
  },
  {
    slug: "oci-cardholder-property-rights-india",
    keyword: "oci cardholder property rights india",
    title: "OCI Cardholders: Property Rights in India (Buy, Inherit, Sell)",
    description:
      "OCIs can buy residential/commercial property and inherit anything, like NRIs — but not agricultural land. Same FEMA funding rules, same tax residency logic. The rights, the bans and the practical notes.",
    h1: "OCI cardholders and Indian property: what you can buy, inherit and sell",
    answer:
      "OCI cardholders stand at par with NRIs for property: free to buy residential and commercial property without RBI approval, able to inherit any property (including agricultural), but barred from buying agricultural land, plantations and farmhouses. Funding runs through NRE/NRO/FCNR accounts under FEMA; taxes depend on your residential status (ROR/RNOR), not the OCI card. Powers of attorney, TDS rules and repatriation limits all mirror the NRI regime.",
    sections: [
      {
        heading: "What OCIs can and cannot do",
        body: "Can: purchase unlimited residential/commercial property; inherit any property including agricultural; receive residential/commercial property as gift from a resident relative; hold property jointly with NRIs/residents. Cannot: buy agricultural land, plantation property or farmhouses (inheritance/gift from relative remain open); acquire property in restricted/protected zones (some northeastern states, certain cantonment-adjacent rules) without specific permissions. OCI is a lifelong visa-status, not citizenship — property rights ride the FEMA 'person resident outside India' definition, which depends on physical presence, not the card.",
      },
      {
        heading: "Funding, taxes and the residency nuance",
        body: "Pay from NRE/NRO/FCNR or inward remittance; repatriation follows the NRI rules (USD 1M/yr from NRO via 15CA/CB; NRE-funded purchases more flexible). Tax residency is the real swing factor: an OCI living most of the year in India may be 'resident and ordinarily resident' — taxed on global income like any resident; recent-returnees may get RNOR relief. Property taxes (rental, capital gains) then follow Indian law regardless of the card. TDS at sale: if you're an NRI-seller in FEMA terms, buyers must withhold accordingly — your OCI card doesn't exempt you.",
      },
      {
        heading: "Practical notes that trip OCIs",
        body: "KYC: banks and registrars want the OCI card + passport + overseas address proof; keep PAN active. Aadhaar is not mandatory for OCIs but simplifies some portals where accepted. If you plan to move back, plan the purchase timing around RNOR windows for foreign income; if you remain abroad, use the PoA route for execution. And document everything from day one — OCIs face the same buyer-side TDS, mutation and society-transfer chains as residents once the deal is domestic.",
      },
    ],
    stats: [
      { label: "Buy residential/commercial", value: "Yes, no RBI approval" },
      { label: "Buy agricultural", value: "No" },
      { label: "Inherit", value: "Yes, any property" },
      { label: "Tax key", value: "Residency status, not the card" },
    ],
    faqs: [
      {
        q: "Can OCI cardholders buy property in India?",
        a: "Yes — residential and commercial property freely, like NRIs, funded through NRE/NRO/FCNR under FEMA. Agricultural land, plantations and farmhouses cannot be purchased.",
      },
      {
        q: "Can OCI holders inherit agricultural land?",
        a: "Yes — inheritance and gifts from relatives are permitted even for agricultural land, though some states restrict sale to resident farmers.",
      },
      {
        q: "Do OCI holders pay tax differently on Indian property?",
        a: "Property income is taxed by residential status (resident/RNOR/NRI), not by the OCI card. Recent returnees may get RNOR relief on some foreign income; Indian property income is taxable either way.",
      },
      {
        q: "Is Aadhaar required for OCI property purchases?",
        a: "No — PAN plus passport/OCI and overseas address proof satisfy KYC. Aadhaar is accepted where offered but isn't mandatory for non-residents.",
      },
    ],
    related: ["nri-buying-property-in-india-rules", "nri-inheritance-property-india-rights", "tds-on-property-purchase-from-nri-seller"],
  },
  {
    slug: "home-loan-tax-benefits-section-24-80c",
    keyword: "home loan tax benefits section 24 80c",
    title: "Home Loan Tax Benefits: Section 24(b), 80C, 80EEA — The Full Math",
    description:
      "Interest up to ₹2 lakh under 24(b) (self-occupied; unlimited for let-out), principal within 80C's ₹1.5 lakh, plus registration/stamp duty under 80C. Joint loans double the caps. Worked example and the let-out edge.",
    h1: "Home loan tax benefits: every deduction, one worked example",
    answer:
      "Three buckets: interest under Section 24(b) — up to ₹2 lakh per year on a self-occupied house, fully deductible (no cap) on let-out property against rent; principal under 80C within the shared ₹1.5 lakh cap (also covers stamp duty/registration of a new purchase); and first-time-buyer extras (like 80EEA's ₹1.5 lakh where it applied) that newer regimes have mostly replaced. Under the new tax regime, 24(b) self-occupied interest and 80C principal are gone — only let-out interest (against rent, with loss-carry limits) survives. Joint loans: each payer claims their share, effectively doubling caps.",
    sections: [
      {
        heading: "The deductions, precisely",
        body: "24(b) interest: self-occupied — capped at ₹2 lakh (conditioned on purchase/construction timelines); let-out — full interest against rent, with total house-property loss set-off capped at ₹2 lakh/year against other income, balance carried forward (8 years). 80C principal: counts inside the ₹1.5 lakh 80C basket along with PF/ELSS etc.; only for the old regime. One-time: stamp duty and registration of a new property are 80C-eligible in the year of payment. New-regime note: no 80C, no self-occupied 24(b); let-out interest still offsets rent with the ₹2 lakh loss cap.",
      },
      {
        heading: "Worked example: ₹60 lakh loan at 8.5%",
        body: "Year-one interest ≈ ₹5.04 lakh. Self-occupied, old regime: deduct ₹2 lakh (24(b)) — the remaining ₹3.04 lakh is lost, which is why let-out strategies exist. Let-out at ₹25,000/month rent: rent ₹3 lakh − municipal tax − full interest ₹5.04 lakh = ₹2.04 lakh loss → set off ₹2 lakh against other income, carry ₹4k. Joint 50/50 self-occupied: each spouse claims ₹1 lakh interest + their 80C principal — ₹2 lakh interest total plus principal inside both 80Cs. The claiming spouse's name must be on ownership and the EMI must actually flow from their account.",
      },
      {
        heading: "Old vs new regime: the loan's tax value",
        body: "Old regime with a ₹60-lakh self-occupied loan: roughly ₹2 lakh (24b) + maybe ₹1.5 lakh (80C principal, if it's your main 80C item) — tax value ₹60k–₹120k/year depending on your slab, versus the new regime's flat lower slabs. Run both regimes' numbers with your actual salary structure before choosing; the loan tip rarely decides alone. Keep the interest certificate, possession date proof (pre-construction interest splits into 5 years from possession), and don't claim principal if you sold the property under 80C's five-year clawback rule.",
      },
    ],
    stats: [
      { label: "24(b) self-occupied", value: "₹2 lakh interest cap" },
      { label: "24(b) let-out", value: "No cap (vs rent; loss cap ₹2L)" },
      { label: "80C principal", value: "Within ₹1.5 lakh basket" },
      { label: "New regime", value: "No 80C / no self-occ 24(b)" },
    ],
    faqs: [
      {
        q: "How much home-loan interest is tax deductible?",
        a: "Up to ₹2 lakh per year for a self-occupied house under 24(b) (old regime); fully against rent for let-out property, with house-property loss set-off capped at ₹2 lakh/year against other income.",
      },
      {
        q: "Can both spouses claim home-loan deductions?",
        a: "Yes, in proportion to actual EMI payments, if both are co-owners and co-borrowers — each claims 24(b) interest up to ₹2 lakh and principal within their own 80C cap.",
      },
      {
        q: "Do I get tax benefits under the new tax regime?",
        a: "Not for self-occupied interest or 80C principal. Let-out property interest still offsets rental income, with the ₹2 lakh annual loss cap on set-off against other income.",
      },
      {
        q: "What is the 80C clawback on home-loan principal?",
        a: "If you sell the property within five years of purchase, principal deductions claimed under 80C are added back to your income in the sale year.",
      },
    ],
    related: ["nri-home-loan-india-rules", "home-loan-prepayment-vs-investing", "nri-rental-income-tax-india"],
  },
];
