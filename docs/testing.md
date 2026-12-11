# Testing

Results below are copied from real runs. Nothing is recorded here until it has actually been run.

## Server (Claude Code)
- Stack: Vitest + Supertest + `mongodb-memory-server`.
- Every test run starts its own throwaway in-memory MongoDB, so a personal or production database
  is never touched. The first run downloads a MongoDB binary (~100 MB) into the npm cache.
- Command: `cd server && npm test`

_No server results recorded yet._

## Client (Gemini)
- Stack: Vitest + React Testing Library + jsdom.
- Command: `cd client && npm run lint && npm test && npm run build`

### Coverage by file
| File | What it proves |
|---|---|
| `src/App.test.jsx` | Landing page rendering with official logo and recent reports request |
| `src/pages/AuthPages.test.jsx` | Login/Register validation, `POST /auth/login`, and field-level `EMAIL_TAKEN` mapping |
| `src/pages/ReportsPage.test.jsx` | Community discovery query parameters (`q`, `city`, `category`, `status`, pagination) |
| `src/pages/CreateReportPage.test.jsx` | Found/lost reporting multipart `FormData` (`location[area]`, `location[city]`, `photos`), photo preview, and `VALIDATION_ERROR` field mapping |
| `src/pages/MatchingAndClaims.test.jsx` | Similarity score breakdown + mandatory ownership disclaimer, private claim submission with `lostReportId`, finder claim approval, and recovery confirmation |
| `src/pages/Workflows.test.jsx` | Notifications read/read-all, honest `404 ROUTE_NOT_FOUND` degradation on unmounted community endpoints, profile follow/unfollow and recovery history, protected redirects, mobile navigation drawer, owner status transitions, and 404 page |

### Recorded runs
| Date | Branch | Command | Result |
|---|---|---|---|
| 2026-12-10 | `feat/frontend-ui` | `cd client && npm run lint && npm test && npm run build` | lint clean · **6 files, 13 tests passed** · Vite build succeeded (`dist/assets/index-C6j82kse.js`, 495.26 kB) |
| 2026-12-11 | `feat/frontend-ui` | `cd client && npm run lint && npm test && npm run build` | lint clean · **6 files, 13 tests passed** (`15.89 s`) · route-split build (`dist/assets/index-DOJebNVv.js`, `395.84 kB` / `126.15 kB` gzip; `2.70 s`) |
| 2026-12-11 | `feat/frontend-ui` (`5ccc17e`) | `cd client && npm run lint && npm test && npm run build` + Playwright Chromium QA (`:5174` → `:5000`) | lint clean · **6 files, 13 tests passed** (`19.73 s`) · build (`dist/assets/index-DpAs0Vq_.js`, `395.85 kB` / `126.15 kB` gzip; `3.73 s`) · 13 screenshots + desktop/tablet/mobile (`0` overflow, `0` uncaught JS errors) |

## CI (Codex)
_Pending: `.github/workflows` not created yet._
