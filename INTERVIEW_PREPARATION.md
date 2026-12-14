# Interview Preparation

## Five-minute walkthrough and personal verification

Start with the problem: fragmented lost-item posts make matches hard to find, while public descriptions do not prove ownership. Show a lost report, browse/search, an explained match, a private claim, finder approval, recovery confirmation, and the dashboard. Use the synthetic accounts and exact steps in [the demo script](docs/demo-script.md). Rehearse this yourself before presenting; this document is preparation, not evidence that Bhavya has personally verified the app.

For the code walkthrough, start at `client/src/api/client.js` (cookie-aware HTTP calls), `server/src/routes/index.js` (route groups), `server/src/models/` (schema and indexes), `server/src/services/matching.service.js` (`WEIGHTS`, normalization and `scoreMatch`), and `server/src/services/claim.service.js` (transactions and conditional status transitions). Explain that text evidence is private to claim participants, a score only suggests a lead, and a MongoDB replica set is required for claim transactions. The upload middleware checks file content and size; production uploads require persistent storage. Automated tests and Chrome workflows are recorded in `docs/testing.md` and `docs/final-product-acceptance.md`, while a live deployment remains unverified.

AI contributions are disclosed in the README. `CODE0_USAGE.md` is Bhavya-owned; describe only genuine Code0 prompts and personally verified outcomes. Explain how each accepted suggestion was checked against source, tests and the API contract. Do not claim that pending Code0 activities or personal review have happened.

Practical notes on how Lostory works, so every design decision can be explained and defended.
File references point at the real code. Read the file next to each answer.

## 1. Architecture at a glance
- **Five layers** (from the official architecture reference): Presentation (React/Vite/Tailwind)
  → API communication (Axios, TanStack Query) → Backend application (Express, JWT, Zod) →
  Business logic (matching, claims, social) → Database (MongoDB/Mongoose/indexes).
- **Request path:** `app.js` middleware (helmet → CORS → JSON parser → cookies → rate limit) →
  `routes/*.routes.js` → `validate()` → controller → service/model → `errorHandler`.
- **Why separate `services/` from controllers?** Controllers translate HTTP into function calls.
  Services hold rules that touch several documents. Approving a claim, for example, changes a
  report, a claim and a notification.
- **Why `createApp()` separate from `server.js`?** Tests run the real app with Supertest without
  opening a port or connecting to a real database.

## 2. Authentication (`controllers/auth.controller.js`, `utils/session.js`, `middleware/auth.js`)
**How it works.** Register hashes the password with bcrypt (cost 12) and stores the user. It then
signs a JWT (`sub` = user id, HS256, expiry `SESSION_TTL_HOURS`) and sets it as an **httpOnly**
cookie. On every protected request, `requireAuth` verifies the token and **reloads the user**.

Q&A:
- *Why a cookie, not localStorage?* JavaScript cannot read an httpOnly cookie, so an XSS bug
  cannot steal the session.
- *What does `SameSite=Lax` do?* The browser does not send the cookie on cross-site POSTs, which
  blocks classic CSRF. That is why the client and API should be same-site; in development the
  Vite proxy makes them same-origin.
- *Is that the only CSRF defence?* No. `middleware/crossSite.js` rejects any non-GET `/api` request
  whose `Origin` is not the API's own origin or a configured client origin. When a browser sends
  no `Origin`, it rejects `Sec-Fetch-Site: cross-site`. This matters if a deployment ever needs
  `SameSite=None`.
- *Why limit passwords to 72 bytes, not characters?* bcrypt ignores everything after 72 bytes. An
  emoji or accented letter takes several bytes, so a character limit let longer passwords be
  silently truncated.
- *Why reload the user on every request?* Deleted accounts lose access immediately. The cost is
  one indexed lookup by `_id`.
- *Why the dummy hash in `password.js`?* Without it, "unknown email" returns faster than "wrong
  password", which lets an attacker discover registered emails by timing.
