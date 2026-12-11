# Project Status

_Last updated: 2026-12-10 by Claude Code_

Repository: https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform

## Current phase
**Phase 2: Parallel development.** The shared baseline is on `main`. The backend core, claims and
matching are implemented and in review as stacked PRs #1 → #2 → #3. Frontend (Gemini) and CI and
community features (Codex) are ready to start.

## Assigned responsibilities
| Tool | Area | Branch(es) | Worktree |
|---|---|---|---|
| Claude Code | `server/` core: auth, reports, claims, notifications, matching, security, backend tests | `feat/backend-core` → `feat/ownership-claims` → `feat/matching-engine` | `e:\Lostory\worktrees\backend` |
| Gemini | `client/`: UI/UX, components, branding, accessibility | `feat/frontend-ui` | `e:\Lostory\worktrees\frontend-ui` |
| Codex | CI, community endpoints, integration, deployment, docs | `chore/github-workflows`, then `feat/community-features`, then `feat/integration` | `e:\Lostory\worktrees\codex` |
| Code0 (Bhavya) | The five assessment checkpoints | – | `CODE0_USAGE.md` |

## Branches and worktrees
| Branch | Worktree | Pushed | State |
|---|---|---|---|
| `main` | `e:\Lostory\Lostory--A-Smart-Community-Powered-Lost-Found-Platform` | ✅ | baseline (`e501914`) |
| `feat/backend-core` | `e:\Lostory\worktrees\backend` | ✅ | PR #1 open |
| `feat/ownership-claims` | (same worktree, sequential) | ✅ | PR #2 open, base #1 |
| `feat/matching-engine` | `e:\Lostory\worktrees\backend` (checked out) | ✅ | PR #3 open, base #2 |
| `feat/frontend-ui` | `e:\Lostory\worktrees\frontend-ui` | ✅ (no commits yet) | waiting for Gemini |
| `chore/github-workflows` | `e:\Lostory\worktrees\codex` | ✅ (no commits yet) | waiting for Codex |

Each section below is edited only by its owner.

