import type { Metadata } from "next";
import Link from "next/link";
import { PROJECTS, PROJECT_CITIES } from "@/lib/seo/projects";
import { projectSlug } from "@/lib/seo/projects";

export const metadata: Metadata = {
  title: "Project Guides — Price, All-In Cost & Checks for 35+ Projects (2026)",
  description:
    "Well-known residential projects across Mumbai, Thane, Bangalore, Pune, Gurugram, Noida, Hyderabad, Chennai and Dubai: indicative price bands, transfer charges, payment-plan notes and title/RERA checks.",
  alternates: { canonical: "/projects" },
};

export default function ProjectsPage() {
  return (
    <main className="guide-wrap">
      <h1>Project guides — price, all-in cost &amp; checks</h1>
      <div className="answer-box">
        <strong>Quick answer.</strong> Each project page shows an indicative
        price band (derived from the locality&apos;s ₹/sqft band), the
        transfer-cost stack above the ticket, payment-plan notes by status and
        the title/RERA checks to run before booking.
      </div>
      {PROJECT_CITIES.map((city) => (
        <section key={city.key}>
          <h2>{city.name}</h2>
          <ul className="guide-list">
            {PROJECTS.filter((p) => p.cityKey === city.key).map((p) => (
              <li key={`${p.builder}-${p.name}`}>
                <Link href={`/projects/${projectSlug(p)}`}>
                  {p.builder} {p.name}
                </Link>
                <span>
                  {" "}
                  — {p.locality} · {p.status.toLowerCase()} · {p.configs}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
