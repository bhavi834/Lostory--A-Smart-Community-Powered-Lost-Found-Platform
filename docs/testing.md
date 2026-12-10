# Testing

Results below are copied from real runs. Nothing is recorded here until it has actually been run.

## Server (Claude Code)
- Stack: Vitest + Supertest + `mongodb-memory-server`.
- Every test run starts its own throwaway in-memory MongoDB, so a personal or production database
  is never touched. The first run downloads a MongoDB binary (~100 MB) into the npm cache.
- Command: `cd server && npm test`

### Coverage by file
| File | What it proves |
|---|---|
| `tests/health.test.js` | Liveness; readiness 200 when connected and **503 after a real disconnect**; JSON 404 for unknown routes; malformed JSON → 400; security headers |
| `tests/auth.test.js` | Registration, password hashing, case-insensitive duplicate email (409), field-level validation errors, login, identical error for wrong password vs unknown email, NoSQL operator injection rejected, auth rate limit (21st attempt → 429), cookie session restore, logout, tampered token, deleted account |
| `tests/reports.test.js` | Create via JSON and multipart, photo served back, fake image rejected by file signature (415), no orphaned report when the form is invalid, enum/date/required validation, auth required, browse ordering, filters, text search, closed reports hidden, pagination, empty/invalid query params, own reports, get by id / 404 / bad id, owner-only edit/close/delete (403), immutable type/owner/status, edits only while open, status transition rules, add/remove photos (files deleted from disk), 4-photo cap, delete removes files |

### Recorded runs
| Date | Branch / commit | Command | Result |
|---|---|---|---|
| 2026-12-10 | `feat/backend-core` @ `51f1bcd` | `npm run lint && npm test` | lint clean · **3 files, 39 tests passed** (≈10 s) |

### Manual boot check (2026-12-10)
`node src/server.js` against a throwaway in-memory MongoDB:
- `JWT_SECRET=short` → process exits with code 1 and lists the invalid variable.
- `GET /api/health` → 200, `GET /api/health/ready` → 200, `POST /api/auth/register` with
  `Origin: http://localhost:5173` → 201 with `Access-Control-Allow-Origin` and `-Credentials: true`.
- **Not verified:** graceful shutdown. On Windows, `SIGTERM` terminates the child process immediately,
  so the handler cannot run there. It has to be checked on Linux or the deployment host.

## Client (Gemini)
_Pending: `client/` not created yet._

## CI (Codex)
_Pending: `.github/workflows` not created yet._
