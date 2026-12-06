# API.md

HTTP API of the HerbVerse backend (`herbverse-api`) and its integrations, for the **MERN stack** (MongoDB, Express, React, Node.js).

**Sources of truth:** the *HerbVerse Backend Analysis and Development Roadmap* (Phases 6 to 8, with its PostgreSQL and Prisma parts superseded by MongoDB and Mongoose), `DATABASE.md`, and the existing `HV` frontend. If this file and the roadmap disagree, this file wins. Game-state field names deliberately match the frontend `GameState` interface so screens change as little as possible.

---

## 1. Overview

| Item | Value |
|---|---|
| Style | REST, JSON only |
| Base path | `/api/v1` |
| Runtime | Node.js 22, TypeScript, Express 5 |
| Database access | Mongoose 8 on MongoDB (see `DATABASE.md`) |
| Auth | Short-lived JWT access token (Bearer header) plus rotating refresh token (httpOnly cookie) |
| Validation | Zod, strict schemas, unknown fields rejected |
| Time format | ISO 8601 UTC strings |
| Id formats | plants and levels: integer 1 to 50; users, questions, options, attempts: 24-character hex ObjectId strings |

The frontend (React, Vite) talks only to this API. External services are not called from the browser except static assets (Google Fonts, Unsplash images).

---

## 2. Conventions

### 2.1 Envelopes

Success:

```json
{ "data": { } }
```

Failure:

```json
{ "error": { "code": "LEVEL_LOCKED", "message": "Complete level 8 first.", "details": [] } }
```

- The frontend branches on `error.code`, never on `message`.
- `details` is an array of `{ "path": "answers[3].optionId", "message": "..." }` for validation errors, otherwise empty.
- `204` responses have no body.
- Every response carries an `X-Request-Id` header; the same id appears in server logs.
- Documents are returned with `id` (string), not `_id`, and never include `__v`, `passwordHash`, token hashes or `isCorrect` (before submit).

### 2.2 Status codes

| Code | Meaning |
|---|---|
| 200 / 201 / 204 | Success / created / success with no body |
| 400 | `VALIDATION_ERROR` (including a malformed ObjectId or plant id) or a semantic request error |
| 401 | `UNAUTHENTICATED` (missing or expired access token), `INVALID_CREDENTIALS`, `INVALID_REFRESH` |
| 403 | `FORBIDDEN` (role) or `LEVEL_LOCKED` |
| 404 | `NOT_FOUND` (also used when a resource belongs to someone else) |
| 409 | `EMAIL_TAKEN`, `ATTEMPT_ALREADY_SUBMITTED`, `ALREADY_IMPORTED`, `PLANT_NOT_PLAYABLE` |
| 410 | `ATTEMPT_EXPIRED` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 415 | `UNSUPPORTED_MEDIA_TYPE` (body must be `application/json`) |
| 429 | `RATE_LIMITED` (with `Retry-After` header) |
| 500 | `INTERNAL_ERROR` (no stack trace or internal detail in production) |
| 503 | `SERVICE_UNAVAILABLE` (database unreachable) |

### 2.3 Authentication

- Protected routes require `Authorization: Bearer <accessToken>`.
- Access token: JWT, 15 minutes, claims `sub` (user id), `role`, `iss`, `aud`, `exp`. Held in memory by the SPA, never in localStorage.
- Refresh token: random 256-bit value, 30 days, cookie `hv_refresh` with `HttpOnly; Secure; SameSite=Lax` (or `None` only if a cross-site setup forces it), `Path=/api/v1/auth`. Stored server-side only as a SHA-256 hash.
- Refresh rotates the token on every use. Presenting an already-revoked token revokes the whole token family.
- The refresh and logout endpoints also require the header `X-Requested-With: herbverse` and a matching `Origin`, as CSRF protection for the cookie-based calls.
- Cookies and CORS: the preferred deployment serves the API under the same site as the frontend (shared parent domain, or an `/api` rewrite on the frontend host). Unrelated domains risk blocked cross-site cookies.

