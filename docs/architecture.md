# Lostory Architecture

> Every lost item has a story.

This document is derived from the official architecture reference supplied for the project:
[`docs/assets/lostory-architecture.png`](assets/lostory-architecture.png) (copied byte-for-byte from the
original `lostory architecture.png`).

![Lostory architecture reference](assets/lostory-architecture.png)

## 1. What the reference specifies

The reference is a top-down, five-layer stack under the `LOSTORY` root. Each layer names its
technologies and the development tools responsible for it.

| # | Layer                 | Technologies (from the reference) | Responsible tools (from the reference) |
|---|-----------------------|-----------------------------------|----------------------------------------|
| 1 | Presentation          | React · Vite · Tailwind CSS       | Gemini + Codex + Code0                 |
| 2 | API communication     | Axios · REST · TanStack Query     | Codex                                  |
| 3 | Backend application   | Node.js · Express · JWT · Zod     | Claude + Codex + Code0                 |
| 4 | Business logic        | Matching · Claims · Social network| Claude + Codex                         |
| 5 | Database              | MongoDB · Mongoose · Indexes      | Claude + Code0                         |

The layers are connected strictly vertically: each layer talks only to the layer directly below it.

Note: the bottom edge of the image shows a scroll-down indicator, so the original diagram may have
continued below the captured area. Everything in this document is based only on what is visible. If
there is more to the diagram, the missing part should be supplied and this document updated.

## 2. How the layers map to the codebase

```
client/  (React + Vite + Tailwind)                    ── Layer 1: Presentation
  src/api/       Axios instance + TanStack Query hooks ── Layer 2: API communication
        │  HTTPS, JSON (multipart for photos), httpOnly auth cookie
        ▼
server/  (Node.js + Express)
  src/app.js, routes/, middleware/, validators/        ── Layer 3: Backend application
        (Express routing, JWT auth, Zod validation, error handling, security middleware)
  src/services/                                        ── Layer 4: Business logic
        matching.service.js   claim.service.js   notification.service.js   (social: Codex)
  src/models/                                          ── Layer 5: Database
        Mongoose schemas + indexes  →  MongoDB
```

The "strictly vertical" rule from the reference becomes a code rule:

- React components never call Axios directly; they use hooks in `client/src/api/`.
- Route handlers (controllers) stay thin: parse validated input, call a service or model, shape the
  response. Rules that involve more than one document (claims, matching, notifications) live in
  `services/`.
- Only models and services touch Mongoose.

## 3. Key technical decisions

| Decision | Choice | Reason |
|---|---|---|
| Auth transport | JWT in an `httpOnly`, `SameSite=Lax` cookie | The token is never readable by JavaScript, so an XSS bug cannot steal it. Logout can clear it server-side. |
| Same-origin API | Vite dev proxy `/api` → `:5000`; same-site deployment in production | Keeps `SameSite=Lax` cookies working and avoids CSRF exposure that `SameSite=None` would add. |
| Cross-site writes | `middleware/crossSite.js` on `/api` | Non-GET requests must come from the API's own origin or a configured `CLIENT_ORIGIN` (checked via `Origin`, or via `Sec-Fetch-Site` when there is no `Origin`); otherwise 403 `CROSS_SITE_REQUEST`. This is a second CSRF layer, needed when `COOKIE_SAME_SITE=none`. With `SameSite=None`, a write that carries the session cookie but neither `Origin` nor `Sec-Fetch-Site` is refused too, because the browser would send that cookie from any site. Requests without the cookie (curl, server-to-server) are unaffected. |
| Validation | Zod schemas per route (`body`, `query`, `params`) | One source of truth for input shape. Coerces types, so no raw user objects reach Mongo queries (prevents operator injection). |
| Password hashing | `bcryptjs` (bcrypt algorithm, cost 12) | Same algorithm as native `bcrypt` without a native build step, which often fails on Windows and on free hosting. |
| Matching | Deterministic weighted scoring computed on request | Explainable and reproducible, needs no paid AI API, and needs no extra collection that could go stale. See §6. |
| Photo storage | Local disk (`server/uploads/`) with type, size and magic-byte checks | Proportionate to the assessment. Known limitation: free hosts often have ephemeral disks. Swapping in object storage only affects `upload.js`. |
| Claim consistency | MongoDB transactions, conditional status filters and partial unique indexes | Approve, cancel, recover, report status changes and report deletion each change several documents, so each runs in one transaction (`withTransaction` in `config/db.js`) and either fully happens or not at all. Conditional filters still make a concurrent loser get 409. **Transactions need a replica set:** startup refuses a standalone `mongod`. Atlas is a replica set; locally use `--replSet rs0` and `rs.initiate()`, and tests and the demo use a single-node `MongoMemoryReplSet`. |
| Express version | Express 5 | Rejected promises in async handlers reach the error handler automatically, and the default query parser does not build nested objects from `?a[$ne]=`. |

## 4. Data model

