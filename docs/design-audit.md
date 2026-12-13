# Lostory V2 — Independent Product Experience, Accessibility & Performance Audit

**Audited Baseline:** Branch `feat/integration`, commit `c7d93b0` (`http://127.0.0.1:5173/` + synthetic seeded demo API on `http://127.0.0.1:5000`)  
**Audit Branch & Worktree:** `audit/product-experience` (`E:\Lostory\worktrees\design-audit`)  
**Auditor Role:** Senior Product Designer, UX Researcher, Frontend Architect & Accessibility Specialist  
**Date:** December 12, 2026

> **Scope & Honesty Guarantee:** Every measurement, DOM finding, HTTP status, bundle size, contrast ratio, and screenshot in this report was captured directly from the running `c7d93b0` codebase and production `vite build` output during this audit. No backend features were fabricated, no source files in Claude's active overhaul worktree (`E:\Lostory\worktrees\overhaul`) were modified, and Code0's reserved photo-upload files (`client/src/utils/reportValidation.js`, `client/src/components/reports/PhotoPicker.jsx`) were left untouched.

---

## 1. Executive Summary

The Lostory V1/integration frontend (`c7d93b0`) already establishes a solid engineering baseline: real cookie-based session restoration via `GET /api/auth/me`, route-level code splitting (`25` lazy chunks on top of a `126.15 kB` gzipped entry bundle), near-zero layout shift (`CLS = 0.0001`), accessible colour contrast across sampled text and status pills, clear matching score breakdowns with non-proof disclaimers, and strict claim-evidence privacy messaging.

However, independent visual inspection and multi-viewport testing uncovered **high-impact UX, layout, accessibility, and asset bottlenecks** that hold the product back from feeling like a flagship startup product:

1. **P0 — Inverted Mobile Detail Hierarchy (`AUD-01`):** Below `lg` (`1024px`), `ReportDetailPage` renders the photo, description, and *all* `Suggested matches` breakdown cards (`1,200+ px` tall) **above** the item's `h1` title, lost/found status badges, location, date, and `Claim this item` / `Manage report` actions ([see mobile capture](./assets/design-audit/audit-12-report-details-320.png)).
2. **P0 — Keyboard Focus Escapes `ConfirmDialog` (`AUD-02`):** `ConfirmDialog` focuses `Cancel` on open and restores focus on `Escape`, but does **not** trap `Tab` / `Shift+Tab` inside `[role="dialog"]` or lock background scrolling—pressing `Tab` twice moves focus into page header/footer links behind the backdrop.
3. **P0 — Missing `aria-describedby` Wiring on Report & Claim Forms (`AUD-03`):** While `LoginPage` and `RegisterPage` wire `aria-describedby` cleanly, `ReportForm` (`report-title`, `report-category`, `report-description`, `report-area`, `report-city`) and `ClaimSubmissionCard` (`claim-evidence`) render visible `*-hint` and `*-error` nodes with `aria-invalid="true"` yet omit `aria-describedby`.
4. **P1 — 1.05 MiB Uncropped Logo PNG & Hero Visual Redundancy (`AUD-04`, `AUD-05`):** `/lostory-logo.png` is `1,099,172 B` (`1536×1024` px with large transparent margins)—**8.8× larger than the entire gzipped JS bundle** (`124,922 B`)—and appears 3× on `/` (navbar, double-boxed hero card, and footer) without visually explaining how Lostory's matching or private claim verification works.
5. **P1 — Mobile Browse Filter Wall & `loading="lazy"` Blank Cards (`AUD-06`, `AUD-07`):** On `/reports` at `320px`, 7 stacked filter controls push the first item card below the first screen, mixing explicit form submission (`Apply search`) with instant `<select>` auto-updates, while bottom cards with `loading="lazy"` capture as empty grey boxes ([see mobile browse](./assets/design-audit/audit-04-browse-320.png)).
6. **P1 — Split Save Flow on `EditReportPage` (`AUD-08`):** `EditReportPage` places text editing (`Save changes`, which navigates away immediately on submit) above a detached `Manage photos` card, risking lost queued uploads if a user edits details and clicks `Save changes` first.
7. **P1 — Navbar Active-State Leakage (`AUD-09`):** `NavLink to="/reports"` omits `end`, leaving **Browse reports** visually highlighted active when editing your own report (`/reports/:id/edit`) or reviewing claims on an item you found (`/reports/:id/claims`).

