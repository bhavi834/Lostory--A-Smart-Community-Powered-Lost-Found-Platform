# Overhaul v3: audit and plan

Branch `overhaul/v3`, from `main` at `4adb929`. Evidence for each item comes from the baseline run on 2026-12-25 (screenshots at 390, 768 and 1440 px in the QA output folder; code review of the routes and components named below). Scope was limited to correctness, security and the main journey; no rewrite and no new framework.

## Baseline (before any change)

| Check | Result |
|---|---|
| Server lint / tests | clean / 110 passed, 1 skipped |
| Client lint / tests | clean / 33 passed |
| Production build, main chunk | `index-*.js` 398.54 kB (126.69 kB gzip) |
| `smoke:production` | 6 of 6 |
| `qa` browser workflow | 13 of 13 |
| axe audit | no WCAG 2.2 A/AA violations |

Two test-infrastructure problems appeared during the baseline: the in-memory MongoDB sometimes missed its 10 s start-up limit, and one client test failed under load because `findBy` waits only 1 s. Both were environment timing, not product defects (see "Test infrastructure").

## Ranked findings

| # | Problem | Evidence | Impact | Effort | Fix | Status |
|---|---|---|---|---|---|---|
| 1 | Photos of closed reports were public by URL | `express.static` served every file in `uploads/` without looking at the report | Privacy: a closed report's photos stayed reachable | Small | `GET /uploads/:filename` checks the owning report; closed means owner only; unreferenced files are not served | Done |
| 2 | A retried report submission created a second report | `createReport` had no idempotency; a timeout followed by a retry duplicated the report and its photos | Data integrity | Small | `Idempotency-Key` header, unique partial index per owner and key, client sends a key per form | Done |
| 3 | Only 10 strong matches were notified | `notifyPotentialMatches` used the default `limit` of 10 | Silent loss of strong matches | Trivial | Limit 25, the API maximum | Done |
| 4 | Closed linked lost report at recovery was untested | `confirmRecovery` skips a lost report that is no longer open | Behaviour was right but unprotected | Trivial | Test that recovery succeeds and leaves the closed report closed; documented | Done |
| 5 | The claim journey had no visible progress | `ClaimCard` showed a status badge only; a claimant could not see what happens next | Main journey unclear | Medium | `ClaimTimeline`: sent, review, handover, recovered, with a next-step sentence for the viewer | Done |
| 6 | The report page was very long on phones | Every match showed a five-row breakdown (3090 px page at 390 px) | Mobile usability | Small | Breakdown in a `details` element: the best match open, others one tap away (2852 px) | Done |
| 7 | Duplicate "Recovered" badges on a recovered claim | `ClaimCard` showed the claim and report badge with the same label | Visual noise | Trivial | Report badge hidden when it equals the claim status | Done |
| 8 | No shared button or loading placeholder | Buttons were repeated class strings; loading used a spinner | Consistency | Small | `Button` and `Skeleton` components; `LoadingState` uses skeletons and respects reduced motion | Done |
| 10 | A replayed create dropped the user's later edits silently | With an idempotency key, a resubmission after a lost response returns the old report (200) and the new edits are ignored | Silent data loss | Small | Client shows a notice and opens the existing report so the user can edit it | Done |
| 9 | Test infrastructure timing | MongoDB start-up 10 s limit; `findBy` 1 s | Flaky runs on a busy machine | Trivial | 60 s launch limit; 5 s async-utility timeout. No assertion changed | Done |

## Not done

- A full redesign of every page, a design-token overhaul (the existing Tailwind theme tokens were kept) and a toast component. Pages other than the claim card and matches panel were not restyled.
- Splitting large components (`UserProfilePage`, `ReportDetailPage`) was not attempted; tests protect their behaviour but the risk and time did not fit.
- Bundle size is unchanged: routes were already lazy-loaded and photos use `loading="lazy"`.
