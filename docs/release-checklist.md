# Assessment release checklist

## Integrated branch acceptance (v2.1, 2026-12-13)

- [x] PR #9 (`850d0df`), PR #10 (`895243f`) and PR #8 (`56d2bc7`) merged into `feat/integration` with merge commits; no history was rewritten.
- [x] Server lint and 107 tests (1 Linux-only skip), client lint and 28 tests, build, production smoke 6/6 on the integrated source ([testing](testing.md#final-v21-integration-claude-code-2026-12-13)).
- [x] Chrome workflow 13/13 with three users on a same-origin production build; axe WCAG 2.2 A/AA clean; no overflow at seven widths.
- [x] Official logo and architecture assets unchanged (SHA-256 checked).
- [x] Code0-reserved files and `CODE0_USAGE.md` unchanged by the integration.
- [x] CI green on `58450e1`: run `49085152746` completed backend and frontend package installs, lint, tests and client build. Recheck after any later integration commit.
- [ ] Code0 activities: not completed. Bhavya has not verified or recorded any (see [recovered evidence](code0-recovered-evidence.md)).
- [ ] Bhavya chooses and provisions a host with a persistent photo volume, MongoDB (replica set), HTTPS and secrets, then records hosted smoke checks and the URL ([deployment](deployment.md)).

## Release record (2026-12-25)

- PR #7 (`feat/integration` into `main`) was marked ready and merged with a merge commit, `29debf6`. Its backend and frontend CI checks passed.
- PR #20 pointed the README badge, `render.yaml` and the deployment and demo docs at `main` (`be32366`). CI on `main` passed for both commits.
- PRs #1 to #6 and #10 were superseded and are closed. No branches were deleted and no history was rewritten.
- The release was merged on Bhavya's instruction. The unchecked items below did not happen and are not claimed.

## Submission gate

- [ ] Hosted URL opens on desktop and mobile; health and readiness checks pass.
- [ ] HTTPS cookie attributes, session restoration and real photo persistence after restart are verified.
- [ ] Full lost → found → match → private claim → approval → recovery is verified on the hosted app with a third user's privacy check.
- [ ] All required Code0 checkpoints are genuinely completed and recorded by Bhavya, with actual prompts, outputs and independent verification.
- [x] CI is green on `main` (`be32366`); screenshots and README render on `main`.
- [ ] No secrets, personal documents, private ownership evidence or fabricated metrics appear in the repository or public screenshots.
- [ ] Bhavya can explain the architecture, matching weights, claim consistency, privacy and deployment limitations from `INTERVIEW_PREPARATION.md`.
- [ ] Submit the repository and verified hosted URL only after final review.
