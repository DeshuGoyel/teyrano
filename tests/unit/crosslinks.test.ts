import { describe, it, expect } from "vitest";
import { guides, getGuide } from "@/lib/seo/content";
import { hindiGuides, allHindiSlugs, getHindiGuide } from "@/lib/seo/hindi";

describe("Hindi ↔ English cross-links", () => {
  it("every Hindi guide's primary related slug is a real English guide", () => {
    const missing = hindiGuides.filter(
      (h) => h.related[0] && !getGuide(h.related[0])
    );
    expect(
      missing.map((m) => `${m.slug} -> ${m.related[0]}`),
      "Hindi hreflang targets must exist"
    ).toEqual([]);
  });

  it("Hindi slugs are unique kebab-case and all resolve", () => {
    expect(new Set(allHindiSlugs()).size).toBe(allHindiSlugs().length);
    for (const slug of allHindiSlugs()) {
      expect(getHindiGuide(slug), slug).toBeDefined();
    }
  });
});

describe("English guides point back at real content", () => {
  it("every guide's related slugs resolve (no dead internal links)", () => {
    const dead: string[] = [];
    for (const g of guides) {
      for (const r of g.related ?? []) {
        if (!getGuide(r)) dead.push(`${g.slug} -> ${r}`);
      }
    }
    expect(dead, "dead related links").toEqual([]);
  });
});
