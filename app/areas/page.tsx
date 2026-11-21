import type { Metadata } from "next";
import Link from "next/link";
import { CITIES, localitySlug, ratesSlug } from "@/lib/seo/areas";

export const metadata: Metadata = {
  title: "Property Rates & Buying Guides by Locality — 12 Cities (2026)",
  description:
    "Locality-level price bands, all-in cost stacks and title checks for Mumbai, Navi Mumbai, Thane, Bangalore, Pune, Gurugram, Noida, Hyderabad, Chennai, Kolkata and Dubai.",
  alternates: { canonical: "/areas" },
};

export default function AreasPage() {
  return (
    <main className="guide-wrap">
      <h1>Property buying guides by locality &amp; city</h1>
      <div className="answer-box">
        <strong>Quick answer.</strong> Every locality below has two pages: a
        buying guide (cost stack, title checks, yield) and a rates page
        (indicative ₹/sqft band with worked examples). Pick a city:
      </div>
      {CITIES.map((city) => (
        <section key={city.key}>
          <h2>
            {city.name}{" "}
            <span className="muted-inline">
              (~{city.stampPct + city.regPct}% transfer, {city.yieldPct}% yield)
            </span>
          </h2>
          <ul className="guide-list">
            {city.localities.map(([name]) => (
              <li key={name}>
                <Link href={`/locality/${localitySlug(city, name)}`}>
                  Property in {name}
                </Link>
                {" · "}
                <Link href={`/locality/${ratesSlug(city, name)}`}>
                  {name} rates
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section>
        <h2>City vs city</h2>
        <ul className="guide-list">
          <li>
            <Link href="/calculators/stamp-duty">
              Stamp duty &amp; all-in cost calculator
            </Link>
          </li>
          <li>
            <Link href="/compare-cities/mumbai-vs-bangalore">
              Mumbai vs Bangalore
            </Link>
          </li>
          <li>
            <Link href="/compare-cities/mumbai-vs-dubai">Mumbai vs Dubai</Link>
          </li>
          <li>
            <Link href="/compare-cities/bangalore-vs-dubai">
              Bangalore vs Dubai
            </Link>
          </li>
        </ul>
      </section>
    </main>
  );
}
