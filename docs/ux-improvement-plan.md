# Lostory V2 — UX Improvement Plan & Implementation Handoff

**Audit Inputs:** [design-audit.md](./design-audit.md), [design-system.md](./design-system.md)  
**Baseline Audited:** Branch `feat/integration`, commit `c7d93b0`  
**Owner Guidance:** Prepared for Claude Code's comprehensive V2 overhaul; **zero edits** applied on `audit/product-experience` to application source files or Code0's reserved photo-upload files.

---

## 1. Reserved & Protected Boundaries

1. **Code0 Reserved Activity (DO NOT MODIFY):**
   - `client/src/utils/reportValidation.js`
   - `client/src/components/reports/PhotoPicker.jsx`
   - Any layout improvements around `CreateReportPage.jsx` and `EditReportPage.jsx` must integrate cleanly around `<PhotoPicker />` props without preempting Code0's duplicate-photo detection or photo-reordering tasks.
2. **Official Branding Asset:**
   - `branding/lostory-logo.png` must remain unmodified.
   - Any header/footer web optimization of `client/public/lostory-logo.png` must be purely lossless crop/compression (`< 40 kB`) derived directly from the identical artwork—no redesigned marks or AI icons.
3. **Backend Honesty & Privacy:**
   - Keep `"Similarity is a suggestion, not proof of ownership."` visible wherever match scores render.
   - Never reveal `claim.evidence` or `claim.reviewNote` to unauthorized users or public routes.

---

## 2. Prioritised Implementation Roadmap

### Phase 1 (P0): Mobile Detail Hierarchy & Critical Accessibility Fixes

#### UX-01 — Fix `ReportDetailPage` Mobile Reading & Action Order (`AUD-01`)
- **Affected Component:** `client/src/pages/ReportDetailPage.jsx`
- **Problem:** Below `1024px`, `lg:col-span-7` (photo, description, and long `MatchesPanel`) pushes `lg:col-span-5` (`h1` title, badges, location, date, `Claim this item` / `Manage report`) down ~1,200+ px.
- **Suggested Layout Change:** Restructure the 2-column grid on desktop (`lg:grid-cols-12 lg:grid-rows-[auto_1fr]`) with responsive flex/grid ordering on mobile:
  1. **Order 1 (`order-1`):** Header Summary card (`ReportTypeBadge`, `ReportStatusBadge`, Category, `<h1>` title, location, date, colour, owner link) -> `lg:col-span-5 lg:col-start-8 lg:row-start-1`
  2. **Order 2 (`order-2`):** Gallery & `Item details` prose card -> `lg:col-span-7 lg:col-start-1 lg:row-start-1`
  3. **Order 3 (`order-3`):** `ClaimSubmissionCard` / `Manage report` actions -> `lg:col-span-5 lg:col-start-8 lg:row-start-2`
  4. **Order 4 (`order-4`):** `MatchesPanel` -> `lg:col-span-7 lg:col-start-1 lg:row-start-2`
- **Responsive Behaviour:** At `320px–1023px`, title, badges, location, and photo appear immediately above primary claim/manage controls; matches follow below without burying actions. At `>= 1024px`, desktop users keep left-hand media/matches alongside a compact sticky-friendly right rail.
- **Acceptance Criteria:**
  - At `320px`, `<h1>` and `Claim this item` (or `Manage report`) render above `Suggested matches` in visual Y-coordinate order.
  - Zero horizontal overflow across `320–1920px`.

#### UX-02 — Implement Complete Keyboard Focus Trap & Scroll Lock in `ConfirmDialog` (`AUD-02`)
- **Affected Component:** `client/src/components/ui/ConfirmDialog.jsx`
- **Problem:** `Tab` / `Shift+Tab` escapes out of `[role="dialog"]` onto background header/footer links; background page remains scrollable.
- **Suggested Change:**
  - Query focusable descendants (`a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])`) inside the dialog container ref.
  - Intercept `Tab` on last focusable element -> wrap to first; intercept `Shift+Tab` on first -> wrap to last.
  - Add `aria-describedby="confirm-dialog-description"` when `description` exists; ensure `[X]` close button meets `min-h-11 min-w-11` (`44×44 px`) touch sizing; toggle `document.body.style.overflow = 'hidden'` while mounted.
- **Acceptance Criteria:**
  - Repeated `Tab` presses cycle exclusively among `[X]`, optional `<textarea>`, `Cancel`, and Confirm inside `[role="dialog"]`.
  - Pressing `Escape` restores focus to the trigger control and re-enables body scrolling.

