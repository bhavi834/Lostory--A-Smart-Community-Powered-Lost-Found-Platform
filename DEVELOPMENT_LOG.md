# Development Log

Append-only, newest entries at the bottom. Each entry: date, tool or person, what changed, and how
it was verified.

---

### 2026-12-10 · Claude Code · Shared baseline
- Inspected the workspace: an empty clone of `bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform`
  with no commits, no Codex or Gemini work, and `gh` authenticated as `bhavi834`.
- Found the official assets on the OneDrive-redirected Desktop
  (`C:\Users\Admin\OneDrive\Attachments\Desktop`): `Lostory logo.png` and `lostory architecture.png`.
  Copied them byte-for-byte (SHA-256 verified) to `branding/lostory-logo.png` and
  `docs/assets/lostory-architecture.png`. Checked PNG metadata: the logo has an OpenAI C2PA
  provenance manifest and no personal data.
- Read the architecture diagram (five layers with per-layer tool assignments) and wrote
  `docs/architecture.md` from it, including the places where the brief and the diagram needed
  reconciling (§8).
- Wrote the API contract, the parallel-development plan, the frontend brief, AGENTS.md and the
  status and log files.

### 2026-12-10 · Claude Code · Backend core, claims and matching
- Created worktrees `e:\Lostory\worktrees\{backend,frontend-ui,codex}` and pushed `feat/frontend-ui`
  and `chore/github-workflows` from the baseline.
- `feat/backend-core`: Express 5 foundation, auth, reports and uploads. Verified with lint clean
  and 39/39 tests, plus a manual boot against an in-memory MongoDB. PR #1.
- `feat/ownership-claims` (stacked): notifications, then claims. 64/64 tests, including a
  concurrent-approval race test. PR #2.
- `feat/matching-engine` (stacked): weighted scoring and potential-match alerts. 79/79 tests.
  The first run failed one assertion because the test expected the wrong area score; the
  formula's 0.67 was correct, so the test was fixed. PR #3.
- Each feature commit was tested on its own: work not yet committed was set aside so only the
  staged files were tested.
- Fixed `CLAUDE.md`, which listed the backend worktree path wrongly (`backend-core` instead of `backend`).
- Not verified: graceful shutdown on `SIGTERM`, because Windows terminates child processes
  immediately.

### 2026-12-11 · Codex · CI workflow
- Fetched the latest branch tips and inspected the separate backend and frontend worktrees.
- Added Node 22 CI jobs for backend and frontend. Each checks for its package lock after checkout,
  so documentation-only branches finish cleanly; server tests use in-memory MongoDB.
### 2026-12-11 · Codex · Community API
- Added public profiles, profile editing, unique follow connections, follower notifications,
  community feed, and database-backed dashboard counts on `feat/community-features`.
- Added optional authentication for public profiles. Verified 84 backend tests across 7 files and
  clean server lint; the new suite includes simultaneous follow requests and privacy checks.

### 2026-12-10 · Gemini · Frontend UI (`feat/frontend-ui`)
- Scaffolded `client/` with React 19, Vite 8, Tailwind CSS v4, React Router 7, Axios (`withCredentials: true`), TanStack Query, Lucide React, ESLint, Vitest, and React Testing Library.
- Copied `branding/lostory-logo.png` byte-for-byte into `client/public/lostory-logo.png` (verified identical SHA-256). Inspected PNG RGBA channels and noted its transparent background with dark charcoal tagline (`#2A2536`), so `docs/frontend-brief.md` was updated to place it on crisp light surfaces (`#FFFFFF`).
- Implemented all 22 requested routes/features against `docs/api-reference.md`: landing page, registration, login, session restoration (`GET /api/auth/me`) and expired-session handling, community report discovery with search/filters/pagination, lost & found reporting with photo preview and editing, report detail, explainable matching panel with ownership disclaimer, private claim submission, finder claim review/approval/rejection/cancellation/recovery confirmation, My Claims, notifications, dashboard, My Reports & recovery history, user profiles + follow/unfollow, following feed, responsive mobile navigation, and 404 page.
- Verified with `cd client && npm run lint && npm test && npm run build`: ESLint clean, 6 test files / 13 tests passed, production build succeeded.