---

## 2. Perspective Walkthrough Findings

### 2.1 First-Time Visitor
- **Landing clarity vs hero visual waste:** Copy on `/` clearly articulates Lostory's value proposition, but the right-hand hero container (`lg:col-span-5`) merely wraps the raw logo inside a bordered white box inside a grey box (`audit-01-landing-1440.png`). Because the navbar and footer already carry `/lostory-logo.png`, a first-time visitor sees the same mark three times without seeing a sample weighted match card or private verification preview.
- **CTA competition:** Every browse and dashboard view repeats a primary violet CTA (`+ Report item` in the navbar directly above `+ Report an item` on `/reports` or `+ Report lost` + `+ Report found` on `/dashboard`).
- **Tablet navigation drop-off (`768px`):** Header navigation links collapse completely into a hamburger menu below `1024px` (`lg`), leaving empty space at `768px` while the footer wraps its 3 links unevenly onto two lines ([see tablet dashboard](./assets/design-audit/audit-11-dashboard-tablet-768.png)).

### 2.2 Person Who Lost an Item
- **Discovery & exact city filter friction:** `/reports` shows `"Exact city name (e.g. Pune)"` with no quick city/neighbourhood presets, while keyword + city changes require clicking `Apply search` even though the 5 dropdowns underneath (`Report type`, `Category`, `Colour`, `Status`, `Sort by`) update the URL and query immediately on change.
- **Match-to-claim friction:** `MatchesPanel` lists promising opposite-type candidates (e.g., `96% similarity`) with a `Inspect report →` link (`/reports/:matched.id`), but does not pass `?lostReportId=<report.id>` to pre-select the user's open lost report in `ClaimSubmissionCard`'s optional `Link your lost report` dropdown.
- **Misleading profile tab label:** On `UserProfilePage`, the first tab is labelled `"Open reports"`, yet `reportsQuery` (`useReports({ owner: id, page, limit: 6 })`) queries *all* reports regardless of status rather than `status: 'open'`.

### 2.3 Person Who Found an Item
- **Claim review card clutter & duplicate context:** On `/reports/:id/claims` (`audit-18-claim-review-1440.png`, `audit-19-recovery-confirm-1440.png`), `ClaimCard` always renders both `<ClaimStatusBadge>` and `<ReportStatusBadge>` side by side (producing `[Approved] [Claim approved]` after approval), always repeats the report `<h3>` title directly beneath `"Review ownership claims / For <title>"`, and lists `"Finder: <Your Name>"` even in finder view.
- **Split edit + photo save (`EditReportPage`):** Editing report fields and managing photos are isolated into two vertical cards with separate state, banners, and actions. Clicking `Save changes` triggers navigation to `/reports/:id` and discards any queued-but-unclicked `Upload photos` files.
- **Image presentation on detail pages (`ReportDetailPage`):** Photos sit inside `aspect-[16/10]` with `object-contain bg-slate-950/5`, adding dull grey side bars to 1:1 square uploads and offering no click-to-enlarge / full-resolution inspection modal when verifying subtle scratches or bag stitching.

---

## 3. Prioritised Audit Findings Register

