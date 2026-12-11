# Assessment release checklist

## Integrated branch acceptance

- [x] Latest verified frontend tip `85ba449` merged into `feat/integration` without rewriting the backend/community/CI ancestry.
- [x] Server lint, 84 backend tests, client lint, 13 component tests and client production build passed locally.
- [x] Real Chrome workflow passed with a dedicated in-memory database, three authenticated users, JPEG and PNG uploads, claim privacy and recovery.
- [x] Production routing smoke check passed for the SPA and JSON API/upload 404 responses.
- [x] Genuine, privacy-reviewed screenshots and synthetic demo photos are documented; official logo and architecture assets remain unchanged.
- [x] README, deployment guide, test record and interview notes describe current source code.
- [x] Integration PR #7 backend and frontend package CI checks passed on both push and pull request.
- [ ] Bhavya independently verifies and records Code0 Activity 1; genuine Activities 2 and 3 run and are verified before their changes are included.
- [ ] Bhavya provisions a hosted Node service, persistent photo volume, MongoDB, HTTPS and secrets, then records hosted smoke checks and URL.

## PR merge sequence

The repository allows merge commits, squash merges and rebases. **Use merge commits for the stacked feature PRs** so their original ancestry is retained without force pushes or duplicate commits in later PRs. Do not delete branches until the assessment is complete.

1. Merge [#5 CI](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/5) into `main`. Its existing green checks only proved the workflow could run on a docs-only branch; package commands were skipped.
2. Merge [#1 backend core](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/1) into `main` after its package CI runs on the updated base.
3. Retarget [#2 claims](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/2) from `feat/backend-core` to `main`, then merge with a merge commit after checks and review.
4. Retarget [#3 matching](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/3) from `feat/ownership-claims` to `main`, then merge with a merge commit.
5. Retarget [#6 community](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/6) from `feat/matching-engine` to `main`, then merge with a merge commit.
6. Merge [#4 frontend](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/pull/4) into `main` with a merge commit after its actual package CI has run. The current skipped Sourcery review is not a client build result.
7. Retarget the integration PR to the resulting `main`, inspect the now-small diff, rerun CI and review, then merge only with Bhavya's explicit authorization. Incorporate verified Code0 commits before this step if they exist.

If a base-branch update makes a PR show duplicate commits, pause and inspect `git merge-base` and `git log` before changing the branch. Do not squash a lower stacked PR and then force push a dependent branch as a shortcut.

## Submission gate

- [ ] Hosted URL opens on desktop and mobile; health and readiness checks pass.
- [ ] HTTPS cookie attributes, session restoration and real photo persistence after restart are verified.
- [ ] Full lost → found → match → private claim → approval → recovery is verified on the hosted app with a third user's privacy check.
- [ ] All required Code0 checkpoints are genuinely completed and recorded by Bhavya, with actual prompts, outputs and independent verification.
- [ ] CI is green on the final integrated commit; screenshots and README point to that commit's behavior.
- [ ] No secrets, personal documents, private ownership evidence or fabricated metrics appear in the repository or public screenshots.
- [ ] Bhavya can explain the architecture, matching weights, claim consistency, privacy and deployment limitations from `INTERVIEW_PREPARATION.md`.
- [ ] Submit the repository and verified hosted URL only after final review.
