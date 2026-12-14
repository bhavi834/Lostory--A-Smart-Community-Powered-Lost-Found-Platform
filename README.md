<p align="center"><img src="branding/lostory-logo.png" alt="Lostory official logo" width="420"></p>

# Lostory

**Every lost item has a story.** · React · Express · MongoDB · Node.js 22 · [CI](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/actions/workflows/ci.yml)

[Features](#features) · [Screenshots](#application-screenshots) · [Architecture](#architecture) · [Setup](#run-locally) · [Tests](#tests-and-build) · [Demo](docs/demo-script.md) · [Assessment](docs/assessment-compliance.md)

Lostory is a community lost and found application built by **Bhavya Chauhan** for the **Frigga Cloud Labs Software Developer Intern Technical Assessment**. It lets people publish lost and found reports, discover plausible matches, and handle ownership privately before confirming recovery.

Missing items are often posted across disconnected channels. A useful lead can be buried, and a public description alone should not establish ownership. Lostory combines searchable reports and explained suggestions with a private claim that only the finder and claimant can inspect.

## Application screenshots

These are captures of the running application with **synthetic demonstration accounts and reports**. Item photos were generated for the demo. The [acceptance report](docs/final-product-acceptance.md) records capture conditions and limitations.

| Browse with item photos | Report and explained match |
|---|---|
| ![Browse reports with demo photos](docs/assets/final-release/03-browse-reports.png) | ![Wallet report and explained match](docs/assets/final-release/05-intelligent-matching.png) |

| Dashboard | Mobile discovery |
|---|---|
| ![Dashboard with synthetic data](docs/assets/final-release/07-dashboard.png) | ![Mobile report discovery](docs/assets/final-release/09b-mobile-browse.png) |

Additional genuine captures: [landing](docs/assets/final-release/01-landing-desktop.png), [authentication](docs/assets/final-release/02-authentication.png), [report creation](docs/assets/final-release/04-report-creation.png), [ownership claim](docs/assets/final-release/06a-ownership-claim-submitted.png), [finder review](docs/assets/final-release/06b-finder-claim-review.png), and [community feed](docs/assets/final-release/08-community-feed.png).

## Features

- Registration, login, logout and session restoration using an httpOnly cookie.
- Lost and found reports with JPEG, PNG or WebP photos, search, filters, pagination and owner controls.
- Deterministic, explained match scores for reports of the opposite type.
- Private ownership claims, finder review, approval and recovery confirmation.
- Notifications, profiles, following, a following feed and dashboard counts computed from stored data.

## Architecture

![Official Lostory architecture diagram](docs/assets/lostory-architecture.png)

The React client calls an Axios API layer with TanStack Query. Express routes validate input with Zod and use Mongoose models plus services for matching, notifications and claim transitions. MongoDB holds users, reports, claims, connections and notifications. The production Express process serves the built React application and API on one origin; see [architecture details](docs/architecture.md) and the [HTTP contract](docs/api-reference.md).

| Layer | Implementation |
|---|---|
| Client | React 19, Vite 8, Tailwind CSS 4, React Router 7, TanStack Query 5 |
| API | Node.js 22, Express 5, Zod 4, Axios |
| Data | MongoDB, Mongoose 9 |
| Verification | Vitest, Supertest, React Testing Library; real Chromium workflow run documented in [testing](docs/testing.md) |

### Repository map and API

`client/` contains React pages, reusable components and API hooks. `server/src/routes/` defines the HTTP surface; `server/src/models/` and `server/src/services/` hold persistence and business rules. `server/tests/` contains API and concurrency regressions, `qa/` runs browser checks, and `docs/` holds design, setup and evidence. The route groups cover authentication, reports and photos, claims, matches, notifications, profiles, the following feed and dashboard. Request and response shapes are in the [API reference](docs/api-reference.md).

### Matching

The score is `25% category + 30% keywords + 20% location + 15% date proximity + 10% colour`. It is calculated when requested from open, compatible reports of the opposite type, excluding the same owner. Each signal has a reason in the response. A score suggests a lead; it does not prove ownership. The full formula, candidate limits and date rules are in [the architecture document](docs/architecture.md#6-matching-engine).

### Security and privacy

Passwords are bcrypt hashed. The signed JWT is sent in an httpOnly cookie with `SameSite=Lax` by default and `Secure` in production. Auth routes have a tighter rate limit. Zod validates input, upload signatures and sizes are checked, and Helmet sets security headers. Passwords are limited to 72 bytes, because bcrypt ignores anything beyond that. State-changing API requests from another site are rejected (`Origin`/`Sec-Fetch-Site` check), as a second CSRF defence alongside the cookie. If a deployment sets `COOKIE_SAME_SITE=none`, a write that carries the session cookie must also carry an allowed `Origin`. Claim evidence is returned only through authorized claim endpoints to the finder and claimant; other authenticated users receive 404 for a claim they do not own. Closed reports are visible only to their owner. Submitting, approving, cancelling and recovering a claim each change several documents, so each runs in a **MongoDB transaction**: it happens completely or not at all. A claim submitted while its report is being closed or deleted is refused with 409. Conditional status filters and partial unique indexes stop two concurrent approvals. Photos currently use local disk, so a production host needs a persistent volume.

## Run locally

Requirements: **Node.js 22**, npm and MongoDB **running as a replica set** for normal development, because claim actions use transactions. MongoDB Atlas (including the free tier) already is one. For a local `mongod`, start it with `--replSet rs0` and run `rs.initiate()` once in `mongosh`. The server refuses to start against a standalone instance and explains why. On Windows PowerShell, use `Copy-Item` in place of `cp`.

```bash
cd server
cp .env.example .env
# Set MONGODB_URI, JWT_SECRET (at least 32 random characters), and CLIENT_ORIGIN.
npm ci
npm run dev
```

In another terminal:

```bash
cd client
cp .env.example .env
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/uploads` to `http://localhost:5000`. The API health checks are `/api/health` and `/api/health/ready`. The only client variable is optional `VITE_API_BASE_URL` (default `/api`); keep it relative for same-origin deployment.

`server/.env.example` documents `NODE_ENV`, `PORT`, `MONGODB_URI`, `JWT_SECRET`, `SESSION_TTL_HOURS`, `CLIENT_ORIGIN`, `COOKIE_SAME_SITE`, `BCRYPT_ROUNDS`, `UPLOAD_DIR`, `TRUST_PROXY` and rate limits. Keep real values in the host's secret settings or an ignored `.env` file. Start MongoDB before the normal server. Mongoose creates indexes on connection; the suites explicitly sync them for index tests.

### Synthetic demo

From `server/`, run `npm run demo` to start a **local-only** API on port 5000 with an isolated in-memory `lostory_demo` database, three synthetic users, eight reports and six generated item photos. The login emails are `demo-finder@example.com`, `demo-owner@example.com` and `demo-neighbor@example.com`; the default local demo password is `LostoryDemoOnly2026!`. Set `DEMO_PASSWORD` to override it. Start the client separately with `npm run dev`. This data disappears when the demo process stops. Photo sources and seed policy are documented in [demo/README.md](demo/README.md).

For a persistent **dedicated** demo database, point `server/.env` at a MongoDB database named exactly `lostory_demo`, set `DEMO_PASSWORD`, and run `npm run seed:demo`. The command refuses any other database name and can be rerun without duplicating reports. Automated test fixtures remain under `server/tests/fixtures/`.

## Tests and build

```bash
cd server && npm run lint && npm test
cd ../client && npm run lint && npm test && npm run build
```

For the real browser workflow, start `npm run demo` in `server/` and `npm run dev` in `client/`, then run `cd qa && npm ci && npm run e2e` with Google Chrome installed. Playwright is a QA-only dependency. The script creates disposable records in the dedicated demo database.

**Last full verification on `feat/integration` (2026-12-13):** server lint clean, 107 passed and 1 skipped (the shutdown test runs only on Linux CI); client lint clean, 28/28; build OK; production smoke 6/6; Chrome workflow 13/13 with three users; axe WCAG 2.2 A/AA clean; no overflow at seven widths. Details: [testing](docs/testing.md#final-v21-integration-claude-code-2026-12-13).

**Later local regression check (2026-12-14):** after fixing a protected-route logout redirect, server lint and 107 tests passed with one Windows skip; client lint and 29 tests passed; production build and smoke 6/6 passed. The first concurrent client run had one transient matching assertion failure; its focused rerun and the subsequent full 29-test run passed. Final-head CI and browser verification remain release gates.

Server tests use a throwaway single-node `mongodb-memory-server` replica set and need no external MongoDB. Client tests use jsdom and mocked API calls, so they are **component tests**. `cd qa && node a11y.mjs` runs an axe WCAG 2.2 AA audit against a running app. See [recorded verification and limits](docs/testing.md) and the [overhaul audit](docs/overhaul-audit.md).

## Deployment

Build the client with `cd client && npm ci && npm run build`, then install the server with `cd server && npm ci --omit=dev`. Start `server/src/server.js` with `NODE_ENV=production`. In production, Express serves `client/dist`, `/api` and `/uploads` from the same origin and returns `index.html` for browser SPA routes. Put a TLS reverse proxy in front, set `CLIENT_ORIGIN` to the exact HTTPS site origin, `TRUST_PROXY` to the number of trusted proxies, a strong `JWT_SECRET`, and `UPLOAD_DIR` to a mounted persistent directory. Use a private MongoDB instance or Atlas connection string in the host's secret manager. Do not put credentials in `VITE_*` variables. The deployment procedure and smoke checks are in [docs/deployment.md](docs/deployment.md).

No public hosted deployment has been verified yet.

## Product decisions and next steps

The app calculates deterministic matches on request so every score can be explained without an external model. A claim still requires private human evidence and finder approval. MongoDB transactions keep related claim and report transitions consistent, while conditional updates and indexes handle concurrent decisions. The current lexical matcher has no synonyms or geographic distance; those are sensible future improvements after the core workflow is verified. Persistent object storage and an outbox for post-commit notifications would make hosting more robust.

## Known limits

- Local photo storage requires a persistent mounted volume in production; it is not suitable for an ephemeral filesystem.
- Matching is lexical and uses city/area text rather than geographic distance or synonyms.
- Claims use text evidence only. Recovery is confirmed by a participant; there is no external identity verification.
- MongoDB must run as a replica set (Atlas, or a local `--replSet`), because claim actions use transactions.
- Photos are served at their uploaded size; there are no thumbnails yet. The header uses the original 1.1 MB logo, which is kept byte-for-byte.
- Notifications are written after the claim transaction commits, so a crash at that moment can lose an alert. Claim and report state stays consistent.
- Closing a report hides the report, but its photos are still served publicly at their URLs (random 128-bit file names, no authentication). Anyone who saved a photo URL can still open it. Earlier notifications also keep the report's title.
- Passwords are limited to 72 bytes. Accounts created before this rule (limit was 72 *characters*) still log in, but a multi-byte password longer than 72 bytes is compared only up to byte 72. There is no password-change endpoint yet, so a database that holds such older accounts needs an operator-led password reset before production use. A fresh production database is not affected.
- In production, `CLIENT_ORIGIN` must be set explicitly; the server will not start without it.
- The API rate limit is per IP. Raise `RATE_LIMIT_MAX` if many users share one address (for example a campus NAT).

## AI disclosure

- **Logo:** `branding/lostory-logo.png` is AI-generated. Its PNG metadata carries an OpenAI C2PA provenance manifest. It is used unchanged (verified by SHA-256) and has not been redrawn, cropped or regenerated.
- **Demo photos:** the six item photos in `demo/photos/` were generated for the synthetic demo dataset. They are not photographs of real items ([details](demo/README.md)).
- **Code and documents:** written with AI coding assistants (Claude Code, OpenAI Codex, Google Gemini) under Bhavya's direction, as described below. The matching engine is deterministic rule-based scoring. It is not machine learning and does not call any external AI service.

## Assessment and contributors

Bhavya Chauhan is the developer and reviewer. Claude Code contributed backend and architecture work, Gemini the client and browser QA, and Codex community endpoints, CI and integration. **The current [Code0 usage log](CODE0_USAGE.md) documents no completed activities or independent verification by Bhavya; all five checkpoints are pending.** An earlier project status note reports that an Activity 1 source review was delivered, but its prompt, output and verification are absent from the log, so it is not counted as completed assessment evidence. Only Bhavya updates that log after genuine sessions. [Interview preparation](INTERVIEW_PREPARATION.md) maps design answers to source code.
