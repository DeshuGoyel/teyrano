import type { Metadata } from "next";
import Link from "next/link";
import { guides } from "@/lib/seo/content";

export const metadata: Metadata = {
  title: "Property Buying Guides — India & Dubai, All-In Cost & Title",
  description:
    "Practical guides for NRI and cross-border buyers: all-in costs, stamp duty, hidden charges, title verification, Dubai Golden Visa and payment-plan math.",
  alternates: { canonical: "/guides" },
};

export default function GuidesIndex() {
  return (
    <main className="guide-wrap">
      <h1>Property buying guides for India &amp; Dubai</h1>
      <p className="guides-intro">
        Answer-first guides built for buyers who want the true all-in cost and a
        verified title — not a brochure.
      </p>
      <ul className="guide-list">
        {guides.map((g) => (
          <li key={g.slug}>
            <Link href={`/guides/${g.slug}`}>
              <strong>{g.title}</strong>
              <span>{g.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
