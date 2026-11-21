import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  allProjectSlugs,
  buildProjectGuide,
  getProjectPage,
} from "@/lib/seo/projects";
import { localitySlug, ratesSlug } from "@/lib/seo/areas";
import GuideCta from "@/components/GuideCta";
import WhatsAppShare from "@/components/WhatsAppShare";

const siteUrl = "https://teyrano.com";

export function generateStaticParams() {
  return allProjectSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getProjectPage(slug);
  if (!page) return {};
  const guide = buildProjectGuide(page);
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `/projects/${guide.slug}` },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url: `/projects/${guide.slug}`,
    },
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getProjectPage(slug);
  if (!page) notFound();
  const guide = buildProjectGuide(page);
  const { project, city } = page;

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
          { "@type": "ListItem", position: 2, name: "Projects", item: `${siteUrl}/projects` },
          {
            "@type": "ListItem",
            position: 3,
            name: guide.h1,
            item: `${siteUrl}/projects/${guide.slug}`,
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
        <Link href="/">Home</Link> › <Link href="/projects">Projects</Link> ›{" "}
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
            Compare {project.name} against other projects on all-in cost, cash
            outflow till possession and the ProofBar 7-point audit.
          </p>
          <GuideCta slug={guide.slug} />
        </aside>
        <nav aria-label="Related pages">
          <h2>Keep reading</h2>
          <ul>
            <li>
              <Link href={`/locality/${localitySlug(city, project.locality)}`}>
                Buying property in {project.locality} — costs &amp; title checks
              </Link>
            </li>
            <li>
              <Link href={`/locality/${ratesSlug(city, project.locality)}`}>
                Property rates in {project.locality} — price per sqft
              </Link>
            </li>
          </ul>
        </nav>
        <WhatsAppShare title={guide.title} stats={guide.stats} />
      </article>
    </main>
  );
}
