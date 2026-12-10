# AGENTS.md: Lostory engineering instructions (canonical)

This is the single source of engineering rules for every contributor: human, Claude Code, Codex,
Gemini and Code0. `CLAUDE.md` and `GEMINI.md` only add tool-specific notes on top of this file.

## Project
Lostory is a community-powered lost and found platform built with the MERN stack for the Frigga
Cloud Labs Software Developer Intern Technical Assessment. Developer: Bhavya Chauhan.

Read before changing code:
- `docs/architecture.md`: layers, data model, status workflows, matching, security
- `docs/api-reference.md`: **the HTTP contract** between `client/` and `server/`
- `docs/parallel-development.md`: who owns which files and branches
- `PROJECT_STATUS.md`: what is done, in progress and blocked

## Repository layout
```
branding/          official logo (never edit, regenerate or redraw it)
docs/              architecture, API contract, testing, parallel development
server/            Express + Mongoose API (Node 22, ES modules)
client/            React + Vite + Tailwind app
```

## Ground rules
1. **Do not edit files you do not own** (see `docs/parallel-development.md`). If a change is
   needed, describe it in your PR or in `PROJECT_STATUS.md` → *Requests between agents*.
2. **The API contract is shared.** A change to request or response shapes needs a matching update
   to `docs/api-reference.md` in the same PR, and it must be called out in the PR description.
3. **Never commit secrets.** Only `.env.example` files are tracked. No real connection strings,
   tokens or personal data in code, tests, docs or screenshots.
4. **No fake functionality.** No hardcoded statistics, placeholder endpoints, dummy buttons or
   mock data presented as real. A feature that is not built yet is left out or labelled as such.
5. **Do not fabricate AI usage.** `CODE0_USAGE.md` only records Code0 sessions that actually
   happened, with real prompts and results. Never attribute one tool's output to another.
6. **Do not force-push, rewrite shared history, or merge into `main` without review.**

## Code style
- JavaScript (ES modules) everywhere. Prettier config at the root (`singleQuote`, `printWidth 100`).
- Name things after the domain: `report`, `claim`, `finder`, `claimant`, not `data`, `item2`, `obj`.
- Keep controllers thin. Rules that touch several documents belong in `server/src/services/`.
- Comments explain *why* (a non-obvious decision or constraint), never *what* the next line does.
- No new dependency without a clear need. Mention every new dependency in the PR.
- No dead code, unused imports, commented-out blocks or speculative abstractions.

## Backend conventions (`server/`)
- Response envelope: `{ data, meta? }` on success, `{ error: { code, message, details? } }` on failure.
- Throw `AppError` (from `src/utils/AppError.js`) with an HTTP status and an error `code` from the
  table in `docs/api-reference.md`. The central error handler formats every error.
- Validate every input with Zod through `validate()` middleware (`src/middleware/validate.js`).
  Handlers read `req.validated.{body,query,params}`, never raw `req.query`.
- Mongoose models own field constraints and indexes. `toJSON` strips private fields and exposes `id`.
- Never return `passwordHash` or claim `evidence` outside the claim endpoints.
- Use conditional atomic updates (`findOneAndUpdate` with a status filter) for status transitions.

## Frontend conventions (`client/`)
- All HTTP calls go through `client/src/api/` (one Axios instance with `withCredentials: true`,
  TanStack Query hooks). Components do not import Axios.
- Every data view handles loading, empty, error and success states.
- Use the official logo from `branding/lostory-logo.png` (copied unchanged into `client/public/`).
- Accessibility: semantic HTML, labelled form controls, visible focus, WCAG AA contrast.

## Testing
- Server: `cd server && npm test` (Vitest + Supertest against an in-memory MongoDB, so the run
  never touches a real database).
- Client: `cd client && npm test` (Vitest + React Testing Library).
- Run the relevant tests before every commit, and paste the real results in the PR.
- Never weaken validation, auth or rate limits to make a test pass.

## Commits and pull requests
- Conventional commits: `feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`.
- Small, coherent commits. Stage only the files you intend to change.
- PR description: Summary · Motivation · Implementation · Verification (real commands and output) ·
  Known limitations · Dependencies on other branches · Acceptance checklist.