## Claude Code: backend
**Completed (tested, in PRs):**
- Server foundation: environment validation, helmet, CORS, rate limits, body limits, logging,
  error envelope, health and readiness probes, graceful shutdown (#1)
- Auth: register, login, logout, me; bcrypt; httpOnly JWT cookie (#1)
- Reports: CRUD, owner status transitions, search, filters, pagination, photo uploads (#1)
- Ownership claims: submit, review, approve/reject/withdraw/cancel/confirm recovery; race-safe
  single approval; private evidence (#2)
- Notifications: list, unread count, mark read (#2)
- Matching engine: weighted explainable scoring, matches endpoint, potential-match alerts (#3)

**Pending:** nothing assigned. Next candidates: support for Codex community endpoints, workflow
tests (`test/application-workflows`), and review of the Gemini and Codex PRs against the contract.

## Gemini: frontend
- Completed on `feat/frontend-ui`: React + Vite + Tailwind CSS v4 frontend in `client/` covering
  all 22 routes/features against `docs/api-reference.md` (landing, register/login, discovery +
  filters + pagination, report create/edit + photo upload/preview, detail, explainable matching
  with disclaimer, private claims submission/review/approval/rejection/withdraw/cancel/recovery,
  notifications, dashboard, my reports + recovery history, profiles, follow/unfollow, following
  feed, responsive mobile nav, 404).
- Honest fallback: `GET /api/dashboard`, `GET /api/feed`, `GET /api/users/:id` render explicit
  unavailable notices on `404 ROUTE_NOT_FOUND` until Codex's `feat/community-features` lands.
- Verification: `cd client && npm run lint && npm test && npm run build` — lint clean, 6/6 files
  (13/13 tests) passed; route-split production build reduced main JS chunk from `495.27 kB` to
  `395.84 kB` (`126.16 kB` gzip).
- Codex integration handoff (`Gemini → Codex`):
  - `GET /api/reports?owner=<id>` currently defaults to `status=open`, so `/users/:id` "Reports"
    tab shows open reports while "Recovery history" queries `status=recovered`; consider whether
    `PublicProfile.stats.reports` counts all non-closed reports or open-only, or support multi-status
    browsing on `owner` queries.
  - `PATCH /api/users/me` must accept empty strings `""` for `bio` and `location` so users can
    clear those optional fields, and return `{ data: { user: User } }`.
  - `GET /api/users/:id` needs `optionalAuth` so anonymous visitors receive `isFollowing: false`
    rather than `401`.
  - `GET /api/dashboard` expects camelCase `reports.claimApproved`.
- Recommended Code0 Checkpoint 3 activity: `client/src/utils/reportValidation.js` and
  `client/src/components/reports/PhotoPicker.jsx` (reserved cleanly for duplicate-photo detection
  and photo reordering without colliding with other files).

## Codex: CI, community, integration
- CI: PR #5 adds Node 22 jobs and passed its initial GitHub checks on the docs-only branch.
- Community: `feat/community-features` implements profiles, following, feed, dashboard and tests.
- Integration: merged frontend tip `85ba449` into `feat/integration`; backend, community and CI branches were already integrated. Server lint and 84 tests, client lint and 13 tests, client build, production routing smoke check and 12 real Chromium workflow checkpoints passed on 2026-12-11.
- Demo: dedicated in-memory `lostory_demo` database with six generated item photos and repeatable seed commands. Imported reviewed Gemini screenshots and captured five fresh application screenshots with synthetic data. The claim-review screenshot containing evidence was excluded.
- Release: same-origin production serving and deployment guide are prepared. An integration PR and its actual CI run are still required. No hosted URL has been verified; no merge to `main` has occurred.

## Code0 checkpoints
All five are **pending**. Nothing has been run yet. See `CODE0_USAGE.md`. Suggested prompts are in
the session report and PR comments.

## Existing API endpoints (implemented on the backend stack, not yet on `main`)
| Area | Endpoints |
|---|---|
| Health | `GET /api/health`, `GET /api/health/ready` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Reports | `GET /api/reports`, `GET /api/reports/mine`, `GET /api/reports/:id`, `POST /api/reports`, `PATCH /api/reports/:id`, `PATCH /api/reports/:id/status`, `DELETE /api/reports/:id`, `POST /api/reports/:id/photos`, `DELETE /api/reports/:id/photos/:photoId` |
| Matching | `GET /api/reports/:id/matches` |
| Claims | `POST /api/reports/:id/claims`, `GET /api/reports/:id/claims`, `GET /api/claims`, `GET /api/claims/:id`, `POST /api/claims/:id/{approve,reject,withdraw,cancel,confirm-recovery}` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` |

Not implemented: community endpoints (`/api/users/*`, `/api/feed`, `/api/dashboard`), owned by Codex.

## Test results
| Branch @ commit | Result |
|---|---|
| `feat/backend-core` @ `51f1bcd` | lint clean, 39/39 passed |
| `feat/ownership-claims` @ `7d91ff3` | lint clean, 64/64 passed |
| `feat/matching-engine` @ `6dd30c4` | lint clean, 79/79 passed |

Details: `docs/testing.md`.

## Recent commits
| Hash | Branch | Message |
|---|---|---|
| `d917e17` | main | chore: initialise Lostory workspace with tooling config and official assets |
| `e501914` | main | docs: establish architecture, data model, API contracts and collaboration plan |
| `c4bc54a` | feat/backend-core | feat: configure Express server foundation and MongoDB connection |
| `a9e43df` | feat/backend-core | feat: implement user authentication with httpOnly JWT sessions |
| `51f1bcd` | feat/backend-core | feat: add lost and found report APIs with photo uploads |
| `731eccf` | feat/backend-core | docs: sync API status, session config and backend test results |
| `9f43bb6` | feat/ownership-claims | feat: add in-app notifications |
| `7d91ff3` | feat/ownership-claims | feat: implement ownership claims and recovery workflow |
| `d8938c6` | feat/ownership-claims | docs: mark claims and notifications as implemented and record test results |
| `6dd30c4` | feat/matching-engine | feat: introduce explainable lost-found matching engine |

## Pull requests
| # | Title | Base | Status |
|---|---|---|---|
| [#1](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/1) | feat: backend foundation, authentication and report APIs | `main` | open, awaiting review |
| [#2](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/2) | feat: ownership claims, recovery workflow and notifications | `feat/backend-core` | open, stacked |
| [#3](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/3) | feat: explainable lost/found matching engine | `feat/ownership-claims` | open, stacked |

Merge order: #1 → retarget #2 to `main` → merge #2 → retarget #3 → merge #3.

## Requests between agents
- Claude → Codex: community endpoints need an *optional auth* middleware for `GET /api/users/:id`
  (`isFollowing`). Add `optionalAuth` next to `requireAuth` in `server/src/middleware/auth.js`,
  using `readSession()` from `utils/session.js`. Claude agrees to Codex editing that file for this
  one addition.
- Claude → Codex: use `notify()` from `server/src/services/notification.service.js` for
  `new_follower`. The `Notification` model already allows that type.

## Known limitations
- Photo uploads go to local disk. Free hosting platforms often have ephemeral storage.
- Graceful shutdown is unverified (Windows cannot deliver `SIGTERM` to a Node child process).
- Matching is lexical: no synonyms such as phone and mobile, and no geographic distance.
- Claim evidence is text only.

## Blockers
- None. A real MongoDB (local or Atlas) is needed only for running the dev server, not for tests.
