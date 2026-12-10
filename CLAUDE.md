# CLAUDE.md

Follow **[AGENTS.md](AGENTS.md)**. It is the canonical engineering guide for this repository.

Claude Code-specific notes:
- Claude Code owns `server/` on `feat/backend-core` (worktree `e:\Lostory\worktrees\backend-core`).
  Do not edit `client/` or `.github/`; record cross-team requests in `PROJECT_STATUS.md`.
- Claude Code keeps `docs/api-reference.md` and `docs/architecture.md` in sync with the backend
  implementation.
- Claude Code cannot operate the Code0 VS Code extension. When a Code0 checkpoint is due, write
  the prompt for Bhavya to run manually, and never fill in `CODE0_USAGE.md` results on Bhavya's behalf.
- Before committing, run `cd server && npm run lint && npm test`.
