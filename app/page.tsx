import ShortlistClient from "@/components/ShortlistClient";
import Analytics from "@/components/Analytics";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Teyrano Comparison Desk",
      applicationCategory: "RealEstateAgent",
      description:
        "Compare India & Dubai properties on true all-in cost, cash outflow till possession and a 7-point title & RERA audit (ProofBar).",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "Organization",
      name: "Teyrano",
      description:
        "Property comparison and title-verification desk for NRI and cross-border buyers.",
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="topbar">
        <span className="logo">
          Teyrano<em>.</em>
        </span>
        <span className="tag">Comparison Desk · Slice S40</span>
      </header>
      <Analytics />
      <ShortlistClient />
      <footer className="site-footer">
        <a href="/guides">Guides</a>
        <a href="/compare">Compare</a>
      </footer>
    </>
  );
}
