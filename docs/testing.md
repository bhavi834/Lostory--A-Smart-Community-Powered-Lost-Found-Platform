# Testing

Results below are copied from real runs. Nothing is recorded here until it has actually been run.

## Server (Claude Code)
- Stack: Vitest + Supertest + `mongodb-memory-server`.
- Every test run starts its own throwaway in-memory MongoDB **single-node replica set** (claim
  actions use transactions), so a personal or production database is never touched. The first run downloads a MongoDB binary (~100 MB) into the npm cache.
- Command: `cd server && npm test`

### Coverage by file
| File | What it proves |
|---|---|
| `tests/health.test.js` | Liveness; readiness 200 when connected and **503 after a real disconnect**; JSON 404 for unknown routes; malformed JSON → 400; security headers |
| `tests/auth.test.js` | Registration, password hashing, case-insensitive duplicate email (409), field-level validation errors, login, identical error for wrong password vs unknown email, NoSQL operator injection rejected, auth rate limit (21st attempt → 429), cookie session restore, logout, tampered token, deleted account |
| `tests/claims.test.js` | Claim creation and finder notification, linking only your own open lost report, no claims on own/lost/closed reports, one active claim per person (re-claim after withdraw), evidence length; **evidence never in public report or notification responses**, outsiders get 404 / 403; approve locks the report; **two simultaneous approvals → exactly one 200 and one 409**; role checks; reject/withdraw/cancel transitions and notifications; recovery updates claim, found report, linked lost report and rejects rival claims; closing or deleting a report closes its claims; listing by role and status |
| `tests/matching.test.js` | Weights sum to 1; a strong pair scores ≥ 80 with reasons for each signal; determinism; missing colour is neutral (0.5), related colour 0.5, different 0; different city gives 0 location; date decays 1 → 0 between 1 and 30 days; related vs unrelated categories; keyword floor (one word cannot reach 100%); keyword normalisation; API ranks candidates and **excludes own, closed, same-type, incompatible-category and out-of-window reports**; `minScore`/`limit`; open-only, auth, 404; ≥ 60 notifies the matching owner **once even after an edit**; weak matches stay quiet |
| `tests/notifications.test.js` | Own notifications only, newest first, unread count; mark one / all read; unread filter; cannot mark another user's; no self-notifications; potential-match de-duplication by index |
| `tests/reports.test.js` | Create via JSON and multipart, photo served back, fake image rejected by file signature (415), no orphaned report when the form is invalid, enum/date/required validation, auth required, browse ordering, filters, text search, closed reports hidden, pagination, empty/invalid query params, own reports, get by id / 404 / bad id, owner-only edit/close/delete (403), immutable type/owner/status, edits only while open, status transition rules, add/remove photos (files deleted from disk), 4-photo cap, delete removes files |

### Recorded runs
| Date | Branch / commit | Command | Result |
|---|---|---|---|
| 2026-12-10 | `feat/backend-core` @ `51f1bcd` | `npm run lint && npm test` | lint clean · **3 files, 39 tests passed** (≈10 s) |
| 2026-12-10 | `feat/ownership-claims` @ `7d91ff3` | `npm run lint && npm test` | lint clean · **5 files, 64 tests passed** (≈12 s) |
| 2026-12-10 | `feat/matching-engine` | `npm run lint && npm test` | lint clean · **6 files, 79 tests passed** (≈18 s). The first run had 1 failure: the test expected an area score of 1, but the formula correctly gives 0.67. The assertion was fixed, not the code. |

### Manual boot check (2026-12-10)
`node src/server.js` against a throwaway in-memory MongoDB:
- `JWT_SECRET=short` → process exits with code 1 and lists the invalid variable.
- `GET /api/health` → 200, `GET /api/health/ready` → 200, `POST /api/auth/register` with
  `Origin: http://localhost:5173` → 201 with `Access-Control-Allow-Origin` and `-Credentials: true`.
- Graceful shutdown could not be verified on Windows, where `SIGTERM` terminates a child process
  immediately. It is now verified on Linux in CI by `tests/shutdown.test.js` (see below).