| ID | Priority | Category | Component / Route | Observed Issue |
| --- | --- | --- | --- | --- |
| `AUD-01` | **P0** | Mobile IA & Hierarchy | `ReportDetailPage.jsx` (`/reports/:id`) | Below `1024px`, `lg:col-span-7` (photo + description + all match cards) precedes `lg:col-span-5` (`h1`, badges, metadata, Claim/Manage CTA). |
| `AUD-02` | **P0** | Accessibility (Keyboard) | `ConfirmDialog.jsx` | No `Tab` / `Shift+Tab` focus trap (`escapedDialogOnTab: true`); no `body` scroll lock. |
| `AUD-03` | **P0** | Accessibility (Forms) | `ReportForm.jsx`, `ClaimSubmissionCard.jsx`, `FormField.jsx` | Inputs/textareas with `aria-invalid="true"` and `*-hint` / `*-error` elements lack `aria-describedby`. |
| `AUD-04` | **P1** | Performance (Asset) | `client/public/lostory-logo.png`, `Navbar.jsx`, `Footer.jsx`, `LandingPage.jsx` | Logo PNG is `1,099,172 B` (`1536×1024` with wide transparent margins), 8.8× the gzipped JS bundle, rendered at `32px–176px` tall across every page. |
| `AUD-05` | **P1** | Product Narrative & Visuals | `LandingPage.jsx` (`/`) | Hero panel frames raw static logo 3rd time on page instead of an authentic recovery/match flow showcase; adjacent duplicate CTAs across header and pages. |
| `AUD-06` | **P1** | Mobile Discovery & Filtering | `ReportsPage.jsx` (`/reports`) | 7 stacked filter controls consume the first mobile screen; mixed submit button + instant `<select>` interactions. |
| `AUD-07` | **P1** | Perceived Performance / Imagery | `ReportCard.jsx` (`/`, `/reports`, `/feed`) | `loading="lazy"` causes below-fold cards in vertical feeds to render blank surface boxes during rapid scroll/capture without eager threshold or progressive fade. |
| `AUD-08` | **P1** | Task Flow Integrity | `EditReportPage.jsx` (`/reports/:id/edit`) | `Save changes` navigates away immediately and is decoupled from the lower `Manage photos` card. |
| `AUD-09` | **P1** | Navigation State | `Navbar.jsx` (`NavLink to="/reports"`) | Missing `end` (or scoped matching) highlights **Browse reports** on `/reports/new`, `/reports/:id/edit`, and `/reports/:id/claims`. |
| `AUD-10` | **P1** | Accessibility (Headings & HTML) | `ReportsPage`, `FeedPage`, `MyReportsPage`, `UserProfilePage`, `ClaimsPage`, `ReportCard`, `ClaimCard` | Heading skip `h1 -> h3` on card lists; invalid `<dl><button>` nesting on `UserProfilePage.jsx` lines 236–260. |
| `AUD-11` | **P2** | Workflow Continuity | `MatchesPanel.jsx`, `ClaimSubmissionCard.jsx` | `MatchesPanel` `Inspect report →` lacks `?lostReportId=` query forwarding to auto-link lost report when submitting a claim. |
| `AUD-12` | **P2** | Visual Clutter / Claims UX | `ClaimCard.jsx` (`/claims`, `/reports/:id/claims`) | `[Approved] [Claim approved]` dual badge redundancy, repeated item heading on `/reports/:id/claims`, and redundant self-name display. |
| `AUD-13` | **P2** | Accessibility (Touch & Motion) | `Navbar.jsx`, `ReportsPage.jsx`, `NotificationsPage.jsx`, `ReportCard.jsx`, `index.css` | Key mobile targets are `< 44×44 px` (`Notifications` `34×34`, `Menu` `38×38`, `Show password` `40×38`, filter chips `30–34px`, inline links `16px`); zero `@media (prefers-reduced-motion: reduce)` CSS rules. |
| `AUD-14` | **P2** | Dashboard Utility | `DashboardPage.jsx` (`/dashboard`) | Five of six zeroed KPI cards give low signal for new owners; recent reports list lacks match-count/match-shortcut links; sticky/aside imbalance on `ReportDetailPage`. |
| `AUD-15` | **P2** | Profile Accuracy & Affordance | `UserProfilePage.jsx` (`/users/:id`) | Tab labelled `"Open reports"` queries unfiltered reports; clickable `Followers` / `Following` stat tiles lack visual interactive affordance. |
| `AUD-16` | **P2** | Tooling / Preview Config | `client/vite.config.js` | `preview.proxy` is omitted (`vite preview` returns `404` on `/api/auth/me` and fails image loads without manual proxy). |
| `AUD-17` | **P3** | Media Inspection & Crop | `ReportDetailPage.jsx`, `EditReportPage.jsx` | Photo viewer shows `bg-slate-950/5` side bars on square images and lacks zoom/lightbox; date input in `ReportForm` sits orphaned vs 2-column grid. |
| `AUD-18` | **P3** | Tablet Footer Alignment | `Footer.jsx` (`768px`) | Footer nav links wrap to 2 uneven lines at `768px` (`Browse reports  Report lost` / `Report found`). |