#### UX-03 — Wire `aria-describedby` Across All Form Consumers (`AUD-03`)
- **Affected Components:** `client/src/components/ui/FormField.jsx`, `client/src/components/reports/ReportForm.jsx`, `client/src/components/claims/ClaimSubmissionCard.jsx`, `client/src/pages/UserProfilePage.jsx`
- **Problem:** `ReportForm` and `ClaimSubmissionCard` toggle `aria-invalid="true"` and render `#${id}-hint` / `#${id}-error`, but never pass `aria-describedby`.
- **Suggested Change:**
  - Add a tiny helper or clone/render-prop in `FormField.jsx` (`buildDescribedBy(id, Boolean(hint), Boolean(error))`) and attach `aria-describedby` uniformly across all inputs, selects, and textareas in `ReportForm`, `ClaimSubmissionCard`, and `UserProfilePage` edit form (preserving `reportValidation.js` untouched).
- **Acceptance Criteria:**
  - Triggering client/server validation errors on `/reports/new`, `/reports/:id/edit`, `/reports/:id` (claim), `/users/:id` (edit), `/login`, and `/register` attaches non-empty `aria-describedby` containing `#${id}-error` on every invalid field.

#### UX-04 — Fix Heading Hierarchy (`h1 -> h2 -> h3`), Invalid `<dl>` Markup & Reduced-Motion CSS (`AUD-10`, `AUD-13`)
- **Affected Components:** `client/src/pages/ReportsPage.jsx`, `FeedPage.jsx`, `MyReportsPage.jsx`, `ClaimsPage.jsx`, `ReportClaimsPage.jsx`, `UserProfilePage.jsx`, `client/src/styles/index.css`
- **Suggested Change:**
  - Insert semantic `<h2>` section headings (visible section counts like `"8 matching reports"` or `sr-only` section landmarks) above `ReportCard` / `ClaimCard` (`<h3>`) grids.
  - Replace `<dl><button>...</button></dl>` stats in `UserProfilePage.jsx` (lines 225–260) with a `<ul className="grid ...">` or separate `<dl>` static stats (`Total reports`, `Recovered items`) + explicit `<button aria-expanded={...}>` triggers for `Followers` and `Following` showing a chevron/count affordance.
  - Add `@media (prefers-reduced-motion: reduce)` reset rules in `client/src/styles/index.css`.
- **Acceptance Criteria:**
  - `0` heading-level skips (`h1 -> h3`) and `0` `<dl>` non-spec children across all routes.
  - Compiled stylesheet includes valid `prefers-reduced-motion: reduce` overrides.

---

### Phase 2 (P1): Asset Optimization, Discovery UX, Navigation & Edit Integrity

#### UX-05 — Optimize `/lostory-logo.png` & Re-Imagine Hero Product Showcase (`AUD-04`, `AUD-05`)
- **Affected Files:** `client/public/lostory-logo.png` (cropped/optimized export of existing logo), `client/src/components/layout/Navbar.jsx`, `client/src/components/layout/Footer.jsx`, `client/src/pages/LandingPage.jsx`
- **Suggested Changes:**
  - Generate tightly-cropped (`2x` crisp) web asset (`<= 40 kB` instead of `1,099,172 B`) keeping `branding/lostory-logo.png` untouched as master archive; add explicit `width` and `height` attributes on `<img src="/lostory-logo.png" ... />`.
  - Replace the redundant triple-logo box on `LandingPage` (`lg:col-span-5`) with a clean, static product preview card illustrating Lostory's real workflow (`Found item -> 96% Weighted Match Signals -> Private Ownership Claim Lock`), eliminating the visual double-border box while keeping typography crisp and zero artificial numbers.
  - Avoid repeating an identical `+ Report item` purple button right underneath the navbar CTA on `/reports` and `/dashboard` (keep secondary/outlined or type-specific actions only where they clarify Lost vs Found).
- **Acceptance Criteria:**
  - Header logo asset transfers `< 50 kB`; `/` total cold-load asset payload drops by `> 1.0 MB` without altering logo design.
  - Brand mark appears cleanly in header + footer without duplicating as an empty hero centerpiece.

