import { describe, it, expect } from "vitest";
import { allAreaSlugs, allBhkSlugs, allVsSlugs, CITIES } from "@/lib/seo/areas";
import { allProjectSlugs } from "@/lib/seo/projects";
import { allBuilderSlugs } from "@/lib/seo/builders";
import { guides } from "@/lib/seo/content";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function checkSet(name: string, slugs: string[]) {
  describe(`${name} (${slugs.length} slugs)`, () => {
    it("has no duplicates (sitemap poison risk)", () => {
      expect(new Set(slugs).size).toBe(slugs.length);
    });

    it("matches kebab-case and has no undefined/empty slugs", () => {
      for (const s of slugs) {
        expect(s, `${name} slug`).toMatch(SLUG_RE);
      }
    });
  });
}

checkSet("locality/rates pages", allAreaSlugs());
checkSet("BHK pages", allBhkSlugs());
checkSet("vs pages", allVsSlugs());
checkSet("project pages", allProjectSlugs());
checkSet("builder pages", allBuilderSlugs());

describe("guide data", () => {
  it("has unique slugs", () => {
    const slugs = guides.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("every guide has non-empty title, h1, answer and description", () => {
    for (const g of guides) {
      expect(g.title.length, g.slug).toBeGreaterThan(0);
      expect(g.h1.length, g.slug).toBeGreaterThan(0);
      expect(g.answer.length, g.slug).toBeGreaterThan(20);
      expect(g.description.length, g.slug).toBeGreaterThan(0);
    }
  });
});

describe("city data integrity", () => {
  it("city keys are unique kebab-case", () => {
    const keys = CITIES.map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(k).toMatch(SLUG_RE);
  });

  it("every locality tuple has a name and positive psf range in sane order", () => {
    for (const c of CITIES) {
      expect(c.localities.length, c.key).toBeGreaterThan(0);
      for (const [name, low, high] of c.localities) {
        expect(name.length, c.key).toBeGreaterThan(0);
        expect(low, `${c.key}/${name}`).toBeGreaterThan(0);
        expect(high, `${c.key}/${name}`).toBeGreaterThanOrEqual(low);
      }
    }
  });

  it("stamp/reg/other percentages are sane (0-15%)", () => {
    for (const c of CITIES) {
      expect(c.stampPct, c.key).toBeGreaterThan(0);
      expect(c.stampPct, c.key).toBeLessThan(15);
      expect(c.regPct, c.key).toBeGreaterThanOrEqual(0);
      expect(c.otherPct, c.key).toBeGreaterThanOrEqual(0);
      expect(c.yieldPct, c.key).toBeGreaterThan(0);
    }
  });

  it("registration cap applies where defined (Mumbai ₹30k)", () => {
    const mumbai = CITIES.find((c) => c.key === "mumbai")!;
    expect(mumbai.regCap).toBe(30000);
  });
});