---

## 4. Genuine Current-State Visual Evidence

### 4.1 Landing, Community Browse & Mobile Layouts
- **Desktop Landing (`1440px`):** Clear headline, typography contrast, and 3-column item grid, paired with redundant hero logo card on the right.
  ![Landing Page Desktop 1440px](./assets/design-audit/audit-01-landing-1440.png)
- **Mobile Landing (`320px`):** Clean single-column stacking (`0px` overflow), though duplicate logo renders above and inside the hero box before the 3-step cards.
  ![Landing Page Mobile 320px](./assets/design-audit/audit-03-landing-320.png)
- **Desktop Community Reports (`1440px`):** Header `+ Report item` sits directly above `+ Report an item`; search row mixes explicit submit with instant `<select>` filters.
  ![Community Reports Desktop 1440px](./assets/design-audit/audit-02-browse-1440.png)
- **Mobile Community Reports (`320px`):** 7 stacked filter controls push all cards off the initial viewport; lower cards (`Wallet`) show unloaded lazy-image placeholders.
  ![Community Reports Mobile 320px](./assets/design-audit/audit-04-browse-320.png)
- **Mobile Navigation Drawer (`320px`):** Functional drawer with clear focusable actions, but top header controls measure `34×34` (`Notifications` when logged in) and `38×38` (`Menu`).
  ![Mobile Navigation Drawer 320px](./assets/design-audit/audit-05-mobile-nav-320.png)

### 4.2 Detail Page Hierarchy, Matching & Claim Submission
- **Mobile Report Details (`320px` — Critical `AUD-01`):** Users must scroll past photo, description, and *two entire multi-card match breakdowns* before reaching the report title, metadata, and `Manage report` actions.
  ![Report Details Mobile 320px](./assets/design-audit/audit-12-report-details-320.png)
- **Desktop Report Details & Matches (`1440px`):** Clean weighted match breakdowns (`96% similarity` / `42% similarity`) and visible disclaimer, with grey pillarboxes around 1:1 square image.
  ![Report Details & Matches Desktop 1440px](./assets/design-audit/audit-08-report-matches-1440.png)
- **Claim Submission & Inline Validation (`1440px`):** Notice sticky-bar context, clear lock privacy callout, inline length validation, and `Browse reports` erroneously lit active in navbar.
  ![Private Claim Submission Desktop 1440px](./assets/design-audit/audit-15-claim-submit-1440.png)

### 4.3 Claims Workflow, Notifications, Dashboard, Profile & Forms
- **My Claims (`1440px`):** Clean card separation showing linked message, locked proof box, and `Withdraw claim`.
  ![My Claims Desktop 1440px](./assets/design-audit/audit-16-my-claims-1440.png)
- **Notifications (`1440px`):** Clear unread count pill (`1`) and action link (`Review claims →`), though `Mark read` / inline link touch heights sit below `44px`.
  ![Notifications Desktop 1440px](./assets/design-audit/audit-17-notifications-1440.png)
- **Finder Claim Review & Approved State (`1440px`):** Finder sees both `Pending review` + `Open`, then `Approved` + `Claim approved` side by side alongside `Confirm recovery` and `Cancel approval`.
  ![Finder Claim Review Pending 1440px](./assets/design-audit/audit-18-claim-review-1440.png)
  ![Finder Claim Approved & Recovery CTA 1440px](./assets/design-audit/audit-19-recovery-confirm-1440.png)
- **Dashboard (`1440px` & `768px` Tablet):** Notice 6-tile KPI grid (`0` values on 5 tiles for new accounts), duplicate header/page `Report` buttons, collapsed nav at `768px`, and wrapped footer links at `768px`.
  ![Dashboard Desktop 1440px](./assets/design-audit/audit-06-dashboard-1440.png)
  ![Dashboard Tablet 768px](./assets/design-audit/audit-11-dashboard-tablet-768.png)
