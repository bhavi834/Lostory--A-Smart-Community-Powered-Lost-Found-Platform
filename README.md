<p align="center"><img src="branding/lostory-logo.png" alt="Lostory official logo" width="420"></p>

# Lostory

Lostory is a community lost and found application built by **Bhavya Chauhan** for the **Frigga Cloud Labs Software Developer Intern Technical Assessment**. It lets people publish lost and found reports, discover plausible matches, and handle ownership privately before confirming recovery.

Missing items are often posted across disconnected channels. A useful lead can be buried, and a public description alone should not establish ownership. Lostory combines searchable reports and explained suggestions with a private claim that only the finder and claimant can inspect.

## Application screenshots

These are captures of the running application with **synthetic demonstration accounts and reports**. Item photos were generated for the demo; no claim evidence is shown. The original Gemini QA captures retained in [`docs/screenshots/`](docs/screenshots/) are also genuine. The claim review capture was excluded because it displayed private evidence.

| Browse with item photos | Report and explained match |
|---|---|
| ![Browse reports with demo photos](docs/screenshots/21-demo-browse.png) | ![Wallet report and matching result](docs/screenshots/22-demo-matching.png) |

| Dashboard | Mobile discovery |
|---|---|
| ![Dashboard with synthetic data](docs/screenshots/23-demo-dashboard.png) | ![Mobile report discovery](docs/screenshots/24-demo-mobile-browse.png) |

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

### Matching

The score is `25% category + 30% keywords + 20% location + 15% date proximity + 10% colour`. It is calculated when requested from open, compatible reports of the opposite type, excluding the same owner. Each signal has a reason in the response. A score suggests a lead; it does not prove ownership. The full formula, candidate limits and date rules are in [the architecture document](docs/architecture.md#6-matching-engine).

### Security and privacy

Passwords are bcrypt hashed. The signed JWT is sent in an httpOnly cookie with `SameSite=Lax` by default and `Secure` in production. Auth routes have a tighter rate limit. Zod validates input, upload signatures and sizes are checked, and Helmet sets security headers. Claim evidence is returned only through authorized claim endpoints to the finder and claimant; other authenticated users receive 404 for a claim they do not own. Conditional report updates and MongoDB partial unique indexes protect claim approval consistency. Photos currently use local disk, so a production host needs a persistent volume.

## Run locally

Requirements: **Node.js 22**, npm and MongoDB for normal development. On Windows PowerShell, use `Copy-Item` in place of `cp`.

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

Server tests use a throwaway `mongodb-memory-server` database and need no external MongoDB. Client tests use jsdom and mocked API calls, so they are **component tests**. See [recorded verification and limits](docs/testing.md).

## Deployment

Build the client with `cd client && npm ci && npm run build`, then install the server with `cd server && npm ci --omit=dev`. Start `server/src/server.js` with `NODE_ENV=production`. In production, Express serves `client/dist`, `/api` and `/uploads` from the same origin and returns `index.html` for browser SPA routes. Put a TLS reverse proxy in front, set `CLIENT_ORIGIN` to the exact HTTPS site origin, `TRUST_PROXY` to the number of trusted proxies, a strong `JWT_SECRET`, and `UPLOAD_DIR` to a mounted persistent directory. Use a private MongoDB instance or Atlas connection string in the host's secret manager. Do not put credentials in `VITE_*` variables. The deployment procedure and smoke checks are in [docs/deployment.md](docs/deployment.md).

No public hosted deployment has been verified yet.

## Known limits

- Local photo storage requires a persistent mounted volume in production; it is not suitable for an ephemeral filesystem.
- Matching is lexical and uses city/area text rather than geographic distance or synonyms.
- Claims use text evidence only. Recovery is confirmed by a participant; there is no external identity verification.
- Multi-document claim recovery uses conditional updates rather than MongoDB transactions. The single-approved-claim invariant has an atomic report update and unique-index backstop, but other multi-document writes need operational monitoring.

## Assessment and contributors

Bhavya Chauhan is the developer and reviewer. Claude Code contributed backend and architecture work, Gemini the client and browser QA, and Codex community endpoints, CI and integration. **Code0 Activity 1 source review was delivered but awaits Bhavya's independent verification. Activities 2 and 3 remain reserved for genuine Code0 sessions.** The authoritative [Code0 usage log](CODE0_USAGE.md) is written by Bhavya only after a verified session; pending entries are not claimed as completed. [Interview preparation](INTERVIEW_PREPARATION.md) maps design answers to source code.