## Client (Gemini)
- Stack: Vitest + React Testing Library + jsdom.
- Command: `cd client && npm run lint && npm test && npm run build`

### Coverage by file
| File | What it proves |
|---|---|
| `src/App.test.jsx` | Landing page rendering with official logo and recent reports request |
| `src/pages/AuthPages.test.jsx` | Login/Register validation, `POST /auth/login`, and field-level `EMAIL_TAKEN` mapping |
| `src/pages/ReportsPage.test.jsx` | Community discovery query parameters (`q`, `city`, `category`, `status`, pagination) |
| `src/pages/CreateReportPage.test.jsx` | Found/lost reporting multipart `FormData` (`location[area]`, `location[city]`, `photos`), photo preview, and `VALIDATION_ERROR` field mapping |
| `src/pages/MatchingAndClaims.test.jsx` | Similarity score breakdown + mandatory ownership disclaimer, private claim submission with `lostReportId`, finder claim approval, and recovery confirmation |
| `src/pages/Workflows.test.jsx` | Notifications read/read-all, honest `404 ROUTE_NOT_FOUND` degradation on unmounted community endpoints, profile follow/unfollow and recovery history, protected redirects, mobile navigation drawer, owner status transitions, and 404 page |

### Recorded runs
| Date | Branch | Command | Result |
|---|---|---|---|
| 2026-12-10 | `feat/frontend-ui` | `cd client && npm run lint && npm test && npm run build` | lint clean · **6 files, 13 tests passed** · Vite build succeeded (`dist/assets/index-C6j82kse.js`, 495.26 kB) |
| 2026-12-11 | `feat/frontend-ui` | `cd client && npm run lint && npm test && npm run build` | lint clean · **6 files, 13 tests passed** (`15.89 s`) · route-split build (`dist/assets/index-DOJebNVv.js`, `395.84 kB` / `126.15 kB` gzip; `2.70 s`) |
| 2026-12-11 | `feat/frontend-ui` (`5ccc17e`) | `cd client && npm run lint && npm test && npm run build` + Playwright Chromium QA (`:5174` → `:5000`) | lint clean · **6 files, 13 tests passed** (`19.73 s`) · build (`dist/assets/index-DpAs0Vq_.js`, `395.85 kB` / `126.15 kB` gzip; `3.73 s`) · 13 screenshots + desktop/tablet/mobile (`0` overflow, `0` uncaught JS errors) |

## CI (Codex)
`.github/workflows/ci.yml` runs on pushes and pull requests with Node 22. Each package job runs
only after its lockfile is found in the checked-out branch. The server job uses the existing
`mongodb-memory-server` test setup; production MongoDB credentials are not needed. The client job
runs lint, tests and a production build.
PR #5 adds Node 22 jobs for package lockfile installs, lint, tests and the frontend production
build. Both jobs completed successfully on the documentation-only PR branch; package commands
were skipped because that branch has no `server/` or `client/` directories.

## Community (Codex)
`server/tests/community.test.js` covers profile privacy and editing, concurrent/idempotent follows,
notifications, pagination, feed filtering, dashboard counts, and exclusion of claim evidence.
`npm run lint` passed and `npm test` passed 84 tests across 7 files on 2026-12-11.

## Integrated release verification (Codex, 2026-12-11)

On `feat/integration` after merging frontend commit `85ba449`:

| Command | Actual result |
|---|---|
| `cd server && npm run lint` | Exit 0, no lint findings |
| `cd server && npm test` | 7 files, **84/84 tests passed** |
| `cd client && npm run lint` | Exit 0, no lint findings |
| `cd client && npm test` | 6 files, **13/13 tests passed** |
| `cd client && npm run build` | Success; initial JS `395.85 kB` (`126.15 kB` gzip) |
| `cd server && npm run smoke:production` | Four checks passed: SPA root/nested route 200, missing API/upload 404 JSON |
| `cd qa && npm run e2e` | 12 workflow checkpoints passed in headless Google Chrome, zero uncaught page exceptions |

