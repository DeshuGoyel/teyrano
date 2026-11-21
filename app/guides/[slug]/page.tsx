import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { guides, getGuide } from "@/lib/seo/content";
import { ogImageUrl } from "@/lib/seo/og";
import GuideCta from "@/components/GuideCta";

const siteUrl = "https://teyrano.com";

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return {};
  return {
    title: guide.title,
    description: guide.description,
    alternates: {
      canonical: `/guides/${guide.slug}`,
      languages: { "hi-Latn": "/hi", "x-default": `/guides/${guide.slug}` },
    },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url: `/guides/${guide.slug}`,
      images: [ogImageUrl(guide.title, "Teyrano · Buyer's guide")],
    },
  };
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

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
          { "@type": "ListItem", position: 3, name: guide.h1, item: `${siteUrl}/guides/${guide.slug}` },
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
        <nav aria-label="Related guides">
          <h2>Keep reading</h2>
          <ul>
            {guide.related
              .map((r) => getGuide(r))
              .filter((g): g is NonNullable<typeof g> => Boolean(g))
              .map((g) => (
                <li key={g.slug}>
                  <Link href={`/guides/${g.slug}`}>{g.title}</Link>
                </li>
              ))}
          </ul>
        </nav>
      </article>
    </main>
  );
}
