// Browser acceptance for saved reports and saved searches, against the demo API.
// Usage: QA_BASE_URL=http://127.0.0.1:5173 node saved-workflow.mjs [screenshotDir]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';

const base = process.env.QA_BASE_URL ?? 'http://127.0.0.1:5173';
const pass = process.env.DEMO_PASSWORD ?? 'LostoryDemoOnly2026!';
const shots = process.argv[2];
const widths = [320, 360, 390, 768, 1440];
if (shots) await mkdir(shots, { recursive: true });

const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const consoleErrors = [];

async function newSession(email, width = 1440) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && consoleErrors.push(`console: ${m.text()}`));
  if (email) await login(page, email);
  return { context, page };
}

async function login(page, email) {
  await page.goto(`${base}/login`);
  await page.locator('input[name=email]').fill(email);
  await page.locator('input[name=password]').fill(pass);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('link', { name: 'Dashboard' }).first().waitFor();
}

const log = (label) => console.log('PASS', label);
const savedIds = async (page) => (await (await page.request.get(`${base}/api/saved/reports/ids`)).json()).data;

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function axe(page, name) {
  await page.waitForLoadState('networkidle');
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  assert.deepEqual(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`),
    [],
    `axe violations on ${name}`,
  );
  log(`axe clean: ${name}`);
}

try {
  // Reports owned by the demo owner; the neighbour (not the owner) bookmarks them.
  const owner = await newSession('demo-owner@example.com');
  const neighbour = await newSession('demo-neighbor@example.com');
  const finder = await newSession('demo-finder@example.com');
  const { page } = neighbour;

  // Start from a clean slate so the script can be re-run against the same demo database.
  for (const id of await savedIds(page)) await page.request.delete(`${base}/api/saved/reports/${id}`);
  const leftover = (await (await page.request.get(`${base}/api/saved/searches`)).json()).data;
  for (const s of leftover) await page.request.delete(`${base}/api/saved/searches/${s.id}`);

  const open = (await (await page.request.get(`${base}/api/reports?limit=50`)).json()).data;
  const notMine = open.filter((r) => r.owner.name !== 'Demo Neighbor');
  assert.ok(notMine.length >= 3, 'demo data should hold at least three reports from other people');
  const [a, b, c] = notMine;

  // 1. Bookmark from a card, survive a refresh, then unsave.
  await page.goto(`${base}/reports`);
  const cardSave = page.getByRole('button', { name: `Save report: ${a.title}` });
  await cardSave.waitFor();
  await page.waitForFunction((t) => !document.querySelector(`button[aria-label="Save report: ${t}"]`)?.disabled, a.title);
  await cardSave.click();
  const pressed = page.getByRole('button', { name: `Remove from saved reports: ${a.title}` });
  await pressed.waitFor();
  assert.equal(await pressed.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await savedIds(page), [a.id]);
  await page.reload();
  await page.getByRole('button', { name: `Remove from saved reports: ${a.title}` }).waitFor();
  log('bookmark from card survives refresh');

  // 2. Duplicate clicks end in one consistent state.
  const toggle = page.getByRole('button', { name: new RegExp(`(Save|Remove from saved) reports?: ${b.title}`) });
  await page.waitForFunction((t) => document.querySelector(`button[aria-label$="${t}"]`)?.disabled === false, b.title);
  await toggle.click({ clickCount: 3, delay: 20 }).catch(() => {});
  await page.waitForTimeout(600);
  const idsAfter = await savedIds(page);
  const uiPressed = (await page.locator(`button[aria-label$="${b.title}"]`).first().getAttribute('aria-pressed')) === 'true';
  assert.equal(idsAfter.includes(b.id), uiPressed, 'UI and server agree after rapid clicks');
  assert.equal(new Set(idsAfter).size, idsAfter.length);
  log('rapid clicks leave UI and server in agreement');

  // 3. Keyboard: tab to the save button, see a focus outline, toggle with Enter.
  await page.goto(`${base}/reports`);
  const kb = page.getByRole('button', { name: new RegExp(`reports?: ${c.title}`) });
  await page.waitForFunction((t) => document.querySelector(`button[aria-label$="${t}"]`)?.disabled === false, c.title);
  // Reach the button the way a keyboard user does, so :focus-visible applies.
  let reached = false;
  for (let i = 0; i < 120 && !reached; i += 1) {
    await page.keyboard.press('Tab');
    reached = await kb.evaluate((el) => el === document.activeElement);
  }
  assert.equal(reached, true, 'the save button can be reached by pressing Tab');
  const outline = await kb.evaluate((el) => getComputedStyle(el).outlineStyle + ' ' + getComputedStyle(el).outlineWidth);
  assert.doesNotMatch(outline, /^none/, `focus outline visible (${outline})`);
  const before = await kb.getAttribute('aria-pressed');
  await page.keyboard.press('Enter');
  await page.waitForFunction(([t, v]) => document.querySelector(`button[aria-label$="${t}"]`)?.getAttribute('aria-pressed') !== v, [c.title, before]);
  log('save button is keyboard operable with a visible focus ring');

  // 4. Detail page: save, unsave.
  await page.goto(`${base}/reports/${c.id}`);
  const detail = page.getByRole('button', { name: new RegExp(`reports?: ${c.title}`) });
  await page.waitForFunction((t) => document.querySelector(`button[aria-label$="${t}"]`)?.disabled === false, c.title);
  const state = await detail.getAttribute('aria-pressed');
  await detail.click();
  await page.waitForFunction(([t, v]) => document.querySelector(`button[aria-label$="${t}"]`)?.getAttribute('aria-pressed') !== v, [c.title, state]);
  await detail.click();
  await page.waitForFunction(([t, v]) => document.querySelector(`button[aria-label$="${t}"]`)?.getAttribute('aria-pressed') === v, [c.title, state]);
  log('save and unsave from the detail page');

  // 5. Saved page lists the bookmarks; closed and deleted reports become unavailable and removable.
  await neighbour.page.request.put(`${base}/api/saved/reports/${b.id}`);
  await page.goto(`${base}/saved`);
  await page.getByRole('heading', { name: 'Saved', exact: true }).waitFor();
  await page.getByRole('link', { name: a.title }).first().waitFor();
  if (shots) await page.screenshot({ path: path.join(shots, 'saved-reports-1440.png'), fullPage: true });

  const ownerApi = owner.page.request;
  const ownerReports = (await (await ownerApi.get(`${base}/api/reports/mine?status=open`)).json()).data;
  const victim = ownerReports[0];
  assert.ok(victim, 'the demo owner should have an open report');
  await page.request.put(`${base}/api/saved/reports/${victim.id}`);
  assert.equal((await ownerApi.patch(`${base}/api/reports/${victim.id}/status`, { data: { status: 'closed' } })).status(), 200);
  await page.reload();
  await page.getByText(/no longer available/i).first().waitFor();
  assert.equal(await page.getByText(victim.title).count(), 0, 'closed report content must not appear');
  if (shots) await page.screenshot({ path: path.join(shots, 'saved-unavailable-1440.png'), fullPage: true });
  await page.getByRole('button', { name: 'Remove from saved', exact: true }).click();
  await page.getByText(/no longer available/i).waitFor({ state: 'detached' });
  await ownerApi.patch(`${base}/api/reports/${victim.id}/status`, { data: { status: 'open' } });
  log('closed report shows as unavailable, leaks nothing, and can be removed');

  // 6. Saved searches: save, confirmation names the filter set, changing filters clears it.
  await page.goto(`${base}/reports?q=wallet&type=found`);
  await page.getByRole('button', { name: 'Save this search' }).click();
  const searchName = `QA wallets ${Date.now()}`;
  await page.getByLabel('Name for this search').fill(searchName);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText(`Saved as “${searchName}”`).waitFor();
  log('save current search shows its name');
  await page.goto(`${base}/reports?q=keys`);
  assert.equal(await page.getByText(/Saved as “/).count(), 0, 'confirmation does not carry over to other filters');
  await page.goBack();
  await page.getByRole('button', { name: 'Save this search' }).waitFor();
  log('back navigation and a changed filter set start a fresh form');

  // 7. Run, rename, delete.
  await page.goto(`${base}/saved?tab=searches`);
  await page.getByRole('tab', { name: 'Saved searches' }).waitFor();
  assert.equal(await page.getByRole('tab', { name: 'Saved searches' }).getAttribute('aria-selected'), 'true');
  if (shots) await page.screenshot({ path: path.join(shots, 'saved-searches-1440.png'), fullPage: true });
  await page.getByRole('link', { name: 'Run search' }).first().click();
  await page.waitForURL(/\/reports\?/);
  const url = new URL(page.url());
  assert.equal(url.searchParams.get('q'), 'wallet');
  assert.equal(url.searchParams.get('type'), 'found');
  await page.goBack();
  await page.getByRole('tab', { name: 'Saved searches' }).waitFor();
  await page.getByRole('button', { name: `Rename saved search ${searchName}` }).click();
  await page.getByLabel(`New name for ${searchName}`).fill(`${searchName} renamed`);
  await page.getByRole('button', { name: 'Save name' }).click();
  await page.getByText(`${searchName} renamed`, { exact: true }).waitFor();
  // A second search with the same name is refused with a readable message.
  await page.goto(`${base}/reports?q=umbrella`);
  await page.getByRole('button', { name: 'Save this search' }).click();
  await page.getByLabel('Name for this search').fill(`${searchName} RENAMED`);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: /already have a saved search/i }).waitFor();
  log('run, rename and duplicate-name error');
  await page.goto(`${base}/saved?tab=searches`);
  await page.getByRole('button', { name: `Delete saved search ${searchName} renamed` }).click();
  await page.getByText(`${searchName} renamed`, { exact: true }).waitFor({ state: 'detached' });
  log('delete saved search');

  // 8. ARIA tabs by keyboard.
  await page.goto(`${base}/saved`);
  await page.getByRole('tab', { name: 'Saved reports' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.activeElement?.id === 'saved-tab-searches');
  await page.keyboard.press('Home');
  await page.waitForFunction(() => document.activeElement?.id === 'saved-tab-reports');
  log('tabs follow the arrow-key pattern');

  // 9. Account switching: another account must not see this account's bookmarks.
  await page.request.put(`${base}/api/saved/reports/${a.id}`);
  const finderPage = finder.page;
  assert.deepEqual((await savedIds(finderPage)).includes(a.id), false);
  await finderPage.goto(`${base}/reports`);
  const other = finderPage.locator(`button[aria-label$="${a.title}"]`).first();
  if (await other.count()) {
    await finderPage.waitForFunction((t) => document.querySelector(`button[aria-label$="${t}"]`)?.disabled === false, a.title);
    assert.equal(await other.getAttribute('aria-pressed'), 'false');
  }
  // Same browser, sign out and in as someone else.
  await page.goto(`${base}/reports`);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'demo-finder@example.com');
  await page.goto(`${base}/reports`);
  const switched = page.locator(`button[aria-label$="${a.title}"]`).first();
  if (await switched.count()) {
    await page.waitForFunction((t) => document.querySelector(`button[aria-label$="${t}"]`)?.disabled === false, a.title);
    assert.equal(await switched.getAttribute('aria-pressed'), 'false', 'previous account bookmark must not show');
  }
  log('account switching shows no stale bookmarks');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'demo-neighbor@example.com');

  // 10. Failed request rolls back and announces the failure.
  await page.goto(`${base}/reports`);
  await page.waitForFunction((t) => document.querySelector(`button[aria-label$="${t}"]`)?.disabled === false, b.title);
  const target = page.locator(`button[aria-label$="${b.title}"]`).first();
  const was = await target.getAttribute('aria-pressed');
  await page.route('**/api/saved/reports/*', (route) => (route.request().method() === 'GET' ? route.continue() : route.abort()));
  await target.click();
  await page.waitForFunction(([t, v]) => document.querySelector(`button[aria-label$="${t}"]`)?.getAttribute('aria-pressed') === v && !document.querySelector(`button[aria-label$="${t}"]`).disabled, [b.title, was]);
  await page.unroute('**/api/saved/reports/*');
  log('failed save rolls back');

  // 11. Layout and accessibility at every width.
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/reports', '/saved', '/saved?tab=searches', `/reports/${b.id}`]) {
      await page.goto(base + route);
      await page.waitForLoadState('networkidle');
      const extra = await overflow(page);
      assert.ok(extra <= 0, `horizontal overflow ${extra}px at ${width}px on ${route}`);
    }
    if (shots && [390, 320].includes(width)) {
      await page.goto(`${base}/saved`);
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: path.join(shots, `saved-reports-${width}.png`), fullPage: true });
    }
    log(`no horizontal overflow at ${width}px`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const route of ['/reports', '/saved', '/saved?tab=searches', `/reports/${b.id}`]) {
    await page.goto(base + route);
    await axe(page, route);
  }
  await page.setViewportSize({ width: 390, height: 900 });
  for (const route of ['/saved', '/saved?tab=searches']) {
    await page.goto(base + route);
    await axe(page, `${route} @390`);
  }

  assert.deepEqual(consoleErrors.filter((e) => !/Failed to load resource|net::ERR_FAILED/.test(e)), [], 'unexpected console errors');
  log('no unexpected console errors');
  console.log('ALL PASSED');
} catch (error) {
  console.error('FAILED', error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
