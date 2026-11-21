import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allBuilderSlugs, getBuilder, projectSlugOf, type Builder } from "@/lib/seo/builders";
import { getCity } from "@/lib/seo/areas";
import WhatsAppShare from "@/components/WhatsAppShare";

const siteUrl = "https://teyrano.com";

export function generateStaticParams() {
  return allBuilderSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const builder = getBuilder(slug);
  if (!builder) return {};
  const cityList = [...new Set(builder.cities.map((c) => c.name))].join(", ");
  const title = `${builder.name} Projects (2026) — Prices, All-In Cost & Due-Diligence Checks`;
  return {
    title,
    description: `${builder.name}'s projects across ${cityList}: indicative price bands, transfer costs, payment-plan notes and the 5-point builder due-diligence checklist.`,
    alternates: { canonical: `/builders/${builder.slug}` },
  };
}

export default async function BuilderPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const builder = getBuilder(slug);
  if (!builder) notFound();
  const cityList = [...new Set(builder.cities.map((c) => c.name))].join(", ");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: builder.name,
        description: `Residential developer with projects in ${cityList}`,
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs(builder).map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Builders", item: `${siteUrl}/builders` },
          {
            "@type": "ListItem",
            position: 3,
            name: builder.name,
            item: `${siteUrl}/builders/${builder.slug}`,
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
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link> › <Link href="/builders">Builders</Link> ›{" "}
        <span>{builder.name}</span>
      </nav>
      <article>
        <h1>{builder.name} projects — prices, all-in cost &amp; what to verify (2026)</h1>
        <div className="answer-box">
          <strong>Quick answer.</strong> {builder.name} has {builder.projects.length}{" "}
          Teyrano-covered project{builder.projects.length > 1 ? "s" : ""} across {cityList}.
          Price honestly (locality ₹/sqft × size + transfer stack) and run the 5-point
          due-diligence below before any booking amount.
        </div>
        <section>
          <h2>{builder.name} projects we cover</h2>
          <ul className="guide-list">
            {builder.projects.map((p) => {
              const city = getCity(p.cityKey)!;
              return (
                <li key={`${p.builder}-${p.name}`}>
                  <Link href={`/projects/${projectSlugOf(p)}`}>
                    {p.name} — {p.locality}, {city.name}
                  </Link>
                  <span> · {p.status.toLowerCase()} · {p.configs}</span>
                </li>
              );
            })}
          </ul>
        </section>
        <section>
          <h2>How to price any project honestly</h2>
          <p>
            Never price a {builder.name} home from the brochure. Take the
            locality&apos;s indicative per-sqft band on Teyrano (every project page
            shows it), multiply by the actual unit size, then add the transfer
            stack — stamp duty, registration, and GST/agency by country. Two
            similar flats from different builders can differ by lakhs in all-in
            cost even at the same ticket price.
          </p>
        </section>
        <section>
          <h2>Builder due-diligence checklist</h2>
          <p>
            Before booking any {builder.name} project: (1) RERA registration live
            on the state RERA portal or Dubai REST — the number must appear in
            the booking form; (2) escrow account confirmed for under-construction
            work; (3) delivery track record — actual possession dates vs promised
            on completed projects; (4) encumbrance on the land parcel; (5)
            occupancy certificate on ready projects. This takes an afternoon and
            catches most of what goes wrong.
          </p>
        </section>
        <section>
          <h2>Frequently asked questions</h2>
          {faqs(builder).map((f) => (
            <div key={f.q} className="faq-item">
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </section>
        <WhatsAppShare title={`${builder.name} projects — prices & checks | Teyrano`} />
      </article>
    </main>
  );
}

function faqs(builder: Builder) {
  const india = builder.cities.some((c) => c.key !== "dubai");
  const dubai = builder.cities.some((c) => c.key === "dubai");
  return [
    {
      q: `Is ${builder.name} a good builder?`,
      a: `"Good" is checkable, not an opinion: verify each project's RERA registration, confirm the escrow account, compare promised vs actual possession dates on completed projects, and check for litigation or land encumbrance. Do that before the booking amount — it takes one afternoon.`,
    },
    {
      q: `What is the price range of ${builder.name} projects?`,
      a: `It varies by city and locality — see each project's page for an indicative band derived from that locality's per-sqft rate. Never compare builders on ticket price alone; compare all-in cost.`,
    },
    {
      q: `${builder.name} vs other builders — how to decide?`,
      a: `Shortlist by locality first (it drives yield and resale), then compare 2–3 projects in that locality on all-in cost, carpet efficiency, maintenance history and delivery record. Teyrano's Comparison Desk does this side by side.`,
    },
    {
      q: `What charges apply above a ${builder.name} flat's price?`,
      a: `${india ? "Stamp duty + registration (~5–8% by state), GST on under-construction units, society and legal charges. " : ""}${dubai ? "4% DLD transfer fee, 2% agency fee, trustee office charges and 0.25% mortgage registration if financed." : ""} Each project page shows the exact stack on a worked example.`,
    },
  ];
}
