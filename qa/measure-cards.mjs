// Prints the rendered size of the first report card photo frame at a few widths.
import { chromium } from 'playwright';
const base = process.env.QA_BASE_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
for (const width of [390, 1440]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(base + '/reports');
  const frame = page.locator('article a').first();
  await frame.locator('img').evaluate((img) => img.decode());
  const box = await frame.boundingBox();
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  console.log(`${width}px: photo frame ${Math.round(box.width)}x${Math.round(box.height)} (ratio ${(box.width / box.height).toFixed(2)}), page height ${pageHeight}px`);
  await page.close();
}
await browser.close();
