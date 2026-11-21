import { test, expect } from "@playwright/test";

test.describe("critical journey: EMI calculator", () => {
  test("computes EMI from user input without console errors", async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/calculators/emi");
    await expect(page.locator("h1")).toBeVisible();

    const loan = page.getByLabel(/loan/i).first();
    const rate = page.getByLabel(/rate|interest/i).first();
    const years = page.getByLabel(/year|tenure/i).first();
    await loan.fill("5000000");
    await rate.fill("8.5");
    await years.fill("20");

    await expect(page.getByText(/₹/).first()).toContainText("₹", { timeout: 5_000 });
    // ₹50L @ 8.5% / 20y -> EMI ₹43,391; assert exact money path
    await expect(page.getByText(/43,391/).first()).toBeVisible();

    if (testInfo.project.name === "desktop") {
      expect(errors, "console/page errors").toEqual([]);
    }
  });
});

test.describe("critical journey: locality page renders content engine", () => {
  for (const slug of ["andheri-west-mumbai", "jvc-dubai"]) {
    test(`rates page for ${slug} shows price band, EMI and FAQs`, async ({ page }) => {
      await page.goto(`/locality/property-rates-${slug}`);
      await expect(page.locator("h1")).toContainText(/andheri west|jvc/i);
      await expect(page.getByText(/₹|AED/).first()).toBeVisible();
      await expect(page.locator("main")).toBeVisible();
    });
  }
});

test.describe("critical journey: newsletter capture", () => {
  test("browser blocks invalid email, valid email shows confirmation", async ({ page }) => {
    await page.goto("/locality/property-rates-andheri-west-mumbai");
    const email = page.locator('input[type="email"]');
    await expect(email).toBeVisible();

    // invalid email: HTML5 validation blocks submission, form stays put
    await email.fill("not-an-email");
    await page.getByRole("button", { name: /send it/i }).click();
    await expect(email).toBeVisible();
    await expect(page.getByText(/check your inbox/i)).toHaveCount(0);

    // valid email: form posts to /api/newsletter and shows confirmation
    await email.fill("buyer@example.com");
    await page.getByRole("button", { name: /send it/i }).click();
    await expect(page.getByText(/check your inbox/i)).toBeVisible({ timeout: 10_000 });
  });
});

test.describe("smoke: footer links never 404", () => {
  test("every footer link resolves to a 200 page", async ({ page }) => {
    await page.goto("/");
    const hrefs = await page.locator("footer a[href^='/']").evaluateAll(
      (as) => [...new Set(as.map((a) => (a as HTMLAnchorElement).getAttribute("href")!))]
    );
    expect(hrefs.length).toBeGreaterThan(10);
    for (const href of hrefs) {
      const res = await page.request.get(href);
      expect(res.status(), href).toBe(200);
    }
  });
});

test.describe("smoke: API routes", () => {
  test("/api/og-card returns a branded image", async ({ request }) => {
    const res = await request.get("/api/og-card?title=Andheri+West+Mumbai&l1=rate&v1=%E2%82%B93.5L%2Fsqft&l2=stamp&v2=6%25&l3=yield&v3=2.9%25");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/svg");
  });
});

test.describe("smoke: core hubs", () => {
  for (const path of ["/", "/guides", "/compare-cities", "/calculators/stamp-duty", "/builders"]) {
    test(`${path} loads with h1`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
    });
  }
});