Five collections. All have `createdAt` and `updatedAt` timestamps. All API output goes through a
`toJSON` transform that renames `_id` to `id` and removes `__v` and private fields.

### users
| Field | Type | Rules |
|---|---|---|
| name | String | required, trimmed, 2–60 chars |
| email | String | required, lowercase, **unique index** |
| passwordHash | String | required, `select: false`, never serialised |
| bio | String | optional, ≤ 280 chars |
| location | String | optional, ≤ 100 chars (e.g. "Pune") |

### reports
| Field | Type | Rules |
|---|---|---|
| owner | ObjectId → users | required, indexed |
| type | `lost` \| `found` | required |
| title | String | 3–120 chars |
| description | String | 10–2000 chars |
| category | enum | `electronics, wallet, keys, bag, documents, jewellery, clothing, accessories, pet, other` |
| color | enum \| null | `black, white, grey, silver, gold, red, orange, yellow, green, blue, purple, pink, brown, beige, multicolour` |
| location.area | String | required, ≤ 160 chars (e.g. "Central Library, 2nd floor") |
| location.city | String | required, ≤ 80 chars |
| eventDate | Date | required, not in the future: the date the item was lost or found |
| photos | [{ filename }] | ≤ 4 images |
| status | enum | `open → claim_approved → recovered`, or `open ⇄ closed` (see §5) |
| recoveredAt | Date \| null | set when the status becomes `recovered` |

Indexes:
- `{ status, type, category, eventDate }`: candidate lookup for matching and filtered browsing.
- `{ owner, createdAt }`: "my reports" and profile listings.
- Text index on `title` (weight 3), `description`, `location.area`, `location.city`: search.

### claims
| Field | Type | Rules |
|---|---|---|
| report | ObjectId → reports | the **found** report being claimed |
| claimant | ObjectId → users | the person claiming ownership |
| finder | ObjectId → users | copied from `report.owner` so authorisation does not need a join |
| lostReport | ObjectId → reports \| null | optional: the claimant's own matching lost report |
| message | String | ≤ 500 chars, short note to the finder |
| evidence | String | **private**, 20–2000 chars: proof only the real owner would know |
| status | enum | `pending, approved, rejected, withdrawn, cancelled, recovered` |
| active | Boolean | true while `pending` or `approved` |
| reviewNote | String \| null | finder's note on approve, reject or cancel |
| decidedAt, recoveredAt | Date \| null | |

Indexes:
- **Partial unique** `{ report, claimant }` where `active: true`: one live claim per person per item.
- **Partial unique** `{ report }` where `status: 'approved'`: at most one approved claim per item,
  enforced by the database as a backstop to the conditional status update.
- `{ finder, status, createdAt }` and `{ claimant, status, createdAt }`: claim inboxes.

Privacy: `evidence` is only returned by claim endpoints, and claim endpoints only answer the claimant
and the finder. Anyone else gets `404`, so they cannot even confirm that a claim exists.

### connections (follow graph)
`{ follower, following }`, with a **unique compound index** on the pair and a secondary index on
`{ following }`. A schema validator rejects self-follows.

### notifications
`{ recipient, type, message, actor?, report?, claim?, relatedReport?, read }`
- `type`: `claim_submitted, claim_approved, claim_rejected, claim_withdrawn, claim_cancelled,
  item_recovered, potential_match, new_follower`
- Index `{ recipient, read, createdAt }`.
- **Partial unique** `{ recipient, report, relatedReport }` where `type: 'potential_match'`, so the
  same pair of reports never notifies the same person twice.

## 5. Status workflows

### Report
```
           owner: close            owner: reopen
   open ───────────────▶ closed ─────────────────▶ open
    │ ▲
    │ │ claim cancelled
    ▼ │
 claim_approved ── recovery confirmed ──▶ recovered
    (finder approved a claim)

   open ── owner marks recovered (returned offline / found it themselves) ──▶ recovered
```
- Only `open` reports can be edited, receive claims, or appear as match candidates.
- When a report leaves `open` through the owner, its pending claims are rejected automatically
  with a note.

### Claim
```
 pending ──finder approve──▶ approved ──either party confirms──▶ recovered
    │                           │
    ├──finder reject──▶ rejected└──either party cancel──▶ cancelled  (report back to open)
    └──claimant withdraw──▶ withdrawn
```
Approval runs as one transaction with two conditional steps:
1. `reports.findOneAndUpdate({ _id, status: 'open' }, { status: 'claim_approved' })`. If no
   document matches, someone else already won and the request gets `409`.
2. `claims.findOneAndUpdate({ _id, status: 'pending' }, { status: 'approved' })`. If the claimant
   withdrew in the meantime, the request gets `409` and the transaction aborts, so step 1 is
   discarded. There are no compensating writes.

On recovery, the found report and the claimant's linked lost report (if any) both become `recovered`,
and the remaining pending claims on the item are rejected, all in one transaction. Notifications
are sent only after the transaction commits. `tests/claims.consistency.test.js` injects a failure
at each step and checks that nothing partial is left behind.

