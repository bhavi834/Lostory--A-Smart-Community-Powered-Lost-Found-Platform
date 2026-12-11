# Testing

Results below are copied from real runs. Nothing is recorded here until it has actually been run.

## Server (Claude Code)
- Stack: Vitest + Supertest + `mongodb-memory-server`.
- Every test run starts its own throwaway in-memory MongoDB, so a personal or production database
  is never touched. The first run downloads a MongoDB binary (~100 MB) into the npm cache.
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
- **Not verified:** graceful shutdown. On Windows, `SIGTERM` terminates the child process immediately,
  so the handler cannot run there. It has to be checked on Linux or the deployment host.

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