### 2026-12-11 · Gemini · Frontend Verification & Bundle Optimisation (`feat/frontend-ui`)
- Audited API payloads against `origin/feat/matching-engine`, responsive layout across mobile (`360px`), tablet (`768px`), and desktop (`1280px`), modal focus management, error states, and production bundle chunking.
- Split route pages with `React.lazy()` + `Suspense` (keeping `LandingPage` eager), reducing the initial main JS chunk from `495.27 kB` (`144.36 kB` gzip) to `395.84 kB` (`126.16 kB` gzip).
- Adjusted navbar full-link breakpoint to `lg:` (`1024px`) so tablet widths (`768px`) do not overflow, added focus restoration to `ConfirmDialog`, added mutation error banners to `NotificationsPage` and `UserProfilePage` follow/unfollow, keyed `UserProfileContent`/`ReportDetailContent` by route `id`, and added an informative note for `claim_approved` found reports.
- Preserved `client/src/utils/reportValidation.js`, `client/src/components/reports/PhotoPicker.jsx`, and `branding/lostory-logo.png` unchanged for Code0 Checkpoint 3 and brand integrity.
- Verified with `cd client && npm run lint && npm test && npm run build` (0 lint errors, 6/6 files / 13/13 tests passed, build clean).

### 2026-12-11 · Codex · Final integration and release preparation
- Fetched remote branches and merged verified frontend tip `85ba449` into `feat/integration`; backend, community and CI commits remained in the integration ancestry.
- Added a guarded synthetic demo seed, six generated item photos, and reviewed application screenshots. Excluded the original claim-review screenshot because it showed private proof.
- Added a repeatable real-Chrome workflow over an isolated in-memory database, including a third authenticated user's claim-privacy check. All 12 checkpoints passed with no uncaught browser exception.
- Added production same-origin SPA serving, a routing smoke check, deployment guide, final README and source-grounded interview notes.
- Verified server lint and 84/84 tests, client lint and 13/13 tests, client production build, browser workflow and four production routing checks. Hosted deployment and final integration CI were not yet verified.

### 2026-12-11 · Codex · Integration review checkpoint
- Pushed `feat/integration` at `cfb3c1a` and opened draft PR #7. The backend and frontend GitHub Actions jobs passed on both push and pull request. Logs confirm package installs, lint, 84 server tests, 13 client tests and the client production build actually ran.
- Added explanatory comments to frontend PR #4 and CI PR #5. No PR was merged, no branch was deleted or force pushed, and no hosted deployment was claimed.

### 2026-12-12 · Claude Code · Comprehensive overhaul
- Created worktree `worktrees/overhaul` on `feat/comprehensive-overhaul` from `feat/integration` `c7d93b0`. Ran previews on ports 5280/5200 and 5300 against in-memory databases; the app on 5173 was not touched.
- Wrote a failing test before each fix: claim transactions (3/4 failed before), 72-byte passwords and cross-site writes (3/4), closed-report privacy, accent-insensitive matching, dialog focus (2/3), browse index (1/1). Graceful shutdown now has a Linux CI test.
- Fixed the 16:10 photo frames, the mobile report-detail order, invalid definition lists and ARIA, dialog focus handling and reduced motion. axe WCAG 2.2 AA now reports no violations on 13 screens.
- Seeded demo match alerts; extended the browser workflow; added `qa/a11y.mjs`; ran the workflow against a same-origin production build with helmet CSP.
- Corrected the frontend brief's logo description (the PNG is transparent, not black). Restored the README's AI disclosure (the logo carries an OpenAI C2PA manifest). Assets are unchanged.
- Code0 reserved files and `CODE0_USAGE.md` were left untouched.
- Disk note: 12 orphaned `mongo-mem-*` folders from interrupted runs had filled the system drive. Only folders with no running `mongod` were removed.

### 2026-12-13 · Claude Code · v2.1 integration and release verification
- In worktree `worktrees/integration`, merged PR #9, PR #10 and PR #8 into `feat/integration` with merge commits. Reviewed the PR #8 screenshots: synthetic demo accounts and evidence only.
- Fixed `ConfirmDialog` focus escaping while submitting (2 new tests failed first; a Chrome keyboard check went from 0/7 to 7/7), and cross-site writes under `SameSite=None` without `Origin` (3 new tests). Raised the client test timeout to 15 s after load-related timeouts.
- Extended the browser workflow to 13 checkpoints: report editing with photo changes, a rejected third-user claim, and the dashboard after loading.
- Verified server 107 passed + 1 skipped, client 28/28, build, smoke 6/6, workflow 13/13, axe clean, 84 responsive screenshots, asset checksums. Concurrency stress (scratch, not a Code0 activity) passed.
- Code0-reserved files and `CODE0_USAGE.md` untouched. Nothing merged into `main`; no force push; no branch deleted.
