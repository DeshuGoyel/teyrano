import { guides } from "@/lib/seo/content";

const siteUrl = "https://teyrano.com";

function esc(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function GET() {
  const items = guides
    .map(
      (g) => `    <item>
      <title>${esc(g.title)}</title>
      <link>${siteUrl}/guides/${g.slug}</link>
      <guid isPermaLink="true">${siteUrl}/guides/${g.slug}</guid>
      <description>${esc(g.description)}</description>
    </item>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Teyrano — property buying guides</title>
    <link>${siteUrl}</link>
    <description>7-point title &amp; RERA audit next to the true all-in cost of every property — for NRI and cross-border buyers.</description>
    <language>en-in</language>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