### 2.4 Authorization

- Roles: `user` (default) and `admin` (content tools only, optional stage).
- No endpoint takes a user id. The acting user is always the token's `sub`.
- Resources owned by a user are always queried with the owner id; a mismatch returns `404`.
- Clients can never send or influence `role`, `stars`, `bestScore`, `score` or any derived value.

### 2.5 Validation rules (shared)

| Field | Rule |
|---|---|
| email | string, valid format, trimmed, lower-cased, max 254 |
| password | string, 10 to 128 characters; rejected if in a common-password list |
| displayName | string, 2 to 40 characters, trimmed, control characters removed |
| theme | `dark` or `light` |
| plant id (path or body) | integer 1 to 50 |
| attempt, question, option ids | 24-character hex ObjectId string |
| request body | max 100 KB; unknown fields rejected; `Content-Type: application/json` |

**NoSQL injection:** every field must parse as the expected primitive type (string, number, boolean, null) before it is used in a database query. Objects or arrays where a primitive is expected, for example `{"email": {"$gt": ""}}`, fail with `400 VALIDATION_ERROR`. This applies to body, query string and path parameters.

### 2.6 Pagination and filtering

None are needed and none are provided: the largest list is 50 plants (small, fixed, cacheable). Do not add pagination parameters until a collection can exceed a few hundred documents.

### 2.7 Caching

- Public content endpoints send `ETag` and `Cache-Control: public, max-age=300` (revalidate with `If-None-Match`).
- All user-specific endpoints send `Cache-Control: no-store`.

### 2.8 Versioning

The path carries the major version. Additive changes (new optional fields) stay in `v1`. Breaking changes require `/api/v2`.

---

## 3. Endpoints

Legend: **Auth** = Public, Cookie (refresh cookie), User (valid access token), Admin.

### 3.1 System

| Method and path | Auth | Purpose |
|---|---|---|
| GET `/health` | Public | Liveness plus a MongoDB ping. `200 {"data":{"status":"ok","db":"up"}}`; `503` if the database is unreachable. Mounted at `/health` and `/api/v1/health`. Returns no version, host or config details. |

### 3.2 Auth and account

#### POST `/auth/register`

Auth: Public. Creates the user and their progress document (level 1 unlocked) in one transaction, issues tokens.

Request:

```json
{ "email": "asha@example.com", "password": "correct-horse-battery", "displayName": "Asha" }
```

Response `201` (sets `hv_refresh` cookie):

```json
{ "data": { "user": { "id": "665f1c2e9b1d4a3c8e7f0a01", "email": "asha@example.com", "displayName": "Asha", "role": "user", "theme": "dark" }, "accessToken": "eyJ..." } }
```

Errors: `400 VALIDATION_ERROR`, `409 EMAIL_TAKEN` (unique index violation), `429 RATE_LIMITED`.

#### POST `/auth/login`

Auth: Public. Request `{ "email", "password" }`. Response `200`, same shape as register, sets cookie.
Errors: `400`, `401 INVALID_CREDENTIALS` (one generic message for unknown email and wrong password; response time kept equal), `429`.

#### POST `/auth/refresh`

Auth: Cookie. No body. Rotates the refresh token, returns `200 { "data": { "accessToken": "eyJ..." } }` and a new cookie. Also used on page load to restore a session.
Errors: `401 INVALID_REFRESH` (missing, expired, revoked or reused token; reuse revokes the family and clears the cookie), `429`.

#### POST `/auth/logout`

Auth: Cookie. Revokes the current refresh token, clears the cookie. `204`. Always succeeds, even without a valid cookie.

#### GET `/me`

Auth: User. `200 { "data": { "user": { "id", "email", "displayName", "role", "theme" } } }`.

#### PATCH `/me`

Auth: User. Body: `displayName?`, `theme?` (at least one). Returns the updated user. Errors: `400`.

#### DELETE `/me` (optional, stage 8)

