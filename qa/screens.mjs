// Screenshot + overflow audit of every main screen. Usage: node screens.mjs <outDir> [label]
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const base = process.env.QA_BASE_URL ?? 'http://127.0.0.1:5173';
const outDir = process.argv[2] ?? 'screens';
const label = process.argv[3] ?? 'shot';
const password = process.env.DEMO_PASSWORD ?? 'LostoryDemoOnly2026!';
const widths = (process.env.QA_WIDTHS ?? '1440,390').split(',').map(Number);

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const problems = [];

async function capture(page, name, width) {
  await page.waitForLoadState('networkidle');
  // Photos use loading="lazy"; scroll through the page so full-page shots show them.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(100);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForLoadState('networkidle');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 0) problems.push(`${name}@${width}: horizontal overflow ${overflow}px`);
  await page.screenshot({ path: path.join(outDir, `${label}-${name}-${width}.png`), fullPage: true });
}

for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  page.on('pageerror', (error) => problems.push(`pageerror@${width}: ${error.message}`));
  page.on('console', (msg) => msg.type() === 'error' && problems.push(`console@${width}: ${msg.text()}`));
  // The console line for a failed load does not name the URL; this does.
  page.on('requestfailed', (request) => problems.push(`requestfailed@${width}: ${request.url()} ${request.failure()?.errorText}`));

  for (const [name, route] of [['landing', '/'], ['reports', '/reports'], ['login', '/login']]) {
    await page.goto(base + route);
    await capture(page, name, width);
  }
  const reportsRes = await context.request.get(`${base}/api/reports?type=found&limit=1`);
  const reportId = (await reportsRes.json()).data[0]?.id;
  await page.goto(`${base}/reports/${reportId}`);
  await capture(page, 'report-anon', width);

  await page.goto(base + '/login');
  await page.locator('input[name=email]').fill('demo-owner@example.com');
  await page.locator('input[name=password]').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));

  const me = await (await context.request.get(`${base}/api/auth/me`)).json();
  for (const [name, route] of [
    ['dashboard', '/dashboard'], ['feed', '/feed'], ['my-reports', '/my-reports'],
    ['notifications', '/notifications'], ['claims', '/claims'], ['new-report', '/reports/new'],
    ['report-auth', `/reports/${reportId}`], ['profile', `/users/${me.data.user.id}`],
  ]) {
    await page.goto(base + route);
    await capture(page, name, width);
  }
  await context.close();
}
await browser.close();
console.log(problems.length ? problems.join('\n') : 'No overflow or page errors.');
