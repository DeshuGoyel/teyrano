import { chromium } from '@playwright/test';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  console.log('1. Capturing public property modal fix (Screenshot 1 fix)...');
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Click the first card
  const card = page.locator('article.card').first();
  await card.click();
  await page.waitForTimeout(1000);

  await page.screenshot({
    path: 'C:/Users/singh/.gemini/antigravity/brain/85b60896-90b2-4292-ab78-1b12509eec47/fix_screenshot1_property_modal.png',
    fullPage: false,
  });
  console.log('Saved fix_screenshot1_property_modal.png');

  console.log('2. Capturing Fast Property Intake modal (Screenshot 2 fix)...');
  const page2 = await context.newPage();
  await page2.goto('http://127.0.0.1:3000/app.html', { waitUntil: 'networkidle' });
  await page2.waitForTimeout(600);

  // Click Broker CRM
  const brokerBtn = page2.locator('button:has-text("Broker CRM")').first();
  await brokerBtn.click();
  await page2.waitForTimeout(1500);

  // Click Fast Intake button
  const intakeBtn = page2.locator('button:has-text("Fast Intake")').first();
  await intakeBtn.click();
  await page2.waitForTimeout(800);
  await page2.screenshot({
    path: 'C:/Users/singh/.gemini/antigravity/brain/85b60896-90b2-4292-ab78-1b12509eec47/fix_screenshot2_fast_intake.png',
    fullPage: false,
  });
  console.log('Saved fix_screenshot2_fast_intake.png');

  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
