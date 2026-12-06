# DATABASE.md

Data model for the HerbVerse backend (`herbverse-api`), built on the **MERN stack** (MongoDB, Express, React, Node.js).

**Sources of truth:** the *HerbVerse Backend Analysis and Development Roadmap* and the existing `HV` frontend (`src/data/plants.ts`, `App.tsx`, views). The roadmap proposed PostgreSQL and Prisma; that choice is **superseded** by MongoDB and Mongoose. Game rules, screens and user journeys from the roadmap are unchanged. If this file and the roadmap disagree, this file wins.

---

## 1. Scope and principles

- Store only what the five screens and the defined user journeys need: play levels, take quizzes, earn stars, walk the garden, view progress.
- **Embed** data that is read together, is small and is bounded (anatomy parts, quiz options, a player's 50 levels, a 15-question attempt). **Reference** data that is shared or grows (users, plants, questions, attempts, tokens).
- **Derived values are never stored:** total stars, plants discovered, rank, completion percentage, achievements, `completed`, `unlocked`.
- The correct-answer flag exists only in `quizQuestions.options.isCorrect` and is never returned to a client before an attempt is submitted.
- No premature optimisation: no caching collections, no sharding, no denormalised counters.

---

## 2. Database technology

| Item | Choice |
|---|---|
| Database | MongoDB 7 or newer (MongoDB Atlas for hosted environments) |
| Driver and ODM | Mongoose 8 (schemas, validation, typed models), on the official MongoDB driver |
| Deployment mode | **Replica set required** (Atlas always is; local development uses a single-node replica set) because multi-document transactions are used |
| Database name | `herbverse` (one per environment) |
| Collections | `users`, `refreshTokens`, `plants`, `quizQuestions`, `userProgress`, `quizAttempts` |
| Naming | collections `camelCase` plural; fields `camelCase`, the same as the API JSON |
| Ids | `ObjectId` for users, questions, options, attempts, tokens; plants use their level number (1 to 50) as `_id` |
| Time | all dates stored as UTC `Date` |
| Index management | declared in Mongoose schemas, created by a migration step; `autoIndex` is off in staging and production |

Environments: `local`, `test` (throwaway), `staging`, `production`, each with its own database and credentials.

Local development uses `backend/docker-compose.yml` for a single-node MongoDB 7 replica set. Start it with `docker compose -f backend/docker-compose.yml up -d`, then initialize the replica set once with `docker compose -f backend/docker-compose.yml exec mongodb mongosh --quiet --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]})"`. The local URI in `backend/.env.example` uses this replica-set name.

---

## 3. Collections and relationships

```mermaid
erDiagram
  users ||--o{ refreshTokens : "userId"
  users ||--|| userProgress : "userId"
  users ||--o{ quizAttempts : "userId"
  plants ||--o{ quizQuestions : "plantId"
  plants ||--o{ quizAttempts : "plantId"
  quizQuestions ||--o{ quizAttempts : "referenced in questions[]"
```

Embedded inside their parent document (no separate collection):

| Parent | Embedded | Why embedded |
|---|---|---|
| plants | `anatomy[]` (4 to 5 parts) | always read with the plant; never queried alone |
| quizQuestions | `options[]` (exactly 4) | always read with the question; correctness flag lives here |
| userProgress | `levels` (up to 50 entries) and `gardenDiscoveries[]` (up to 15) | one read returns the whole game state; updates are atomic on one document |
| quizAttempts | `questions[]` (15, with option order) and `answers[]` (15) | an attempt is read and written as a unit; bounded size |

Level N teaches plant N, so there is **no levels collection**: `plants._id` is the level number.

---

## 4. Collection definitions

### 4.1 `users`

| Field | Type | Required | Default | Rules |
|---|---|---|---|---|
| _id | ObjectId | yes | generated | |
| email | String | yes | | unique, lower-cased, trimmed, valid format, max 254 |
| passwordHash | String | yes | | argon2id hash; `select: false` so it is never loaded unless explicitly requested |
| displayName | String | yes | | trimmed, 2 to 40 characters, control characters removed |
| role | String enum `user`, `admin` | yes | `user` | |
| theme | String enum `dark`, `light` | yes | `dark` | replaces `herbverse_theme` in localStorage |
| progressImportedAt | Date | no | null | set by the one-time guest progress import |
| lastLoginAt | Date | no | null | |
| createdAt, updatedAt | Date | yes | now | Mongoose `timestamps` |

### 4.2 `refreshTokens`

| Field | Type | Required | Rules |
|---|---|---|---|
| _id | ObjectId | yes | |
| userId | ObjectId (ref `users`) | yes | |
| familyId | ObjectId | yes | groups one rotation chain; reuse of a revoked token revokes the whole family |
| tokenHash | String (64 hex) | yes | SHA-256 of the token; unique; the raw token is never stored |
| expiresAt | Date | yes | now + 30 days |
| revokedAt | Date | no | |
| replacedById | ObjectId | no | the token that replaced this one (reuse detection) |
| userAgent | String | no | truncated to 256 characters |
| ip | String | no | see section 11 on retention |
| createdAt | Date | yes | |

### 4.3 `plants`

Source: `HV/src/data/plants.ts`. Read-only at runtime.

| Field | Type | Required | Rules |
|---|---|---|---|
| _id | Number | yes | integer 1 to 50, equals the level number; assigned by the seed |
| slug | String | yes | unique, max 60 |
| name | String | yes | max 80 |
| scientificName | String | yes | max 120 |
| family, category | String | yes | max 120 |
| habitat | String | yes | |
| description | String | yes | |
| uses | [String] | yes | exactly 5 items |
| anatomy | [{ part, emoji, description, color }] | yes | array order is display order; `color` is `#rrggbb`. Plants 1 to 3 and 8 have 5 parts; remaining plants have 4; generated plants have placeholders to be replaced before publishing |
| icon | String | yes | emoji, max 8 |
| accentColor | String | yes | `#rrggbb` |
| cardGradient | String | yes | CSS gradient string used for the card |
| gardenX, gardenY | Number | no | 0 to 100 (percent). Both set or both absent. Set for plants 1 to 15 |
| isPublished | Boolean | yes | default `true`; unpublished plants are hidden from every public and player API |
| createdAt, updatedAt | Date | yes | |

The frontend field `unsplashQuery` is read by no code and is not migrated. Quiz data is **not** stored on the plant document, so public plant endpoints can never leak it.

### 4.4 `quizQuestions`

| Field | Type | Required | Rules |
|---|---|---|---|
| _id | ObjectId | yes | |
| plantId | Number (ref `plants`) | yes | 1 to 50 |
| position | Number | yes | 1 to 15 |
| prompt | String | yes | |
| explanation | String | no | optional source or rationale; not shown by the current UI |
| options | [{ _id: ObjectId, text, isCorrect }] | yes | exactly 4 options, exactly 1 with `isCorrect: true`; `text` max 300 |
| isActive | Boolean | yes | default `true` |

`options.isCorrect` is declared `select: false`. Only the grading service may load it, with an explicit `+options.isCorrect`. Options have no stored display order; order is shuffled per attempt. The legacy frontend keeps the correct option at index 0 in all 750 questions; the seed converts that to `isCorrect` and discards the position.

A plant is **playable** only when it has exactly 15 active questions at positions 1 to 15.

### 4.5 `userProgress` (one document per user)

| Field | Type | Required | Rules |
|---|---|---|---|
| _id | ObjectId | yes | |
| userId | ObjectId (ref `users`) | yes | unique |
| levels | Map of plant-id string to LevelProgress | yes | keys `"1"` to `"50"`; **a key exists only if the level is unlocked** |
| gardenDiscoveries | [Number] | yes | plant ids that have a garden position; unique values; max 15 |
| createdAt, updatedAt | Date | yes | |

LevelProgress (embedded):

| Field | Type | Rules |
|---|---|---|
| stars | Number | 0 to 3, best ever, default 0 |
| bestScore | Number | 0 to 30, best ever, updated even when stars stay 0 (matches current behaviour) |
| attemptsCount | Number | submitted attempts, default 0 |
| unlockedAt | Date | when the level became available |
| firstCompletedAt | Date or null | set the first time stars become greater than 0 |

**Derived, not stored:** `unlocked` = the key exists; `completed` = `stars > 0`. Because stars never decrease, a failed retry cannot un-complete a level (fixes frontend bug (a)). `gardenDiscoveries` is a set, so a plant counts once however many times it is visited (fixes bug (b)).

Lifecycle: the document is created with the user, containing level `"1"` only. When level N first earns a star, key `N+1` is added if absent.

### 4.6 `quizAttempts`

| Field | Type | Required | Rules |
|---|---|---|---|
| _id | ObjectId | yes | |
| userId | ObjectId (ref `users`) | yes | |
| plantId | Number | yes | 1 to 50 |
| status | String enum `in_progress`, `submitted`, `expired` | yes | |
| questions | [{ questionId: ObjectId, optionOrder: [ObjectId] }] | yes | 15 entries in display order; each `optionOrder` has the 4 option ids in shuffled order |
| startedAt | Date | yes | |
| expiresAt | Date | yes | startedAt + 2 hours |
| submittedAt | Date | no | |
| score | Number | no | 0 to 30, set on submit |
| correctCount | Number | no | 0 to 15, set on submit |
| stars | Number | no | 0 to 3, this attempt's stars, set on submit |
| answers | [{ questionId, selectedOptionId (nullable), isCorrect }] | no | 15 entries, written only at submit |

### 4.7 Deferred collection (stage 8, optional)

`passwordResetTokens { userId, tokenHash, expiresAt, usedAt }` with a TTL index. Added only if password reset is built.

### 4.8 Collections deliberately not created

| Not created | Reason |
|---|---|
| levels | 1:1 with plants |
| attempt answers, anatomy parts, options | embedded (bounded and read together) |
| garden discoveries | a bounded set inside `userProgress` |
| achievements, ranks | computed from progress; thresholds live in `config/gameRules.ts` |
| sessions | JWT access token plus `refreshTokens` |
| leaderboards, comments, payments, uploads | not in the frontend or the approved scope |

---

## 5. Constraints and validation

MongoDB has no foreign keys or CHECK constraints, so integrity comes from three layers. All three are required.

1. **Mongoose schemas** (`required`, `enum`, `min`, `max`, `maxlength`, `match`, `immutable`, custom validators) on every write through the application, with `strict: true` (unknown fields are dropped) and `sanitizeFilter: true`.
2. **Database-level `$jsonSchema` validators** on `users`, `plants`, `quizQuestions`, `userProgress` and `quizAttempts` (applied by migration with `validationAction: "error"`), as a backstop if code is bypassed.
3. **Unique and partial unique indexes** for uniqueness rules (section 7).

| Rule | Where enforced |
|---|---|
| email unique and lower-cased | unique index; schema `lowercase: true`; `$jsonSchema` pattern |
| plant `_id` 1 to 50; `uses` has 5 items; gardenX and gardenY both present or both absent | schema validators; `$jsonSchema` |
| `quizQuestions` has one active revision per `(plantId, position)`, position 1 to 15 | partial unique compound index for active questions; schema |
| each question has exactly 4 options and exactly 1 correct | schema validator; seed validation; admin API validation; a test that scans all questions. (An index cannot enforce this in MongoDB.) |
| `userProgress` one document per user | unique index on `userId` |
| `stars` 0 to 3, `bestScore` 0 to 30 | schema `min`/`max`; `$jsonSchema` |
| stars and bestScore never decrease | updates use `$max`, never `$set` |
| one in-progress attempt per user and plant | partial unique index |
| an option belongs to its question and the question belongs to the attempt | submit service (checked against the stored attempt) |
| `gardenDiscoveries` unique and only garden plants | `$addToSet`; service checks the plant has `gardenX` |
| every ObjectId path or body value is a valid ObjectId | Zod at the API boundary |

Application rules (thresholds 15, 21, 26; 2 points per answer; 15 questions) come from `config/gameRules.ts`, not from the database.

---

## 6. Referential integrity without foreign keys

| Relationship | Rule |
|---|---|
| deleting a user | the account-deletion service deletes the user's `userProgress`, `quizAttempts` and `refreshTokens` in one transaction |
| deleting or editing content | plants are unpublished, not deleted. Questions that attempts reference are set `isActive: false` and replaced, not deleted (section 12.4) |
| `plantId`, `questionId`, `optionId` references | existence is checked in the service that writes them; the seed and a test verify there are no orphans |
| orphan detection | a scheduled integrity script (or CI test against seeded data) reports `quizAttempts` whose question or plant is missing |

---

## 7. Indexes (driven by real queries)

| Query (where it happens) | Index |
|---|---|
| Register and login: find user by email | `users`: unique `{ email: 1 }` |
| Refresh: find token by hash | `refreshTokens`: unique `{ tokenHash: 1 }` |
| Revoke a whole family on reuse | `refreshTokens`: `{ familyId: 1 }` |
| Logout everywhere, account deletion | `refreshTokens`: `{ userId: 1 }` |
| Delete old tokens automatically | `refreshTokens`: TTL `{ expiresAt: 1 }`, `expireAfterSeconds: 2592000` (30 days after expiry) |
| `GET /plants`, `GET /plants/:id`, `GET /garden/plants` | primary key `_id`; the collection has 50 documents, so no extra index (`slug` unique only) |
| Plant by slug (future) | `plants`: unique `{ slug: 1 }` |
| Start attempt: load a plant's 15 questions in order | `quizQuestions`: partial unique `{ plantId: 1, position: 1 }` where `isActive: true` |
| `GET /me/game-state`, garden, import: one document per user | `userProgress`: unique `{ userId: 1 }` |
| Start attempt: find existing in-progress attempt | `quizAttempts`: partial unique `{ userId: 1, plantId: 1 }` where `status = "in_progress"` |
| Fetch an attempt by id and owner | primary key `_id`, filtered by `userId` |
| Expire stale attempts (scheduled job) | `quizAttempts`: `{ status: 1, expiresAt: 1 }` |
| Delete old attempts automatically | `quizAttempts`: TTL `{ expiresAt: 1 }`, `expireAfterSeconds: 7776000` (90 days after expiry) |

No other indexes until a measured slow query justifies one. Check plans with `explain()` before adding any.

---

## 8. Derived data (calculated on read)

| Value | Definition |
|---|---|
| level unlocked | the key exists in `userProgress.levels` |
| level completed | that level's `stars > 0` |
| totalStars | sum of `stars` over `levels` (max 150) |
| plantsDiscovered | count of levels with `stars > 0` |
| completionPct | `round(plantsDiscovered / 50 * 100)` |
| gardenDiscoveries | length of `gardenDiscoveries` (max 15) |
| rank | highest rank whose minimum stars is at most totalStars: Seedling 0, Herbalist 10, Botanist 25, Naturalist 50, Sage 80, Grand Botanist 120 |
| achievements | the 10 rules from the frontend (`first_plant`, `five_plants`, `ten_plants`, `twenty_five`, `perfect_quiz`, `ten_stars`, `fifty_stars`, `garden_explorer`, `all_garden`, `all_complete`) evaluated on these values |

Calculations run in the service from one `userProgress` read (the document is at most a few KB). Rank thresholds and achievement rules exist in one place only (`config/gameRules.ts` and the progress module).

---

## 9. Ownership and authorization

| Collection | Owner | Who may read | Who may write |
|---|---|---|---|
| users | the user | the user (own document, never `passwordHash`) | the user via `PATCH /me` (`displayName`, `theme` only); server for the rest |
| refreshTokens | the user | server only | server only |
| plants | system | everyone (published only) | admin (optional stage 8) and the seed |
| quizQuestions | system | server only; clients receive questions without `isCorrect` | admin (optional) and the seed |
| userProgress | the user | the user | server only, as a result of grading, unlocking, discovery or import |
| quizAttempts | the user | the user, owner only | server only |

Rules:

1. No API route accepts a `userId`. The user id always comes from the verified access token.
2. Every query on `users`, `userProgress`, `quizAttempts` and `refreshTokens` includes the authenticated user's id in its filter. A request for another user's attempt returns `404`, not `403`.
3. Clients never write `stars`, `bestScore`, `score`, `role` or any derived value.
4. Admin capabilities touch content collections only.

**Row-level security** is a PostgreSQL feature and does not exist in MongoDB. Authorization is enforced in the service layer (rules 1 to 4) and covered by tests. Database access control:

- The application connects with a database user that has `readWrite` on the `herbverse` database only.
- Index creation and validator changes use a separate migration user with `dbAdmin` on that database, used only by the release step.
- Atlas network access is restricted to the API host's addresses; no `0.0.0.0/0` in production.
- Connections use TLS; storage encryption at rest is enabled on the hosted cluster.

---

## 10. Data integrity under concurrency (transactions)

Multi-document writes use MongoDB transactions (`session.withTransaction`, majority write concern). Single-document updates are already atomic and use update operators.

| Operation | Behaviour |
|---|---|
| Register | in one transaction: insert `users`, insert `userProgress` with level `"1"`. If the email exists, the unique index fails the insert and the transaction aborts |
| Start attempt | the partial unique index prevents two in-progress attempts; on a duplicate key error the service returns the existing attempt. An expired in-progress attempt is first set to `expired` |
| Submit | one transaction: (1) `findOneAndUpdate` the attempt with filter `{ _id, userId, status: "in_progress", expiresAt: { $gt: now } }` to `submitted`, which makes a second submit match nothing and return `409`; (2) update `userProgress` with `$max` on `levels.N.stars` and `levels.N.bestScore`, `$inc` on `attemptsCount`, `$set` `firstCompletedAt` only when absent; (3) if stars are greater than 0, add `levels.N+1` only if it does not exist (filter `{ "levels.N+1": { $exists: false } }`) |
| Garden discovery | `updateOne({ userId, gardenDiscoveries: { $ne: id } }, { $addToSet: ... })`; `modifiedCount` tells `alreadyDiscovered` |
| Refresh rotation | in one transaction: revoke the presented token (only if `revokedAt` is null), insert its successor. If the token was already revoked, revoke the family |
| Progress import | transaction: set levels (merged with `$max`), set `progressImportedAt` with filter `progressImportedAt: null` |
| Account deletion | transaction across `userProgress`, `quizAttempts`, `refreshTokens`, `users` |

Transactions must be short, retried on `TransientTransactionError`, and never include network calls.

---

## 11. Sensitive data handling

| Data | Classification | Handling |
|---|---|---|
| passwordHash | secret | argon2id; `select: false`; loaded only by the auth service; never logged or returned |
| refresh token (raw) | secret | never stored; only the SHA-256 hash; delivered once in an httpOnly Secure cookie |
| email | personal data | stored lower-cased; masked in logs (for example `a***@example.com`); exposed only to its owner |
| displayName | personal data | shown only to its owner (no public profiles or leaderboards in scope) |
| ip, userAgent | personal data | kept only on `refreshTokens`; removed with the token (TTL) |
| game progress | low sensitivity | owner-only access |

Other rules:

- Credentials (`MONGODB_URI` with user and password) exist only in environment variables or the host's secret manager; `.env` files are git-ignored; only `.env.example` (placeholders) is committed.
- **NoSQL injection:** every external value is parsed by Zod into a primitive type (string, number, boolean) before it reaches a query, so objects such as `{ "$gt": "" }` can never become query operators. Mongoose `sanitizeFilter` is on. `$where`, `$function` and server-side JavaScript are forbidden. Queries are never built by string concatenation.
- Backups contain personal data and are protected like the database.
- Account deletion (`DELETE /me`, optional) removes the user's documents. Consider consent and deletion obligations under India's DPDP Act and confirm with a legal adviser.
- Test and staging databases never contain production personal data.

---

## 12. Migrations and seed strategy

### 12.1 Migrations

MongoDB is schema-flexible, so migrations cover **indexes, validators and data changes**, not table definitions.

- Tool: `migrate-mongo` (or an equivalent small versioned-script runner). Scripts are numbered, committed, reviewed and recorded in a `changelog` collection.
- The initial migration creates all collections, `$jsonSchema` validators and indexes in section 7.
- Run `migrate up` once per release in staging and production (release step, not at app start). Local: start MongoDB, initialize the replica set, then run `corepack pnpm --dir backend db:migrate`. This uses `MONGODB_MIGRATE_URI` from `backend/.env`; set it to a migration-capable URI in the host's secret manager in CI and hosted environments. CI applies all migrations to an empty database on every pull request.
- Additive changes first: add a field with a default in code and backfill in a migration; remove old fields in a later release. Destructive scripts (dropping a collection or field) need explicit approval and a fresh backup.
- Never run `dropDatabase`, `deleteMany({})` or similar against staging or production.

### 12.2 Seed

- Source: `seed/data/plants.json`, exported once from `HV/src/data/plants.ts` by a one-off script, then reviewed and edited by hand. The seed never reads the frontend at runtime.
- The export records each question's correct option as `isCorrect`, never as a position.
- The seed is **idempotent**: upserts plants by `_id`; for each plant, replaces anatomy and questions inside a transaction following 12.4.
- The seed **validates before writing** and aborts on any violation: 50 plants; ids 1 to 50; garden position only on ids 1 to 15; `uses` has 5 items; 15 questions per publishable plant; 4 options each; exactly one correct; no duplicate prompts within a plant.
- Plants with unreviewed placeholder content (currently 11 to 50) are seeded with `isPublished: false` until their content is approved.
- Development data: a script creates a test user with some progress. It never runs in production.

### 12.3 Content ownership

Content is data, not code: correcting a question is a seed re-run or an admin API call, not a deploy.

### 12.4 Editing questions that already have attempts

Attempts reference question and option ids. Content edits therefore create new question documents and set the old ones `isActive: false` instead of deleting them. Fixing a typo in option text may be done in place.

---

## 13. Backup and recovery

| Item | Plan |
|---|---|
| Backups | use a hosted tier with automated backups (Atlas Cloud Backup with point-in-time recovery on dedicated tiers). Free and shared tiers have limited or no backup features, so confirm the current Atlas offering before choosing; if the tier has none, schedule `mongodump` to protected object storage daily |
| Retention | at least 7 days (30 recommended) |
| Recovery objectives (starting targets) | RPO 24 hours (minutes with point-in-time recovery); RTO 4 hours |
| Restore test | restore into a scratch cluster before launch and then quarterly; run the seed validation and a login plus game-state smoke test against it |
| Before risky releases | take a manual snapshot before any migration that alters or deletes data |
| Content | `plants.json` in version control is a second source for all content; player data exists only in the database |
| Automatic cleanup | TTL indexes remove old refresh tokens and old attempts (section 7). A scheduled daily job marks stale `in_progress` attempts `expired` |
| Disaster | documented runbook: restore, run migrations to the current version, re-run the seed, smoke test, point the API at the restored cluster |

---

## 14. Sample documents

`users`

```json
{ "_id": "665f1c2e9b1d4a3c8e7f0a01", "email": "asha@example.com", "displayName": "Asha",
  "role": "user", "theme": "dark", "progressImportedAt": null,
  "createdAt": "2026-12-01T09:00:00Z", "updatedAt": "2026-12-01T09:00:00Z" }
```

`plants` (Tulsi, abbreviated)

```json
{ "_id": 2, "slug": "tulsi", "name": "Tulsi", "scientificName": "Ocimum sanctum",
  "family": "Lamiaceae", "category": "Adaptogen / Sacred Herb",
  "uses": ["...", "...", "...", "...", "..."],
  "anatomy": [ { "part": "Leaf", "emoji": "🍃", "description": "...", "color": "#2a7a45" } ],
  "icon": "🌿", "accentColor": "#5adc9a", "gardenX": 45, "gardenY": 55, "isPublished": true }
```

`quizQuestions`

```json
{ "_id": "665f1c2e9b1d4a3c8e7f0b10", "plantId": 2, "position": 1,
  "prompt": "What is the scientific name of Tulsi?", "isActive": true,
  "options": [
    { "_id": "665f1c2e9b1d4a3c8e7f0c01", "text": "Ocimum sanctum",     "isCorrect": true  },
    { "_id": "665f1c2e9b1d4a3c8e7f0c02", "text": "Withania somnifera", "isCorrect": false },
    { "_id": "665f1c2e9b1d4a3c8e7f0c03", "text": "Bacopa monnieri",    "isCorrect": false },
    { "_id": "665f1c2e9b1d4a3c8e7f0c04", "text": "Glycyrrhiza glabra", "isCorrect": false } ] }
```

`userProgress` for Asha

```json
{ "_id": "665f1c2e9b1d4a3c8e7f0d01", "userId": "665f1c2e9b1d4a3c8e7f0a01",
  "levels": {
    "1": { "stars": 3, "bestScore": 28, "attemptsCount": 2, "unlockedAt": "2026-12-01T09:00:00Z", "firstCompletedAt": "2026-12-01T09:20:00Z" },
    "2": { "stars": 0, "bestScore": 12, "attemptsCount": 1, "unlockedAt": "2026-12-01T09:20:00Z", "firstCompletedAt": null } },
  "gardenDiscoveries": [1, 2] }
```

Levels 3 to 50 have no key, so they are locked. Derived for Asha: totalStars 3, plantsDiscovered 1, completionPct 2, rank Seedling.

`quizAttempts` (submitted, abbreviated)

```json
{ "_id": "665f1c2e9b1d4a3c8e7f0e01", "userId": "665f1c2e9b1d4a3c8e7f0a01", "plantId": 1,
  "status": "submitted", "score": 24, "correctCount": 12, "stars": 2,
  "questions": [ { "questionId": "665f1c2e9b1d4a3c8e7f0b01", "optionOrder": ["...", "...", "...", "..."] } ],
  "answers":   [ { "questionId": "665f1c2e9b1d4a3c8e7f0b01", "selectedOptionId": "...", "isCorrect": true } ],
  "startedAt": "2026-12-01T09:05:00Z", "expiresAt": "2026-12-01T11:05:00Z", "submittedAt": "2026-12-01T09:20:00Z" }
```

---

## 15. Open items

1. Content for plants 11 to 50 (anatomy and questions) needs review before `isPublished` is set to true; health-claim wording in descriptions needs qualified review.
2. Hosting tier and backup retention depend on the chosen Atlas plan (or alternative host).
3. Whether to add achievement unlock dates and `DELETE /me` at launch is undecided.
4. Sign-in is assumed to be required to play; if guest play is required, the schema is unchanged but the API changes.