#### UX-06 — Collapsible Mobile Filter Drawer & Unified Discovery Controls (`AUD-06`)
- **Affected Components:** `client/src/pages/ReportsPage.jsx`, `client/src/components/reports/ReportCard.jsx`
- **Suggested Changes:**
  - Keep keyword + city search row compact; add quick clear (`X`) action inside active search inputs; on `< 768px`, collapse the 5 secondary `<select>` filters behind a `min-h-11` toggle button showing active filter count (`Filters (2)`), surfacing the first `ReportCard` above the fold on `320–390px`.
  - Pass `priority={index < 6}` (or `index < 3` on mobile) into `ReportCard` so initial cards load with `loading="eager"` instead of rendering blank grey placeholders in `audit-04` / `audit-05`, while lower/paginated cards use `loading="lazy"` cleanly.
- **Acceptance Criteria:**
  - At `320×568` and `390×844` on `/reports`, the `h1`, search bar, `Filters` toggle, result count, and top edge of the first report card are visible without scrolling past 7 filter rows.
  - Top 6 cards never render blank unrequested image frames on initial browse capture.

#### UX-07 — Unify Save Intent & Navigation Active State (`AUD-08`, `AUD-09`, `AUD-16`, `AUD-18`)
- **Affected Components:** `client/src/pages/EditReportPage.jsx`, `client/src/components/layout/Navbar.jsx`, `client/src/components/layout/Footer.jsx`, `client/vite.config.js`
- **Suggested Changes:**
  - On `EditReportPage`: upload queued photos as part of a clear flow or prevent accidental loss when clicking `Save changes` (e.g., disable/warn `"Upload queued photos before saving details"` or auto-run pending `addPhotosMutation` before navigating to `/reports/:id`, while strictly keeping `PhotoPicker.jsx` / `reportValidation.js` untouched).
  - On `Navbar`: set `end` on `<NavLink to="/reports">` (and show tablet navigation links nicely at `md:flex` `768px+` using compact labels cleanly spaced, upgrading icon buttons/tabs to `min-h-11 min-w-11` touch targets on `< lg`).
  - On `Footer`: add `whitespace-nowrap` / tighter gap (`gap-4`) at `sm:`–`lg:` so the 3 footer links align on one clean line at `768px`.
  - In `client/vite.config.js`: mirror `/api` and `/uploads` proxy settings into `preview.proxy` so `npm run preview` works against `:5000` identically to `vite`.
- **Acceptance Criteria:**
  - Visiting `/reports/new`, `/reports/:id/edit`, or `/reports/:id/claims` never highlights `Browse reports` as active in `Navbar`.
  - `Footer` stays single-row at `768px`.
  - Queuing a photo on `/reports/:id/edit` and submitting cannot silently discard queued files.
  - `npx vite preview` restores auth sessions and loads `/uploads/*` images cleanly with local backend running.

---

### Phase 3 (P2/P3): Claims Continuity, Dashboard Utility & Profile Accuracy

#### UX-08 — Bridge Matches Directly Into Claim Submission (`AUD-11`)
- **Affected Components:** `client/src/components/reports/MatchesPanel.jsx`, `client/src/components/claims/ClaimSubmissionCard.jsx`
- **Suggested Changes:**
  - When viewing an open **Lost** report owned by the user, `MatchesPanel` links opposite **Found** candidates using `/reports/${matched.id}?lostReportId=${report.id}` (`Review & claim match →`).
  - `ClaimSubmissionCard` reads `useSearchParams().get('lostReportId')` as initial default state for `lostReportId` (when matching one of `myOpenLostReports`), saving owners from manual dropdown hunting.
- **Acceptance Criteria:**
  - Clicking a found match candidate from an open lost report pre-selects that lost report inside the `Link your lost report` selector on the found item page.

