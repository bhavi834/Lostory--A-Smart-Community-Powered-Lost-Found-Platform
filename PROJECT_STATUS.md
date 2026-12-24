# Project Status

_Updated 2026-12-13 by Claude Code. Earlier milestones remain in [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) and [docs/testing.md](docs/testing.md)._

## Current phase

**v2.1 integrated; awaiting Code0 work, hosting and Bhavya's approval.** PRs #9 (overhaul), #10 (frontend final polish) and #8 (product-experience audit) are merged into `feat/integration` with merge commits. Every open PR head and `main` are ancestors of `feat/integration`, so draft [PR #7](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/7) carries the whole release. Nothing has been merged into `main`. The merge plan is in [docs/release-checklist.md](docs/release-checklist.md#main-merge-plan).

## v2.1 integration (Claude Code, 2026-12-13)

- **Merged:** PR #9 `850d0df`, PR #10 `895243f`, PR #8 `56d2bc7` (screenshots reviewed: synthetic demo data only).
- **Fixed during integration:** `ConfirmDialog` let focus leave the modal while submitting (component tests and a real Chrome keyboard check); cross-site writes with `SameSite=None` and no `Origin` (unit tests). Client test timeout raised to 15 s for loaded machines. Claude Code edited `client/` here only because the integration task asked for the dialog fix.
- **Verified on the integrated source:** server 110 passed + 1 Linux-only skip; client 33/33 (re-run 2026-12-25); build; smoke 6/6; Chrome workflow 13/13 with three users; axe clean; no overflow at 7 widths; assets unchanged. See [testing](docs/testing.md#final-v21-integration-claude-code-2026-12-13).
- **Sourcery findings:** release-blocking ones fixed (claim locks and submit race, production `CLIENT_ORIGIN`, `SameSite=None` writes). Documented as limits: closed-report photo URLs stay public, old notification titles, notifications after commit, legacy passwords over 72 bytes.
- **Independence:** Claude Code authored PR #9, so its review of #9 is not independent.

## Branches and review

| Branch | Purpose | PR | State |
|---|---|---|---|
| `chore/github-workflows` | Node 22 CI | [#5](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/5) | Open against `main`; earlier docs-only checks skipped package steps |
| `feat/backend-core` | Auth, reports, photos, server foundation | [#1](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/1) | Open against `main` |
| `feat/ownership-claims` | Claims and notifications | [#2](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/2) | Open, stacked on backend core |
| `feat/matching-engine` | Explainable matching | [#3](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/3) | Open, stacked on claims |
| `feat/community-features` | Profiles, follows, feed, dashboard | [#6](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/6) | Open, stacked on matching |
| `feat/frontend-ui` | React application and QA | [#4](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/4) | Open against `main`; tip `85ba449` integrated |
| `audit/product-experience` | Product-experience audit | [#8](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/8) | Merged into `feat/integration` (`56d2bc7`) |
| `feat/comprehensive-overhaul` | Overhaul: transactions, security, a11y | [#9](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/9) | Merged into `feat/integration` (`850d0df`) |
| `feat/frontend-final-polish` | Frontend final polish | [#10](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/10) | Merged into `feat/integration` (`895243f`) |
| `feat/integration` | Combined app, demo, release docs | [#7](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/7) | Draft; contains every branch above |

The merge sequence and acceptance gates are in [docs/release-checklist.md](docs/release-checklist.md). Merge commits preserve stacked ancestry. Bhavya's review and explicit authorization are required before merging into `main`.

## Verified on integration

- Server: lint clean; 84/84 tests passed across seven files.
- Client: lint clean; 13/13 component tests passed across six files; production build succeeded with a 395.85 kB initial JS chunk.
- Real Chrome workflow: 12 checkpoints passed against a dedicated in-memory MongoDB. Registration, session restoration, JPEG/PNG uploads, search, matching, notifications, private claims, third-user evidence privacy, approval, recovery, follow/feed/unfollow and logout were exercised.
- Production routing smoke: four checks passed for SPA root/nested routes and JSON API/upload 404s.
- CI: backend and frontend jobs passed on both the branch push and PR #7, with package installs, lint, tests and build actually executed.

See [docs/testing.md](docs/testing.md) for exact commands, results and the distinction between browser and component tests.

## Comprehensive overhaul (Claude Code, 2026-12-12)

Branch `feat/comprehensive-overhaul`, based on `feat/integration` `c7d93b0`, with [PR #9](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/9) against `feat/integration` for Codex to review and integrate. Nothing was merged, force-pushed or deleted. Full findings are in [docs/overhaul-audit.md](docs/overhaul-audit.md).

- **Data integrity:** approve, cancel and recovery, plus report status changes and deletion that close claims, now run in MongoDB transactions. **MongoDB must run as a replica set** (Atlas already does); startup refuses a standalone server.
- **Security:** 72-byte bcrypt password limit; cross-site write rejection (`CROSS_SITE_REQUEST`); closed reports private to their owner.
- **Matching:** accents ignored; weights, thresholds and the disclaimer are unchanged; 0.67 area score re-verified.
- **Frontend:** 16:10 photo frames restored; on phones the report summary now follows the photo; axe WCAG 2.2 AA violations fixed (now none); dialog focus trap; reduced motion.
- **Performance:** browse-query index (10,001 → 12 documents examined; 32.1 → 1.9 ms on 20,000 reports); one-year immutable caching for fingerprinted assets.
- **Verified:** server 98 passed + 1 Linux-only (passes in CI); client 16/16; build; production smoke 6/6; browser workflow 12/12 on the Vite preview and on a same-origin production build; no overflow at 7 widths; CI green on every commit.
- **Code0:** Activities 2 and 3 files (`server/tests/claims.test.js`, `client/src/utils/reportValidation.js`, `client/src/components/reports/PhotoPicker.jsx`, `client/src/pages/CreateReportPage.test.jsx`) were not modified. `CODE0_USAGE.md` was not touched.

## Demo, documentation and deployment

`npm run demo` in `server/` starts a local-only, dedicated `lostory_demo` database seeded with three synthetic users, eight reports and six generated item photographs. `npm run seed:demo` is restricted to a MongoDB database named `lostory_demo`. Automated test fixtures are separate. Reviewed Gemini screenshots and five fresh live demo captures are in [docs/screenshots/](docs/screenshots/); the original claim screenshot containing private evidence was excluded.

The README, architecture reference, API contract, interview notes and [deployment guide](docs/deployment.md) are prepared. Production Express can serve the built React SPA and API from one origin. **No hosted URL or live deployment has been verified.** Bhavya needs a Node host, HTTPS, MongoDB secrets and a persistent upload volume, followed by hosted smoke checks.

## Code0

Activity 1 source review was delivered, with independent verification by Bhavya still pending. Activities 2 and 3 are reserved for genuine Code0 sessions. `CODE0_USAGE.md` remains Bhavya-owned; no unverified Code0 implementation or usage has been attributed to the project. Later required checkpoints also remain pending.

## Known limitations

- Local-disk photos need a persistent volume in production.
- Matching uses lexical terms and city/area text, without synonyms or geographic distance.
- Claim evidence is text only; recovery relies on participant confirmation.
- Graceful shutdown is verified on Linux in CI; it should still be observed once on the chosen host.
- MongoDB must be a replica set (claim transactions).
- Photos of closed reports remain reachable by URL; notifications are written after commit and keep old titles.
- No hosted deployment yet; the hosting choice (persistent disk) needs Bhavya's decision.
