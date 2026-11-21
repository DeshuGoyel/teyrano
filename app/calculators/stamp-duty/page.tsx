import type { Metadata } from "next";
import StampDutyCalculator from "@/components/StampDutyCalculator";
import WhatsAppShare from "@/components/WhatsAppShare";

const siteUrl = "https://teyrano.com";

export const metadata: Metadata = {
  title: "Stamp Duty & Registration Calculator — India Cities & Dubai (2026)",
  description:
    "Free all-in cost calculator: stamp duty, registration, GST/agency on top of the flat price for Mumbai, Bangalore, Pune, Gurugram, Noida, Hyderabad, Chennai, Kolkata, Navi Mumbai, Thane and Dubai.",
  alternates: { canonical: "/calculators/stamp-duty" },
};

export default function CalculatorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "Teyrano Stamp Duty & All-In Cost Calculator",
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
        publisher: { "@type": "Organization", name: "Teyrano" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "Stamp duty calculator",
            item: `${siteUrl}/calculators/stamp-duty`,
          },
        ],
      },
    ],
  };

  return (
    <main className="guide-wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h1>Stamp duty &amp; all-in cost calculator (2026)</h1>
      <div className="answer-box">
        <strong>Quick answer.</strong> Transfer costs above the flat price run
        from ~5% (Bangalore) to ~8.5% (Mumbai with metro cess, GST and charges)
        across Indian cities, and ~6.25% in Dubai (4% DLD + 2% agency +
        trustee). Enter a price below for the exact stack.
      </div>
      <StampDutyCalculator />
      <section>
        <h2>What the calculator covers</h2>
        <p>
          Stamp duty and metro cess, registration fee (with the ₹30,000 cap
          where it applies), and the &ldquo;other charges&rdquo; layer most
          buyers forget: GST on under-construction units, society and legal
          charges in India; agency fee and trustee office charges in Dubai.
          Every figure is indicative — confirm the slab on the official portal.
        </p>
      </section>
      <section>
        <h2>Why all-in cost beats price</h2>
        <p>
          Two flats listed at the same price can differ by lakhs in true cost
          once duty, GST, agency and charges stack up. That is why Teyrano
          compares projects on all-in cost and cash outflow till possession —
          side by side — instead of asking price alone.
        </p>
      </section>
      <WhatsAppShare title="Stamp duty & all-in cost calculator — Teyrano" />
    </main>
  );
}