- **Community Following Feed & User Profile (`1440px`):** Clean feed grid; profile view exhibits `Open reports` label vs unfiltered query and button-inside-`<dl>` stats.
  ![Following Feed Desktop 1440px](./assets/design-audit/audit-07-feed-1440.png)
  ![User Profile Desktop 1440px](./assets/design-audit/audit-10-profile-1440.png)
- **Login Validation, Create & Edit Report (`1440px`):** Note `Browse reports` active highlight on create/edit routes and separate `Save changes` vs `Manage photos` card on edit.
  ![Login Validation Errors 1440px](./assets/design-audit/audit-13-login-errors-1440.png)
  ![Create Report Form 1440px](./assets/design-audit/audit-09-create-report-1440.png)
  ![Edit Report Split Save & Photos 1440px](./assets/design-audit/audit-14-edit-report-1440.png)

---

## 5. Responsive Design Audit (`320` to `1920` px)

Automated Playwright sweeps checked **84 route × viewport combinations** across `320`, `360`, `390`, `768`, `1024`, `1440`, and `1920` px (`/` , `/reports`, `/login`, `/register`, `/dashboard`, `/feed`, `/my-reports`, `/claims`, `/notifications`, `/reports/new`, `/reports/:id`, `/users/:id`).

| Width | Result Summary | Observed Issues |
| --- | --- | --- |
| **320 px** | `0` horizontal overflows (`scrollWidth === 320`); sticky header `65px`; drawer closes cleanly on route change and `Escape`. | `ReportDetailPage` stacks matches above `h1` & CTA (`AUD-01`); `/reports` filter stack fills full height (`AUD-06`); bottom `ReportCard` photos blank via `loading="lazy"` (`AUD-07`); `Notifications` (`34×34`), `Menu` (`38×38`), chips (`30–34px`), links (`16px`) are `< 44px` (`AUD-13`). |
| **360 px** | `0` horizontal overflows; legible card wrapping; readable body sizing. | Same structural stacking, filter wall height, and `< 44px` touch target sizes as `320px`. |
| **390 px** | `0` horizontal overflows; comfortable 1-column card proportions. | Same `ReportDetailPage` detail inversion and `/reports` vertical filter stack; `Show password` button (`40×38`) and filter pills remain under `44px`. |
| **768 px** | `0` horizontal overflows; KPI cards cleanly sit `3×2` (`sm:grid-cols-3`); 2-column report grids balanced. | Navbar still collapses all links into hamburger below `lg` (`1024px`) leaving wide empty header middle; `Footer` wraps 3 links onto 2 uneven rows (`Browse reports   Report lost` / `Report found`) (`AUD-18`). |
| **1024 px** | `0` horizontal overflows; `lg:flex` reveals desktop nav cleanly in 1 line (`65px` tall); `ReportDetailPage` side-by-side grid activates. | `ReportDetailPage` right `aside` (`lg:col-span-5`) is much shorter than left `lg:col-span-7` once matches load, leaving long blank right column below CTA (`audit-15`). |
| **1440 px** | `0` horizontal overflows; crisp spacing inside `max-w-6xl`. | Duplicate `+ Report item` vs page CTAs; hero right card repeats logo; `/reports/:id` right-column vertical whitespace; active `Browse reports` pill highlights erroneously on `/reports/new`, `/edit`, and `/claims`. |
| **1920 px** | `0` horizontal overflows; centred `max-w-6xl` maintains readable measure (~`1152px`). | Same structural desktop UX notes (`1440px`); subtle extra outer canvas margin around narrow `max-w-3xl` single-column pages (`/notifications`, `/claims`). |

---

## 6. Accessibility Audit (Observed vs Unverified)

