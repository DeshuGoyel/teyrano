import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  allAreaSlugs,
  allBhkSlugs,
  bhkSlug,
  buildBhkGuide,
  buildLocalityGuide,
  buildRatesGuide,
  getAreaPage,
  getBhkPage,
  ratesSlug,
  type AreaPage,
} from "@/lib/seo/areas";
import {
  allBudgetSlugs,
  buildBudgetGuide,
  getBudgetPage,
} from "@/lib/seo/budget";
import { ogImageUrl } from "@/lib/seo/og";
import {
  allLongtailSlugs,
  buildLongtailGuide,
  getLongtailPage,
} from "@/lib/seo/longtail";
import type { SeoGuide } from "@/lib/seo/types";
import { getGuide } from "@/lib/seo/content";
import GuideCta from "@/components/GuideCta";
import WhatsAppShare from "@/components/WhatsAppShare";
import NewsletterForm from "@/components/NewsletterForm";
import { listingsForCity } from "@/lib/seo/budget";

const siteUrl = "https://teyrano.com";

export function generateStaticParams() {
  return [
    ...allAreaSlugs(),
    ...allBhkSlugs(),
    ...allLongtailSlugs(),
    ...allBudgetSlugs(),
  ].map((slug) => ({ slug }));
}

function isRates(slug: string) {
  return slug.startsWith("property-rates-");
}

function metaFor(guide: SeoGuide): Metadata {
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `/locality/${guide.slug}` },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url: `/locality/${guide.slug}`,
      images: [ogImageUrl(guide.title, "Teyrano · Locality report")],
    },
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const budgetPage = getBudgetPage(slug);
  if (budgetPage) return metaFor(buildBudgetGuide(budgetPage));
  const bhkPage = getBhkPage(slug);
  if (bhkPage) return metaFor(buildBhkGuide(bhkPage));
  const ltPage = getLongtailPage(slug);
  if (ltPage) return metaFor(buildLongtailGuide(ltPage));
  const page = getAreaPage(slug);
  if (!page) return {};
  return metaFor(isRates(slug) ? buildRatesGuide(page) : buildLocalityGuide(page));
}

function localityLinkList(
  city: AreaPage["city"],
  locality: string,
  exclude: string[],
): { href: string; label: string }[] {
  const links = [
    {
      href: `/locality/${localitySlugOf(city, locality)}`,
      label: `Buying property in ${locality} — costs & title checks`,
    },
    {
      href: `/locality/${ratesSlug(city, locality)}`,
      label: `Property rates in ${locality} — price per sqft`,
    },
    ...([1, 2, 3] as const).map((n) => ({
      href: `/locality/${bhkSlug(city, locality, n)}`,
      label: `${n} BHK price in ${locality}`,
    })),
  ];
  return links.filter((l) => !exclude.includes(l.href));
}

function localitySlugOf(city: AreaPage["city"], locality: string) {
  return `property-in-${locality.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${city.key}`;
}

function renderGuide(
  guide: SeoGuide,
  localityLinks: { href: string; label: string }[],
  liveCount = 0,
  guideCityName = "",
) {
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
            {liveCount > 0
              ? `${liveCount} live listing${liveCount > 1 ? "s" : ""} in ${guideCityName} on Teyrano — compare on all-in cost, cash outflow till possession and the ProofBar 7-point audit.`
              : "Compare real listings on all-in cost, cash outflow till possession and the ProofBar 7-point audit."}
          </p>
          <GuideCta slug={guide.slug} />
        </aside>
        <NewsletterForm />
        <nav aria-label="Related pages">
          <h2>Keep reading</h2>
          <ul>
            {localityLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
            {guide.related
              .map((r) => (r.includes("property-in-") || r.includes("property-rates-") ? null : getGuide(r)))
              .filter(Boolean)
              .map((g) => (
                <li key={g!.slug}>
                  <Link href={`/guides/${g!.slug}`}>{g!.title}</Link>
                </li>
              ))}
          </ul>
        </nav>
        <WhatsAppShare title={guide.title} stats={guide.stats} />
      </article>
    </main>
  );
}

export default async function LocalityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const budgetPage = getBudgetPage(slug);
  if (budgetPage) {
    return renderGuide(
      buildBudgetGuide(budgetPage),
      localityLinkList(budgetPage.city, budgetPage.locality, [`/locality/${slug}`]),
      listingsForCity(budgetPage.city.key).length,
      budgetPage.city.name,
    );
  }
  const ltPage = getLongtailPage(slug);
  if (ltPage) {
    return renderGuide(
      buildLongtailGuide(ltPage),
      localityLinkList(ltPage.city, ltPage.locality, [`/locality/${slug}`]),
      listingsForCity(ltPage.city.key).length,
      ltPage.city.name,
    );
  }
  const bhkPage = getBhkPage(slug);
  if (bhkPage) {
    return renderGuide(
      buildBhkGuide(bhkPage),
      localityLinkList(bhkPage.city, bhkPage.locality, [`/locality/${slug}`]),
      listingsForCity(bhkPage.city.key).length,
      bhkPage.city.name,
    );
  }
  const page = getAreaPage(slug);
  if (!page) notFound();
  const guide = isRates(slug) ? buildRatesGuide(page) : buildLocalityGuide(page);
  return renderGuide(
    guide,
    localityLinkList(page.city, page.locality, [`/locality/${slug}`]),
    listingsForCity(page.city.key).length,
    page.city.name,
  );
}
