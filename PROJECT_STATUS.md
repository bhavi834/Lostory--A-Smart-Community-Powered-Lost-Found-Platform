# Project Status

_Updated 2026-12-25 by Claude Code. Earlier milestones remain in [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) and [docs/testing.md](docs/testing.md)._

## Current phase

**Released to `main` on 2026-12-25** through [PR #7](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/7) (`29debf6`) and [PR #20](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/20) (`be32366`); [PR #22](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/22) (overhaul v3) was then merged into `main` with Bhavya's approval; see [docs/overhaul-v3-plan.md](docs/overhaul-v3-plan.md). **Not completed:** the Code0 requirement (`CODE0_USAGE.md` still has five Pending checkpoints; [recovered evidence](docs/code0-recovered-evidence.md) is an unverified draft), a hosted deployment, and Bhavya's recorded personal verification. Latest test results are in [docs/testing.md](docs/testing.md).

## v2.1 integration (Claude Code, 2026-12-13)

- **Merged:** PR #9 `850d0df`, PR #10 `895243f`, PR #8 `56d2bc7` (screenshots reviewed: synthetic demo data only).
- **Fixed during integration:** `ConfirmDialog` let focus leave the modal while submitting (component tests and a real Chrome keyboard check); cross-site writes with `SameSite=None` and no `Origin` (unit tests). Client test timeout raised to 15 s for loaded machines. Claude Code edited `client/` here only because the integration task asked for the dialog fix.
- **Verified on the integrated source:** server 110 passed + 1 Linux-only skip; client 33/33 (re-run 2026-12-25); build; smoke 6/6; Chrome workflow 13/13 with three users; axe clean; no overflow at 7 widths; assets unchanged. See [testing](docs/testing.md#final-v21-integration-claude-code-2026-12-13).
- **Sourcery findings:** release-blocking ones fixed (claim locks and submit race, production `CLIENT_ORIGIN`, `SameSite=None` writes). Documented as limits: closed-report photo URLs stay public, old notification titles, notifications after commit, legacy passwords over 72 bytes.
- **Independence:** Claude Code authored PR #9, so its review of #9 is not independent.

## Branches and review

All development PRs are resolved: #7, #8, #9, #11 to #20 and #22 are merged (#21 is a merged docs cleanup), and #1 to #6 and #10 are closed as superseded. No pull requests are open. Branches were not deleted. Details of each merge are in [docs/release-checklist.md](docs/release-checklist.md).

## Verified on the release

Server 122 passed and 1 Linux-only skip, client 39 passed, production build, production smoke 6/6, Chrome workflow 13/13 and axe clean, run on 2026-12-25 at `47ac4ec`, the code of PR #22 (later commits change documentation only); CI passed on the PR branch. See [docs/testing.md](docs/testing.md).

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

The Code0 requirement was not completed. `CODE0_USAGE.md` is Bhavya's record and still shows five Pending checkpoints. Code0's local log shows two read-only review sessions, summarised in [docs/code0-recovered-evidence.md](docs/code0-recovered-evidence.md); Bhavya has not verified them. No work by other tools is attributed to Code0.

## Known limitations

- Local-disk photos need a persistent volume in production.
- Matching uses lexical terms and city/area text, without synonyms or geographic distance.
- Claim evidence is text only; recovery relies on participant confirmation.
- Graceful shutdown is verified on Linux in CI; it should still be observed once on the chosen host.
- MongoDB must be a replica set (claim transactions).
- Photos of closed reports remain reachable by URL; notifications are written after commit and keep old titles.
- No hosted deployment yet; the hosting choice (persistent disk) needs Bhavya's decision.
