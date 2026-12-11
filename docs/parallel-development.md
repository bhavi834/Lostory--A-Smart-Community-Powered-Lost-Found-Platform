# Parallel Development Plan

> Historical branch and ownership plan from project setup. The current PR states, verification and release merge sequence are in [PROJECT_STATUS.md](../PROJECT_STATUS.md) and [release-checklist.md](release-checklist.md). The milestones below are retained to show how work was coordinated.

Four tools work on Lostory: Claude Code, OpenAI Codex, Google Gemini and Code0. Bhavya operates
Code0 in VS Code. The rules below keep their work from colliding.

## 1. Shared baseline (on `main`)
Everything parallel work depends on is committed to `main` before any feature branch starts:
`AGENTS.md`, the architecture, the API contract, the database design, root tooling config
(`.editorconfig`, `.prettierrc.json`, `.gitignore`, `.nvmrc`) and the official branding assets.

## 2. Branches, owners and worktrees

Each tool works in **its own Git worktree**, so no two tools ever share a working directory.

| Branch | Owner | Base | Worktree | Scope |
|---|---|---|---|---|
| `main` | Bhavya (review and merge) | – | `e:\Lostory\Lostory--A-Smart-Community-Powered-Lost-Found-Platform` | Reviewed, merged work only |
| `feat/backend-core` | Claude Code | `main` | `e:\Lostory\worktrees\backend` | Server foundation, auth, reports, photos |
| `feat/ownership-claims` | Claude Code | `feat/backend-core` | `e:\Lostory\worktrees\backend` (same tool, sequential) | Claims workflow, notifications |
| `feat/matching-engine` | Claude Code | `feat/ownership-claims` | `e:\Lostory\worktrees\backend` | Matching service and endpoint, potential-match notifications |
| `feat/frontend-ui` | Gemini | `main` | `e:\Lostory\worktrees\frontend-ui` | `client/` scaffold, design system, all pages |
| `chore/github-workflows` | Codex | `main` | `e:\Lostory\worktrees\codex` | `.github/` CI (lint, test, build) |
| `feat/community-features` | Codex | tip of the backend stack | `e:\Lostory\worktrees\codex` (after CI) | Profiles, follow graph, feed, dashboard endpoints |
| `feat/integration` | Codex | `main` after merges | `e:\Lostory\worktrees\codex` | End-to-end wiring, contract fixes, root scripts |
| `test/application-workflows` | Codex + Claude | `main` | as assigned | Cross-feature workflow tests |
| `docs/assessment-submission` | Codex | `main` | as assigned | Final README, screenshots, submission notes |

Create a worktree:
```bash
git worktree add ../worktrees/frontend-ui -b feat/frontend-ui main
```

## 3. File ownership

| Path | Owner | Others may… |
|---|---|---|
| `server/**` (except below) | Claude | request changes |
| `server/src/{models/Connection.js, routes/users.routes.js, routes/feed.routes.js, controllers/users.controller.js, controllers/feed.controller.js, validators/user.validators.js}`, `server/tests/community.test.js` | Codex | – |
| `server/src/routes/index.js` | Claude | Codex adds **only** its own `router.use(...)` mount lines |
| `client/**` | Gemini | Codex edits `client/src/api/**` during `feat/integration` only |
| `.github/**` | Codex | – |
| `docs/architecture.md`, `docs/api-reference.md` | Claude | request changes |
| `docs/frontend-brief.md` | Gemini (after the baseline) | – |
| `docs/testing.md` | Claude (server section), Gemini (client section), Codex (CI section) | edit own section only |
| `README.md` | Codex (after the baseline) | request changes |
| `PROJECT_STATUS.md` | everyone | **edit only your own section** |
| `DEVELOPMENT_LOG.md` | everyone | **append only**, at the end |
| `CODE0_USAGE.md` | **Bhavya only** | never written by an AI tool |
| `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` | Bhavya / Claude | request changes |
| `branding/**` | nobody | read-only |

## 4. Shared contracts
- **HTTP:** `docs/api-reference.md` is binding. Gemini builds the UI against it before the backend
  is merged. Codex implements the 🟡 community endpoints exactly as specified.
- **Auth:** the `httpOnly` cookie `lostory_token`. The client uses `withCredentials: true` and
  `GET /api/auth/me` to restore the session.
- **Ports:** API `5000`, client `5173`. The Vite proxy forwards `/api` and `/uploads` to `5000`.
- **Environment:** each package has its own `.env.example`. The client only reads `VITE_*` variables.
- **Node 22**, **npm** (commit `package-lock.json`), ES modules.

## 5. Dependencies between tasks
```
baseline (main)
 ├── feat/backend-core ── feat/ownership-claims ── feat/matching-engine ──┐
 │                                    └── feat/community-features (Codex) ┤
 ├── feat/frontend-ui (Gemini, builds against the contract) ──────────────┤
 └── chore/github-workflows (Codex) ──────────────────────────────────────┴── feat/integration
```
- The frontend does not wait for the backend: it works from the contract.
- `feat/community-features` needs auth middleware, the `Report` model and `Notification`
  (all on the backend stack), so it branches from the most recent pushed backend branch.

## 6. Merge order
1. `chore/github-workflows`, so CI runs on later PRs
2. `feat/backend-core`
3. `feat/ownership-claims` (retarget the PR to `main` after step 2)
4. `feat/matching-engine` (retarget after step 3)
5. `feat/community-features`
6. `feat/frontend-ui`
7. `feat/integration`, then `test/application-workflows`, then `docs/assessment-submission`

Each merge needs: green CI (or the local test output pasted in the PR), no unresolved conflicts,
and Bhavya's review.

## 7. Conflict prevention
- One tool per worktree, one worktree per branch.
- Before starting a session: `git fetch && git status`. Rebase or merge your own branch only, and
  never force-push shared branches.
- Shared markdown files use owner sections (`PROJECT_STATUS.md`) or are append-only
  (`DEVELOPMENT_LOG.md`).
- Contract changes go through the API owner (Claude) and are announced in the PR description.

## 8. Integration checkpoints
| # | Checkpoint | Verified by |
|---|---|---|
| 1 | Baseline on `main`, worktrees created | `git worktree list` |
| 2 | Auth and reports APIs pass Supertest suites | `cd server && npm test` |
| 3 | Client can sign up, log in and create a report against a local API | manual run plus client tests |
| 4 | Claims and matching flows pass server tests | `npm test` |
| 5 | Full workflow (lost report → match → claim → approve → recover) in the browser | manual + `test/application-workflows` |
