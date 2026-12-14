# Lostory — 4-Minute Assessment Demonstration Script

**Target Build:** `feat/integration` (`b4090a3`) · **Recommended Setup:** Pre-start API & client locally and keep two browser windows (or use incognito for Account B) ready.

> **Important Presenter Note (`b4090a3`):** If demonstrating single-browser switching between Finder and Owner, navigate to Home (`/`) or `Browse reports` *before* clicking **Sign out** from `/reports/:id/claims` (see Defect `DEF-01` logged on PR #7), or simply keep Finder (`Kabir`) in Chrome Normal and Owner (`Aarav`) in Chrome Incognito. Two browser windows also demonstrate cross-user real-time privacy and notification updates more naturally.

---

## 0:00 – 0:45 | Problem Statement, Product Vision & MERN Architecture
**Screen:** Public Landing (`/`) — [01-landing-desktop.png](assets/final-release/01-landing-desktop.png)

1. **Problem Statement:** Standard lost-and-found WhatsApp groups and social bulletin boards suffer from noisy unstructured posts, zero systematic matching, accidental leakage of personal phone/email contacts, and no private mechanism to verify real ownership before handing over belongings.
2. **Product Functionality:** Introduce Lostory (*"Every lost item has a story"*): structured community lost-and-found recovery combining weighted explainable matching, private ownership claims, alerts, community profiles/feeds, and mutually confirmed recoveries.
3. **Walk the 3-step Hero Workflow:**
   - **1. Structured public report:** Item details, category, area, date, and up to 4 validated photos—never exposing emails or secret identifiers publicly.
   - **2. Transparent match ranking:** Deterministic weighted scoring with human-readable reasons.
   - **3. Private verification & recovery:** Ownership proof stays visible strictly to claimant and finder until mutual recovery confirmation.
4. **MERN Architecture (5 strict vertical layers from `docs/assets/lostory-architecture.png`):**
   - **Layer 1 (Presentation):** React 19, Vite (route-split chunks), Tailwind CSS v4, responsive down to 320px.
   - **Layer 2 (API Communication):** One shared Axios instance (`withCredentials: true`) + TanStack Query hooks.
   - **Layer 3 (Backend Application):** Express 5 REST API, JWT `httpOnly` cookie session, Zod input validation, Helmet, rate limiting.
   - **Layer 4 (Business Logic):** Deterministic matching engine, transactional claims workflow, notification delivery, community feed/profiles.
   - **Layer 5 (Database):** MongoDB replica set + Mongoose compound and partial unique indexes.

---

## 0:45 – 1:40 | Posting, Discovery & Photo Validation (`Account A: Finder` & `Browse`)
**Screens:** Create Report & Browse (`/reports`) — [03-browse-reports.png](assets/final-release/03-browse-reports.png), [09b-mobile-browse.png](assets/final-release/09b-mobile-browse.png)

1. Point out **Browse reports** (`GET /api/reports`): keyword text search (`title` weighted 3×), category, colour, city, report type, status, and URL-synced pagination backed by a compound index (`{ status, type, category, eventDate }`). Show how mobile collapses secondary filters cleanly into the `Filters` drawer so cards remain above the fold.
2. Briefly note **Account A (`Kabir`)** has posted a **Found** wallet report (*"Tan stitched leather wallet found at library gate"*) with JPEG/PNG uploads validated server-side by **MIME allow-list + file-signature (magic-byte) checks**, stored under random 128-bit hex filenames.

---

## 1:40 – 2:35 | Creating a Lost Report & Intelligent Matching (`Account B: Owner`)
**Screens:** Create Report (`/reports/new?type=lost`) & Report Detail Matches — [04-report-creation.png](assets/final-release/04-report-creation.png), [05-intelligent-matching.png](assets/final-release/05-intelligent-matching.png)

1. In Window B (**Account B: `Aarav`**), post the corresponding **Lost** item (*"Brown stitched leather wallet lost near library gate"*) or open the created detail view.
2. Scroll to **Suggested matches** (`GET /api/reports/:id/matches`):
   - Explain the deterministic **weighted scoring formula**:
     `Category (25%) + Description Keywords (30%) + Location (20%) + Date Proximity (15%) + Colour (10%)`.
   - Highlight built-in edge handling: accent-insensitive & stemmed keyword matching, floor of 4 on keyword denominator so single-word descriptions cannot reach 100%, neutral `0.5` for omitted colour, compatible-category pre-filtering, and automatic `potential_match` alerts at **≥ 60%** (deduplicated via a partial unique index).
   - Point directly to the disclaimer: ***"Similarity is a suggestion, not proof of ownership."***
3. Click **`Inspect & claim match →`**: links directly to Kabir's Found report with `?lostReportId=` pre-selected in the claim form (after client + server verify ownership of that open lost report).

---

## 2:35 – 3:35 | Private Ownership Claims, Privacy Isolation & Recovery Confirmation
**Screens:** Claim Submission, Finder Review, Recovery Confirmed — [06a-ownership-claim-submitted.png](assets/final-release/06a-ownership-claim-submitted.png), [06b-finder-claim-review.png](assets/final-release/06b-finder-claim-review.png), [06c-recovery-confirmed.png](assets/final-release/06c-recovery-confirmed.png)

1. **Owner (`Aarav`)** submits private proof (`20–2000` chars) that only the real owner would know.
2. **Privacy & Auth Guarantees:** Explain that third users visiting the same item page—or calling `GET /api/claims/:id` or `GET /api/reports/:id/claims`—never receive `evidence` (`404`/`403`), verified across both API tests and multi-user browser tests.
3. Switch to Window A (**Finder: `Kabir`**) → open **Notifications** and **Review ownership claims**:
   - Note that competing inaccurate claims can be rejected (sending a `claim_rejected` notification) and verified claims approved.
   - Click **Approve claim** inside the keyboard-trapped, scroll-locked `ConfirmDialog`.
   - Explain backend **data consistency**: approve, cancel, recovery, and status closures run inside **MongoDB replica-set transactions** alongside conditional status updates and partial unique indexes (`{ report, claimant }` active uniqueness and `{ report }` single-approved-claim uniqueness).
4. Switch back to **Owner (`Aarav`)** → **Claims** → **Confirm recovery**:
   - In one transaction, both the claim, the found report, and Aarav's linked lost report transition to **`Recovered`**, rejecting any rival pending claims automatically.

---

## 3:35 – 4:30 | Dashboard, Community Feed, Security, Testing & Known Limitations
**Screens:** Dashboard (`/dashboard`), Following Feed (`/feed`), Profile — [07-dashboard.png](assets/final-release/07-dashboard.png), [08-community-feed.png](assets/final-release/08-community-feed.png)

1. Open **Dashboard** (shows real backend aggregate counts including the updated `Recovered` item count) and **Following feed** / **Profile** (`Open reports` vs `Recovery history`, follow/unfollow graph).
2. Summarize **Security:**
   - **Auth & Sessions:** `bcryptjs` (cost 12, 72-byte ceiling enforced cleanly), uniform `INVALID_CREDENTIALS` error to avoid account enumeration, `JWT` in `httpOnly` `SameSite=Lax` cookie re-validated per request against DB.
   - **Request Protection:** Express 5 query parser prevents nested operator payloads; Zod schemas coerce and strip fields; CSRF `crossSite.js` rejects untrusted cross-site mutations (`403 CROSS_SITE_REQUEST`); rate limiters guard API and auth routes.
3. Summarize **Testing & QA Verification (`feat/integration @ b4090a3`):**
   - **Server:** ESLint clean, `107` passed / `1` Linux-only shutdown test skipped on Windows (`108/108` passes in CI Linux).
   - **Client:** ESLint clean, `28/28` Vitest + React Testing Library tests passing, route-split Vite build clean.
   - **Browser & Accessibility:** `smoke:production` `6/6`, existing `qa/browser-workflow.mjs` `13/13` checkpoints, extended 3-user Playwright QA `17/17` checkpoints, `0` horizontal overflows (`320–1440 px`), and `10/10` `axe-core` WCAG 2.2 A/AA scans with zero violations.
4. State **Known Limitations & Release Gates:**
   - **MongoDB Replica Set Required:** Claim and status transactions require a replica set (Atlas or local `MongoMemoryReplSet`); standalone `mongod` fails startup intentionally.
   - **Local Disk Photos & URL Scope:** Uploads write to local disk (persistent disk/volume needed in hosting); closing a report hides the listing from browse/matching, though existing random-hex `/uploads/*` URLs remain fetchable if directly known.
   - **Deterministic Lexical Matching:** Compares normalized terms and city/area overlap without external AI synonyms or map-coordinate radius search; candidate cap is 300.
   - **Post-Commit Notifications & Text Claims:** Notifications are written right after transactions commit and retain initial report titles; claim evidence is text-only and recovery relies on participant confirmation.
   - **Open Pre-Submission Gates:** `DEF-01` logout-from-protected-route redirect nuance (`PR #7`), Code0 Activities 1–3 verification, and hosted production deployment checks.