The browser workflow runs against a dedicated in-memory `lostory_demo` database started by `cd server && npm run demo`, plus `cd client && npm run dev`. Install browser QA dependencies with `cd qa && npm ci`; Google Chrome must be installed. `qa/browser-workflow.mjs` uses three authenticated users. It verifies registration, login and reload, protected-route and API denial, JPEG and PNG uploads, search/type/city filters, matching explanations, private claim submission, a third user's inability to view evidence in the page/report API/claim endpoint, notifications, finder approval, recovery, dashboard, follow/feed/unfollow, and logout. The script creates disposable QA records in the demo database. It uses real HTTP and a real browser; the client Vitest tests remain separate component tests.

The first production smoke invocation overlapped the Vite rebuild and failed while `dist/index.html` was temporarily absent. Rerunning it **after** the build completed passed all four checks. Production release commands must keep build and smoke sequential.

The imported Gemini QA captures were reviewed before publication. `08-ownership-claim.png` was not copied because it displayed private evidence. New screenshots `20-demo-landing.png` through `24-demo-mobile-browse.png` were captured from the running application with the synthetic photo dataset. No live account or external identity documents were used.

Draft PR #7 ran the actual package jobs on push and pull request for commit `cfb3c1a`; both backend and frontend passed. The logs show `npm ci`, lint and tests for each package, plus the client build. PR #5's earlier green checks ran on a docs-only branch where both package jobs skipped their package commands. No hosted deployment has been verified yet.

## Comprehensive overhaul (Claude Code, 2026-12-12)

Branch `feat/comprehensive-overhaul`. Findings, fixes and measurements are in
[overhaul-audit.md](overhaul-audit.md). New and changed test files:

| File | What it proves |
|---|---|
| `server/tests/claims.consistency.test.js` | A failure injected at any step of approve, cancel or recovery, or while a report change closes claims, leaves no partial state (3 of 4 failed before transactions). Cancel and recovery on an unlocked report return 409 with nothing written. A claim submitted while its report is closed or deleted is refused, not left pending |
| `server/tests/security.test.js` | 72-byte bcrypt limit (accents allowed below it); cross-site writes rejected by `Origin`/`Sec-Fetch-Site`, same-site and non-browser requests allowed; closed reports hidden from non-owners and from public profile counts |
| `server/tests/shutdown.test.js` | Real server process: health 200, then SIGTERM gives exit code 0 and the shutdown log line. Skipped on Windows; passes in CI on Linux (run 48950186583: `✓ tests/shutdown.test.js (1 test)`) |
| `server/tests/indexes.test.js` | The default browse query uses an index, with no in-memory SORT stage (fails without the new index) |
| `server/tests/matching.test.js` | Adds: accents are ignored in keywords and city names |
| `client/src/components/ui/ConfirmDialog.test.jsx` | Focus stays in the note field across parent re-renders; Tab and Shift+Tab stay inside the dialog; Escape closes it and returns focus (2 of 3 failed on the previous component) |
| `qa/a11y.mjs` | axe-core WCAG 2.2 A/AA audit of 13 screens at 390 and 1440 px |
| `qa/screens.mjs`, `qa/measure-cards.mjs` | Screenshot and overflow audit at any widths (`QA_WIDTHS`); photo frame ratio measurement |

### Recorded runs
| Command | Actual result |
|---|---|
| `cd server && npm run lint && npm test` (Windows) | lint clean · 11 files: **104 passed, 1 skipped** (shutdown is Linux-only) |
| CI, every commit on the branch | backend and frontend jobs green; the Linux backend job runs the shutdown test |
| `cd client && npm run lint && npm test` | lint clean · 7 files, **16/16 passed** |
| `cd client && npm run build` | main chunk `396.14 kB` (`126.24 kB` gzip) |
| `cd server && npm run smoke:production` | **6 checks passed** (adds: `/assets/*` immutable, HTML shell not immutable) |
| `qa/browser-workflow.mjs` against the Vite preview (in-memory replica set) | **12/12 checkpoints** |
| `qa/browser-workflow.mjs` against `NODE_ENV=production` on one origin (helmet CSP, `Secure` cookie) | **12/12 checkpoints** |
| `qa/screens.mjs` against the production build at 320, 360, 390, 768, 1024, 1440, 1920 | 84 screenshots; **no horizontal overflow, no page errors, no CSP violations**; console errors were only the 35 expected 401s from the anonymous `/api/auth/me` probe |
| `qa/a11y.mjs` against the production build | **no WCAG 2.2 A/AA violations** (before: `definition-list`, `dlitem`, `aria-prohibited-attr`) |