Auth: User. Requires `{ "password": "..." }` in the body. Deletes the user's documents in all collections in one transaction. `204`. Errors: `401 INVALID_CREDENTIALS`.

#### POST `/auth/forgot-password` and POST `/auth/reset-password` (optional, stage 8)

Auth: Public. `forgot-password` takes `{ "email" }` and always returns `204` regardless of whether the email exists. `reset-password` takes `{ "token", "newPassword" }`; tokens are single-use and expire in 30 minutes; success revokes all refresh tokens of the user. Requires the email provider (section 6).

### 3.3 Content (public)

#### GET `/plants`

Auth: Public. All published plants, light fields, for the level map and Progress gallery.

```json
{ "data": [ { "id": 2, "name": "Tulsi", "scientificName": "Ocimum sanctum", "category": "Adaptogen / Sacred Herb", "icon": "🌿", "accentColor": "#5adc9a", "cardGradient": "linear-gradient(135deg, #1a3528 0%, #2a4a35 50%, #182a1e 100%)" } ] }
```

#### GET `/plants/:id`

Auth: Public. One plant for the Discovery and Uses and Anatomy steps. Contains no quiz data (quiz questions live in a separate collection).

```json
{ "data": { "id": 2, "name": "Tulsi", "scientificName": "Ocimum sanctum", "family": "Lamiaceae", "category": "Adaptogen / Sacred Herb", "habitat": "...", "description": "...", "uses": ["...", "...", "...", "...", "..."], "anatomy": [ { "part": "Leaf", "emoji": "🍃", "description": "...", "color": "#2a7a45" } ], "icon": "🌿", "accentColor": "#5adc9a", "cardGradient": "..." } }
```

Errors: `400` (id not an integer 1 to 50), `404` (unknown or unpublished).

#### GET `/garden/plants`

Auth: Public. The garden plants (those with a position), same shape as the frontend `gardenPlants`:

```json
{ "data": [ { "id": 2, "name": "Tulsi", "scientificName": "Ocimum sanctum", "description": "...", "x": 45, "y": 55, "icon": "🌿", "accentColor": "#5adc9a" } ] }
```

### 3.4 Game state

#### GET `/me/game-state`

Auth: User. Replaces `initGameState` and localStorage. Built from the user's single `userProgress` document. `levels` always has 50 entries; levels with no key in the document are returned locked.

```json
{ "data": {
  "levels": [
    { "id": 1, "unlocked": true,  "completed": true,  "stars": 3, "bestScore": 28 },
    { "id": 2, "unlocked": true,  "completed": false, "stars": 0, "bestScore": 12 },
    { "id": 3, "unlocked": false, "completed": false, "stars": 0, "bestScore": 0 }
  ],
  "totalStars": 3, "plantsDiscovered": 1, "gardenDiscoveries": 0,
  "rank": "Seedling", "completionPct": 2
} }
```

`unlocked`, `completed`, totals and `rank` are computed on read (see `DATABASE.md` section 8).

#### GET `/me/achievements`

Auth: User. `200 { "data": [ { "id": "first_plant", "title": "First Discovery", "description": "Complete your first plant level", "unlocked": true } ] }` (10 items). Icons stay in the frontend.

### 3.5 Quiz

#### POST `/levels/:plantId/attempts`

Auth: User. Starts a quiz, or resumes the user's unexpired in-progress attempt for that plant (`200` instead of `201`). Picks the plant's 15 active questions, shuffles option order, stores both orders on the attempt. The response never contains `isCorrect`.

```json
{ "data": {
  "attemptId": "665f1c2e9b1d4a3c8e7f0e02", "plantId": 2, "expiresAt": "2026-12-05T14:30:00Z",
  "questions": [
    { "id": "665f1c2e9b1d4a3c8e7f0b10", "prompt": "What is the scientific name of Tulsi?",
      "options": [ { "id": "665f1c2e9b1d4a3c8e7f0c03", "text": "Bacopa monnieri" }, { "id": "665f1c2e9b1d4a3c8e7f0c01", "text": "Ocimum sanctum" },
                   { "id": "665f1c2e9b1d4a3c8e7f0c04", "text": "Glycyrrhiza glabra" }, { "id": "665f1c2e9b1d4a3c8e7f0c02", "text": "Withania somnifera" } ] }
  ]
} }
```

