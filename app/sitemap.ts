import type { MetadataRoute } from "next";
import { guides } from "@/lib/seo/content";
import { allAreaSlugs, allBhkSlugs, allVsSlugs } from "@/lib/seo/areas";
import { allProjectSlugs } from "@/lib/seo/projects";
import { allBuilderSlugs } from "@/lib/seo/builders";
import { allLongtailSlugs } from "@/lib/seo/longtail";
import { allBudgetSlugs } from "@/lib/seo/budget";
import { allHindiSlugs } from "@/lib/seo/hindi";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://teyrano.com";

// Build-time timestamp: every deploy stamps the sitemap, so Google sees
// fresh lastmod only when a new build actually shipped the pages.
const builtAt = new Date();

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      lastModified: builtAt,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/compare`,
      lastModified: builtAt,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/guides`,
      lastModified: builtAt,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...allAreaSlugs().map((slug) => ({
      url: `${siteUrl}/locality/${slug}`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...allBhkSlugs().map((slug) => ({
      url: `${siteUrl}/locality/${slug}`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...allProjectSlugs().map((slug) => ({
      url: `${siteUrl}/projects/${slug}`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    {
      url: `${siteUrl}/projects`,
      lastModified: builtAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    ...allBuilderSlugs().map((slug) => ({
      url: `${siteUrl}/builders/${slug}`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    {
      url: `${siteUrl}/builders`,
      lastModified: builtAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${siteUrl}/calculators/emi`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    ...allLongtailSlugs().map((slug) => ({
      url: `${siteUrl}/locality/${slug}`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...allBudgetSlugs().map((slug) => ({
      url: `${siteUrl}/locality/${slug}`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...allHindiSlugs().map((slug) => ({
      url: `${siteUrl}/hi/${slug}`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    {
      url: `${siteUrl}/hi`,
      lastModified: builtAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${siteUrl}/shorts`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    ...allVsSlugs().map((slug) => ({
      url: `${siteUrl}/compare-cities/${slug}`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    {
      url: `${siteUrl}/areas`,
      lastModified: builtAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${siteUrl}/calculators/stamp-duty`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    ...guides.map((g) => ({
      url: `${siteUrl}/guides/${g.slug}`,
      lastModified: builtAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
