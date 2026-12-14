# Lostory overhaul audit

Branch `feat/comprehensive-overhaul`, based on `feat/integration` at `c7d93b0`. Each finding has a
severity, the evidence that confirmed it, the files involved, what changed and how to verify it.
Where a finding is recorded but not fixed, the reason is given. Every measurement below came from a
real run on this branch; nothing is estimated unless it says so.

Severity: **P1** a security or data-integrity defect · **P3** reliability or correctness ·
**P4** performance, accessibility or visual quality · **Note** no defect, but worth knowing.

## Baseline (before any change)

| Check | Result |
|---|---|
| `server`: `npm run lint && npm test` | lint clean · 7 files, 84/84 passed |
| `client`: `npm run lint && npm test` | lint clean · 6 files, 13/13 passed (see "Tooling" for a Windows path quirk) |
| `client`: `npm run build` | main chunk `index-*.js` 395.85 kB (126.15 kB gzip) |
| Assets | SHA-256 of `branding/lostory-logo.png`, `client/public/lostory-logo.png` and `docs/assets/lostory-architecture.png` match the originals and were not modified |

## Findings fixed

### 1. Claim approval, cancellation and recovery were not atomic (P1)
- **Evidence:** these actions change several documents (claim, found report, linked lost report,
  rival claims). They used conditional updates followed by compensating writes. If a later write
  failed, the earlier ones stayed. `server/tests/claims.consistency.test.js` injects one failure at
  each step: **3 of its 4 tests failed on the old code**. For example, a failed approval left the
  report locked as `claim_approved` with no approved claim.
- **Fix (`870d622`):** each of these actions now runs inside one MongoDB transaction
  (`withTransaction` in `server/src/config/db.js`), so it either commits completely or not at
  all. Status changes keep their conditional filters, so concurrent requests still conflict
  cleanly (409). Notifications are sent only after commit. The same applies to report status
  changes and report deletion, which close pending claims.
- **Consequence:** transactions need a replica set. Startup now checks `hello.setName` and refuses a
  standalone `mongod` with a clear message. Atlas (including the free tier) is a replica set.
  Tests and the demo use a single-node `MongoMemoryReplSet`.
- **Accept:** `npm test` passes `claims.consistency.test.js` (4/4), and the existing `claims.test.js`
  is unchanged and passes, including the concurrent-approval test.
- Code0 Reserved Activity 2 (`claims.test.js`) was not touched. The new tests are in a separate
  file.