The browser workflow's checkpoint for the finder now also requires the potential-match alert
raised by the owner's lost report. Its photo check now waits for the image's `load` or `error`
event; a broken image still fails.

### Environment notes
- **Vitest on Windows:** a lowercase drive path (`e:\...`) can make Vitest load twice ("failed to
  find the runner", or 0 tests). Run from `E:\...`.
- **Rate limits during QA:** repeated browser audits against one API exceed the default 300
  requests per 15 minutes. For local QA runs only, start the API with a higher `RATE_LIMIT_MAX`.
- **Disk space:** each in-memory MongoDB uses a temporary `mongo-mem-*` folder (about 200 MB). A
  killed process leaves its folder behind; remove the ones no running `mongod` uses.

### Concurrency stress (not committed; 2026-12-13)
Real HTTP against a single-node replica set, with temporary data on `E:`:
- 10 rounds × 8 parallel approvals of different claims on one report, and 10 rounds × 8 of the same
  claim: every round gave exactly one 200, seven 409s and one notification.
- 30 rounds of 4 claim submissions racing a report close, and 30 racing a delete: 0 inconsistent
  rounds. The previous code was inconsistent in 30/30 for both.

This scratch check is not a Code0 activity. Code0's Reserved Activity 2 (a committed concurrent
same-claim approval regression in `claims.test.js`) remains Code0's.

## Final v2.1 integration (Claude Code, 2026-12-13)

`feat/integration` after merging PR #9 (`850d0df`), PR #10 (`895243f`) and PR #8 (`56d2bc7`),
plus the fixes below. All numbers are from this one branch; they are not added across branches.

| Command | Actual result |
|---|---|
| `cd server && npm run lint && npm test` (Windows) | lint clean · 11 files: **107 passed, 1 skipped** (shutdown test is Linux-only) |
| `cd client && npm run lint && npm test` | lint clean · 9 files: **28/28 passed** |
| `cd client && npm run build` | main chunk `398.51 kB` (`126.67 kB` gzip) |
| `cd server && npm run smoke:production` | **6 checks passed** |
| `qa/browser-workflow.mjs` against `NODE_ENV=production` on one origin, three users | **13/13 checkpoints** |
| `qa/a11y.mjs` against the production build | **no WCAG 2.2 A/AA violations** |
| `qa/screens.mjs` at 320, 360, 390, 768, 1024, 1440, 1920 | 84 screenshots; no horizontal overflow, no page errors; console errors were only the expected anonymous 401s from `/api/auth/me` |
| SHA-256 of `branding/lostory-logo.png`, `client/public/lostory-logo.png`, `docs/assets/lostory-architecture.png` | unchanged (`e4c62849…96cb`, `e4c62849…96cb`, `e4ab35f3…15ba`) |

**New in the browser workflow:** report editing with photo removal and a PNG upload (checked
through the API); a third user submits a claim that the finder rejects, and that user receives
`claim_rejected` while the owner's claim is approved; the dashboard check waits for the account
summary to finish loading.

**Fixes made during integration, each with a failing check first:**
- `ConfirmDialog`: while the confirm action was submitting, every button was disabled and Tab
  moved focus out of the modal. Two new component tests failed on the merged version, and a
  real Chrome keyboard check (the status request delayed by 4 s, then Tab and Shift+Tab) left the
  dialog on all 7 key presses. After the fix the panel takes focus while submitting and a
  `focusin` guard keeps focus inside: 6/6 dialog tests and 7/7 Chrome checks pass.
- Cross-site writes with `COOKIE_SAME_SITE=none`: a write with the session cookie and no `Origin`
  or `Sec-Fetch-Site` header was accepted. Three new unit tests in `security.test.js` cover it.