- *Why max 72 characters?* bcrypt ignores bytes after 72.
- *How would you add logout everywhere?* Store a `tokenVersion` on the user, put it in the JWT,
  and compare it in `requireAuth`.

## 3. Validation and errors (`middleware/validate.js`, `middleware/errorHandler.js`)
- Every route declares Zod schemas for `params`, `query` and `body`. The parsed, typed result goes
  to `req.validated`, and handlers never read the raw `req.query`.
- **NoSQL injection:** `{"email": {"$ne": null}}` fails validation because `email` must be a
  string. Express 5's default query parser also never builds nested objects from `?a[$ne]=1`.
  The test is in `auth.test.js`.
- `AppError(status, code, message, details)` errors are safe to show. Everything else becomes a
  generic 500, and the stack trace is shown only in development.

## 4. Reports and uploads (`controllers/reports.controller.js`, `middleware/upload.js`)
- **Ownership:** `findOwnedReport()` returns 404 if the report does not exist and 403 if it
  belongs to someone else.
- **Status changes** use `findOneAndUpdate({ _id, status: currentStatus })`. If something else
  changed the status in the meantime, the filter matches nothing and the API returns 409 instead
  of silently overwriting.
- **Uploads:** multer keeps files in memory (max 4 × 5 MB). Each file is checked by its **magic
  bytes** (JPEG `FF D8 FF`, PNG signature, `RIFF…WEBP`), not just its declared type. Files are
  written to disk under random names only after the whole request validates, so invalid forms
  leave no files behind.
- **Search:** a weighted MongoDB text index (title ×3, description, area, city). With `q`,
  results are sorted by `textScore`.

## 5. Ownership claims (`services/claim.service.js`)
State machine: `pending → approved → recovered`, `pending → rejected | withdrawn`,
`approved → cancelled` (the report reopens).

- *How do you stop two claims being approved for one item?*
  1. Approval first runs `Report.findOneAndUpdate({ status: 'open' } → 'claim_approved')`. Only
     one request can win that atomic update.
  2. A **partial unique index** `{ report }` where `status: 'approved'` is the database-level
     backstop.
  - Test: *approves exactly one claim when two approvals race*.
- *Are approval and recovery transactional?* Yes. Each one changes several documents (claim,
  found report, linked lost report, rival claims), so each runs in one MongoDB transaction
  (`withTransaction` in `config/db.js`). It either commits completely or not at all, and
  notifications are sent only after commit. The earlier design used conditional updates plus
  compensating writes. `tests/claims.consistency.test.js` injects a failure at each step: 3 of 4
  cases left partial state before the change.
- *What does that cost?* Transactions need a replica set. Atlas already is one; a local `mongod`
  needs `--replSet`. Startup checks this and refuses a standalone server with a clear message.
  Tests and the demo use a single-node in-memory replica set.
- *How is evidence kept private?* It is only serialised by claim endpoints, and those only answer
  the claimant and the finder. Others get **404**, so they cannot even confirm a claim exists.
  Tests check the evidence string never appears in report or notification responses.
- *Why the `active` flag?* Partial indexes cannot filter on `status: { $in: [...] }`. `active`
  mirrors "pending or approved", so `{ report, claimant }` can be unique among active claims only.
  That means a person can claim again after withdrawing.

## 6. Matching engine (`services/matching.service.js`)
`score = 25·category + 30·keywords + 20·location + 15·date + 10·colour` (each signal 0–1).

Worked example (from `docs/api-reference.md`):
`0.25×1 + 0.30×0.75 + 0.20×0.67 + 0.15×1 + 0.10×1 = 0.858 → 86`

| Signal | How it is calculated |
|---|---|
| Keywords | 6 shared keywords out of the shorter report's 8 = 0.75 |
| Location | same city 0.5 + 0.5 × (1 of 3 area keywords shared) = 0.67 |

- *Missing data?* Missing colour scores 0.5 (neutral), so not knowing is not punished. Keyword
  overlap has a denominator floor of 4, so a one-word description cannot reach 100%.
