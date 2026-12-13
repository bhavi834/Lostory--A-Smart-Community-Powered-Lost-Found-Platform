# Assessment release checklist

## Integrated branch acceptance (v2.1, 2026-12-13)

- [x] PR #9 (`850d0df`), PR #10 (`895243f`) and PR #8 (`56d2bc7`) merged into `feat/integration` with merge commits; no history was rewritten.
- [x] Server lint and 107 tests (1 Linux-only skip), client lint and 28 tests, build, production smoke 6/6 on the integrated source ([testing](testing.md#final-v21-integration-claude-code-2026-12-13)).
- [x] Chrome workflow 13/13 with three users on a same-origin production build; axe WCAG 2.2 A/AA clean; no overflow at seven widths.
- [x] Official logo and architecture assets unchanged (SHA-256 checked).
- [x] Code0-reserved files and `CODE0_USAGE.md` unchanged by the integration.
- [ ] CI green on the final pushed `feat/integration` commit (recorded on PR #7).
- [ ] Bhavya independently verifies and records Code0 Activity 1; genuine Activities 2 and 3 run and are verified before their changes are included.
- [ ] Bhavya chooses and provisions a host with a persistent photo volume, MongoDB (replica set), HTTPS and secrets, then records hosted smoke checks and the URL ([deployment](deployment.md)).

## Main merge plan

Checked on 2026-12-13: `main` (`e501914`) and the head of every open PR (#1–#6, #8, #9, #10) are ancestors of the `feat/integration` head. [PR #7](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/7) therefore contains all of them, and merging it cannot conflict with `main`.

1. Wait for genuine Code0 Activity 2 and 3 work, if it is to be included. Base those branches on the latest `feat/integration`, open PRs against it, review, and merge them there first.
2. Confirm CI is green on the final `feat/integration` commit and that the PR #7 diff is the expected one.
3. Bhavya marks PR #7 ready for review and, **only with Bhavya's explicit approval**, merges it into `main` with a **merge commit** (not squash or rebase, which would rewrite the reviewed history).
4. Afterwards, PRs whose head is now in their base branch may close automatically as merged. Close any that remain open with a comment pointing to PR #7. Delete no branches until the assessment is complete.

The older one-PR-at-a-time sequence (#5, #1, #2, #3, #6, #4) is no longer needed: it would reach the same tree with more retargeting and more chances of duplicate commits.

If a base-branch update makes a PR show unexpected commits, pause and inspect `git merge-base` and `git log` before changing the branch. Never force push.

## Submission gate

- [ ] Hosted URL opens on desktop and mobile; health and readiness checks pass.
- [ ] HTTPS cookie attributes, session restoration and real photo persistence after restart are verified.
- [ ] Full lost → found → match → private claim → approval → recovery is verified on the hosted app with a third user's privacy check.
- [ ] All required Code0 checkpoints are genuinely completed and recorded by Bhavya, with actual prompts, outputs and independent verification.
- [ ] CI is green on the final integrated commit; screenshots and README point to that commit's behavior.
- [ ] No secrets, personal documents, private ownership evidence or fabricated metrics appear in the repository or public screenshots.
- [ ] Bhavya can explain the architecture, matching weights, claim consistency, privacy and deployment limitations from `INTERVIEW_PREPARATION.md`.
- [ ] Submit the repository and verified hosted URL only after final review.