Submitting a claim is also a transaction. It creates the claim and conditionally writes the
report (`status: 'open'`), so a concurrent close or delete either rejects the new claim or makes
the submission fail with 409. A claim is never left pending on a closed or deleted report.

**Retries and photos.** `POST /api/reports` accepts an `Idempotency-Key`; a unique partial index on `(owner, idempotencyKey)` lets only one of several identical requests create the report, and the others receive it back. `GET /uploads/:filename` looks up the report that owns the file (index on `photos.filename`) and hides photos of closed reports from everyone but the owner. A linked lost report that is no longer open is left unchanged when a recovery is confirmed.

**Limitation:** notifications are written after commit and are not part of the transaction. A
failed notification is logged and does not undo the action; if the process crashes between
commit and notification, that alert is lost. The claim and report state stays consistent.

## 6. Matching engine

`services/matching.service.js` compares a report with **open** reports of the **opposite type**,
excluding the same owner. Weights come from the project brief:

| Signal | Weight | How it is scored (0–1) |
|---|---|---|
| Category | 25% | Same category = 1. Related pair (e.g. wallet ↔ bag, jewellery ↔ accessories) = 0.5. Either is `other` = 0.5. Otherwise 0, and the candidate is **excluded** as incompatible. |
| Description & keywords | 30% | Keywords = title + description, lower-cased, stop-words removed, light plural stemming. Score = overlap coefficient `|A∩B| / max(min(|A|,|B|), 4)`. The floor of 4 stops a one-word report from scoring 100%. |
| Location | 20% | Different city = 0. Same city = 0.5 + 0.5 × overlap coefficient of area keywords, `|A∩B| / max(min(|A|,|B|), 1)`. Example: {central, library, 2nd, floor} vs {library, reading, room} share 1 of 3, so 0.5 + 0.5 × 1/3 = 0.67. Cities and keywords are compared without accents ("Zürich" = "Zurich"). |
| Date proximity | 15% | Within 1 day = 1, then a linear fall to 0 at 30 days. A found date cannot be more than 2 days before the lost date, and candidates more than 60 days apart are excluded. |
| Colour | 10% | Same = 1, related (grey/silver, gold/yellow, brown/beige, multicolour/any) = 0.5, different = 0. **Missing on either side = 0.5 (neutral)**, so leaving a field blank is not treated as a mismatch. |

`score = round(100 × Σ weight × signal)`. Results are sorted by score, then by date proximity, then
by id, so the output is fully deterministic. Every result carries a per-signal breakdown with a
human-readable reason. The response includes a note that similarity is a suggestion, **not proof
of ownership**. Ownership is only established through the claim workflow.

When a new report is created, candidates scoring ≥ 60 cause a `potential_match` notification to the
candidate's owner. The partial unique index above de-duplicates these.

## 7. Security model

- `helmet` security headers, `cors` restricted to `CLIENT_ORIGIN`, JSON and urlencoded bodies capped
  at 100 kB, uploads capped at 5 MB × 4 files.
- `express-rate-limit`: a general API limit, plus a stricter limit on `/api/auth/login` and
  `/api/auth/register`.
- JWT signed with `JWT_SECRET` (at least 32 chars, checked at startup) with an expiry
  (`SESSION_TTL_HOURS`, default 168 h; the cookie expires at the same time). The middleware re-loads the user so deleted accounts lose access.
- Login returns the same `INVALID_CREDENTIALS` error for an unknown email and for a wrong password,
  and runs a bcrypt comparison in both cases to reduce timing differences.
- Ownership checks: report mutations require `report.owner === req.user.id`. Claim actions check
  the role (finder or claimant) and the current status.
- Uploads: MIME allow-list (JPEG, PNG, WebP), a magic-byte check of the saved file, random file
  names, and `X-Content-Type-Options: nosniff`.
- Errors: no stack traces outside development. Unknown errors return a generic `INTERNAL_ERROR`.
- Environment is validated with Zod at startup. The process refuses to start with a missing or weak
  configuration.

## 8. Where the brief and the reference need reconciling

| Topic | Reference / brief says | Adjustment | Why |
|---|---|---|---|
| Backend ownership | Reference: Backend = Claude + Codex + Code0. Brief: Claude primarily owns `server/`. | Claude owns `server/` core (auth, reports, matching, claims, notifications). Codex builds social-network endpoints on a branch cut from `feat/backend-core`, in its own files. | Avoids two agents editing the same files at once. See `docs/parallel-development.md`. |
| Code0 | Listed on four layers | Code0 checkpoints are run **manually by Bhavya** in VS Code and logged in `CODE0_USAGE.md`. | Code0 is a VS Code extension that Claude Code cannot drive. Its usage must be genuine. |
| bcrypt | Brief lists `bcrypt` | `bcryptjs` | Same algorithm without a native compile step. See §3. |
| Matching persistence | Not specified | Computed on request. Only notifications are stored. | Avoids stale match records when reports are edited or closed. |
| Photo storage | Not specified | Local disk for now | Documented limitation. |