Errors: `400`, `403 LEVEL_LOCKED` (the level has no entry in the user's progress), `404` (unknown or unpublished plant), `409 PLANT_NOT_PLAYABLE` (fewer than 15 valid questions), `429`.

#### GET `/attempts/:attemptId`

Auth: User, owner. Restores an attempt after a page refresh. In progress: same shape as the start response. Submitted: the same data as the submit response. Errors: `400`, `404` (including other users' attempts), `410 ATTEMPT_EXPIRED` for an expired in-progress attempt. Submitted attempts are removed automatically 90 days after they expire, after which this returns `404`.

#### POST `/attempts/:attemptId/submit`

Auth: User, owner. Request:

```json
{ "answers": [ { "questionId": "665f1c2e9b1d4a3c8e7f0b10", "optionId": "665f1c2e9b1d4a3c8e7f0c01" }, { "questionId": "665f1c2e9b1d4a3c8e7f0b11", "optionId": null } ] }
```

Rules: exactly 15 entries; unique `questionId`s that belong to the attempt; `optionId` is `null` or one of that question's four options. Grading, progress update and next-level unlock run in one MongoDB transaction. Scoring: 2 points per correct answer, 30 maximum; stars 1 at 15, 2 at 21, 3 at 26; level passes at 15 or more.

Response `200`:

```json
{ "data": {
  "result": { "score": 24, "maxScore": 30, "correctCount": 12, "incorrectCount": 3, "percentage": 80, "passed": true, "stars": 2, "nextLevelUnlocked": true },
  "review": [ { "questionId": "665f1c2e9b1d4a3c8e7f0b10", "prompt": "What is the scientific name of Tulsi?", "selectedOptionId": "665f1c2e9b1d4a3c8e7f0c01", "selectedText": "Ocimum sanctum", "correctOptionId": "665f1c2e9b1d4a3c8e7f0c01", "correctText": "Ocimum sanctum", "isCorrect": true, "points": 2 } ],
  "progress": { "level": { "id": 2, "unlocked": true, "completed": true, "stars": 2, "bestScore": 24 }, "totalStars": 5, "plantsDiscovered": 2, "rank": "Seedling", "completionPct": 4 },
  "newAchievements": []
} }
```

`review` has 15 entries (unanswered questions have `selectedOptionId: null`, `isCorrect: false`, `points: 0`). `stars` in `result` is this attempt's stars; `progress.level.stars` is the best ever. Errors: `400 VALIDATION_ERROR`, `404`, `409 ATTEMPT_ALREADY_SUBMITTED`, `410 ATTEMPT_EXPIRED`.

Stars and `bestScore` never decrease (`$max` updates), and a completed level never becomes uncompleted after a worse retry.

### 3.6 Garden

#### GET `/garden/discoveries`

Auth: User. `200 { "data": [1, 2, 5] }` (plant ids discovered in the garden).

#### POST `/garden/discoveries`

Auth: User. Idempotent (`$addToSet`). Request `{ "plantId": 2 }`. Response `200 { "data": { "plantId": 2, "alreadyDiscovered": false, "gardenDiscoveries": 3 } }`. Errors: `400` if the plant is not a garden plant, `404`.

The frontend calls this once per plant per visit when the avatar first reaches a plant; the server makes repeated calls harmless.

### 3.7 Progress import

#### POST `/me/progress/import`

Auth: User. One-time import of progress from the legacy `herbverse_state` localStorage key, offered at registration. Only per-level data is imported; the legacy garden count is a bare number and cannot be mapped to plants, so it is ignored.

```json
{ "levels": [ { "id": 1, "completed": true, "stars": 3, "bestScore": 28 } ] }
```

Validation: at most 50 entries, unique ids 1 to 50; `stars` 0 to 3; `bestScore` 0 to 30; `stars` consistent with `bestScore` (15 to 20 gives 1, 21 to 25 gives 2, 26 to 30 gives 3, below 15 gives 0); a level with stars greater than 0 requires the previous level to have stars greater than 0. The user must not have imported before (`progressImportedAt` is null) and must have no stars yet. On success, level entries are merged into the progress document (and the next level unlocked), `progressImportedAt` is set, and the response is the same as `GET /me/game-state`. Errors: `400 INCONSISTENT_PROGRESS`, `409 ALREADY_IMPORTED`. Imported data is self-reported and low-trust; it grants no privileges and no leaderboard exists.

To prevent importing access to locked levels, the payload may include entries only through the highest level with stars plus its immediate next level; if no level has stars, only level 1 may be included. Clients must omit locked zero-state placeholders from the legacy 50-level array.

### 3.8 Admin content tools (optional, stage 8; no frontend exists)

All require role `admin`; every call is logged with the acting user id.

| Method and path | Purpose |
|---|---|
| GET `/admin/plants` | all plants including unpublished, with a `playable` flag and validation problems |
| POST `/admin/plants` | create a plant |
| PUT `/admin/plants/:id` | update plant fields, uses, anatomy; toggle `isPublished` |
| GET `/admin/plants/:id/questions` | list questions with options and correctness |
| PUT `/admin/plants/:id/questions` | replace the 15 questions atomically; validates 4 options and exactly 1 correct each; follows the edit rule in `DATABASE.md` 12.4 |

A plant cannot be published unless it is playable.

---

## 4. Error catalog

| Code | HTTP | When |
|---|---|---|
| VALIDATION_ERROR | 400 | body, query or path failed schema validation (including operator objects and bad ObjectIds) |
| INCONSISTENT_PROGRESS | 400 | import data contradicts game rules |
| UNAUTHENTICATED | 401 | missing, malformed or expired access token (client should refresh once, then retry) |
| INVALID_CREDENTIALS | 401 | login or delete-account password wrong |
| INVALID_REFRESH | 401 | refresh cookie missing, expired, revoked or reused |
| FORBIDDEN | 403 | role not allowed |
| LEVEL_LOCKED | 403 | starting a quiz for a locked level |
| NOT_FOUND | 404 | unknown route, unknown or foreign resource |
| EMAIL_TAKEN | 409 | registration with an existing email |
| ATTEMPT_ALREADY_SUBMITTED | 409 | second submit |
| ALREADY_IMPORTED | 409 | second import |
| PLANT_NOT_PLAYABLE | 409 | plant lacks complete quiz content |
| ATTEMPT_EXPIRED | 410 | attempt older than its `expiresAt` |
| PAYLOAD_TOO_LARGE | 413 | body over 100 KB |
| UNSUPPORTED_MEDIA_TYPE | 415 | not JSON |
| RATE_LIMITED | 429 | limit exceeded; `Retry-After` set |
| INTERNAL_ERROR | 500 | unexpected failure; logged with request id |
| SERVICE_UNAVAILABLE | 503 | database or required dependency unavailable |

Mongoose and driver errors (`ValidationError`, `CastError`, duplicate key `11000`, transient transaction errors) are translated to these codes in the central error handler; raw database messages are never returned.

---

## 5. Rate limiting

Implemented with `express-rate-limit`; counters are in memory for a single instance. If the API is ever scaled to more than one instance, move counters to a shared store before doing so.

| Scope | Limit |
|---|---|
| All routes, per IP | 300 requests per 15 minutes |
| `/auth/register`, `/auth/login`, per IP and per email | 10 per 15 minutes; responses slow down after repeated failures |
| `/auth/refresh`, per IP | 60 per hour |
| Start attempt, per user | 30 per hour |
| `/auth/forgot-password`, per IP and per email (optional) | 5 per hour |

`/health` is excluded. The service must run behind a trusted proxy with `trust proxy` configured so the client IP is correct.

---

## 6. External services and integrations

The core API needs **no external API**. Planned and optional integrations:

| Service | Purpose | Required? | Notes |
|---|---|---|---|
| MongoDB (Atlas or self-managed replica set) | database | yes | TLS connection; replica set required for transactions; least-privilege database user |
| Error tracker (for example Sentry) | exception reporting | recommended | strip request bodies, headers, cookies and emails before sending |
| Uptime monitor | calls `/health` | recommended | |
| Email provider (for example Resend) | password reset only | optional, stage 8 | server-side only, API key in environment |
| Google Fonts, Unsplash images | frontend static assets | already present | no API calls, no keys |

### Integration rules

- All third-party credentials are server-side environment variables, never in frontend code or `VITE_` variables.
- Every outbound call has a timeout (10 seconds) and at most 2 retries with backoff, and only for idempotent operations. Email sending is not retried automatically; failure is logged and the user can request again.
- A failed integration never fails an unrelated request: email or error-tracker failure must not break gameplay endpoints.
- Outbound logs contain provider name, status and request id, never keys, tokens or message bodies.

### Webhooks

None are required at launch. If an email provider's delivery or bounce webhooks are added later: expose `POST /webhooks/<provider>` outside `/api/v1` auth, verify the provider's signature header against the raw body with a constant-time comparison and a timestamp tolerance (5 minutes), reject on failure with `401`, deduplicate by event id, respond `2xx` quickly, and process idempotently. The raw-body parser applies only to that route.

---

## 7. Environment variables

Defined and validated once in `src/config/env.ts`; the server refuses to start if a required value is missing or malformed. Only `.env.example` (with placeholders) is committed.

| Variable | Required | Purpose |
|---|---|---|
| NODE_ENV | yes | `development`, `test`, `production` |
| PORT | yes | listen port (for example 4000) |
| MONGODB_URI | yes | MongoDB connection string (replica set, TLS), separate per environment; contains credentials, never logged |
| MONGODB_DB_NAME | yes | database name (for example `herbverse`) |
| MONGODB_MIGRATE_URI | release step only | connection string of the migration user (index and validator changes); not present in the running app |
| JWT_ACCESS_SECRET | yes | at least 32 random bytes; different per environment |
| JWT_ISSUER, JWT_AUDIENCE | yes | token claims |
| ACCESS_TOKEN_TTL | yes | `15m` |
| REFRESH_TOKEN_TTL_DAYS | yes | `30` |
| COOKIE_DOMAIN | production | cookie scope |
| COOKIE_SECURE | yes | `true` outside local development |
| COOKIE_SAMESITE | yes | `lax` (or `none` if cross-site is unavoidable) |
| CORS_ORIGINS | yes | comma-separated exact frontend origins; no wildcard |
| TRUST_PROXY | production | proxy hop count |
| LOG_LEVEL | no | default `info` |
| SENTRY_DSN | no | error tracking |
| EMAIL_API_KEY, MAIL_FROM | stage 8 only | password reset email |
| DEV_SEED_EMAIL, DEV_SEED_PASSWORD | development only | credentials for the local development fixture; never set in staging or production |

Frontend (`HV`): `VITE_API_URL` (public API base URL; empty when `/api` is proxied on the same origin). It must hold no secret.

---

## 8. Security headers and CORS

- `helmet` defaults, `x-powered-by` disabled, HSTS set by the host.
- CORS allows only origins in `CORS_ORIGINS`, methods `GET, POST, PATCH, PUT, DELETE, OPTIONS`, headers `Authorization, Content-Type, X-Requested-With`, `credentials: true`. Preflight cached for 10 minutes.
- The frontend host sets a Content-Security-Policy.
- Request body limit 100 KB; JSON parsing errors return `400 VALIDATION_ERROR`.
- Mongoose runs with `sanitizeFilter: true`; `$where` and server-side JavaScript are never used.

---

## 9. Data privacy

- Personal data collected: email, display name, hashed password, refresh-token metadata (IP, user agent). Nothing else.
- Responses never include `passwordHash`, token hashes or other users' data.
- Logs: structured JSON with request id, route, status, duration and user id. Never passwords, tokens, cookies, `Authorization` headers, connection strings, full emails or request bodies. Emails appear masked.
- Quiz correctness is withheld until submit; the review shows the correct answers for that attempt only.
- Provide deletion (`DELETE /me`) and review India's DPDP Act consent and notice wording with a legal adviser before launch.
- Analytics or tracking is not part of this API.

---

## 10. Failure handling

| Failure | Behaviour |
|---|---|
| MongoDB unavailable | `503 SERVICE_UNAVAILABLE`; `/health` returns `503`; no partial writes (all multi-document writes are transactions) |
| Transient transaction error or write conflict | `session.withTransaction` retries automatically; after the retry limit the request returns `500` (`503` if the database is unreachable) |
| Expired access token | `401 UNAUTHENTICATED`; the client refreshes once and retries the original request; concurrent requests share one refresh |
| Refresh fails | client clears its in-memory session and shows sign-in; the API clears the cookie on reuse |
| Duplicate requests (double click, retry) | submit is idempotent via the attempt status filter (`409`); start attempt resumes (duplicate key on the partial unique index returns the existing attempt); discovery is idempotent; register is protected by the unique email index |
| Unhandled exception | central error handler returns `500 INTERNAL_ERROR` with the request id; details only in logs |
| Graceful shutdown | on `SIGTERM`, stop accepting connections, finish in-flight requests (max 10 seconds), close the Mongo client |
| Slow dependency | timeouts on outbound calls; `serverSelectionTimeoutMS`, `socketTimeoutMS` and `maxTimeMS` (for example 5 seconds) set on database operations |

---

## 11. Frontend integration notes

- All requests go through one client module (`src/api/client.ts`): adds the Bearer header, sends cookies for `/auth/*`, refreshes once on `UNAUTHENTICATED`, maps `error.code` to UI messages.
- Every screen that calls the API must handle loading, empty, success and error states (the current app has none because everything is in memory).
- The client must not compute scores, stars, ranks or unlock state; it displays server values.
- Question and option ids are strings; the client keeps selected answers keyed by `questionId` with the chosen `optionId`, not by array index.
- Screens that need a session (Level Quest, Level Detail, Garden discovery tracking, Progress) render only when signed in; the server enforces this regardless.

---

## 12. Endpoint summary

| # | Method | Path | Auth | Stage |
|---|---|---|---|---|
| 1 | GET | `/health` | Public | 1 |
| 2 | GET | `/plants` | Public | 3 |
| 3 | GET | `/plants/:id` | Public | 3 |
| 4 | GET | `/garden/plants` | Public | 3 |
| 5 | POST | `/auth/register` | Public | 4 |
| 6 | POST | `/auth/login` | Public | 4 |
| 7 | POST | `/auth/refresh` | Cookie | 4 |
| 8 | POST | `/auth/logout` | Cookie | 4 |
| 9 | GET | `/me` | User | 4 |
| 10 | PATCH | `/me` | User | 4 |
| 11 | GET | `/me/game-state` | User | 5 |
| 12 | POST | `/levels/:plantId/attempts` | User | 5 |
| 13 | GET | `/attempts/:attemptId` | User | 5 |
| 14 | POST | `/attempts/:attemptId/submit` | User | 5 |
| 15 | GET | `/me/achievements` | User | 6 |
| 16 | GET | `/garden/discoveries` | User | 6 |
| 17 | POST | `/garden/discoveries` | User | 6 |
| 18 | POST | `/me/progress/import` | User | 7 |
| 19 to 23 | various | `DELETE /me`, forgot and reset password, admin routes | optional | 8 |