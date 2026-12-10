# Interview Preparation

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
- *Why not a transaction?* MongoDB transactions need a replica set. This invariant only needs one
  atomic document update, so the design works on any deployment.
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
