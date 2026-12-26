# Product audit and 3.0 roadmap

Written 2026-12-26 against `main` at `14a8af6` (PR #22 merged). Everything under "Baseline" was measured on that commit in a clean worktree. Everything under "Findings" comes from [PROJECT_STATUS.md](../PROJECT_STATUS.md), [docs/overhaul-audit.md](overhaul-audit.md) and reading the code. It is **not** a fresh penetration test or a full accessibility audit; those are listed as work still to do.

## Baseline

| Measure | Result |
| --- | --- |
| Stack | Node 22, Express 5, Mongoose 9, Zod 4; React 19, Vite 8, Tailwind 4, TanStack Query 5, React Router 7 |
| Server tests | 122 passed, 1 skipped (Linux-only shutdown test), 13 files, ~49 s |
| Client tests | 39 passed, 11 files, ~41 s |
| Production build | succeeds; entry chunk 398.9 kB (126.8 kB gzip), pages are lazy-loaded |
| Database | MongoDB replica set required (claim transactions); tests use `mongodb-memory-server` |
| Models | User, Report, Claim, Connection, Notification |
| Hosted deployment | none; `render.yaml` and [deployment.md](deployment.md) are prepared but unverified |
| Dependencies | `npm ci` reports 0 vulnerabilities in both packages |

Worktrees found: twelve under `E:\Lostory\worktrees`, all for already-merged branches except this one. The primary checkout at `E:\Lostory\Lostory--A-Smart-Community-Powered-Lost-Found-Platform` is 104 commits behind `origin/main`; nothing was changed there.

## Findings

### Critical

None known. Claim approval, cancellation and recovery already run in MongoDB transactions, cross-site writes are rejected, and closed reports are private to their owner.

### High

- **Claim evidence is text only and recovery depends on participant confirmation.** There is no claim event history, so the timeline is derived from claim status and timestamps rather than stored events.
- **No private messaging or handover coordination.** Finder and claimant have no in-app channel, which is the main gap in "Communicate → Recover".
- **Photos of closed reports stay reachable by direct URL** (the report itself is private). Photos live on local disk, so a hosted deployment needs a persistent volume.
- **Notifications are written after the transaction commits.** A crash between the two loses a notification; there is no outbox.
- **No hosted deployment**, so nothing here has been verified outside a developer machine.
- **Assessment-era documents are still prominent** (`docs/assessment-*.md`, `CODE0_USAGE.md`, `INTERVIEW_PREPARATION.md`). They are truthful history and must stay, but the README and product pages should not lead with them.

### Medium

- Matching is lexical and uses city/area text; there are no synonyms and no geographic distance.
- Browse supports exact-city matching only; no location search, coordinates or map.
- Accounts cannot change password, delete themselves, or set notification or privacy preferences. There is no settings page.
- No roles, moderation or abuse reporting.
- No light/dark theme.
- Legacy passwords longer than 72 bytes (bcrypt limit) are a known edge.

### Low

- No PWA manifest, no printable notices or QR codes.
- OpenAPI specification does not exist; the API is documented in Markdown only.
- Tailwind class suggestions from the editor (`aspect-[16/10]`) are cosmetic.

## Roadmap

Status as of this commit. Only the first row is implemented.

| # | Workstream | Status |
| --- | --- | --- |
| 1 | Saved reports and saved searches | **Done**, in this branch, with server and client tests |
| 2 | Browse filter refinements: date range, brand, more sorts, `Nearest` | Planned |
| 3 | Claim event log (append-only, written in the same transaction) | Planned, prerequisite for 4 |
| 4 | Claim-scoped messaging (REST first; Socket.IO only if polling proves inadequate) | Planned |
| 5 | Handover proposals and dual confirmation | Planned, after 4 |
| 6 | Account settings: change password, delete account, notification preferences | Planned |
| 7 | Matching v2 with a synthetic evaluation set compared against the current baseline | Planned |
| 8 | Roles, abuse reports, audit log | Planned |
| 9 | Geospatial discovery with approximate public locations | Planned |
| 10 | Printable notices with QR codes to existing report URLs | Planned |
| 11 | OpenAPI specification checked against the routes | Planned |
| 12 | Theme support, PWA, visual similarity experiments | Deferred until the above are done |

Each item ships as its own branch and pull request with tests. Items 12 and the "visual similarity" experiment stay deferred unless measurements show they help; none of this has been decided to be worth building beyond what is listed.

## Decisions that need Bhavya

- Whether to tag `v3.0.0` once the scope is met, and when to merge to `main`.
- Hosting choice (needs a persistent upload volume and a MongoDB replica set).
- Whether an email provider is available for password reset and verification; until then those features stay out.
- Licence: none is set in the repository.
