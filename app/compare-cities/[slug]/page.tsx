import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allVsSlugs, buildVsGuide, getVsPair } from "@/lib/seo/areas";
import { ogImageUrl } from "@/lib/seo/og";
import GuideCta from "@/components/GuideCta";
import WhatsAppShare from "@/components/WhatsAppShare";

const siteUrl = "https://teyrano.com";

export function generateStaticParams() {
  return allVsSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pair = getVsPair(slug);
  if (!pair) return {};
  const guide = buildVsGuide(pair[0], pair[1]);
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `/compare-cities/${guide.slug}` },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url: `/compare-cities/${guide.slug}`,
      images: [ogImageUrl(guide.title, "Teyrano · City comparison")],
    },
  };
}

export default async function VsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pair = getVsPair(slug);
  if (!pair) notFound();
  const guide = buildVsGuide(pair[0], pair[1]);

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
          { "@type": "ListItem", position: 2, name: "Guides", item: `${siteUrl}/guides` },
          {
            "@type": "ListItem",
            position: 3,
            name: guide.h1,
            item: `${siteUrl}/compare-cities/${guide.slug}`,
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
        <Link href="/">Home</Link> › <Link href="/guides">Guides</Link> ›{" "}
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
        <WhatsAppShare title={guide.title} stats={guide.stats} />
      </article>
    </main>
  );
}
