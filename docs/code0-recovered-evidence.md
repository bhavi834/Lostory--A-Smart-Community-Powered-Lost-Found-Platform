# Code0 evidence recovered from the extension's local session log

**Status: draft for Bhavya to review. Not entered into [CODE0_USAGE.md](../CODE0_USAGE.md) and not personally verified.**

`CODE0_USAGE.md` is Bhavya's own record, so this file does not replace it. It lists what Code0's local session records show, so Bhavya can check each item against the Code0 panel and write the log entries himself. The records are the extension's own files (`globalStorage/frigga.code0/agent-sessions/s1796924720287464.*` and the linked OpenRouter conversation `6ef24341-…`, last updated 2026-12-14 18:18 local time). A second, small Code0 conversation from 2026-12-11 belongs to a different repository and is not Lostory evidence.

## What the log actually contains

| # | Session | Prompt (start) | What Code0 did | Code changed | Count as an activity? |
|---|---|---|---|---|---|
| A | Architecture and database review (title "Lostory architecture and database review"), read-only | "LOSTORY – Code0 Activity 1: Independent Architecture and Database Review" | Located the logo and architecture assets, checked the repository copies against the originals, reviewed the documentation and proposed a MERN architecture. It reported seven design risks, including the redundant `claims.active` field, a two-step claim approval window and ephemeral photo storage. | None | Yes, as a read-only review |
| B | Backend source verification (follow-up in the same session), read-only | "Code0 Activity 1: Actual Backend Source Verification" | Read the models, services, controllers, validators and tests in the `feat/matching-engine` worktree (`3250d1e`). It re-checked each earlier risk, listed the indexes, and checked the matching weights. It proposed a same-claim concurrent approval test as the next task. | None | Yes, as a read-only review |
| C | Same-claim concurrent approval regression | "CODE0 ACTIVITY 2: SAME-CLAIM CONCURRENT APPROVAL REGRESSION" | Read the code and tests and submitted a plan, which was corrected once. Code0 never wrote the test: its edit was refused because the worktree was not a repository Code0 knew, and later calls returned "Not authenticated". | None | **No.** Planned only |
| D | Photo upload improvements | "CODE0 ACTIVITY 3 – PHOTO UPLOAD IMPROVEMENTS" | Read `PhotoPicker.jsx`, `reportValidation.js`, `ReportForm.jsx` and `api/reports.js`. Starting the work item failed with "Not authenticated". | None | **No.** Inspection only |

The last message in the conversation is a retrospective summary of "Activity 1" that Code0 wrote for the final prompt. It lists files that were read in several different sessions, so it should not be used as a record of one session.

## Accuracy notes Bhavya should include

- In session B, Code0 said the claim approval used "compensation logic" to revert the report. `claim.service.js` at `3250d1e` has no such logic (no revert, rollback or compensation code). The same answer labelled Finding A a "Confirmed defect" and also "already resolved". These are Code0 errors and should be recorded as suggestions not adopted.
- Session B inspected the old `feat/matching-engine` worktree, not the current code. The current implementation uses MongoDB transactions (`withTransaction` in `server/src/services/claim.service.js`).
- Several session A suggestions were not adopted. The `active` field was kept (the current code sets it together with `status` and backs it with the partial unique indexes). The `{ status, type, category, eventDate }` index already exists.
- No change made by Code0 reached the repository, so every fix and test in the project comes from Claude Code, Codex or Gemini.

## What is still missing

1. Bhavya's own entries in `CODE0_USAGE.md`: the actual date, prompt, Code0 contribution, files, his independent checks and the outcome, for A and B.
2. At least one more genuine session, and ideally two, so the total is three to five. Activities C and D never completed.
3. Bhavya's personal verification. Nothing here records that he performed any.

## Suggested focused Code0 sessions

Run each in the Code0 panel on `feat/integration` (`d41c0a6` or later), in a fresh branch. Keep each to one small task and record the real outcome, including failures.

1. **Architecture and schema review.** "Read `server/src/models/*.js` and `docs/architecture.md`. List each index with the query that needs it. Identify one index or validator you would change and explain why. Do not edit files." Then check three of the answers in the source yourself.
2. **Concurrent claim approval regression.** "Add one test to `server/tests/claims.test.js` that sends several simultaneous `POST /api/claims/:id/approve` requests for the same pending claim. Expect exactly one 200, the rest 409, one approved claim, report status `claim_approved`, one approval notification. Test only; no production change." Then run `cd server && npm test` from `E:\...` and read the test yourself. If Code0 can only plan, record that.
3. **Photo picker review.** "Review `client/src/components/reports/PhotoPicker.jsx` and `client/src/utils/reportValidation.js` for duplicate selection, preview-URL cleanup and keyboard accessibility. Find one concrete edge case and add a focused test in the existing test style." Then run `cd client && npm test` and try the edge case in the browser.
4. **Optional: matching or API validation.** Ask Code0 to explain how `compareReports` scores one pair, and compare its numbers with the README worked example (77).

If Code0 reports "Not authenticated" or refuses to edit the worktree, fix that first (sign in again, and open the repository folder Code0 recognises) so the session produces real changes.