### 2. Passwords over 72 bytes were silently truncated (P1)
- **Evidence:** bcrypt only uses the first 72 **bytes**. The validator limited passwords to 72
  **characters**, so a 30-character password of `€` (90 bytes) was accepted and two passwords
  sharing their first 72 bytes would both log in. `security.test.js` ("rejects passwords over 72
  bytes") failed before the fix.
- **Fix (`e3846c5`):** `auth.validators.js` measures `Buffer.byteLength(value, 'utf8')`. Accented
  passwords under the limit still register (tested).

### 3. No protection against cross-site form posts (P1)
- **Evidence:** the session cookie is `SameSite=Lax`. Lax blocks most cross-site writes, but in a
  deployment where `COOKIE_SAME_SITE=none` (split client/API hosts) nothing else checked where a
  state-changing request came from. Three of the four cross-site tests in `security.test.js` failed
  before the fix.
- **Fix (`e3846c5`):** `server/src/middleware/crossSite.js` rejects non-GET/HEAD/OPTIONS `/api`
  requests whose `Origin` is neither the API's own origin nor a configured `CLIENT_ORIGIN`. When a
  browser sends no `Origin`, it rejects `Sec-Fetch-Site: cross-site` instead. It returns 403
  `CROSS_SITE_REQUEST`. Non-browser clients (no `Origin`, no `Sec-Fetch-Site`) are unaffected.
  The `CLIENT_ORIGIN` default now includes both `localhost:5173` and `127.0.0.1:5173`.

### 4. Closed reports were readable by anyone with the link (P1)
- **Evidence:** the browse list hid closed reports, but `GET /api/reports/:id` returned them to
  anyone, and public profile counts included them. Two tests in `security.test.js` failed before
  the fix.
- **Fix (`835362d`):** non-owners get 404 for a closed report. A public profile's `stats.reports`
  excludes closed reports; the owner's own view still counts them. One assertion in Codex's
  `community.test.js` encoded the old count and was updated to the corrected contract (anonymous 4,
  own view 5). This is recorded in `docs/api-reference.md`.

### 5. Matching treated accented and plain spellings as different words (P3)
- **Evidence:** "Zürich" and "Zurich" scored 0 for location; "café" and "cafe" did not share a
  keyword.
- **Fix (`835362d`):** `matching.service.js` strips diacritics (NFD, remove combining marks) before
  comparing keywords and cities. New test: "ignores accents in keywords and city names". Weights and
  thresholds are unchanged.

### 6. Graceful shutdown was never verified (P3)
- **Evidence:** `docs/testing.md` recorded it as unverified because Windows cannot deliver SIGTERM
  to a Node child.
- **Fix (`31a21cf`):** `server/tests/shutdown.test.js` starts the real server, checks
  `/api/health`, sends SIGTERM and expects exit code 0 plus the shutdown log line. It is skipped on
  Windows and runs in CI on Linux: the CI log for run 48950186583 shows
  `✓ tests/shutdown.test.js (1 test)`.

### 7. Report photos rendered square instead of 16:10 (P4)
- **Evidence:** cards use `aspect-[16/10]`, but a CSS grid item with `aspect-ratio` and the
  default `min-height: auto` grows to fit its content, so portrait-ish photos stretched the frame.
  `qa/measure-cards.mjs` measured a frame ratio of **1.00**. Screenshot `32-before-browse-desktop.png`.
- **Fix (`764edbb`):** `overflow-hidden` on the frame (card and detail page). Measured ratio after:
  **1.60**. `/reports` page height went from 4,893 to 4,492 px at 390 px, and from 2,240 to 1,843 px
  at 1,440 px.

### 8. Demo data never produced match alerts (P3)
- **Evidence:** `seed-demo.js` inserted reports without running the notification step, so the demo
  showed no potential-match alerts even though seeded pairs score 96% and 100%.
- **Fix (`764edbb`):** the seed calls `notifyPotentialMatches` after each report. Demo Finder now
  has two alerts. The browser workflow (`dca82a2`) now also asserts that the finder receives the
  alert raised by the owner's new lost report.

### 9. On phones, the report's title appeared below the matches panel (P4, accessibility)
- **Evidence:** at 320–390 px the page showed photo → description → the full matches panel →
  title/status/location → claim form. The page's `<h1>` also came after its `<h2>` sections in
  the DOM. Screenshot `30-before-report-detail-mobile.png`.
- **Fix (`94c35e6`):** the source order is now photo → summary (`<h1>`) → actions/claim form →
  details → matches. Explicit grid placement keeps the desktop layout identical (checked at 1024
  and 1440 px). Screenshot `31-after-report-detail-mobile.png`.

### 10. Accessibility defects found by axe and by keyboard testing (P4)
`qa/a11y.mjs` runs axe-core (WCAG 2.0/2.1/2.2 A and AA rules) on 13 screens, anonymous and
signed in, at 390 and 1,440 px. Fixed in `ddfbb55`:
- **Invalid `<dl>` structure** (axe `definition-list`, `dlitem`, serious) on report cards, the
  report summary, match breakdowns and profile stats. Report-card values also had no terms, so a
  screen reader read bare values. Each pair is now one `<div>` with a visually hidden term where an
  icon stands in for the label.
- **Profile follower/following toggles** were `<button>`s wrapping `<dt>`/`<dd>`. They are now
  buttons inside the `<dd>`, with `aria-expanded`/`aria-controls`, and still cover the whole card.
- **Unread notification dot** used `aria-label` on a plain `<span>` (axe
  `aria-prohibited-attr`), which screen readers ignore. It is now decorative, with visually hidden
  "Unread" text.
- **ConfirmDialog** (approve/reject/recover dialogs): the focus effect depended on the parent's
  inline `onCancel`, so any parent re-render (such as a background refetch) moved focus from the
  note field back to Cancel. Tab could also leave the `aria-modal` dialog. Focus is now set once,
  Tab wraps inside the dialog, and Escape and focus return still work.
  `ConfirmDialog.test.jsx` covers this; **2 of its 3 tests fail on the previous component**.
- **Reduced motion:** the CSS now honours `prefers-reduced-motion` (spinners, transitions,
  smooth scrolling).
- **Accept:** `node qa/a11y.mjs` prints "axe: no WCAG 2.2 A/AA violations found." (verified against
  the production build). axe catches only part of what matters; keyboard and screen-reader
  passes are still worth doing by hand.

### 11. The default browse query sorted every open report in memory (P4)
- **Evidence:** `GET /api/reports` defaults to `status: open`, newest first. No index covered that
  sort. `explain()` on 20,000 synthetic reports showed a blocking `SORT` stage: **10,001 documents
  examined, 32.1 ms median** (20 runs).
- **Fix (`7380174`):** index `{ status: 1, createdAt: -1, _id: -1 }`. After: **12 documents examined,
  1.9 ms median**, with no SORT stage. `server/tests/indexes.test.js` asserts the plan and fails
  without the index.

### 13. A claim could be left pending on a report that was being closed or deleted (P1)
- **Evidence:** `submitClaim` checked that the report was open, then created the claim in a
  separate step. A close or delete in between left a pending claim on a closed report, or an
  orphaned claim on a deleted one, and the request still returned 201. Measured with real parallel
  HTTP requests against a replica set (4 submissions racing 1 close or delete, 30 rounds each): the
  previous code was inconsistent in **30/30** rounds for both. Two deterministic tests in
  `claims.consistency.test.js` failed (201 instead of 409).
- **Fix:** the claim is created in a transaction that also conditionally writes the report
  (`status: 'open'`). A concurrent close or delete writes the same document, so MongoDB serialises
  them: either the claim lands first and the close rejects it, or the submission gets 409 and
  nothing is stored. After the fix: **0/30** inconsistent rounds for both races, and the tests pass.

### 14. Cancel and recovery assumed the report was locked (P3)
- **Evidence:** if an approved claim's report was not `claim_approved` (for example after a manual
  database edit), recovery crashed with **500** (`closePendingClaims(null)`). Cancel returned
  **200** with the claim cancelled and the report left unchanged.
