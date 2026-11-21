import Link from "next/link";
import { CITIES } from "@/lib/seo/areas";

const toolLinks = [
  { href: "/compare-cities", label: "Compare Cities" },
  { href: "/calculators/emi", label: "EMI Calculator" },
  { href: "/calculators/stamp-duty", label: "Stamp Duty Calculator" },
  { href: "/shorts", label: "Shorts" },
];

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
            {CITIES.slice(0, 8).map((c) => (
              <li key={c.key}>
                <Link href={`/compare-cities#${c.key}`}>{c.name}</Link>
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
