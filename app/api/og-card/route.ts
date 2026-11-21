import { getCity } from "@/lib/seo/areas";

export const dynamic = "force-static";

const siteUrl = "https://teyrano.com";

// Runtime-generated OG cards for share messages. Rendered as inline SVG at
// /api/og-card?title=...&l1=...&v1=...&l2=...&v2=...&l3=...&v3=...&city=...
// WhatsApp and other messengers unfurl OG images, so shares carry a branded
// data card instead of a bare link.

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const title = (url.searchParams.get("title") ?? "Teyrano — All-In Cost Desk").slice(0, 80);
  const rows: [string, string][] = [];
  for (let i = 1; i <= 3; i++) {
    const l = url.searchParams.get(`l${i}`);
    const v = url.searchParams.get(`v${i}`);
    if (l && v) rows.push([l.slice(0, 32), v.slice(0, 40)]);
  }

  const rowSvg = rows
    .map(
      ([l, v], i) => `
    <rect x="60" y="${210 + i * 110}" width="1080" height="90" rx="12" fill="#101a30" stroke="#1f3050"/>
    <text x="90" y="${265 + i * 110}" font-family="system-ui, sans-serif" font-size="30" fill="#8fa3c4">${esc(l)}</text>
    <text x="1110" y="${265 + i * 110}" text-anchor="end" font-family="system-ui, sans-serif" font-size="34" font-weight="700" fill="#34d399">${esc(v)}</text>`,
    )
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0a1122"/>
  <rect x="40" y="40" width="1120" height="550" rx="20" fill="#0d1526" stroke="#1f3050"/>
  <text x="80" y="120" font-family="system-ui, sans-serif" font-size="26" fill="#8fa3c4" letter-spacing="2">TEYRANO · ALL-IN COST DESK</text>
  <text x="80" y="180" font-family="system-ui, sans-serif" font-size="40" font-weight="700" fill="#e8eefb">${esc(title)}</text>
  ${rowSvg}
  <text x="80" y="570" font-family="system-ui, sans-serif" font-size="24" fill="#8fa3c4">teyrano.com — compare on all-in cost, not asking price</text>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
    },
  });
}

export function generateStaticParams() {
  return [];
}
