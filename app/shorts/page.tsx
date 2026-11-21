import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shorts Scripts — 30-Second Property Videos (Creator Pack)",
  description:
    "Ready-to-shoot 30-second scripts for property Shorts/Reels: Dubai hidden costs, Mumbai stamp duty, rent vs buy, Golden Visa — hook, body, CTA, word-for-word.",
};

type Script = {
  title: string;
  hook: string;
  body: string[];
  cta: string;
  guide: string;
};

const SCRIPTS: Script[] = [
  {
    title: "Dubai flat ka 'real' price",
    hook: "Dubai mein flat ₹2 crore ka hai? Galat — ₹2.2 crore ka hai.",
    body: [
      "Price ke upar 8–10% lagta hai: 4% DLD transfer fee, 2% agency, trustee charges.",
      "AED 1M ka flat matlab ~AED 1.09M all-in.",
      "Aur service charge? AED 10–30 per sqft har saal.",
    ],
    cta: "Poora breakdown Teyrano ke hidden costs guide mein — link bio mein.",
    guide: "/guides/hidden-charges-buying-dubai-property",
  },
  {
    title: "Mumbai stamp duty ek line mein",
    hook: "Mumbai mein ₹1 crore ka flat — sarkar ko ₹7.3 lakh jayega.",
    body: [
      "6% stamp duty + 1% metro cess, 1% registration — cap ₹30,000.",
      "Aur GST agar under-construction ho.",
      "Woman owner ho to thodi bachat bhi hai.",
    ],
    cta: "Apne budget ka exact number stamp duty calculator par nikalo — link bio mein.",
    guide: "/calculators/stamp-duty",
  },
  {
    title: "Rent vs buy — 30 second answer",
    hook: "Rent karna bewakoofi hai? Nahi — maths suno.",
    body: [
      "Mumbai yield ~2.8% — matlab rent EMI se sasta.",
      "Dubai yield ~6.5% — cash flow yahan jeethta hai.",
      "Buying win = principal build-up + price growth. Short term mein rent, long term mein buy.",
    ],
    cta: "Apne budget ka rent-vs-buy comparison Teyrano par karo.",
    guide: "/calculators/emi",
  },
  {
    title: "Golden Visa ka rule",
    hook: "Dubai property se 10-saal visa — sirf AED 2 million ka rule.",
    body: [
      "Mortgage par bhi milta hai — AED 1M paid, ya 2M with 50% paid.",
      "Off-plan par bhi — approved projects list mein.",
      "Family sponsor included. Fees sirf AED 4–6k.",
    ],
    cta: "Puri eligibility list Teyrano ke Golden Visa guide mein.",
    guide: "/guides/dubai-golden-visa-property",
  },
  {
    title: "Title check bina lawyer ke",
    hook: "Property dhokha 5 minute mein check ho sakta hai — free mein.",
    body: [
      "Encumbrance certificate — state IGR portal.",
      "RERA number — state RERA site. Nahi hai? Walk away.",
      "OC ready flat par, lien/NOC seller ke bank se.",
    ],
    cta: "5-step checklist Teyrano ke title verification guide mein.",
    guide: "/guides/verify-property-title-online-india",
  },
  {
    title: "NRI seller se kharido? TDS warning",
    hook: "NRI se property kharidi aur TDS nahi kata? Penalty tum par hai.",
    body: [
      "Law buyer ko TDS kaatna bolti hai — LTCG par 12.5%+.",
      "Seller ka 197 certificate ho to kam hota hai.",
      "Ye seller ka tax hai, par katta buyer hai.",
    ],
    cta: "Puri TDS math Teyrano ke NRI tax guide mein.",
    guide: "/guides/tds-buying-property-from-nri",
  },
];

export default function ShortsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Property Shorts scripts",
    itemListElement: SCRIPTS.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: s.title,
    })),
  };

  return (
    <main className="guide-wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h1>Shorts scripts — 30-second property videos</h1>
      <div className="answer-box">
        <strong>How to use.</strong> Har script hook → 3 facts → CTA. 25–35
        seconds, vertical video, bina fluff. Guide link video description mein
        daalo — traffic guide par landega, homepage par nahi.
      </div>
      {SCRIPTS.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          <p>
            <strong>Hook (0–3s):</strong> {s.hook}
          </p>
          {s.body.map((line, i) => (
            <p key={i}>
              <strong>{i + 1}.</strong> {line}
            </p>
          ))}
          <p>
            <strong>CTA:</strong> {s.cta}
          </p>
        </section>
      ))}
    </main>
  );
}