- *Excluded candidates?* The Mongo query excludes your own reports, closed or resolved reports,
  the same type, incompatible categories, and dates outside the window. The window allows a found
  date up to 2 days before the lost date and up to 60 days after.
- *Why not store matches?* Reports get edited and closed, so stored matches go stale. Computing on
  request from an indexed, capped candidate set is cheap and always current.
- *Duplicate alerts?* The partial unique index on notifications `{ recipient, report, relatedReport }`
  where `type: 'potential_match'`.
- *Scaling to millions?*
  - Precompute keyword sets on save.
  - Use an inverted index or Atlas Search for candidate generation.
  - Add geospatial (2dsphere) distance.
  - Run notification matching in a background queue instead of in the request.

## 7. Testing (`server/tests/`)
- `mongodb-memory-server` starts a real `mongod` in memory once per run (`globalSetup.js`). Each
  test file uses its own randomly named database, and collections are cleared after each test.
- Indexes are built with `syncIndexes()` before tests run, so unique-constraint tests are reliable.
- `factories.js` creates users directly and signs a session cookie, so tests do not depend on the
  register endpoint, except the tests that are about registration.

## 8. Questions to rehearse
1. Walk through what happens, end to end, when a user submits a found report with a photo.
2. What happens if the finder double-clicks "Approve"?
3. Why does an outsider get 404 rather than 403 on a claim?
4. What would you change to deploy the API and client on different domains?
5. Which parts of the code were AI-assisted, and how did you verify them?

## 9. Current implementation questions and answers

**How does the client restore a session?** `client/src/context/AuthContext.jsx` requests `GET /api/auth/me` through the shared Axios client on startup. The cookie is sent by `withCredentials: true`; JavaScript does not read the token. `ProtectedRoute.jsx` waits for the auth check before deciding whether to redirect. The browser workflow verifies a page reload with a live session.

**How are client requests and state managed?** `client/src/api/client.js` owns the Axios instance. Feature hooks in `client/src/api/` use TanStack Query for cached server data and mutations. `queryClient.js` sets a 30-second stale time, disables focus refetch, does not retry mutations, and avoids retrying 400/401/403/404/409/413/415/429 responses. Form values and dialogs stay in local React state. Auth context holds the current user, not a copy of every report.

**Why lazy load routes?** `client/src/App.jsx` uses `React.lazy` and `Suspense` around page imports so a visitor does not download every authenticated workflow on the landing page. The integration build reports a 395.85 kB initial JavaScript chunk, down from the earlier 495.27 kB version. Route navigation has a loading fallback.

**What is the REST contract?** `server/src/routes/index.js` mounts feature routers under `/api`; controllers return `{ data, meta? }` on success and the central error handler returns `{ error: { code, message, details? } }`. `docs/api-reference.md` records each request shape. Example: a found report is created with multipart `POST /api/reports`, then a claimant posts private evidence to `POST /api/reports/:id/claims`.

**Which indexes matter most?** `Report.js` has a weighted text index for search and compound indexes for filtered matching and owner listings. `Claim.js` has a partial unique index for one active claim per claimant/report and another for at most one approved claim per report. `Connection.js` has a unique follower/following pair, and `Notification.js` has an unread-list index plus potential-match deduplication. `server/tests/support/setup.js` syncs indexes before tests.

**How are dashboard numbers produced?** `server/src/controllers/users.controller.js#getDashboard` runs MongoDB `countDocuments` queries for the signed-in user's report statuses, claims, unread notifications and follow relationships. The numbers are not demo constants. `getProfile` returns only public profile fields and counts; it never includes a password hash or claim evidence.

**How would you explain the match score?** `server/src/services/matching.service.js` gives category 25%, keywords 30%, location 20%, date 15% and colour 10%. It filters to open opposite-type reports from different owners before scoring. The response includes a reason for every signal. Missing colour is neutral. A high score prompts a suggestion, while ownership is established by a private claim.

