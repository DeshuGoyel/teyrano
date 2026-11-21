import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  allAreaSlugs,
  buildLocalityGuide,
  buildRatesGuide,
  getAreaPage,
  ratesSlug,
} from "@/lib/seo/areas";
import { getGuide } from "@/lib/seo/content";
import GuideCta from "@/components/GuideCta";
import WhatsAppShare from "@/components/WhatsAppShare";

const siteUrl = "https://teyrano.com";

export function generateStaticParams() {
  return allAreaSlugs().map((slug) => ({ slug }));
}

function isRates(slug: string) {
  return slug.startsWith("property-rates-");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getAreaPage(slug);
  if (!page) return {};
  const guide = isRates(slug) ? buildRatesGuide(page) : buildLocalityGuide(page);
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `/locality/${guide.slug}` },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url: `/locality/${guide.slug}`,
    },
  };
}

export default async function LocalityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getAreaPage(slug);
  if (!page) notFound();
  const guide = isRates(slug) ? buildRatesGuide(page) : buildLocalityGuide(page);
  const altSlug = isRates(slug)
    ? page.slug.replace(/^property-rates-/, "property-in-")
    : ratesSlug(page.city, page.locality);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: guide.h1,
        description: guide.description,
        author: { "@type": "Organization", name: "Teyrano" },
        publisher: { "@type": "Organization", name: "Teyrano" },
      },
      {
        "@type": "FAQPage",
        mainEntity: guide.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Areas", item: `${siteUrl}/areas` },
          {
            "@type": "ListItem",
            position: 3,
            name: guide.h1,
            item: `${siteUrl}/locality/${guide.slug}`,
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
        <Link href="/">Home</Link> › <Link href="/areas">Areas</Link> ›{" "}
        <span>{guide.keyword}</span>
      </nav>
      <article>
        <h1>{guide.h1}</h1>
        <div className="answer-box">
          <strong>Quick answer.</strong> {guide.answer}
        </div>
        <div className="stat-grid">
          {guide.stats.map((s) => (
            <div key={s.label} className="stat-cell">
              <span className="stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
            </div>
          ))}
        </div>
        {guide.sections.map((sec) => (
          <section key={sec.heading}>
            <h2>{sec.heading}</h2>
            <p>{sec.body}</p>
          </section>
        ))}
        <section>
          <h2>Frequently asked questions</h2>
          {guide.faqs.map((f) => (
            <div key={f.q} className="faq-item">
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </section>
        <aside className="guide-cta">
          <p>
            Compare real listings on all-in cost, cash outflow till possession
            and the ProofBar 7-point audit.
          </p>
          <GuideCta slug={guide.slug} />
        </aside>
        <nav aria-label="Related pages">
          <h2>Keep reading</h2>
          <ul>
            <li>
              <Link href={`/locality/${altSlug}`}>
                {isRates(slug)
                  ? `Buying property in ${page.locality} — costs & title checks`
                  : `Property rates in ${page.locality} — price per sqft`}
              </Link>
            </li>
            {guide.related
              .map((r) => (r.startsWith("property-") && !r.includes("/") ? null : getGuide(r)))
              .filter(Boolean)
              .map((g) => (
                <li key={g!.slug}>
                  <Link href={`/guides/${g!.slug}`}>{g!.title}</Link>
                </li>
              ))}
          </ul>
        </nav>
        <WhatsAppShare title={guide.title} />
      </article>
    </main>
  );
}
