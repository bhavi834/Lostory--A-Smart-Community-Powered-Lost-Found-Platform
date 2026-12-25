<p align="center"><img src="branding/lostory-logo.png" alt="Lostory official logo" width="360"></p>

<h1 align="center">Lostory</h1>

<p align="center"><strong>Every lost item has a story.</strong></p>

<p align="center">
A community lost-and-found platform for reporting missing belongings, finding likely matches,<br>
verifying ownership privately and confirming recovery.
</p>

<p align="center">
  <a href="https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/actions/workflows/ci.yml?query=branch%3Amain"><img alt="CI on main" src="https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <img alt="Node.js 22" src="https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB">
  <img alt="Express 5" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white">
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-replica%20set-47A248?logo=mongodb&logoColor=white">
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#how-lostory-works">How it works</a> ·
  <a href="#application-screenshots">Screenshots</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#quick-local-demonstration">Demo</a> ·
  <a href="#testing-and-quality-assurance">Testing</a> ·
  <a href="#documentation">Docs</a>
</p>

There is no hosted deployment yet. Lostory runs locally in a few minutes using the [synthetic demo](#quick-local-demonstration).

## Overview

Lostory lets people publish lost and found reports, search them, and get ranked suggestions for reports that might describe the same item. When someone believes a found item is theirs, they send private ownership evidence to the finder. The finder approves or rejects the claim, and either person can confirm the handover once it has happened.

It is a MERN application (MongoDB, Express, React, Node.js) built by Bhavya Chauhan as a Frigga Cloud Labs Software Developer Intern assessment project. Matching is deterministic rule-based scoring; there is no machine learning or external AI service in the product.

## The problem

Lost-and-found posts usually end up scattered across chat groups, notice boards and social feeds. A useful lead is easy to miss, nothing connects a lost report to a found one, and a public description alone cannot establish who owns an item. Sharing phone numbers or photos of identifying details in public to prove ownership creates privacy problems of its own.

Lostory keeps reports in one searchable place, explains why two reports look alike, and moves ownership proof into a private claim that only the finder and the claimant can read.

## How Lostory works

1. **Report.** A signed-in user files a lost or found report with category, colour, place, date and up to four photos.
2. **Discover.** Anyone can browse and filter open reports by text, category, colour, city, type and status.
3. **Review matches.** Signed-in users see ranked reports of the opposite type on an open report, each with a per-signal explanation. When a report is created or edited, the owners of its strongest matches (score 60 or higher, at most 25 per report) are notified.
4. **Claim.** On a found item, a user submits private ownership evidence, optionally linking their own open lost report.
5. **Decide.** The finder approves or rejects the claim. The claimant may withdraw a pending claim. Either participant may cancel an approved claim, which reopens the report.
6. **Recover.** Either participant confirms the handover. The found report, the linked lost report (if still open) and the claim are updated together, and competing pending claims are closed.

## Features

**Item discovery**
- Lost and found reports with JPEG, PNG or WebP photos (up to 4 per report, 5 MB each).
- Text search, category, colour, city, type and status filters, newest-first ordering and pagination.
- Owner controls to edit, add or remove photos, close or delete a report, and a copy-link button on each report.
- Creating a report is safe to retry: the form sends an idempotency key, so a timeout or double click cannot produce two reports.

**Intelligent matching**
- Five-signal weighted score with a written reason for each signal.
- Suggested matches on every open report for signed-in users, with a fixed notice that a score is not proof of ownership.
- Notifications to the owners of matching reports (up to 25 per new or edited report) that score 60 or higher.

**Ownership and recovery**
- Private evidence text visible only to the finder and the claimant.
- Approve, reject, withdraw, cancel and confirm-recovery actions, each restricted by role and current state.
- A progress timeline on every claim (sent, review, handover, recovered) that states the next step for the viewer.
- A linked lost report is marked recovered together with the found item, if it is still open.

**Community**
- Public profiles, follow and unfollow, and a feed of reports from people you follow.
- In-app notifications with read and read-all.
- A dashboard whose counts come from stored data.

**Security and reliability**
- bcrypt password hashing, httpOnly JWT session cookie, Zod request validation, Helmet headers and rate limiting.
- Image signature checks, same-site request checks, MongoDB transactions for multi-document claim transitions and concurrency protection through indexes and conditional updates.

Not implemented: saved reports, side-by-side match comparison, activity history, a recovery timeline, email or push notifications.

## Application screenshots

Captured from the running application against the isolated synthetic demo database. Names, reports and ownership evidence are invented. The item photographs are AI-generated demo images, not photographs of real items ([provenance](demo/README.md)). Provenance and capture conditions are in the [acceptance report](docs/final-product-acceptance.md).

| Landing page | Browse and search |
|---|---|
| ![Lostory landing page with the three-step workflow](docs/assets/final-release/01-landing-desktop.png) | ![Browse page with search filters and report cards showing photos](docs/assets/final-release/03-browse-reports.png) |
| **Create a report** | **Report detail and suggested matches** |
| ![Report creation form with photo upload](docs/assets/final-release/04-report-creation.png) | ![Found wallet report with ranked matches and per-signal score breakdown](docs/assets/final-release/05-intelligent-matching.png) |
| **Claim submitted** | **Finder reviews a claim** |
| ![Report detail after a private ownership claim was submitted](docs/assets/final-release/06a-ownership-claim-submitted.png) | ![Finder claim review screen showing private evidence and approve or reject actions](docs/assets/final-release/06b-finder-claim-review.png) |
| **Recovery confirmed** | **Dashboard** |
| ![Claims page after recovery was confirmed](docs/assets/final-release/06c-recovery-confirmed.png) | ![Dashboard with counts computed from demo data](docs/assets/final-release/07-dashboard.png) |
| **Community feed** | **Mobile (390 px)** |
| ![Feed of reports from followed users](docs/assets/final-release/08-community-feed.png) | ![Mobile browse page with collapsed filters](docs/assets/final-release/09b-mobile-browse.png) |
| **Claim progress timeline** | **Mobile report with collapsible score breakdown** |
| ![Recovered claim with a four-step progress timeline](docs/assets/v3/after-claims-1440.png) | ![Mobile report page with the first match open and others collapsed](docs/assets/v3/after-report-auth-390.png) |

## Architecture

![Official Lostory architecture diagram](docs/assets/lostory-architecture.png)

| Layer | Responsibility |
|---|---|
| React client | Pages, forms and route guards. TanStack Query caches server state. |
| API layer | One shared Axios instance with credentials; per-resource modules in `client/src/api/`. |
| Express REST API | Routes under `/api`, with Helmet, CORS, rate limiting, same-site request checks, cookie authentication and Zod validation as middleware. |
| Services | `matching.service.js` (scoring), `claim.service.js` (claim state machine and transactions), `notification.service.js`. |
| MongoDB | Users, reports, claims, follow connections and notifications through Mongoose. |
| File storage | Photos are written to a local directory (`UPLOAD_DIR`) and served from `/uploads`. |

In production the Express process serves the built React app, `/api` and `/uploads` from one origin. See [docs/architecture.md](docs/architecture.md) for the data model, status workflows and design decisions.

## Technology stack

Versions are the ranges in the package manifests; the lockfiles pin exact releases.

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, TanStack Query 5, Axios, lucide-react | User interface and server-state caching |
| Backend | Node.js 22, Express 5, Multer 2 | REST API, uploads and business logic |
| Database | MongoDB, Mongoose 9 | Persistence, indexes and transactions |
| Authentication | bcryptjs 3, jsonwebtoken, httpOnly cookie | Password hashing and session |
| Validation and hardening | Zod 4, Helmet 9, express-rate-limit 8 | Request validation, headers, throttling |
| Testing | Vitest 5, Supertest, mongodb-memory-server, React Testing Library, Playwright, axe-core | Unit, API, component, browser and accessibility checks |
| CI/CD | GitHub Actions (Node 22) | Install, lint, test and build on push and pull request |

## Engineering highlights

- **Explainable matching.** Every score is a weighted sum of five signals, and the API returns each signal's weight, score and reason. Tests pin determinism, ordering and edge cases.
- **Claim consistency.** Submit, approve, cancel and recover each touch several documents, so each runs in a MongoDB transaction. Reject and withdraw change only the claim and use a conditional status update instead. Approval first flips the report from `open` to `claim_approved` with a conditional update, so concurrent approvals of different claims produce exactly one winner. Partial unique indexes also allow only one approved claim per report and one active claim per person per report.
- **Submit versus close races.** Submitting a claim writes to the report inside the transaction, so a concurrent close or delete conflicts instead of leaving a pending claim on a closed report.
- **Private evidence.** Evidence is returned only by claim endpoints that check the caller is the finder or the claimant. Other users get 404. Public report and notification payloads never include it.
- **Upload validation.** A MIME allow-list, size and count limits, and a magic-byte check of the saved file. Files get random 128-bit names, and a rejected form leaves no orphan report.
- **Query cache.** TanStack Query uses a 30 s stale time and no retry for 4xx statuses, so permission and validation errors surface immediately instead of being retried.
- **Consistent errors.** An `AppError` type and a single error handler return `{ code, message, details }` for validation, state and permission failures.

## Intelligent matching algorithm

Source: [server/src/services/matching.service.js](server/src/services/matching.service.js). The weights are unchanged from the original design.

```
score = round(100 × (0.25·category + 0.30·description + 0.20·location + 0.15·date + 0.10·colour))
```

| Signal | Weight | How it is scored (0 to 1) |
|---|---|---|
| Category | 25% | 1 for the same category; 0.5 for `other` or a related pair (for example wallet and bag); otherwise 0 |
| Description | 30% | Shared keywords between title and description, after lower-casing, accent stripping, stop-word removal and plural stemming, divided by the smaller keyword set (never less than 4, so one shared word cannot reach 100%) |
| Location | 20% | 0 for a different city; otherwise 0.5 plus 0.5 × the overlap of area keywords |
| Date | 15% | 1 within one day, falling linearly to 0 at 30 days |
| Colour | 10% | 1 for the same colour; 0.5 for related colours, `multicolour` or a missing colour; otherwise 0 |

**Candidates.** For a source report the service loads open reports of the opposite type from other owners, in compatible categories, within an event-date window (for a lost report, found items dated from 2 days before to 60 days after the lost date; mirrored for a found report), newest first, capped at 300.

**Ranking.** Candidates scoring below 35 are dropped. The rest sort by score, then by date closeness, then by id for a stable order, and the top 10 are returned (callers may request up to 25 with `limit`). The API returns the score and a breakdown with a reason string per signal.

**Worked example** (computed with `compareReports`, synthetic reports):

| | Lost report | Found report |
|---|---|---|
| Title | Brown leather wallet lost near library gate | Tan stitched leather wallet found at library |
| Description | Brown stitched leather wallet with a student card, dropped near the library gate. | Tan leather wallet with stitching, found at the library entrance. |
| Category, colour | wallet, brown | wallet, beige |
| Place | Pune, Library gate | Pune, Library entrance |
| Date | 10 Dec 2026 | 12 Dec 2026 |

| Signal | Score | Reason returned | Weighted |
|---|---|---|---|
| Category | 1.00 | Same category: wallet | 25.0 |
| Description | 0.57 | Shared keywords: leather, library, stitched, wallet | 17.1 |
| Location | 0.75 | Same city (Pune), similar area | 15.0 |
| Date | 0.97 | Dates are 2 day(s) apart | 14.5 |
| Colour | 0.50 | Similar colours: brown and beige | 5.0 |
| **Total** | | | **77** |

**Limitations.** Matching is lexical: no synonyms, no semantic understanding of descriptions and no geographic distance (location compares city and area text). Candidate selection is capped at 300 reports. A high score means two reports look alike. It does not prove ownership, which is why every claim still needs private evidence and a human decision. No accuracy figures are published because none have been measured.

## Ownership verification and recovery

```mermaid
stateDiagram-v2
    [*] --> pending: claimant submits evidence
    pending --> approved: finder approves
    pending --> rejected: finder rejects
    pending --> withdrawn: claimant withdraws
    pending --> rejected: report closed or recovered
    approved --> cancelled: either participant cancels
    approved --> recovered: either participant confirms
    cancelled --> [*]
    recovered --> [*]
    rejected --> [*]
    withdrawn --> [*]
```

- **Creation.** Only on an open found report that the claimant does not own. A person can hold one active claim per report. The optional linked lost report must be the claimant's own and open at submission.
- **Private evidence.** The text is stored on the claim and served only to its two participants.
- **Approval.** Only the finder can approve or reject. Approving moves the report to `claim_approved` inside a transaction, which stops any other claim on that report from being approved.
- **Cancellation.** Cancelling an approved claim reopens the report, and the other pending claims remain reviewable.
- **Report closed or deleted.** Closing a report rejects its pending claims. Deleting a report rejects them and then removes its claims.
- **Recovery.** Confirming marks the claim `recovered` and the found report `recovered`, marks the linked lost report `recovered` if it is still open, and rejects remaining pending claims, all in one transaction. Participants are notified after the transaction commits.
- **Trust model.** Lostory has no external identity verification. It gives the finder structured evidence and a decision; the physical handover stays between the two people.

## Repository structure

```
.
├── client/            React application (Vite), API modules and component tests
├── server/
│   ├── src/           routes, controllers, services, models, middleware, validators
│   ├── tests/         API, concurrency and security tests
│   └── scripts/       demo runner, demo seed, production smoke test
├── qa/                Playwright workflow and axe accessibility scripts
├── demo/              Synthetic demo photographs and provenance
├── branding/          Official logo
├── docs/              Architecture, API, testing, deployment, demo script, screenshots
├── .github/workflows/ CI
├── render.yaml        Render blueprint (not deployed)
├── README.md
└── CODE0_USAGE.md
```

## Getting started

Requirements: Git, Node.js 22 (see `.nvmrc`), npm 10 or newer, and MongoDB running as a **replica set** (see [environment configuration](#environment-configuration)). To only try the product, skip MongoDB and use the [synthetic demo](#quick-local-demonstration).

```bash
git clone https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform.git
cd Lostory--A-Smart-Community-Powered-Lost-Found-Platform
```

**MongoDB.** The easiest option is a free MongoDB Atlas cluster, which is already a replica set; copy its connection string into `MONGODB_URI`. For a local `mongod`, start it with `mongod --replSet rs0 --dbpath <empty folder>`, then run `rs.initiate()` once in `mongosh`. The server refuses to start against a standalone instance and says why.

**Backend** (terminal 1):

```bash
cd server
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
# edit .env: set JWT_SECRET (32+ characters) and check MONGODB_URI
npm ci
npm run dev
```

Generate a secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

**Frontend** (terminal 2):

```bash
cd client
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
npm ci
npm run dev
```

| Service | URL |
|---|---|
| Web app | http://localhost:5173 |
| API | http://localhost:5000/api (Vite proxies `/api` and `/uploads` to it) |
| Health and readiness | `/api/health`, `/api/health/ready` |

No database setup step is needed: Mongoose creates collections and indexes on first connection.

## Environment configuration

Server variables (`server/.env`, template in [server/.env.example](server/.env.example)):

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/lostory?replicaSet=rs0` | MongoDB connection string. Must be a replica set because claim actions use transactions. |
| `JWT_SECRET` | Yes | none | At least 32 random characters; the server will not start without it. |
| `CLIENT_ORIGIN` | Yes in production | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed browser origins. |
| `NODE_ENV` | No | `development` | `production` enables `Secure` cookies and static serving of the built client. |
| `PORT` | No | `5000` | API port. |
| `COOKIE_SAME_SITE` | No | `lax` | `lax`, `strict` or `none` (cross-site; forces `Secure` cookies). |
| `SESSION_TTL_HOURS` | No | `168` | JWT and cookie lifetime. |
| `BCRYPT_ROUNDS` | No | `12` | Password hash cost. |
| `UPLOAD_DIR` | No | `uploads` | Where photos are stored. Use a persistent volume in production. |
| `TRUST_PROXY` | No | `0` | Number of reverse proxies in front of the API, used for client-IP rate limiting. |
| `RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX` | No | `300`, `20` | Requests per 15 minutes per IP (general, and login/register). |

The only client variable is optional `VITE_API_BASE_URL` (default `/api`). Never put secrets in `VITE_*` variables. Never commit a real `.env`.

## Quick local demonstration

The fastest route needs no database installation. From a fresh clone:

```bash
cd server && npm ci && npm run demo      # terminal 1: in-memory MongoDB, seeded data, API on 127.0.0.1:5000
cd client && npm ci && npm run dev       # terminal 2: http://localhost:5173
```

The demo database is a disposable in-memory replica set named `lostory_demo`. Its three synthetic accounts exist only for this local demo:

| Account | Email | Role in the walkthrough |
|---|---|---|
| Finder | `demo-finder@example.com` | Reports found items, reviews claims |
| Owner | `demo-owner@example.com` | Owns the lost wallet, submits a claim |
| Neighbor | `demo-neighbor@example.com` | Third user, for privacy and community checks |

The password is `LostoryDemoOnly2026!` unless `DEMO_PASSWORD` is set. Do not reuse it anywhere real.

1. **Report.** Sign in as the owner and file a lost report (`/reports/new?type=lost`) for a wallet near a library.
2. **Match.** Open the report. The found wallet appears under Suggested matches with a score and per-signal reasons.
3. **Claim.** Open the found report, submit private evidence and link your lost report.
4. **Decide.** Sign in as the finder in a private window, open Claims to review, and approve.
5. **Recover.** Either participant clicks confirm recovery. Both reports show as recovered, and the dashboard counts update.

The full presenter script is in [docs/demo-script.md](docs/demo-script.md). For a persistent demo database, see [demo/README.md](demo/README.md).

## API overview

All routes are under `/api`. Full request and response shapes are in [docs/api-reference.md](docs/api-reference.md).

| Group | Routes |
|---|---|
| Authentication | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Reports | `GET /reports`, `GET /reports/mine`, `GET /reports/:id`, `POST /reports`, `PATCH /reports/:id`, `PATCH /reports/:id/status`, `DELETE /reports/:id` |
| Photos | `POST /reports/:id/photos`, `DELETE /reports/:id/photos/:photoId`, `GET /uploads/:filename` (checks the owning report) |
| Matching | `GET /reports/:id/matches` |
| Claims | `POST /reports/:id/claims`, `GET /reports/:id/claims`, `GET /claims`, `GET /claims/:id`, `POST /claims/:id/{approve,reject,withdraw,cancel,confirm-recovery}` |
| Notifications | `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read` |
| Community | `GET /feed`, `POST` and `DELETE /users/:id/follow`, `GET /users/:id/followers`, `GET /users/:id/following` |
| Profiles | `GET /users/:id`, `PATCH /users/me` |
| Dashboard | `GET /dashboard` |
| Health | `GET /health`, `GET /health/ready` |

## Testing and quality assurance

| Task | Command |
|---|---|
| Backend lint and tests | `cd server && npm run lint && npm test` |
| Frontend lint, tests and build | `cd client && npm run lint && npm test && npm run build` |
| Production smoke test (needs a client build) | `cd server && npm run smoke:production` |
| Browser workflow | start `npm run demo` (server) and `npm run dev` (client), then `cd qa && npm ci && npm run e2e` |
| Accessibility audit | with the same stack running, `cd qa && node a11y.mjs` |

Server tests start their own in-memory MongoDB replica set, so no external database is needed. The first run downloads a MongoDB binary. On Windows, run Vitest from a path with an upper-case drive letter (`E:\...`), because a lower-case drive path can make it find no tests.

Last run on 2026-12-25 at commit `47ac4ec` (the code of PR #22; later commits only change documentation), on Windows with Node 22.19:

| Verification | Result |
|---|---|
| Backend lint | Clean |
| Backend tests | 122 passed, 0 failed, 1 skipped (the graceful-shutdown test runs only on Linux CI) |
| Frontend lint | Clean |
| Frontend tests | 39 passed, 0 failed (jsdom component tests with mocked API) |
| Production build | Succeeded (Vite 8; main chunk 398.92 kB, 126.80 kB gzip) |
| Production smoke | 6 of 6 checks passed |
| Browser workflow | 13 of 13 checkpoints passed in Chrome with three users, zero uncaught page errors |
| Accessibility | axe-core reported no WCAG 2.2 A/AA violations on the audited screens |
| GitHub Actions | [Run 51671928781, success on `47ac4ec`](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/actions/runs/51671928781) |

Automated checks cover the above. Axe finds only part of all accessibility problems; keyboard and screen-reader testing were not performed. Only Chrome was used for browser tests, and hosted deployment behaviour is unverified. Per-file coverage and earlier recorded runs are in [docs/testing.md](docs/testing.md).

## Security and privacy

- **Passwords.** Hashed with bcrypt (12 rounds by default). Passwords are limited to 72 bytes, because bcrypt ignores the rest. Login returns one error for an unknown email and a wrong password.
- **Session.** A signed JWT in an httpOnly cookie, `SameSite=Lax` by default and `Secure` in production, with an expiry. The user is reloaded on each request, so deleted accounts lose access.
- **CSRF.** State-changing requests with `Sec-Fetch-Site: cross-site` or a disallowed `Origin` are rejected with 403. With `COOKIE_SAME_SITE=none`, a write carrying the session cookie must also carry an allowed `Origin`.
- **Authorization.** Report changes need ownership. Claim actions check role and current status. Closed reports are visible only to their owner.
- **Validation.** Zod schemas on bodies, params and queries; NoSQL operator injection is rejected; JSON bodies are capped at 100 kB.
- **Private evidence.** Returned only to the finder and claimant; other users get 404.
- **Photos.** Type, size and signature are checked. Photo files have random 128-bit names and are served by a route that checks the owning report: photos of a closed report are visible only to the owner.
- **Consistency.** Multi-document claim transitions run in transactions; every transition uses conditional updates, and partial unique indexes back them.
- **Rate limiting.** A general per-IP limit and a stricter one for login and registration.
- **Production configuration.** The server validates its environment at startup and refuses weak or missing values, including `CLIENT_ORIGIN` in production.

Lostory has not had an independent security review or penetration test.

## Deployment

A Render blueprint ([render.yaml](render.yaml)) and a general procedure are documented in [docs/deployment.md](docs/deployment.md), but **no deployment has been made or verified**.

1. Build the client: `cd client && npm ci && npm run build`.
2. Install the server: `cd server && npm ci --omit=dev`.
3. Start with `NODE_ENV=production npm start` in `server/`. Express then serves `client/dist`, `/api` and `/uploads` from one origin.
4. Set `MONGODB_URI` (replica set or Atlas), `JWT_SECRET`, `CLIENT_ORIGIN` (the exact HTTPS origin), `TRUST_PROXY` and `UPLOAD_DIR` in the host's secret settings.
5. Terminate HTTPS at a reverse proxy, mount a persistent volume at `UPLOAD_DIR`, and point the platform health check at `/api/health/ready`, which returns 503 when the database is disconnected.

## Code0 development experience

The assessment requires the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0). **That requirement was not completed.** [CODE0_USAGE.md](CODE0_USAGE.md) is the record Bhavya fills in after each real session, and all five checkpoints are still Pending, with no personal verification recorded. Code0's local session log shows two read-only review sessions (architecture and database review, then backend source verification) and two planned activities that produced no changes. They are summarised, with accuracy notes, in [docs/code0-recovered-evidence.md](docs/code0-recovered-evidence.md) for Bhavya to review and enter himself. Nothing in this repository is attributed to Code0, and no work by Claude Code, Codex or Gemini is presented as Code0 work.

| # | Planned activity | Status |
|---|---|---|
| 1 | Review the Mongoose models and indexes against the architecture document | Pending |
| 2 | Express API development and validation | Pending |
| 3 | React report forms and component development | Pending |
| 4 | Matching algorithm debugging | Pending |
| 5 | Automated testing and refactoring | Pending |

Three to five genuine, documented activities are needed. Each entry will record the task, how Code0 helped, what Bhavya verified independently, the outcome and the files affected. This section will be updated only after those sessions are logged.

## AI-assisted development transparency

- **Claude Code** did backend and architecture work, the overhaul audit and fixes, and documentation.
- **OpenAI Codex** did the community endpoints, CI and integration.
- **Google Gemini** did the React client and the original browser QA.
- **OpenAI image generation** produced the official logo, whose PNG metadata carries an OpenAI C2PA provenance manifest. It is used unchanged, and its SHA-256 matches the first committed version.
- **Demo photographs.** The six images in `demo/photos/` are AI-generated for the synthetic dataset.
- **Code0:** the requirement was not completed. Code0's local log shows two read-only review sessions that Bhavya has not verified; see the Code0 section above.

The assistants worked under Bhavya's direction on separate branches and pull requests. The work was checked through lint, automated tests, a real-browser workflow and CI. The matching engine is deterministic rule-based code. [INTERVIEW_PREPARATION.md](INTERVIEW_PREPARATION.md) maps design questions to source files.

## Technical decisions and trade-offs

- **MERN.** One language across client and server, and a document model that suits reports with variable photos and nested location. Details in [docs/architecture.md](docs/architecture.md).
- **Deterministic matching.** Every score can be explained to a user and reproduced in a test, with no model, training data or external service.
- **Human approval.** A similarity score cannot show ownership, so a finder reads the evidence and decides.
- **Transactions.** A claim decision changes claim, report and linked-report state together, so partial updates must be impossible. This is why MongoDB must be a replica set.
- **Local photo storage.** It keeps the app self-contained and easy to run. It needs a persistent volume in production, and object storage is the natural next step.
- **Deferred.** Email delivery, geographic matching, synonyms, saved reports and external identity checks were left out to finish the core recovery workflow properly.

## Known limitations

- Matching is lexical, with no synonyms and no geographic distance; the candidate pool is capped at 300 reports.
- Claims use text evidence only. There is no external identity verification.
- Photos are on local disk and need a persistent volume. They are served at upload size with no thumbnails, and a photo of a closed report is served only to its owner.
- Notifications are in-app only, and they are written after the claim transaction commits, so a crash at that moment could lose one alert. Claim and report state stays consistent.
- There is no password-change or password-reset endpoint. Accounts created under an older 72-character limit need an operator reset before production use.
- The per-IP rate limit may need raising where many users share one address.
- No hosted deployment is verified. Browser tests used Chrome only, and accessibility testing was automated only.
- The client tests mock the API; end-to-end behaviour is covered by the Chrome workflow.
- The Code0 assessment requirement is outstanding (see above).

## Future improvements

- Object storage with thumbnails for photos, and an outbox for post-commit notifications.
- Synonym handling and distance-based location matching.
- Email notifications, password reset and account settings.
- Cross-browser end-to-end tests in CI and manual assistive-technology testing.

## Documentation

| Document | Contents |
|---|---|
| [Architecture](docs/architecture.md) | Layers, data model, status workflows, matching, security, technical decisions |
| [API reference](docs/api-reference.md) | Complete HTTP contract |
| [Testing](docs/testing.md) | Coverage by file and recorded verification runs |
| [Deployment](docs/deployment.md) | Hosting requirements and smoke checks |
| [Demo script](docs/demo-script.md) | Four-minute walkthrough |
| [Code0 usage](CODE0_USAGE.md) | Code0 activity log |
| [Recovered Code0 evidence](docs/code0-recovered-evidence.md) | Draft summary of Code0 sessions, pending Bhavya's review |
| [Assessment compliance](docs/assessment-compliance.md) | Requirement-by-requirement evidence and open items |
| [Final product acceptance](docs/final-product-acceptance.md) | QA acceptance report and screenshot conditions |
| [Interview preparation](INTERVIEW_PREPARATION.md) | Design questions mapped to source |

## Author

Bhavya Chauhan · [github.com/bhavi834](https://github.com/bhavi834)

## License

The repository does not contain a license file, so no open-source license is granted and all rights remain with the author. A license will be added only if the owner chooses one.
