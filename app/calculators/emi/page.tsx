import type { Metadata } from "next";
import EmiCalculator from "@/components/EmiCalculator";
import WhatsAppShare from "@/components/WhatsAppShare";

const siteUrl = "https://teyrano.com";

export const metadata: Metadata = {
  title: "Home Loan EMI Calculator — India & Dubai (2026)",
  description:
    "Free EMI calculator: monthly payment, total interest and total payable for any home loan in INR or AED — with the rent-vs-buy context most calculators skip.",
  alternates: { canonical: "/calculators/emi" },
};

export default function EmiPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "Teyrano Home Loan EMI Calculator",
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
            name: "EMI calculator",
            item: `${siteUrl}/calculators/emi`,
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
      <h1>Home loan EMI calculator (2026)</h1>
      <div className="answer-box">
        <strong>Quick answer.</strong> At 8.5% for 20 years, a ₹80 lakh loan costs
        about ₹69,623 a month — and ₹87 lakh in total interest, more than the
        principal. Tenure is the biggest lever: 15 years instead of 20 cuts
        total interest by roughly a third. Run your own numbers below.
      </div>
      <EmiCalculator />
      <section>
        <h2>The number most buyers skip: rent vs EMI</h2>
        <p>
          An EMI is not the cost of buying — it is principal build-up plus
          interest. Compare the interest portion with the rent the same home
          would earn (or you would pay), and add maintenance and society
          charges. On typical Indian yields (2.8–3.6%) renting starts cheaper;
          buying wins on principal build-up, price growth and security. Run both
          with real numbers before deciding.
        </p>
      </section>
      <section>
        <h2>EMI is only part of the cost</h2>
        <p>
          Above the flat price sits the transfer stack — stamp duty,
          registration, GST/agency — and on a financed purchase, mortgage
          registration and processing fees. That is why Teyrano compares projects
          on all-in cost and cash outflow till possession, not on ticket price or
          EMI alone. Use the stamp duty calculator for the stack above the price.
        </p>
      </section>
      <WhatsAppShare title="Home loan EMI calculator — Teyrano" />
    </main>
  );
}
