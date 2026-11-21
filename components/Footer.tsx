import Link from "next/link";
import { CITIES, allAreaSlugs, vsSlug, getCity, VS_PAIRS } from "@/lib/seo/areas";

const toolLinks = [
  { href: "/calculators/emi", label: "EMI Calculator" },
  { href: "/calculators/stamp-duty", label: "Stamp Duty Calculator" },
  {
    href: `/compare-cities/${vsSlug(getCity(VS_PAIRS[0].a)!, getCity(VS_PAIRS[0].b)!)}`,
    label: "Mumbai vs Bangalore",
  },
  { href: "/shorts", label: "Shorts" },
];

// one real, existing locality page per city
const cityLinks = CITIES.slice(0, 8).map((c) => {
  const slug = allAreaSlugs().find((s) => s.endsWith(`-${c.key}`)) ?? `/guides`;
  return { key: c.key, name: c.name, href: `/locality/${slug}` };
});

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-cols">
        <nav aria-label="Tools">
          <h2>Tools</h2>
          <ul>
            {toolLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="City guides">
          <h2>Cities</h2>
          <ul>
            {cityLinks.map((c) => (
              <li key={c.key}>
                <Link href={c.href}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Guides">
          <h2>Popular</h2>
          <ul>
            <li><Link href="/guides">All Guides</Link></li>
            <li><Link href="/hi">हिंदी Guides (NRI)</Link></li>
            <li><Link href="/builders">Builders</Link></li>
            <li><Link href="/llms.txt">llms.txt</Link></li>
          </ul>
        </nav>
      </div>
      <p className="footer-note">
        © {new Date().getFullYear()} Teyrano — 7-point title audit + true all-in cost,
        side by side. Indicative figures only; verify with RERA and your lawyer.
      </p>
    </footer>
  );
}
