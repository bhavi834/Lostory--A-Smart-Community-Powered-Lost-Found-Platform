import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const base = process.env.QA_BASE_URL ?? 'http://127.0.0.1:5173';
const photoDir = fileURLToPath(new URL('../demo/photos/', import.meta.url));
const png = fileURLToPath(new URL('../demo/photos/wallet.png', import.meta.url));
const pass = process.env.DEMO_PASSWORD ?? 'LostoryDemoOnly2026!';
const stamp = Date.now();
const evidence = `QA private marker ${stamp}: the wallet has a hidden stitch under its left fold.`;
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.setDefaultTimeout(12000);

async function go(route) { await page.goto(base + route); await page.getByRole('heading').first().waitFor(); }
async function login(email) {
  await go('/login');
  await page.locator('input[name=email]').fill(email);
  await page.locator('input[name=password]').fill(pass);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('link', { name: 'Dashboard' }).waitFor();
}
async function logout() {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('link', { name: 'Sign in', exact: true }).first().waitFor();
}
async function report(type, title, description, photoPaths) {
  await go(`/reports/new?type=${type}`);
  await page.locator('input[name=title]').fill(title);
  await page.locator('select[name=category]').selectOption('wallet');
  await page.locator('select[name=color]').selectOption('brown');
  await page.locator('textarea[name=description]').fill(description);
  await page.locator('input[name=area]').fill('Central Library');
  await page.locator('input[name=city]').fill('Pune');
  await page.locator('input[type=file]').setInputFiles(photoPaths);
  await page.getByRole('button', { name: 'Publish report' }).click();
  await page.getByRole('heading', { name: title }).waitFor();
  assert.match(page.url(), /\/reports\/[a-f0-9]{24}$/);
  const photos = page.locator('img[alt="' + title + '"]');
  await photos.first().waitFor();
  // Wait for the download to settle; a broken or missing image still fails (naturalWidth stays 0).
  const loaded = await photos.first().evaluate((img) => (img.complete
    ? img.naturalWidth > 0
    : new Promise((resolve) => {
      img.addEventListener('load', () => resolve(img.naturalWidth > 0), { once: true });
      img.addEventListener('error', () => resolve(false), { once: true });
    })));
  assert.equal(loaded, true);
  return page.url();
}
function log(label) { console.log('PASS', label); }

