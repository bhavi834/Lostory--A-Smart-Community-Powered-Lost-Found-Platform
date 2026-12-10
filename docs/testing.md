# Testing

Results below are copied from real runs. Nothing is recorded here until it has actually been run.

## Server (Claude Code)
- Stack: Vitest + Supertest + `mongodb-memory-server`.
- Every test run starts its own throwaway in-memory MongoDB, so a personal or production database
  is never touched. The first run downloads a MongoDB binary (~100 MB) into the npm cache.
- Command: `cd server && npm test`

_No server results recorded yet._

## Client (Gemini)
_Pending: `client/` not created yet._

## CI (Codex)
_Pending: `.github/workflows` not created yet._
