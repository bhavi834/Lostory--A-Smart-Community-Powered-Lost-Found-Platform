# GEMINI.md

Follow **[AGENTS.md](AGENTS.md)**. It is the canonical engineering guide for this repository.

Gemini-specific notes:
- Gemini owns `client/` on `feat/frontend-ui` (worktree `e:\Lostory\worktrees\frontend-ui`).
  Do not edit `server/`, `docs/api-reference.md` or `.github/`. If the API contract does not cover
  something the UI needs, add it to *Requests between agents* in `PROJECT_STATUS.md`.
- Build against **[docs/api-reference.md](docs/api-reference.md)**. Your design brief is
  **[docs/frontend-brief.md](docs/frontend-brief.md)**.
- Use the official logo `branding/lostory-logo.png` exactly as supplied: copy the file into
  `client/public/`, then do not crop, recolour, redraw or regenerate it.
- Before committing, run `cd client && npm run lint && npm test && npm run build`.
