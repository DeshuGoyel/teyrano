import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allHindiSlugs, getHindiGuide, hindiGuides } from "@/lib/seo/hindi";
import GuideCta from "@/components/GuideCta";
import WhatsAppShare from "@/components/WhatsAppShare";

const siteUrl = "https://teyrano.com";

export function generateStaticParams() {
  return allHindiSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getHindiGuide(slug);
  if (!guide) return {};
  return {
    title: guide.title,
    description: guide.description,
    alternates: {
      canonical: `/hi/${guide.slug}`,
      languages: {
        "en-IN": `/guides/${guide.related[0] ?? guide.slug}`,
        "x-default": `/guides/${guide.related[0] ?? guide.slug}`,
      },
    },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url: `/hi/${guide.slug}`,
    },
  };
}

export default async function HindiGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getHindiGuide(slug);
  if (!guide) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: guide.h1,
        description: guide.description,
        inLanguage: "hi-Latn",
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
    ],
  };

  return (
    <main className="guide-wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link> › <Link href="/hi">Hindi guides</Link> ›{" "}
        <span>{guide.keyword}</span>
      </nav>
      <article lang="hi-Latn">
        <h1>{guide.h1}</h1>
        <div className="answer-box">
          <strong>Seedha jawab.</strong> {guide.answer}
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
          <h2>Aksar pooche jaane wale sawal</h2>
          {guide.faqs.map((f) => (
            <div key={f.q} className="faq-item">
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </section>
        <aside className="guide-cta">
          <p>
            Real listings ko all-in cost par compare karo — ProofBar 7-point
            audit ke saath.
          </p>
          <GuideCta slug={guide.slug} />
        </aside>
        <NewsletterForm />
        <nav aria-label="Related pages">
          <h2>Aage padhein</h2>
          <ul>
            {guide.related
              .map((r) =>
                r.startsWith("hi-") ? getHindiGuide(r) : getGuide(r),
              )
              .filter(Boolean)
              .map((g) => (
                <li key={g!.slug}>
                  <Link
                    href={
                      hindiGuides.some((h) => h.slug === g!.slug)
                        ? `/hi/${g!.slug}`
                        : `/guides/${g!.slug}`
                    }
                  >
                    {g!.title}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
        <WhatsAppShare title={guide.title} />
      </article>
    </main>
  );
}

import { getGuide } from "@/lib/seo/content";
import NewsletterForm from "@/components/NewsletterForm";