- `client/vitest.config.js` sets `testTimeout: 15000`. On a fully loaded Windows machine, some page
  tests exceeded the 5 s default; every one of them passed alone and with the longer timeout.

**Concurrency stress (scratch script, not committed, not a Code0 activity)** against the
integrated server: 10 rounds of 8 parallel approvals of different claims and 10 of the same
claim each gave exactly one 200; 30 submit-vs-close and 30 submit-vs-delete rounds had 0
inconsistent results.
# Final application verification — 2026-12-14

The integrated application commit `9abb04418ace854c7b53bc51a355d1486cbee6f0` passed [CI run 49288579986](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/actions/runs/49288579986) and [CI run 49288568902](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/actions/runs/49288568902), including clean installs, lint, backend and frontend tests, and build. On the same source, local server lint passed; Vitest reported **107 passed, 1 Windows-only skip**; client lint passed and Vitest reported **29 passed, 0 failed**; Vite build passed; production routing smoke passed **6/6**. The Chrome `qa/browser-workflow.mjs` run on that exact checkout passed **13/13** checkpoints with zero uncaught page errors. A previous integration CI run at `101ed75` had one timing-dependent failure in the new logout test; PR #13 changed it to assert redirect state directly, and both final CI runs passed. Hosted production behavior remains unverified.

# Documentation refresh verification — 2026-12-22

Run on Windows with Node 22.19 against `feat/integration` at `801612c` before the README rewrite (branch `docs/readme-product-refinement`). Nothing was reused from earlier records.

| Check | Result |
|---|---|
| `cd server && npm run lint` | Clean |
| `cd server && npm test` (run from `E:\...`) | 10 files passed, 1 skipped; **107 passed, 1 skipped, 0 failed** |
| `cd client && npm run lint` | Clean |
| `cd client && npm test` | 9 files, **29 passed, 0 failed** |
| `cd client && npm run build` | Succeeded; main chunk `index-JSSHBuR7.js`, 398.54 kB (126.69 kB gzip) |
| `cd server && npm run smoke:production` | 6 checks passed |
| `cd qa && npm run e2e` (Chrome, `npm run demo` + `npm run dev`) | 13 of 13 checkpoints passed |
| `cd qa && node a11y.mjs` | axe: no WCAG 2.2 A/AA violations found |
| GitHub Actions | [Run 49290338983](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/actions/runs/49290338983), success on `801612c` |

The first server test attempt from a lower-case drive path (`e:\...`) failed before running any test because the in-memory MongoDB did not start within 10 s; the same suite passed when run from `E:\...`. The matching worked example in the README was computed by calling `compareReports` directly. Hosted deployment, assistive-technology testing and browsers other than Chrome remain unverified.

# Release hardening verification — 2026-12-25

