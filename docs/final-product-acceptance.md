# Lostory — Final Product QA & Acceptance Report

**Verified Branch & Commit:** `origin/feat/integration` @ `b4090a3` (`b4090a31d0cd82e298a6811057572248988144aa`)  
**Acceptance Branch & Worktree:** `audit/final-product-acceptance` (`E:\Lostory\worktrees\final-product-qa`)  
**Reference Integration PR:** [#7 (`feat/integration` → `main`)](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/7)  
**Date:** December 14, 2026

---

## 1. Executive Summary & Environment

Read-only verification and full 3-user browser QA ran cleanly against `origin/feat/integration` (`b4090a3`) in an isolated worktree using an isolated `MongoMemoryReplSet` backend (`scripts/run-demo.js` on port `5305`) proxied via `vite preview` (`port 4175`, `LOSTORY_API_URL=http://127.0.0.1:5305`), alongside separate `server` `smoke:production` single-origin verification.

- **No source files under `client/src/`, `server/`, or Code0-reserved boundaries were modified.** *(Integration note: historical PR #10 was closed as superseded with its commits integrated into `feat/integration` via `3091ae8` alongside PR #8 and PR #9.)*
- **Automated Suites & Smoke:** Server lint clean (`107 passed, 1 skipped` Linux-only shutdown test); Client lint clean (`28/28` tests across 9 files); Vite production build succeeded (`398.51 kB` / `126.67 kB` gzip entry JS); `smoke:production` (`6/6` checks passed).
- **Existing E2E Suite (`qa/browser-workflow.mjs`) on `b4090a3`:** **`13 / 13` checkpoints passed** against live `npm run demo` + `vite preview`.
- **Independent 3-User Chromium QA (`run-final-qa.mjs`):** **`17 / 17` QA checkpoints passed**, covering end-to-end registration, login error handling, report/photo CRUD, deterministic matching, rival claim rejection, third-user privacy isolation, approval & recovery transaction sync, dashboard, notifications, feed/follow, responsive layouts (`320–1440 px`, `0` overflows, `0` broken images), API 500 retry + 404 UI, and `10 / 10` `axe-core` WCAG 2.2 A/AA scans (`0` violations).
- **Confirmed Defect Reported Immediately to Codex on PR #7:** **`DEF-01` (`P1`)** — logging out while viewing a protected route leaves `history.state.usr.from` pointing at the outgoing user's protected path, redirecting a subsequent login on that tab to a `403` access error screen ([PR #7 comment](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/7#issuecomment-7680078733)).

---

## 2. Automated Verification (`b4090a3`)

| Package | Command | Result |
| --- | --- | --- |
| `server/` | `npm run lint` | Clean (`0` errors) |
| `server/` | `npm test` | `10` files passed, `1` skipped (`shutdown.test.js` Linux-only); **`107 passed, 1 skipped`** (`108` total) |
| `client/` | `npm run lint` | Clean (`0` errors) |
| `client/` | `npm test` | `9` test files, **`28 / 28` tests passed** |
| `client/` | `npm run build` | Succeeded in `3.54s` (`2368` modules); `dist/index.html` `0.67 kB` (`0.40 kB` gzip), `dist/assets/index-D8anhCJt.css` `31.88 kB` (`7.06 kB` gzip), `dist/assets/index-lTT1ggm9.js` `398.51 kB` (`126.67 kB` gzip) |
| `server/` | `npm run smoke:production` | **`6 / 6` checks passed** (SPA `/`, nested SPA routes, `/api/unknown` JSON 404, `/uploads/unknown` JSON 404, `/assets/*` immutable caching, uncached HTML shell) |
| `qa/` | `node browser-workflow.mjs` | **`13 / 13` checkpoints passed** (`demo-finder`, `demo-owner`, synthetic third user; JPEG+PNG upload/edit, reject+approve, recovery, feed/follow, 0 page errors) |

### Official Assets Byte-for-Byte Integrity (SHA-256)
- `branding/lostory-logo.png`: `E4C62849A63C20878126860AAA61668B4CB5EC7D2ED9374339A0ABEA901C96CB` (unchanged)
- `client/public/lostory-logo.png`: `E4C62849A63C20878126860AAA61668B4CB5EC7D2ED9374339A0ABEA901C96CB` (unchanged)
- `docs/assets/lostory-architecture.png`: `E4AB35F32DAEF398308259BA4946910CDDFDED3764852BF5CA6619BA60DD15BA` (unchanged)

---

## 3. Three-Account Browser QA Matrix

QA executed cleanly across three freshly registered synthetic accounts (`@example.com`):
- **Account A (Finder / Helper):** `Kabir Deshmukh` (`kabir.qa.57256@example.com`)
- **Account B (Owner):** `Aarav Kulkarni` (`aarav.qa.57256@example.com`)
- **Account C (Third Party / Privacy & Rejection Test):** `Meera Nair` (`meera.qa.57256@example.com`)

| Workflow Area | Scenario Tested | Result |
| --- | --- | --- |
| **Guards & Auth Errors** | Visiting `/reports/new` anonymously redirects to `/login`; anonymous `GET /api/dashboard` returns `401`. Submitting wrong credentials surfaces `Sign in failed: Incorrect email or password`. | **PASS** |
| **Registration & Session** | All 3 synthetic users registered via `/register`; hard reload restored `GET /api/auth/me` (`200`) via `httpOnly` cookie; login and logout succeeded. *(See `DEF-01` below for logout-from-protected-route redirect nuance.)* | **PASS** |
| **Found Reports & Multi-Photo Upload** | Kabir created two Found reports uploading both `.jpg` and `.png` demo files (`2` thumbnails rendered, all images decoded with `naturalWidth > 0`). | **PASS** |
| **Profiles & Community Feed** | Kabir edited location (`Deccan Gymkhana, Pune`) and bio; Aarav followed Kabir (`POST /api/users/:id/follow`), verified live reports on `/feed`, later checked `Recovery history`, and unfollowed (`DELETE /api/users/:id/follow`). | **PASS** |
| **Search, Filtering & Mobile Drawer** | Filtered `/reports` by keyword, city, and type, reset back cleanly; verified `@320px` collapsed filter height (`148 px`) and `@390px` expandable `Filters` toggle. | **PASS** |
| **Lost Creation & Edit Photo Swap** | Aarav posted a Lost report with JPEG photo, then edited description and deleted/replaced photo with PNG via `"Save changes & upload 1 photo"` (`PATCH` + `POST /photos` sequentially). | **PASS** |
| **Intelligent Matching** | Detail view displayed ranked match candidates (`89% similarity` with Kabir's found wallet), 5-signal weights/reasons, and disclaimer (`"Similarity is a suggestion, not proof of ownership."`). Clicking `Inspect & claim match →` forwarded `?lostReportId=` and pre-selected Aarav's lost report. | **PASS** |
| **Validation Accessibility** | Submitting `< 20` char proof set `aria-invalid="true"` with `aria-describedby` linked directly to `#claim-evidence-error`. | **PASS** |
| **Private Claim & 3rd-User Privacy** | Aarav submitted private claim proof. Unrelated Account C (`Meera`) could **not** view evidence on page DOM, `GET /api/reports/:foundId` response, `GET /api/claims/:claimId` (`404`), or `GET /api/reports/:foundId/claims` (`403`). | **PASS** |
| **API Failure Recovery & Modals** | Mocked `GET /api/feed` HTTP `500` rendered `ErrorBanner` + `Try again` recovery cleanly; `/route-does-not-exist-qa` showed `Page not found`. On delayed status change inside `ConfirmDialog`, body overflow stayed `hidden` and `Tab` focus remained inside the modal across disabled states. *(Note `DEF-02` `409` console trace on Close.)* | **PASS** |
| **Notifications & Approval/Rejection** | Kabir viewed match, follower, and claim notifications, marked single + all notifications read. Rejected Meera's rival claim (Meera received `claim_rejected` alert); approved Aarav's claim via `ConfirmDialog`. | **PASS** |
| **Recovery Confirmation & Dashboard** | Aarav confirmed recovery on `/claims`; claim and both linked reports became `Recovered`; Dashboard KPI updated (`Recovered 1`). | **PASS** |

---

## 4. Responsive Layout & Automated Accessibility Verification

- **Viewport Widths Checked:** `320 px` (`Landing`, `Reports`), `390 px` (`Landing`, `Reports`, `Filters Expanded`, `Report Detail`), `768 px` (`Landing`), `1024 px` (`Landing`), and `1440 px` (`Landing`).
  - Horizontal overflow: **`0 / 9`** layout checks (`scrollWidth === innerWidth`).
  - Broken report/gallery images: **`0 / 9`** (`brokenImgs: []`).
- **Automated `axe-core` WCAG 2.2 A/AA Scans (`@axe-core/playwright` v4.14.1, tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`):**
  - Scanned `10` key screens across desktop (`1440×900`) and mobile (`390×844`): Landing (desktop & mobile), Login, Community Feed, Browse Reports (mobile), Create Report, Report Detail + Matches (desktop & mobile), Finder Claims Review, and Dashboard.
  - Result: **`0` violations across `10 / 10` scans**. *(Automated scans detect static rule compliance only; physical touch-device interactions and manual assistive-technology screen-reader verification were not executed.)*

---

## 5. Confirmed Defects & Minor Observations (`b4090a3`)

| ID | Severity | Area | Confirmed Finding & Impact | Reporting / Fix Status |
| --- | --- | --- | --- | --- |
| `DEF-01` | **P1** (Multi-user / Demo switcher) | `Navbar.jsx` + `ProtectedRoute.jsx` | Signing out via header `"Sign out"` while on a protected route (e.g., `/reports/:foundId/claims`) sets `AUTH_QUERY_KEY` to `null` before `navigate('/')` runs. `ProtectedRoute` mounts `<Navigate to="/login" replace state={{ from: location }} />`, dropping Account A on `/login` with Account A's protected URL saved in `history.state.usr.from`. When Account B signs in immediately from `/login`, `LoginPage` redirects Account B to Account A's route (`403 Finder access required`). | Reported to Codex on [PR #7 (`#issuecomment-7680078733`)](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/7#issuecomment-7680078733); source untouched here. |
| `DEF-02` | **P3** (Console noise) | `ReportDetailPage.jsx` / `MatchesPanel.jsx` | Closing a report invalidates queries concurrently before `report.status` finishes transitioning from `'open'` to `'closed'`, causing 1 background `GET /api/reports/:id/matches 409 (Conflict)` console message before `MatchesPanel` unmounts into its closed state notice. No UI breakage observed. | Reported to Codex on PR #7. |
| `OBS-01` | **P3** (Visual polish) | `ClaimsPage.jsx` / `ClaimCard.jsx` | When a claim and its found report are both `recovered`, `ClaimsPage` renders two adjacent green `Recovered` badges (`ClaimStatusBadge` + `ReportStatusBadge`) on the card (unlike `ReportClaimsPage`, which uses `compactReportContext`). Seen in `06c-recovery-confirmed.png`. | Documented for optional post-release cleanup. |

---

## 6. Release Submission Screenshot Gallery (`docs/assets/final-release/`)

All 14 captures below use synthetic accounts and sample demo photographs (`demo/photos/`), scrolled and verified cleanly without placeholder blanks or real private data:

| Area | Screenshot | What It Shows |
| --- | --- | --- |
| 1. Landing | [`01-landing-desktop.png`](assets/final-release/01-landing-desktop.png) | Branded hero, 3-step recovery workflow card, CTAs, 6 open cards with photos |
| 2. Authentication | [`02-authentication.png`](assets/final-release/02-authentication.png) | Login view showing clean `ErrorBanner` response to invalid credentials (`401`) |
| 3. Browse Reports | [`03-browse-reports.png`](assets/final-release/03-browse-reports.png) | Multi-filter search grid (`10` open reports, active nav highlight, `16:10` frames) |
| 4. Report Creation | [`04-report-creation.png`](assets/final-release/04-report-creation.png) | Lost wallet form populated with image preview (`wallet.jpg`, `324 KB`) before submit |
| 5. Intelligent Matching | [`05-intelligent-matching.png`](assets/final-release/05-intelligent-matching.png) | `89% similarity` breakdown across all 5 weighted signals, disclaimer, and match link |
| 6a. Claim Submitted | [`06a-ownership-claim-submitted.png`](assets/final-release/06a-ownership-claim-submitted.png) | Found report detail after Aarav submits private claim with success feedback |
| 6b. Finder Review | [`06b-finder-claim-review.png`](assets/final-release/06b-finder-claim-review.png) | Kabir's compact claims view comparing Meera's rival claim and Aarav's linked claim |
| 6c. Recovery Confirmed | [`06c-recovery-confirmed.png`](assets/final-release/06c-recovery-confirmed.png) | Aarav's claims tab showing mutual `"Recovery confirmed!"` state |
| 7. Dashboard | [`07-dashboard.png`](assets/final-release/07-dashboard.png) | Real-API account KPI summary (`Recovered 1`), recent reports, and alert preview |
| 8a. Community Feed | [`08-community-feed.png`](assets/final-release/08-community-feed.png) | Following feed displaying Kabir's active reports live |
| 8b. User Profile | [`08b-user-profile.png`](assets/final-release/08b-user-profile.png) | Public profile showing bio, Pune location, followers/following counters, and open reports |
| 9a. Mobile Landing | [`09a-mobile-landing.png`](assets/final-release/09a-mobile-landing.png) | `390×844` mobile header drawer toggle, stacked CTAs, and single-column cards |
| 9b. Mobile Browse | [`09b-mobile-browse.png`](assets/final-release/09b-mobile-browse.png) | `390×844` browse view with `148 px` compact filter bar (`Filters` toggle) |
| 9c. Mobile Report Detail | [`09c-mobile-report-detail.png`](assets/final-release/09c-mobile-report-detail.png) | `390×844` mobile report detail with gallery switcher and `Recovered` metadata |

---

## 7. Release Decision & Sign-Off Gates

- **Core Product Assessment:** Functional recovery flows, privacy boundaries, transaction consistency, matching accuracy, and accessibility scans are verified working on `origin/feat/integration` (`b4090a3`), **pending:**
  1. Codex patch/decision on **`DEF-01`** (`Navbar` sign-out redirect race on protected routes, important if two accounts switch in one browser tab during live presentation).
  2. Bhavya's completion and independent verification of **Code0 Activities 1–3** (`CODE0_USAGE.md`).
  3. **Production hosting verification** (MongoDB Atlas replica set, HTTPS, explicit `CLIENT_ORIGIN`, persistent upload volume smoke test).
  4. Explicit final approval before any merge into `main`.