**What protects claim consistency and privacy?** Approval runs in a transaction that first conditionally changes an open report to `claim_approved`, so only one concurrent approver wins and a failure part-way leaves nothing behind. A partial unique MongoDB index blocks two approved claims as a backstop. Claim endpoints check finder/claimant role; a third user gets 404 for a private claim. The integrated browser run checked the third user's page, report API and direct claim API.

**What did Code0 do?** Describe only the actual, independently verified sessions in `CODE0_USAGE.md`. At this release checkpoint, Activity 1 source review has been delivered but still awaits Bhavya's verification; Activities 2 and 3 are reserved. Do not present proposed regression tests or photo controls as Code0 contributions until the genuine sessions and results are recorded.

**What is the testing boundary?** Backend Vitest/Supertest uses real Express and a throwaway MongoDB. Frontend Vitest/React Testing Library uses mocked API calls, so it checks rendering and request construction. `qa/browser-workflow.mjs` drives headless Chrome against the running client and API with a dedicated demo database and verifies the end-to-end flow. Production hosting remains unverified.

**Why deploy from one origin?** `server/src/app.js` serves `client/dist`, `/api` and `/uploads` in production, making the relative client URLs and `SameSite=Lax` cookie straightforward. A TLS proxy supplies HTTPS, `Secure` cookies are enabled in production, and uploads need a persistent mounted volume. See `docs/deployment.md` for the required variables and hosted smoke checks.

## Overhaul talking points (see `docs/overhaul-audit.md`)
- **How did you find defects?** Each suspected defect got a test first, and the test had to fail on the
  old code before the fix (transactions 3/4, cross-site 3/4, dialog focus 2/3, browse index 1/1).
- **One performance fix, measured:** the default browse query sorted every open report in memory.
  On 20,000 reports, a `{ status, createdAt, _id }` index cut documents examined from 10,001 to 12
  and the median from 32.1 ms to 1.9 ms.
- **Accessibility:** axe (WCAG 2.2 AA) found invalid `<dl>` markup and an `aria-label` on a plain
  `<span>`. Keyboard testing found a dialog that lost focus when its parent re-rendered and did not
  keep Tab inside it. All are fixed and tested. axe now reports no violations, but automated tools
  catch only part of what matters.
- **Mobile:** on phones, the report title appeared below the matches panel; the source order now
  follows the phone order, and grid placement keeps the desktop layout.
- **What did you leave alone and why?** The 1.1 MB logo (it must stay byte-for-byte), photo
  thumbnails (they need an image library and a migration) and replacing axios (about 13 kB gzip,
  not worth the risk).

## v2.1 integration talking points (see `docs/testing.md`)
- **Why is submitting a claim a transaction?** It creates the claim and conditionally writes the
  report (`status: 'open'`) in one transaction. A concurrent close or delete then conflicts with
  that write, so the claim is either refused with 409 or the close sees it and rejects it. A stress
  run had 30/30 inconsistent rounds before the fix and 0/30 after.
- **A focus bug found only in a real browser state:** while a confirm action was submitting, all
  dialog buttons were disabled, so Tab escaped the modal. The fix focuses the dialog panel itself
  (`tabIndex={-1}`) and pulls focus back on `focusin`. A Chrome check with a delayed request proved
  it (0/7 → 7/7 key presses stayed inside).
- **CSRF with `SameSite=None`:** the browser then sends the cookie from any site, so "no `Origin`
  header" can no longer be trusted. Writes carrying the cookie must have an allowed `Origin`;
  cookie-less callers (curl, tests) are unaffected. The default deployment uses `SameSite=Lax`.
- **Honest limits:** photo URLs of closed reports stay public (unguessable names, no auth);
  notifications are written after commit and can be lost in a crash; older notifications keep a
  report's old title; accounts from before the 72-byte rule may need a password reset.
- **Who reviewed what:** Claude Code wrote PR #9 and also integrated it, so that review is not
  independent. Code0 Activities 2 and 3 are still reserved for genuine Code0 sessions.
