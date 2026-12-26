# Lostory API Reference

Base URL: `/api` (during development the Vite dev server proxies `/api` and `/uploads` to
`http://localhost:5000`).

Status legend: ✅ implemented and tested · 🟡 contract agreed, not yet implemented.
`PROJECT_STATUS.md` records which branch each endpoint landed on.

## Conventions

### Authentication
- `register` and `login` set an `httpOnly` cookie named `lostory_token`. Browsers send it
  automatically; the frontend never reads it.
- Axios must use `withCredentials: true` (required when the API is on another origin; harmless
  through the proxy).
- 🔒 = authentication required. Without a valid cookie the response is `401 UNAUTHENTICATED`.
- To find out whether a user is signed in, call `GET /api/auth/me` on page load.
- Cross-origin clients must be listed in `CLIENT_ORIGIN` (comma-separated). With
  `NODE_ENV=production` the server refuses to start unless `CLIENT_ORIGIN` is set explicitly.

### Success responses
```json
{ "data": { ... } }
```
List endpoints add pagination metadata:
```json
{ "data": [ ... ], "meta": { "page": 1, "limit": 12, "total": 37, "totalPages": 4 } }
```
`204 No Content` responses have no body.

### Error responses
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "path": "email", "message": "Invalid email address" }]
  }
}
```
`details` appears only on validation errors. Branch the UI on `code`, not on `message`.

| Status | `code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Body, query or params failed validation (`details` lists fields) |
| 400 | `INVALID_JSON` | Malformed JSON body |
| 400 | `INVALID_UPLOAD` | Too many files or a wrong field name |
| 401 | `UNAUTHENTICATED` | Missing, expired or invalid session |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password |
| 403 | `FORBIDDEN` | Authenticated but not allowed (e.g. editing someone else's report) |
| 403 | `CROSS_SITE_REQUEST` | A `POST`/`PATCH`/`DELETE` whose `Origin` is neither the API's own origin nor in `CLIENT_ORIGIN`, or a browser request marked `Sec-Fetch-Site: cross-site`. When `COOKIE_SAME_SITE=none`, a write that carries the session cookie but no `Origin` header is also rejected |
| 404 | `NOT_FOUND` | Resource does not exist, or is private to other users |
| 404 | `ROUTE_NOT_FOUND` | Unknown endpoint |
| 409 | `EMAIL_TAKEN` | Registration with an existing email |
| 409 | `DUPLICATE_CLAIM` | You already have a pending or approved claim on this report |
| 409 | `INVALID_STATE` | Action not allowed in the resource's current status |
| 413 | `PAYLOAD_TOO_LARGE` | JSON body > 100 kB or photo > 5 MB |
| 415 | `UNSUPPORTED_FILE_TYPE` | Photo is not JPEG, PNG or WebP |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error (no internal details exposed) |
| 503 | `SERVICE_UNAVAILABLE` | Database not reachable (readiness probe) |

### IDs, dates and enums
- IDs are 24-character hex strings. An invalid ID in a path returns `400 VALIDATION_ERROR`.
- Dates are ISO 8601 strings. `eventDate` input accepts `YYYY-MM-DD`.
- `type`: `lost | found`
- `category`: `electronics | wallet | keys | bag | documents | jewellery | clothing | accessories | pet | other`
- `color`: `black | white | grey | silver | gold | red | orange | yellow | green | blue | purple | pink | brown | beige | multicolour`
- Report `status`: `open | claim_approved | recovered | closed`
- Claim `status`: `pending | approved | rejected | withdrawn | cancelled | recovered`

## Shared object shapes

**User (self)**: returned by auth endpoints
```json
{ "id": "665f…", "name": "Asha Rao", "email": "asha@example.com", "bio": "", "location": "Pune",
  "createdAt": "2026-12-10T10:00:00.000Z", "updatedAt": "2026-12-10T10:00:00.000Z" }
```
**UserSummary**: embedded in other objects. Email is never exposed to other users.
```json
{ "id": "665f…", "name": "Asha Rao" }
```
**Report**
```json
{
  "id": "6660…",
  "type": "lost",
  "title": "Black leather wallet",
  "description": "Slim black leather wallet with a college ID and a metro card.",
  "category": "wallet",
  "color": "black",
  "location": { "area": "Central Library, 2nd floor", "city": "Pune" },
  "eventDate": "2026-12-08T00:00:00.000Z",
  "status": "open",
  "photos": [{ "id": "6660…", "url": "/uploads/3f9c2a…e1.jpg" }],
  "owner": { "id": "665f…", "name": "Asha Rao" },
  "recoveredAt": null,
  "createdAt": "2026-12-08T12:30:00.000Z",
  "updatedAt": "2026-12-08T12:30:00.000Z"
}
```
Photo `url` is relative to the API origin, so render it as `<img src={url}>` behind the proxy.

**Claim**: only ever visible to its claimant and the finder
```json
{
  "id": "6670…",
  "status": "pending",
  "message": "I think this is mine, I lost it on Monday.",
  "evidence": "Card slot has a torn lining and there is a photo of my dog behind the ID.",
  "report": { "id": "6661…", "title": "Wallet found near library", "type": "found", "status": "open" },
  "lostReport": { "id": "6660…", "title": "Black leather wallet" },
  "claimant": { "id": "665f…", "name": "Asha Rao" },
  "finder": { "id": "665e…", "name": "Rohan Mehta" },
  "reviewNote": null,
  "decidedAt": null,
  "recoveredAt": null,
  "createdAt": "…",
  "updatedAt": "…"
}
```
**Notification**
```json
{
  "id": "6680…",
  "type": "claim_submitted",
  "message": "Asha Rao submitted an ownership claim for \"Wallet found near library\".",
  "read": false,
  "actor": { "id": "665f…", "name": "Asha Rao" },
  "report": { "id": "6661…", "title": "Wallet found near library" },
  "relatedReport": null,
  "claim": "6670…",
  "createdAt": "…"
}
```

---

## Health ✅

| Method | Path | Auth | Response |
|---|---|---|---|
| GET | `/api/health` | – | `200 { "data": { "status": "ok", "uptime": 12.3 } }` |
| GET | `/api/health/ready` | – | `200 { "data": { "status": "ready", "database": "connected" } }` or `503 SERVICE_UNAVAILABLE` |

## Auth ✅

### `POST /api/auth/register`
Body:
```json
{ "name": "Asha Rao", "email": "asha@example.com", "password": "correct-horse-7" }
```
- `name` 2–60 chars. `email` must be valid (stored lower-case). `password` at least 8 characters and at most **72 bytes** in UTF-8 (bcrypt's limit, so accents and emoji count 2–4 each), with at least
  one letter and one number.
- `201 { "data": { "user": User } }` plus the session cookie.
- Errors: `400 VALIDATION_ERROR`, `409 EMAIL_TAKEN`, `429 RATE_LIMITED`.

### `POST /api/auth/login`
Body: `{ "email", "password" }` → `200 { "data": { "user": User } }` plus the session cookie.
Errors: `400`, `401 INVALID_CREDENTIALS`, `429`.

### `POST /api/auth/logout`
Clears the cookie → `204`. Safe to call when already signed out.

### `GET /api/auth/me` 🔒
`200 { "data": { "user": User } }` or `401 UNAUTHENTICATED`.

## Reports ✅

### `GET /api/reports`
Public community browse. Closed reports are never listed here.

| Query | Type | Default | Notes |
|---|---|---|---|
| `q` | string ≤ 100 | – | Full-text search over title, description, area and city |
| `type` | `lost \| found` | – | |
| `category` | category enum | – | |
| `color` | color enum | – | |
| `city` | string ≤ 80 | – | Case-insensitive exact match |
| `status` | `open \| claim_approved \| recovered` | `open` | |
| `owner` | user id | – | e.g. a profile's reports, or `status=recovered` for recovery history |
| `sort` | `newest \| oldest \| eventDate` | `newest` | With `q`, results are ordered by relevance first |
| `page` | int ≥ 1 | 1 | |
| `limit` | int 1–50 | 12 | |

`200 { "data": Report[], "meta": Pagination }`

### `GET /api/reports/mine` 🔒
Your own reports in every status, newest first. Query: `status`, `type`, `page`, `limit`.

### `GET /api/reports/:id`
`200 { "data": Report }` · `404 NOT_FOUND`. A **closed** report returns 404 to everyone except its owner (send the session cookie).

### `POST /api/reports` 🔒
Content type is either `multipart/form-data` (with photos) or `application/json` (without photos).

| Field | Required | Notes |
|---|---|---|
| `type` | ✓ | `lost \| found` |
| `title` | ✓ | 3–120 chars |
| `description` | ✓ | 10–2000 chars |
| `category` | ✓ | enum |
| `color` | – | enum, omit or send `""` for unknown |
| `location[area]` | ✓ | ≤ 160 chars. In JSON: `"location": { "area": "…", "city": "…" }` |
| `location[city]` | ✓ | ≤ 80 chars |
| `eventDate` | ✓ | `YYYY-MM-DD`, not in the future |
| `photos` | – | 0–4 files, JPEG, PNG or WebP, ≤ 5 MB each (multipart only) |

Optional header `Idempotency-Key` (8 to 64 letters, digits, `-` or `_`) makes the request safe to retry. The first request with a key creates the report and returns `201`. A repeat with the same key by the same user, including a concurrent one, returns `200` with the report that already exists, and stores no further photos. Keys are per user, are never returned in responses, and a malformed key gives `400 VALIDATION_ERROR`. Without the header, every request creates a new report. A replay ignores the body of the repeated request, so a client that lets the user change the form after a lost response must tell the user (the Lostory client opens the existing report with a notice).

`201 { "data": Report }` (`200` when replaying an idempotency key). Errors: `400`, `401`, `413`, `415`.

## Photos

### `GET /uploads/:filename`
Serves a stored photo. The photo is visible while its report is: photos of a `closed` report are served only to the owner (others get `404 NOT_FOUND`), and a file that no report refers to is not served. Responses use `Cache-Control: private, max-age=3600`, so a shared cache cannot keep a photo after its report closes.

### `PATCH /api/reports/:id` 🔒 owner
JSON body with any subset of `title, description, category, color, location, eventDate`. `color`
may be `null` to clear it. If `location` is sent, it must include both `area` and `city`. `type`
cannot be changed.
Only allowed while `status` is `open`.
`200 { "data": Report }`. Errors: `400`, `401`, `403 FORBIDDEN`, `404`, `409 INVALID_STATE`.

### `PATCH /api/reports/:id/status` 🔒 owner
Body: `{ "status": "closed" | "recovered" | "open" }`

Allowed transitions: `open → closed`, `open → recovered` (returned offline, or the owner found it),
`closed → open`. Leaving `open` this way rejects any pending claims on the report and notifies the claimants.
`200 { "data": Report }`. Errors: `403`, `404`, `409 INVALID_STATE`.

### `DELETE /api/reports/:id` 🔒 owner
Deletes the report, its photo files and its claims. Pending claimants are notified first. Not allowed while `claim_approved`.
`204`. Errors: `403`, `404`, `409 INVALID_STATE`.

### `POST /api/reports/:id/photos` 🔒 owner
`multipart/form-data` with field `photos` (1–4 files). A report holds at most 4 photos in total.
`200 { "data": Report }`. Errors: `400 VALIDATION_ERROR` (more than 4 photos in total), `403`, `409`, `413`, `415`.

### `DELETE /api/reports/:id/photos/:photoId` 🔒 owner
`200 { "data": Report }`

## Matching ✅

### `GET /api/reports/:id/matches` 🔒
Possible counterparts for an **open** report (found reports for a lost report, and the reverse).
The report must be `open`; otherwise the response is `409 INVALID_STATE`. `limit` is 1 to 25 (default 10). When a report is created or edited, owners of matching reports scoring 60 or more are notified, up to 25 per event.

| Query | Default | Notes |
|---|---|---|
| `limit` | 10 | 1–25 |
| `minScore` | 35 | 0–100 |

```json
{
  "data": [
    {
      "report": { "…Report": "…" },
      "score": 86,
      "breakdown": {
        "category":    { "weight": 0.25, "score": 1,    "reason": "Same category: wallet" },
        "description": { "weight": 0.3,  "score": 0.75, "reason": "Shared keywords: black, card, college, id, leather, wallet" },
        "location":    { "weight": 0.2,  "score": 0.67, "reason": "Same city (Pune), similar area" },
        "date":        { "weight": 0.15, "score": 1,    "reason": "Dates are 1 day(s) apart" },
        "color":       { "weight": 0.1,  "score": 1,    "reason": "Same colour: black" }
      }
    }
  ],
  "meta": { "count": 1, "note": "Similarity is a suggestion, not proof of ownership." }
}
```
The example is the real output for the lost wallet in *Shared object shapes* against a found report
"Wallet found near library" ("Black leather wallet with a college ID card, left on a reading room
desk.", Library reading room, Pune, one day later). `score` values in `breakdown` are 0–1 and rounded to two
decimals. The total is computed from the unrounded values. Creating or editing a report notifies owners of
matches scoring ≥ 60 (`potential_match`, at most once per pair of reports).

## Claims ✅

### `POST /api/reports/:id/claims` 🔒
Claim ownership of someone else's **found** report that is `open`.
```json
{ "evidence": "Private details only the owner would know (20–2000 chars)",
  "message": "Optional note to the finder (≤ 500)",
  "lostReportId": "optional id of your own open lost report" }
```
`201 { "data": Claim }`. Notifies the finder.
Errors: `400` (bad input, or `lostReportId` is not your own open lost report), `403 FORBIDDEN`
(claiming your own report), `404`, `409 INVALID_STATE` (not a found report, or not open, including a report closed or deleted while the claim was being submitted),
`409 DUPLICATE_CLAIM`.

### `GET /api/reports/:id/claims` 🔒 finder only
All claims on your found report, newest first, including evidence. `200 { "data": Claim[] }`.
Errors: `403`, `404`.

### `GET /api/claims` 🔒
Your claims. Query: `role=claimant|finder` (default `claimant`), `status`, `page`, `limit`.
`200 { "data": Claim[], "meta": Pagination }`

### `GET /api/claims/:id` 🔒 claimant or finder
`200 { "data": Claim }`. Any other user gets `404`.

### Claim actions 🔒
All return `200 { "data": Claim }`. Optional body `{ "note": "≤ 500 chars" }` where noted.

| Endpoint | Who | From → to | Side effects |
|---|---|---|---|
| `POST /api/claims/:id/approve` (note) | finder | pending → approved | Report `open → claim_approved`; notifies claimant |
| `POST /api/claims/:id/reject` (note) | finder | pending → rejected | Notifies claimant |
| `POST /api/claims/:id/withdraw` | claimant | pending → withdrawn | Notifies finder |
| `POST /api/claims/:id/cancel` (note) | either | approved → cancelled | Report back to `open`; notifies the other party |
| `POST /api/claims/:id/confirm-recovery` | either | approved → recovered | Report and linked lost report become `recovered`; other pending claims are rejected; notifies the other party |

Wrong role → `403 FORBIDDEN`. Wrong status, or another claim already approved → `409 INVALID_STATE`.

## Notifications ✅

| Method | Path | Notes |
|---|---|---|
| GET 🔒 | `/api/notifications?unread=true&page=1&limit=20` | `200 { "data": Notification[], "meta": { …Pagination, "unreadCount": 3 } }` |
| PATCH 🔒 | `/api/notifications/:id/read` | `200 { "data": Notification }` (404 if not yours) |
| PATCH 🔒 | `/api/notifications/read-all` | `200 { "data": { "updated": 3 } }` |

---

## Saved reports and searches ✅

All routes require a session. Every query is scoped to the signed-in user, so one account can never read or change another's bookmarks.

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/saved/reports?page&limit` | Newest bookmark first. An item whose report was closed by its owner or deleted comes back as `{ id, reportId, savedAt, report: null }`, so the bookmark can still be removed without leaking the report. |
| GET | `/api/saved/reports/ids` | Up to 500 report ids, used to render the saved state on cards. |
| PUT | `/api/saved/reports/:id` | Idempotent. `201` when created, `200` when already saved. `404` for a missing report or someone else's closed report. |
| DELETE | `/api/saved/reports/:id` | `204` whether or not it was saved. |
| GET | `/api/saved/searches` | Up to 20, newest first. |
| POST | `/api/saved/searches` | Body `{ name, filters }`. `filters` accepts `q`, `type`, `category`, `color`, `city` and must not be empty. `409 CONFLICT` for a duplicate name (case-insensitive), `409 INVALID_STATE` past 20 searches. |
| PATCH | `/api/saved/searches/:id` | Body `{ name }`. `404` when the search belongs to someone else. |
| DELETE | `/api/saved/searches/:id` | `204`, or `404` when it is not yours. |

Deleting a report also removes its bookmarks, inside the same transaction.

## Community ✅ (Codex: `feat/community-features`)

These contracts are implemented on `feat/community-features` in new files under `server/src/`.

**PublicProfile**
```json
{ "id": "665f…", "name": "Asha Rao", "bio": "…", "location": "Pune", "createdAt": "…",
  "stats": { "reports": 4, "recovered": 2, "followers": 10, "following": 3 },
  "isFollowing": false }
```
`isFollowing` is `false` for anonymous viewers and when viewing your own profile. `stats.reports`
leaves out closed reports unless you are viewing your own profile.

| Method | Path | Auth | Response |
|---|---|---|---|
| GET | `/api/users/:id` | optional | `200 { data: PublicProfile }` · `404` |
| PATCH | `/api/users/me` | 🔒 | Body: any of `name, bio, location`. Response: `200 { data: { user: User } }` |
| POST | `/api/users/:id/follow` | 🔒 | `201 { data: { following: true } }` · `400` self-follow · `404`. Idempotent: following again returns 200. Notifies with `new_follower`. |
| DELETE | `/api/users/:id/follow` | 🔒 | `204` (idempotent) |
| GET | `/api/users/:id/followers` | – | `200 { data: UserSummary[], meta: Pagination }` |
| GET | `/api/users/:id/following` | – | `200 { data: UserSummary[], meta: Pagination }` |
| GET | `/api/feed?page&limit` | 🔒 | Non-closed reports from people you follow, newest first: `200 { data: Report[], meta: Pagination }` |
| GET | `/api/dashboard` | 🔒 | See below |

`GET /api/dashboard` returns real counts computed from the database:
```json
{ "data": {
  "reports": { "open": 2, "claimApproved": 1, "recovered": 3, "closed": 0 },
  "claimsToReview": 1,
  "myActiveClaims": 2,
  "unreadNotifications": 4,
  "followers": 10,
  "following": 3
} }
```

Recovery history is `GET /api/reports?owner=<id>&status=recovered`. Shareable report links are
client routes (`/reports/:id`) backed by the public `GET /api/reports/:id`.