- **Fix:** both throw 409 (`INVALID_STATE`) inside the transaction, so nothing is written. Two
  regression tests cover this; both failed before the fix (500 and 200).

### 15. Production trusted the localhost development origins by default (P3)
- **Evidence (Sourcery review on PR #9):** with `CLIENT_ORIGIN` unset, production fell back to
  `http://localhost:5173,http://127.0.0.1:5173`. Those origins would pass CORS and the cross-site
  check.
- **Fix:** startup refuses `NODE_ENV=production` without an explicit `CLIENT_ORIGIN`. A test in
  `security.test.js` starts the config module in a child process; it failed before the change.

### Sourcery review on PR #9: items not changed
| Comment | Decision |
|---|---|
| Cancellation leaves the report locked; pending claims survive report closure | Fixed (items 13 and 14) |
| Legacy passwords over 72 bytes stay truncatable (High) | The proposed login byte check does not help: an attacker would submit the 72-byte prefix itself. Only accounts registered **before** this change could have such passwords, and no deployment has existed, so there are none. If a deployment ever had them, those users would need a password reset |
| Requests without `Origin` and without `Sec-Fetch-Site` pass the cross-site check | Current browsers send `Origin` on cross-site POST, PATCH and DELETE, and the cookie defaults to `SameSite=Lax`. Requests without either header come from non-browser clients, which have no victim cookie. Recorded as a limitation; a CSRF token would close it fully |
| Photos of a closed report stay reachable by URL | Photos are public static files with unguessable random names. Closing hides the report but does not revoke a URL someone already saw. Recorded as a limitation |
| Old notifications keep the title of a later-closed report | Recorded as a limitation; notifications are a history of what the recipient was told |
| `ConfirmDialog` lets Tab escape while every control is disabled during submission | The file is being changed in PR #10 (Gemini). One-line fix handed to Codex: call `event.preventDefault()` before returning when there are no focusable controls |

### Transaction verification (independent re-run, 2026-12-13)
- Mongoose `connection.transaction()` wraps the driver's `withTransaction`. It retries transient
  write conflicts, resets document state between attempts and always ends the session. The
  transaction callbacks only issue session-bound queries and never mutate shared in-memory state,
  so a retry repeats no side effect.
- Stress run with real HTTP against a single-node replica set: 10 rounds of 8 simultaneous
  approvals of **different** claims on one report, and 10 rounds of 8 simultaneous approvals of the
  **same** claim. Every round gave exactly one 200 and seven 409s, one approved claim, the report
  locked, and exactly **one** approval notification.
- An unreachable database exits with code 1 after the 10 s server-selection timeout. A standalone
  `mongod` is rejected at startup with setup instructions.
- **Notifications are not atomic with the transaction.** They are written after commit. A
  notification failure is logged and does not undo the action, and a crash between commit and
  notification loses that notification. The claim and report state is always consistent; only the
  alert can be missing.

### 12. Smaller fixes
- `client/vite.config.js` reads `LOSTORY_API_URL`, so a second preview can proxy to an API on another
  port without touching the copy on 5173. Node globals were added to ESLint for `*.config.js`.
- Production serves `/assets/*` (Vite fingerprinted files) with `Cache-Control: max-age=31536000,
  immutable`; the HTML shell keeps the short cache. `npm run smoke:production` now checks both (6
  checks).
- `docs/frontend-brief.md` described the logo as "on a pure black background". The PNG is
  transparent (RGBA, corner alpha 0). The text was corrected; the asset is unchanged.

## Reviewed, no change needed

| Area | What was checked |
|---|---|
| Authentication | bcrypt hashing, identical error for unknown email vs wrong password, JWT in an httpOnly cookie, tampered and deleted-user tokens rejected (`auth.test.js`) |
| Injection | Zod validates every request; query operators such as `{ "$gt": "" }` are rejected; city filters escape regular expressions |
| Authorisation | Owner-only edits, finder-only claim decisions, evidence visible only to finder and claimant (a third user gets 404 from the API and sees nothing in the page; the browser workflow checks this) |
| Uploads | File-signature check (a renamed text file gets 415), 4-photo cap, files removed when a report or photo is deleted, no orphaned report when the form is invalid |
| Notification de-duplication | Partial unique index: one potential-match alert per pair, even after edits |
| Matching | Weights 25/30/20/15/10 sum to 1. The disputed area score of 0.67 is correct: {central, library, 2nd, floor} and {library, reading, room} share 1 of 3 keywords (overlap coefficient), and location = 0.5 + 0.5 × 1/3 = 0.667. The engine is deterministic rule-based scoring, not machine learning, and calls no external AI service. "Similarity is a suggestion, not proof of ownership." is shown with every match list |
| Production routing and CSP | The full 12-checkpoint browser workflow passes against `NODE_ENV=production` (same origin, helmet CSP, `Secure` cookie on `127.0.0.1`); no CSP violations |
| Responsive layout | 12 screens × 7 widths (320, 360, 390, 768, 1024, 1440, 1920) against the production build: no horizontal overflow, no page errors; the only console errors are the expected 401s from the anonymous `/api/auth/me` probe |

## Recorded but not changed

| Finding | Why not changed | Recommendation |
|---|---|---|
| The header logo is served as the original 1.1 MB PNG (1536×1024) at about 40 px tall | The asset must stay byte-for-byte and must not be regenerated | If Bhavya approves, add a separately documented, downscaled derivative for the header and keep the original for branding |
| Report cards download the full photo (about 1254 px wide, about 330 KB in the demo) for a frame about 360 px wide | Thumbnails need an image-processing dependency (for example `sharp`) and a migration for existing photos | Generate a 640 px variant on upload |
| The main JS chunk is 396 kB (126 kB gzip); about 95% of its source is react-dom, react-router, axios and TanStack Query, and routes are already lazy-loaded | Replacing axios with `fetch` would save roughly 13 kB gzip (estimate) but means rewriting the API client and its interceptors | Revisit only if first-load time becomes a measured problem |
| The API rate limit is 300 requests per 15 minutes **per IP** | Correct as a default, but a campus behind one NAT address shares that budget | Set `RATE_LIMIT_MAX` for the deployment and `TRUST_PROXY` behind a proxy (see `docs/deployment.md`) |
| Photos are stored on local disk | Works, but needs a persistent volume on most hosts | Already documented in `docs/deployment.md`; object storage is the long-term option |

## Tooling notes
- **Vitest on Windows:** running from a lowercase drive path (`e:\...`) can make Vitest load twice
  and fail with "failed to find the runner" or report 0 tests. Running from `E:\...` fixes it. This
  is not a code defect.
- **Interrupted test runs leave data folders behind:** a `mongodb-memory-server` process that is
  killed rather than stopped leaves its `mongo-mem-*` folder (about 200 MB) in the temp directory.
  During this work 12 orphaned folders filled the system drive until MongoDB refused to start.
  Folders still used by a running `mongod` must be kept.

## After
| Check | Result |
|---|---|
| `server`: `npm run lint && npm test` | Windows: lint clean · 11 files: **104 passed, 1 skipped** (shutdown is Linux-only). Linux (CI): all tests run, including shutdown |
| `client`: `npm run lint && npm test` | lint clean · 7 files, 16/16 passed |
| `client`: `npm run build` | main chunk 396.14 kB (126.24 kB gzip) |
| `server`: `npm run smoke:production` | 6 checks passed |
| `qa`: browser workflow | 12/12 checkpoints on the Vite preview, and 12/12 against the production build |
| `qa`: `a11y.mjs` | no WCAG 2.2 A/AA violations |
| CI | every pushed commit on the branch is green |