### 6.1 Observed Passes (Verified in Chromium DOM / Computed Styles)
- **Form Labels:** `0` unlabeled visible inputs, selects, or textareas across all `84` audited route checks.
- **Skip Link & Landmark Structure:** `Skip to main content` link (`href="#main-content"`) exists in `AppLayout.jsx` (`17.25:1` focus contrast) alongside semantic `<header>`, `<nav aria-label="Primary">`, `<main id="main-content">`, and `<footer>`.
- **Login & Registration `aria-describedby`:** Verified live on empty submit of `/login` and `/register` (`LoginPage.jsx` lines 108 & 130 bind `login-email-error` / `login-password-error`, matching `FormField`).
- **Measured WCAG 2.1 AA Contrast (canvas-resolved `sRGB` across `oklch` + `@theme` CSS tokens):**
  - Ink on white `#161421` / `#FFFFFF`: **18.16:1** | Ink on canvas `#F8F9FC`: **17.25:1**
  - Secondary text `#474A5E` on white: **8.72:1** | on canvas: **8.28:1**
  - Muted text `#5A5E75` on white: **6.38:1**
  - Primary Violet button `#FFFFFF` on `#6947C4`: **6.37:1**
  - Brand Blue button `#FFFFFF` on `#3862D3`: **5.45:1**
  - Status Badges: `Lost` (`rgb(165,0,54)` on `rgb(255,241,242)`): **7.21:1**; `Found` (`rgb(0,96,69)` on `rgb(236,253,245)`): **7.23:1**; `Open` (`#371C67` on `rgb(238,242,255)`): **12.32:1**
  - Privacy & Match Disclaimers (`#371C67` on `rgb(244,246,255)`): **12.77:1**
  - Required indicator (`*`, `rgb(199,0,54)` on `#FFFFFF`): **6.03:1**
- **Focus Indicators:** Global `:focus-visible` rule defines `2px solid var(--color-brand-violet)` with `outline-offset: 2px` (`index.css`).

### 6.2 Observed Failures (Must Fix)
1. **Dialog Focus Escape (`ConfirmDialog.jsx`):** Live Tab test on Delete-Report dialog proved initial focus hits `Cancel`, pressing `Tab` once moves to `Delete report`, and pressing `Tab` again **escapes outside `[role="dialog"]`** (`escapedDialogOnTab: true`) onto navbar links (`Browse reports`), footer links (`Report lost`, `Report found`), `BODY`, and `Skip to main content`. Escape handling and trigger focus restoration (`Delete report`) did pass.
2. **Missing Error/Hint `aria-describedby` (`ReportForm.jsx`, `ClaimSubmissionCard.jsx`):** Live validation failures confirmed `aria-invalid="true"` is toggled *without* `aria-describedby` on `report-title`, `report-category`, `report-description`, `report-area`, `report-city`, and `claim-evidence`—leaving screen-reader users unlinked from inline error text (`"Describe your proof of ownership in at least 20 characters"` etc.) and character-counter hints.
3. **Skipped Heading Levels (`h1 -> h3`):** Detected on `/reports`, `/feed`, `/my-reports`, `/users/:id`, and claim lists (`ClaimsPage`, `ReportClaimsPage`), where `ReportCard` (`<h3>`) and `ClaimCard` (`<h3>`) render directly under `<h1>` with no intermediate `<h2>`.
4. **Invalid HTML Inside `<dl>` (`UserProfilePage.jsx` lines 236–260):** Interactive `Followers` and `Following` `<button>` elements wrap `<dt>`/`<dd>` directly inside `<dl>`, violating HTML content-model rules.
5. **Sub-44px Mobile Interactive Controls:** Measured at `320px`/`360px` on live rendered controls: `Notifications` link (`34×34`), `Open navigation menu` button (`38×38`), `Show password` button (`40×38`), `Share report` (`114×30`), `All`/`Unread only` pills (`45×32` / `107×34`), card & dashboard text actions (`Open →` `43×16`, `Inspect report →` `90×16`, `View all` `60×16`). Note WCAG 2.2 AA `2.5.8` requires `>= 24×24` px minimum (`16px`-tall bare links fail even `24×24`), while WCAG AAA / mobile ergonomics target `>= 44×44` px.
6. **No Reduced-Motion Support (`index.css` / `StateNotice.jsx`):** Compiled CSS contains `hasReducedMotionRule: false` (`0` `@media (prefers-reduced-motion: reduce)` rules), while `LoadingState` uses `animate-spin` and buttons/nav apply CSS transitions.