#### UX-09 — Declutter `ClaimCard`, Sharpen `DashboardPage` & Align `UserProfilePage` (`AUD-12`, `AUD-14`, `AUD-15`, `AUD-17`)
- **Affected Components:** `client/src/components/claims/ClaimCard.jsx`, `client/src/pages/ReportClaimsPage.jsx`, `client/src/pages/ClaimsPage.jsx`, `client/src/pages/DashboardPage.jsx`, `client/src/pages/UserProfilePage.jsx`, `client/src/pages/ReportDetailPage.jsx`, `client/src/components/ui/StateNotice.jsx`
- **Suggested Changes:**
  - `ClaimCard`: Add optional `compactReportHeader` prop on `/reports/:id/claims` so cards do not repeat `"Black wireless headphones"` and `"Finder: Demo Finder"` underneath the same page heading, and do not print both `[Approved]` and `[Claim approved]` side by side. Add left/right arrow keyboard roving inside `ClaimsPage` `role="tablist"`.
  - `DashboardPage`: Prioritize actionable groups (Reports with unread/open status + Match review shortcut + Pending claims needing review), and collapse zeroed vanity tiles on small screens cleanly into a crisp summary bar.
  - `UserProfilePage`: Either rename `"Open reports"` tab to `"All reports"` (matching `useReports({ owner: id })` and `"Total reports"` stat) OR pass `status: 'open'` to match the current tab name—never misalign label vs query. Style `Followers` / `Following` buttons cleanly as interactive chips outside `<dl>`.
  - `ReportDetailPage`: Style image frame with `bg-surface-subtle` instead of `bg-slate-950/5` and add click-to-zoom lightbox button on photos; match `ReportForm` grid rhythm so `Date lost/found` pairs evenly instead of leaving half-row whitespace.
  - Mobile touch padding: Increase inline action links (`Open →`, `Inspect report →`, `Review claims →`, `View all →`) and notification filter pills (`All`, `Unread only`) to meet WCAG touch target guidelines (`min-h-10 sm:min-h-8`, `min-h-11` on `< 640px`).
- **Acceptance Criteria:**
  - Every interactive filter pill, notification action, and card action meets `>= 24×24 px` universally and `>= 44 px` height on `< 640px` mobile viewports.
  - `UserProfilePage` tab count/label matches the displayed filtered items 1:1.

---

## 3. Verification Checklist Before V2 Sign-Off

After Claude implements these improvements on the overhaul branch, run:
1. `cd client && npm run lint && npm test && npm run build` (0 warnings/errors, all Vitest suites passing cleanly).
2. Local `vite preview` + backend E2E visual sweep verifying:
   - `/lostory-logo.png` `< 50 kB`; `CLS <= 0.01`; 0 blank card images on `/reports` mobile scroll.
   - `7`-viewport Playwright sweep (`320, 360, 390, 768, 1024, 1440, 1920`) reporting `0` horizontal overflows, `0` skipped headings, `0` `<dl>` button violations, `0` `aria-describedby` omissions on error states, `escapedDialogOnTab: false` on `ConfirmDialog`, and mobile touch target compliance (`>= 44px` header/form/filter controls).
   - Independent visual inspection of updated desktop (`1440px`), tablet (`768px`), and mobile (`320px`) screenshots before final merge.

---

## 4. Concise Engineering Handoff for Claude Code

> **Priority Order for Overhaul Implementation:**
> 1. **Protect Code0 & Brand:** Do not edit `client/src/utils/reportValidation.js`, `client/src/components/reports/PhotoPicker.jsx`, or redraw `branding/lostory-logo.png`.
> 2. **P0 Quick Wins (~high score impact):**
>    - Fix `ReportDetailPage` mobile column ordering so `h1`, status badges, location, and Claim/Manage actions appear **before** `MatchesPanel` on `< lg`.
>    - Add `Tab`/`Shift+Tab` focus trapping + body scroll lock in `ConfirmDialog.jsx`.
>    - Wire `aria-describedby` in `FormField.jsx` consumers (`ReportForm`, `ClaimSubmissionCard`, `UserProfilePage` edit form).
>    - Add intermediate `<h2>` headings on report/claim grid pages, move `Followers`/`Following` buttons out of `<dl>` on `UserProfilePage`, and add `@media (prefers-reduced-motion: reduce)` to `index.css`.
> 3. **P1 Structural UX & Perf Wins:**
>    - Crop/compress web export of `/lostory-logo.png` (`< 40 kB`, explicit dimensions), replace hero triple-logo box in `LandingPage` with an editorial workflow preview, and remove redundant header-vs-page primary CTA stacking.
>    - Add collapsible secondary filter drawer on mobile `/reports`, eager-load top 6 `ReportCard` images (`loading="eager"`), add `end` to `Navbar` `/reports` `NavLink`, keep `Footer` links single-line at `768px`, unify `EditReportPage` text + queued photo saving, and add `preview.proxy` to `client/vite.config.js`.
> 4. **P2 Continuity & Polish:**
>    - Forward `?lostReportId=` from `MatchesPanel` into `ClaimSubmissionCard`, simplify `ClaimCard` badge/title repetition on `/reports/:id/claims`, align `UserProfilePage` `"Open reports"` tab vs query, add match shortcuts on `DashboardPage`, and enforce mobile tap target sizing across header/tabs/inline actions.