try {
  await go('/reports/new');
  assert.match(page.url(), /\/login/);
  const unauth = await context.request.get(base + '/api/dashboard');
  assert.equal(unauth.status(), 401);
  log('anonymous protected route and API denied');

  await go('/register');
  await page.locator('input[name=name]').fill('QA Third User');
  await page.locator('input[name=email]').fill(`qa-third-${stamp}@example.com`);
  await page.locator('input[name=password]').fill(pass);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByRole('link', { name: 'Dashboard' }).waitFor();
  await page.reload();
  await page.getByRole('link', { name: 'Dashboard' }).waitFor();
  const thirdState = await context.storageState();
  log('registration and session restoration');
  await logout();

  await login('demo-finder@example.com');
  const foundUrl = await report('found', `QA brown wallet ${stamp}`, 'Brown leather wallet found near the Central Library entrance.', [`${photoDir}/wallet.jpg`, png]);
  const foundId = foundUrl.split('/').at(-1);
  assert.equal(await page.locator('button[aria-label^="View photo"]').count(), 2);
  log('login and real JPEG plus PNG uploads');
  await go('/reports');
  await page.locator('input[name=q]').fill(`QA brown wallet ${stamp}`);
  await page.locator('input[name=city]').fill('Pune');
  await page.getByLabel('Report type').selectOption('found');
  await page.getByRole('button', { name: 'Apply search' }).click();
  await page.getByRole('heading', { name: `QA brown wallet ${stamp}` }).waitFor();
  log('search and filters');
  await logout();

  await login('demo-owner@example.com');
  const lostUrl = await report('lost', `QA lost wallet ${stamp}`, 'Brown leather wallet lost near the Central Library entrance.', [`${photoDir}/wallet.jpg`]);
  await page.getByText('Suggested matches').waitFor();
  await page.getByText(`QA brown wallet ${stamp}`).first().waitFor();
  assert.match(await page.locator('body').innerText(), /Category|Description|Location/);
  log('matching score and explanation');

  // Edit the lost report: new description, its JPEG replaced by a PNG, all saved together.
  const lostId = lostUrl.split('/').at(-1);
  const editedDescription = 'Brown leather wallet lost near the Central Library entrance, with a metro card.';
  await go(`/reports/${lostId}/edit`);
  await page.locator('textarea[name=description]').fill(editedDescription);
  await page.getByRole('button', { name: 'Delete photo 1' }).click();
  await page.getByText('Photo removed.').waitFor();
  await page.locator('input[type=file]').setInputFiles([png]);
  await page.getByRole('button', { name: /^Save changes/ }).click();
  await page.waitForURL((url) => url.pathname === `/reports/${lostId}`);
  await page.getByText(editedDescription).waitFor();
  const lostPhotos = (await context.request.get(`${base}/api/reports/${lostId}`).then((r) => r.json())).data.photos;
  assert.equal(lostPhotos.length, 1);
  assert.match(lostPhotos[0].url, /\.png$/);
  log('report editing and photo management');
  await page.goto(foundUrl);
  await page.locator('textarea[name=evidence]').fill(evidence);
  await page.getByLabel('Link your lost report (optional)').selectOption({ label: `QA lost wallet ${stamp}` });
  await page.getByRole('button', { name: 'Submit private claim' }).click();
  await page.getByText('Ownership claim submitted').waitFor();
  const ownerClaims = await context.request.get(base + '/api/claims');
  const ownerData = await ownerClaims.json();
  const claimId = ownerData.data.find((c) => c.report?.id === foundId).id;
  log('private ownership claim submitted');
  await logout();

  const thirdContext = await browser.newContext({ storageState: thirdState });
  const thirdPage = await thirdContext.newPage();
  await thirdPage.goto(foundUrl);
  await thirdPage.getByRole('heading', { name: `QA brown wallet ${stamp}` }).waitFor();
  assert.equal((await thirdPage.locator('body').innerText()).includes(evidence), false);
  const thirdClaim = await thirdContext.request.get(base + `/api/claims/${claimId}`);
  assert.equal(thirdClaim.status(), 404);
  const thirdReports = await thirdContext.request.get(base + `/api/reports/${foundId}`);
  assert.equal((await thirdReports.text()).includes(evidence), false);
  log('third authenticated user cannot read ownership evidence');
  // The third user submits a weaker claim of their own, which the finder will reject.
  const thirdEvidence = `QA third-party claim ${stamp}: I think the wallet has a library card in it.`;
  await thirdPage.locator('textarea[name=evidence]').fill(thirdEvidence);
  await thirdPage.getByRole('button', { name: 'Submit private claim' }).click();
  await thirdPage.getByText('Ownership claim submitted').waitFor();
  await thirdContext.close();

  await login('demo-finder@example.com');
  await go('/notifications');
  await page.getByText('submitted an ownership claim').first().waitFor();
  // The owner's lost report matched this finder's found report, which raises a match alert.
  await page.getByText(new RegExp(`"QA lost wallet ${stamp}", is \\d+% similar to your report "QA brown wallet ${stamp}"`)).first().waitFor();
  log('claim and potential-match notifications');
  await go(`/reports/${foundId}/claims`);
  await page.getByText(evidence).waitFor();
  await page.locator('article').filter({ hasText: thirdEvidence }).getByRole('button', { name: 'Reject claim' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reject claim' }).click();
  await page.getByText('Claim rejected.').waitFor();
  await page.locator('article').filter({ hasText: evidence }).getByRole('button', { name: 'Approve claim' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Approve claim' }).click();
  await page.getByText('Claim approved.').waitFor();
  const thirdApi = await browser.newContext({ storageState: thirdState });
  const thirdNotes = await thirdApi.request.get(base + '/api/notifications').then((r) => r.json());
  assert.ok(thirdNotes.data.some((n) => n.type === 'claim_rejected'));
  await thirdApi.close();
  log('finder rejects one claim and approves another');
  await logout();

  await login('demo-owner@example.com');
  await go('/claims');
  await page.getByRole('button', { name: 'Confirm recovery' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm recovery' }).click();
  await page.getByText('Recovery confirmed!').waitFor();
  await go('/dashboard');
  await page.getByText('Loading account summary…').waitFor({ state: 'detached' });
  // The owner now has at least one recovered report (the linked lost wallet).
  assert.match(await page.locator('body').innerText(), /Recovered\s+[1-9]/);
  log('recovery and dashboard statistics');
  await page.goto(base + lostUrl.slice(base.length));
  await page.getByText('Recovered').first().waitFor();
  const finderId = (await context.request.get(base + `/api/reports/${foundId}`).then((r) => r.json())).data.owner.id;
  await go(`/users/${finderId}`);
  const existingFollowing = page.getByRole('button', { name: 'Following', exact: true });
  if (await existingFollowing.count()) {
    await existingFollowing.click();
    await page.getByRole('button', { name: /^Follow$/ }).waitFor();
  }
  const followButton = page.getByRole('button', { name: /^Follow$/ });
  await followButton.click();
  await page.getByRole('button', { name: 'Following', exact: true }).waitFor();
  await go('/feed');
  await page.getByRole('heading', { name: 'Following feed' }).waitFor();
  await page.getByText('Black wireless headphones').first().waitFor();
  await go(`/users/${finderId}`);
  await page.getByRole('button', { name: 'Following', exact: true }).click();
  await page.getByRole('button', { name: /^Follow$/ }).waitFor();
  log('follow, feed and unfollow');
  await logout();
  assert.equal(errors.length, 0, `browser exceptions: ${errors.join('; ')}`);
  log('logout and zero uncaught browser errors');
} catch (error) {
  console.error('FAIL', error.message);
  console.error('URL', page.url());
  console.error((await page.locator('body').innerText()).slice(-3000));
  process.exitCode = 1;
} finally {
  await browser.close();
}
