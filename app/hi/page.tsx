import type { Metadata } from "next";
import Link from "next/link";
import { hindiGuides } from "@/lib/seo/hindi";

export const metadata: Metadata = {
  title: "Property Guides Hindi Mein — Dubai, NRI Tax, Process (2026)",
  description:
    "Hinglish mein property guides: Dubai mein property kaise kharide, Golden Visa, NRI tax, hidden charges, verification checklist — NRI buyers ke liye.",
  alternates: { canonical: "/hi" },
};

export default function HindiHubPage() {
  return (
    <main className="guide-wrap" lang="hi-Latn">
      <h1>Property guides — Hinglish mein</h1>
      <div className="answer-box">
        <strong>Seedha jawab.</strong> NRI buyers ke sabse common sawal — Dubai
        process, Golden Visa, tax, hidden charges, verification — Hinglish
        mein, har number ke saath.
      </div>
      <ul className="guide-list">
        {hindiGuides.map((g) => (
          <li key={g.slug}>
            <Link href={`/hi/${g.slug}`}>{g.h1}</Link>
            <span> — {g.description}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
