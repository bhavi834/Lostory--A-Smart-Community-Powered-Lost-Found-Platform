# Frontend Implementation Brief (Gemini)

Branch `feat/frontend-ui` · worktree `e:\Lostory\worktrees\frontend-ui` · you own `client/` only.

## 1. Brand
The official logo is `branding/lostory-logo.png` (1536×1024 PNG). It shows a glowing violet-to-blue
location pin containing a shopping bag and a magnifying glass, an orbit swoosh, the rounded
wordmark **Lostory**, and the tagline *"Every lost item has a story."* on a **transparent**
background (RGBA; the corner pixels have alpha 0). An earlier version of this brief said "pure
black"; that was wrong, and the overhaul audit corrected it.

- Copy it unchanged into `client/public/lostory-logo.png`. Do not crop, recolour, trace, vectorise
  or regenerate it.
- Because `branding/lostory-logo.png` is an RGBA transparent PNG whose tagline (`— Every lost item has a story. —`) uses dark charcoal (`#2A2536`) and deep plum (`#371C67`), place it on crisp light surfaces (`#FFFFFF` / `#F8F9FC`) so both the wordmark and tagline keep strong contrast. Use the violet/blue palette for accents, buttons, borders, and focus rings.
- Favicon: `<link rel="icon" type="image/png" href="/lostory-logo.png">`. It is the exact asset; it
  will look small at 16 px, which is accepted. Do not make a derived icon.

Palette sampled from the logo pixels. Use these as Tailwind theme tokens:

| Token | Hex | Sampled from |
|---|---|---|
| `ink` | `#161421` | not sampled: the logo has no background colour; near-black text token used by the client |
| `violet-glow` | `#8D50C5` | top of the pin |
| `violet` | `#6947C4` | pin body |
| `periwinkle` | `#7C6BDD` | left swoosh |
| `blue` | `#3862D3` | pin tip |
| `sky` | `#5386E4` | right swoosh |
| `plum` | `#371C67` | wordmark "L" |

Check every text/background pair against WCAG AA (4.5:1 for body text). Some mid-tone violets fall
short of 4.5:1 for small text on dark surfaces, so use them for accents, borders and focus rings
there. (An axe WCAG 2.2 AA audit of the client found no contrast violations; see
`docs/overhaul-audit.md`.)

Personality: calm, trustworthy, community-first. It is a place people visit when they are stressed
about something they lost. Avoid stock "SaaS dashboard" layouts, KPI tile walls and decorative
statistics.

## 2. Stack
React + Vite + JavaScript, Tailwind CSS, React Router, Axios, TanStack Query, Lucide React.
Tests: Vitest + React Testing Library. These come from the architecture reference
(`docs/architecture.md` §1).

## 3. API integration rules
- One Axios instance in `client/src/api/client.js`: `baseURL: '/api'`, `withCredentials: true`.
- `vite.config.js` proxy: `/api` and `/uploads` → `http://localhost:5000`.
- Errors: read `error.response.data.error.code` and `.message`. Map `VALIDATION_ERROR.details` to
  the matching form fields.
- Session: `GET /api/auth/me` on load. A `401` means signed out. Protected routes redirect to `/login`.
- The full contract is in `docs/api-reference.md`. Do not invent endpoints. If something is
  missing, add a request to `PROJECT_STATUS.md`.

## 4. Pages
| Route | Purpose | Endpoints |
|---|---|---|
| `/` | Landing: logo, what Lostory does, how recovery works, CTA | `GET /reports?limit=6` (real recent reports) |
| `/register`, `/login` | Auth forms with inline validation errors | `POST /auth/register`, `/auth/login` |
| `/reports` | Browse: search, filters (type, category, colour, city, status), pagination | `GET /reports` |
| `/reports/new` | Lost/found report form with photo upload (≤ 4, preview, size/type hints) | `POST /reports` (multipart) |
| `/reports/:id` | Shareable report detail; owner tools (edit, status, photos, delete); "Claim this item" for found reports; matches panel | `GET /reports/:id`, `GET /reports/:id/matches`, `POST /reports/:id/claims` |
| `/reports/:id/edit` | Edit own open report | `PATCH /reports/:id`, photo endpoints |
| `/reports/:id/claims` | Finder reviews claims (evidence shown only here) | `GET /reports/:id/claims`, approve/reject/cancel/confirm |
| `/claims` | My claims (as claimant / as finder) | `GET /claims?role=` and actions |
| `/notifications` | Notification list, mark read | notifications endpoints |
| `/dashboard` | Personal overview built from real counts | `GET /dashboard` 🟡, `GET /reports/mine` |
| `/users/:id` | Profile, follow button, reports, recovery history | community endpoints 🟡 |
| `/feed` | Activity from people you follow | `GET /feed` 🟡 |

🟡 endpoints are being built by Codex. Build those screens against the contract and show the error
state if the endpoint returns 404. Never fall back to fake data.

## 5. UX requirements
- Every async view has **loading**, **empty**, **error** and **success** states.
- Match results must show the score, the per-signal reasons, and the sentence *"Similarity is a
  suggestion, not proof of ownership."*
- The claim form explains that evidence is private and only the finder sees it.
- Status badges for report and claim statuses use text as well as colour.
- Mobile first: usable at 360 px. Keyboard navigable, visible focus rings, labelled inputs,
  `alt` text for report photos (use the report title).