### 6.3 Explicitly Unverified Accessibility Areas
- Actual screen-reader navigation & live-region announcements (NVDA, JAWS, VoiceOver, TalkBack) on async match loading, `SuccessBanner`, `ErrorBanner`, and `ConfirmDialog` state changes.
- Windows High Contrast / `forced-colors: active` rendering (e.g., colour swatches, focus outlines, transparent SVG/borders).
- Manual `200%` / `400%` browser text-zoom ergonomics beyond viewport resizing down to `320px`.
- Arrow-key keyboard roving behavior inside `ClaimsPage` `role="tablist"` (`ClaimsPage.jsx` implements click handlers only, not Left/Right arrow tablist keyboard patterns).

---

## 7. Performance & Network Review (Measured)

### 7.1 Production Build (`npm run build` on `c7d93b0`)
- **Build time:** `6.54s` (`2368` modules transformed via Vite `v8.4.2`).
- **Entry Assets:**
  - `dist/index.html`: `0.67 kB` (`0.40 kB` gzip)
  - `dist/assets/index-DCNMEqNc.css`: `27.66 kB` (`6.24 kB` gzip)
  - `dist/assets/index-DpAs0Vq_.js`: `395.85 kB` (`126.15 kB` gzip; `124,922 B` encoded transfer over preview HTTP)
- **Route Splitting:** `25` additional lazy JS chunks (`ReportDetailPage` `22.02 kB` / `6.07 kB` gzip, `UserProfilePage` `10.93 kB`, `ReportForm` `10.72 kB`, `DashboardPage` `8.69 kB`, `ReportsPage` `7.58 kB`). Code splitting is well implemented.

### 7.2 Production Runtime & Transfer Payload
Measured in headless Chromium against the built `dist/` served by `vite preview` and bridged to the local API/uploads server (`:5000`):

| Metric | Measured Value (`c7d93b0`) | Assessment |
| --- | --- | --- |
| `DOMContentLoaded` (`/`) | `355 ms` | Fast |
| `Load` event (`/`) | `355 ms` | Fast |
| First Contentful Paint (`FCP`) | `556 ms` | Good |
| Largest Contentful Paint (`LCP`) | `556 ms` | Good locally (at risk on cellular due to `1.05 MiB` logo + item images) |
| Cumulative Layout Shift (`CLS`) | `0.0001` (landing & after `/reports`) | Excellent (`aspect-[16/10]` containers prevent image shift) |
| Route transition `/` → `/reports` | `691 ms` (lazy chunk + API + images) | Acceptable; limited by unoptimized item image sizes (`182–308 kB`) |
| Route transition `/reports` → `/reports/:id` | `320 ms` | Fast |
| `/lostory-logo.png` transfer | **`1,099,172 B` (~1.05 MiB)** (`1536×1024`) | **Critical Bloat (`8.8×` larger than gzipped JS bundle)** |
| Seeded demo item photos (`demo/photos`) | `182 kB – 331 kB` JPEG (`wallet.png` unused `2.79 MB`) | Moderate; thumbnail resizing/WebP missing |
| `GET /api/auth/me` on cold `/` load | `1` request (`20 ms`) | Clean — **no duplicate auth probe** |
| Raw `vite preview` `/api/auth/me` | `404` (`client/vite.config.js` lacks `preview.proxy`) | Preview tooling gap (`AUD-16`) |
| Extended automated multi-load trace | Hit `429 RATE_LIMITED` from API rate limiter when stacked across repeated browser sessions | Expected protection, but amplified by uncached reloads + 45s notification polling |

---

## 8. Non-Goals & Preserved Boundaries

- **Logo Authenticity:** All visual and optimization recommendations strictly preserve the exact existing Lostory brand artwork (`branding/lostory-logo.png`, `client/public/lostory-logo.png`). No alternate logo may be generated; weight reduction should only use lossless/trimmed PNG/WebP variants of the *identical* artwork for small header/footer placements while preserving the master PNG in `branding/`.
- **Code0 Reserved Activity:** Do not duplicate, preempt, or alter Code0's reserved photo-upload enhancement boundary (`client/src/utils/reportValidation.js`, `client/src/components/reports/PhotoPicker.jsx`).
- **Backend Boundaries:** Recommendations assume existing documented backend API contracts (`origin/feat/matching-engine` / `c7d93b0`) unless explicitly called out as optional enhancements.