On `feat/integration` at `508ae07` (after PR #18), Windows, Node 22.19:

| Check | Result |
|---|---|
| Server lint / tests (run from `E:\...`) | Clean / **110 passed, 1 skipped, 0 failed** (11 files passed, 1 skipped) |
| Client lint / tests | Clean / **33 passed, 0 failed** (10 files) |
| Client production build | Succeeded |
| `npm run smoke:production` | 6 checks passed |
| `cd qa && npm run e2e` (Chrome, demo API + Vite) | 13 of 13 checkpoints passed |
| `cd qa && node a11y.mjs` | axe: no WCAG 2.2 A/AA violations |

New tests in this round: same-claim concurrent approval (`claims.test.js`: five simultaneous approvals give one 200 and four 409, one approved claim, report `claim_approved`, one approval notification); `photoStorage.test.js` (a failed write removes files already written); `PhotoPicker.test.jsx` (order, duplicates, type/size/count limits, preview URL revocation).

Defects fixed: a failed multi-photo write left orphaned files on disk; selecting the same photo twice attached it twice. Reviewed and left as documented limitations: only the 10 strongest matches are notified per new or edited report; a linked lost report that is no longer open is not changed when recovery is confirmed; a retried report submission is not idempotent, so repeating a creation request that did reach the server would create a second report.

Note: when another process already held port 5173, Vite moved to 5175 and the browser workflow initially failed against the wrong application; it passed with `QA_BASE_URL=http://127.0.0.1:5175`. Fresh-clone install, build and production smoke are repeated in the release PR.

# Overhaul v3 verification — 2026-12-25

Branch `overhaul/v3` (from `main` `4adb929`), Windows, Node 22.19. Plan and findings: [overhaul-v3-plan.md](overhaul-v3-plan.md).

| Check | Before | After |
|---|---|---|
| Server lint / tests | clean / 110 passed, 1 skipped | clean / **122 passed, 1 skipped, 0 failed** (13 files passed, 1 skipped) |
| Client lint / tests | clean / 33 passed | clean / **38 passed, 0 failed** (11 files) |
| Production build, main chunk | 398.54 kB (126.69 kB gzip) | 398.88 kB (126.80 kB gzip) |
| `smoke:production` | 6 of 6 | 6 of 6 |
| `qa` browser workflow (Chrome) | 13 of 13 | 13 of 13 |
| axe audit (also run after the workflow, so claim screens are included) | no violations | no violations |

New tests: report creation retries (sequential, five concurrent, photos not stored twice, per-user keys, malformed key, key never returned); photo access (open, closed, reopened, unknown and unsafe names, deleted report); notification of all 12 strong matches; recovery with a closed linked lost report; client sends and reuses the idempotency key after a failed attempt; `ClaimTimeline` states for pending, approved, recovered, rejected and cancelled claims.

Screenshots at 390, 768 and 1440 px were captured before and after with `qa/screens.mjs`; selected ones are in `docs/assets/v3/`. The script printed some `ERR_CONNECTION_RESET` console lines at certain widths; a separate script that scrolled the same pages recorded no failed requests, and fetching all photos concurrently returned 200 each time, so the cause was not determined. Running the screenshot script and the workflow against one API process can hit the default rate limit; restart the demo API between them.

Test infrastructure: the in-memory MongoDB start-up limit was raised from 10 s to 60 s and the Testing Library async timeout from 1 s to 5 s, because a busy or cold machine produced start-up and timing failures (including "Failed to start forks worker" from Vitest). No assertion was changed.

Not verified: browsers other than Chrome, assistive-technology testing, hosted deployment, and the 768 px layouts beyond the automated overflow check.

## Overhaul v3 follow-up — 2026-12-25

Commit `47ac4ec` (code of PR #22), Windows, Node 22.19. CI: [run 51671928781](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/actions/runs/51671928781), success.

| Check | Result |
|---|---|
| Server lint / tests | clean / **122 passed, 1 skipped, 0 failed** (13 files passed, 1 skipped) |
| Client lint / tests | clean / **39 passed, 0 failed** (11 files) |
| Production build | Succeeded; main chunk 398.92 kB (126.80 kB gzip) |
| `smoke:production` | 6 checks passed |
| `qa` browser workflow (Chrome, demo API + Vite on port 5180) | 13 of 13 checkpoints passed |
| axe audit (run after the workflow, so claim screens have data) | no WCAG 2.2 A/AA violations |

Fix: when a create request is replayed (the server answers 200 for an `Idempotency-Key` it has already seen), the client no longer navigates silently. It opens the existing report with a notice that the report was already published and the latest changes were not saved, where the owner can use Edit. Test: `CreateReportPage.test.jsx` ("tells the user when the server already had the submission…").

`ERR_CONNECTION_RESET` in `qa/screens.mjs`: **not reproduced and not fixed.** The lines appeared in two earlier screenshot runs. In this round the script ran three times (with and without workflow data present on the API, three widths each), 60 scripted page loads with scrolling loaded 313 photos with status 200, and requests through the Vite proxy after an API restart succeeded. The only failed requests were `ERR_ABORTED` from navigations that cancelled in-flight loads, and the server log showed no errors. The script now logs the URL of every failed request, so a recurrence will name the resource. The earlier runs were made while Vite was hot-reloading edited files and an API process had been restarted; that is a possible but unproven cause.

