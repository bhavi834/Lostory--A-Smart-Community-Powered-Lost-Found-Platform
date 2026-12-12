// Automated WCAG 2.2 A/AA audit (axe-core) of every main screen. Usage: node a11y.mjs
// axe finds roughly a third of accessibility problems; keyboard and screen-reader checks stay manual.
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';

const base = process.env.QA_BASE_URL ?? 'http://127.0.0.1:5173';
const password = process.env.DEMO_PASSWORD ?? 'LostoryDemoOnly2026!';
const widths = (process.env.QA_WIDTHS ?? '390,1440').split(',').map(Number);

const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const findings = new Map();

async function audit(page, name, width) {
  await page.waitForLoadState('networkidle');
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  for (const v of violations) {
    const key = `${v.id} (${v.impact})`;
    const entry = findings.get(key) ?? { help: v.help, where: new Set(), targets: new Set() };
    entry.where.add(`${name}@${width}`);
    v.nodes.slice(0, 3).forEach((node) => entry.targets.add(node.target.join(' ')));
    findings.set(key, entry);
  }
}

for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  for (const [name, route] of [['landing', '/'], ['reports', '/reports'], ['login', '/login'], ['register', '/register']]) {
    await page.goto(base + route);
    await audit(page, name, width);
  }
  const reportId = (await (await context.request.get(`${base}/api/reports?type=found&limit=1`)).json()).data[0].id;
  await page.goto(`${base}/reports/${reportId}`);
  await audit(page, 'report-anon', width);

  await page.goto(base + '/login');
  await page.locator('input[name=email]').fill('demo-owner@example.com');
  await page.locator('input[name=password]').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  const me = (await (await context.request.get(`${base}/api/auth/me`)).json()).data.user;
  for (const [name, route] of [
    ['dashboard', '/dashboard'], ['feed', '/feed'], ['my-reports', '/my-reports'],
    ['notifications', '/notifications'], ['claims', '/claims'], ['new-report', '/reports/new'],
    ['report-auth', `/reports/${reportId}`], ['profile', `/users/${me.id}`],
  ]) {
    await page.goto(base + route);
    await audit(page, name, width);
  }
  await context.close();
}
await browser.close();

if (!findings.size) console.log('axe: no WCAG 2.2 A/AA violations found.');
for (const [key, { help, where, targets }] of findings) {
  console.log(`${key}: ${help}\n  on: ${[...where].join(', ')}\n  e.g. ${[...targets].slice(0, 4).join(' | ')}`);
}
process.exitCode = findings.size ? 1 : 0;
