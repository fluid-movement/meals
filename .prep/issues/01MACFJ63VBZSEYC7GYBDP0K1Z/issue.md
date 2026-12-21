---
title: Move database to PostgreSQL (compose for local, Coolify in production)
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACF6J8EADEYJ3HZ7A5257SG
priority: high
---

## Requirement

Move the database from SQLite (better-sqlite3) to PostgreSQL, before the first deployment, so live and local use the same stack. User decisions: Postgres everywhere (no PGlite), local development uses a Postgres container from docker compose, Coolify runs Postgres in production with Coolify's own scheduled database backups. No data migration is needed (nothing is deployed); migrations are regenerated from scratch.

Data layer
- Drizzle `pg-core` schema (src/lib/server/db/schema.ts and the generated Better Auth schema via `pnpm auth:schema`; keep the household_id FK patch script working for pg). Driver: `postgres` (postgres.js) or `pg`, pick one with drizzle's matching adapter; connection pool with a sane size.
- Keep: text ids (crypto.randomUUID), household_id NOT NULL on every data table, all existing constraints/indexes (partial unique index on meal.external_id, unique (household_id, normalized) on tag/category/alias, composite PK on meal_tag, FKs with the same ON DELETE behaviour, requested_meal unique (household_id, meal_id)).
- Use proper types: dates as `date` (mapped to/from the existing YYYY-MM-DD strings in the code, so date maths stays pure and injectable), booleans as boolean, timestamps as timestamptz or bigint UTC ms (keep the existing semantics; decide and record), `effort` as smallint with a CHECK 1-3.
- Data modules keep the "takes a `db` argument" rule, now async everywhere (queries return promises; wrap multi-step writes in transactions: import, tag merge, planner reordering, request fulfilment). Check every place that relied on better-sqlite3 being synchronous, `.get()/.all()/.run()` calls, `INSERT ... RETURNING`, `ON CONFLICT`, last-insert-id, LIKE case-sensitivity (use ILIKE or normalized columns), ordering/collation (German), and sort stability.
- Search: keep the current behaviour first (name/notes/tags search and include/exclude tag filters). Add `unaccent` and `pg_trgm` extensions in the first migration and use them for accent- and typo-tolerant name search (umlauts: "Spaetzle"/"Spätzle"), with trigram GIN indexes on name_normalized; keep it simple, no full-text ranking yet. Record a decision on what is used.
- Startup (hooks `init`): validate env (DATABASE_URL required, BETTER_AUTH_SECRET, ORIGIN as before), run migrations with drizzle's pg migrator under an advisory lock so concurrent starts are safe, fail fast with a clear message if the DB is unreachable. REMOVE the SQLite-specific machinery: DATA_DIR/app.db, WAL/pragmas, ALLOW_EMPTY_DB and the missing-mount guard, the pre-migration VACUUM INTO snapshot, busy_timeout. /healthz runs `SELECT 1` and returns 503 on failure. DATA_DIR disappears unless something else still needs it (check; remove the variable and docs if not).
- CLI (`pnpm cli`, bundled `cli` in the image): uses DATABASE_URL; same commands; never runs migrations; clear error if the DB is unreachable or not migrated.

Local development and tests
- `docker-compose.yml`: a `db` service (postgres:17 or the current stable major, pinned, healthcheck, named volume, port published on localhost only, e.g. 5432 or a non-default port to avoid clashes) plus an optional `app` service under a compose profile that builds the production Dockerfile and runs against `db` (production-like check). `pnpm dev` stays on the host against the compose database; document `docker compose up -d db`. Add package.json helper scripts (e.g. `db:up`, `db:down`, `db:reset`).
- `.env.example`: DATABASE_URL pointing at the compose db; remove SQLite variables.
- Tests keep the shared helper at src/lib/server/test/db.ts: create a template database once per test run (migrations applied), then clone a fresh database per test file via `CREATE DATABASE ... TEMPLATE`, drop afterwards; never mock the database. Connection settings from a TEST_DATABASE_URL (default to the compose db's server). Vitest global setup creates the template; fast failure with a clear message if Postgres is not reachable ("run docker compose up -d db"). Keep all existing tests passing, including household-scoping tests; keep "inject today and random source".
- Playwright e2e: global setup creates a fresh database from the template (schema only), the webServer runs the built app with that DATABASE_URL.
- CI-friendly: document how a Postgres service container is used (no CI exists yet, only document in README).

Docker / deploy
- Dockerfile: no native better-sqlite3 build; remove python/make/g++ if they only existed for it; no volume, no /data. Keep adapter-node, pinned Node 24, explicit pnpm, CLI bundle, drizzle folder in the image.
- docs/deploy.md rewrite: Coolify checklist for a Postgres database resource (same project/network, internal connection URL as DATABASE_URL, runtime-only secrets, ORIGIN exact https URL, /healthz healthcheck, rolling updates can be ON now, scheduled database backup to S3 in Coolify with retention, restore via Coolify). Remove SQLite volume guidance and the pre-migrate snapshot text.
- README and AGENTS.md: update Testing section (real Postgres, template databases), stack, quickstart (docker compose up -d db, pnpm dev, pnpm cli), project design decisions (no more single-volume SQLite).
- Decisions: record a project-wide decision superseding the SQLite stack and testing decisions (reasons: same engine everywhere, Coolify-native backups, search features, no volume guards), and update/supersede the startup, migration-snapshot and ALLOW_EMPTY_DB decisions. Keep the knowledge base consistent (`prep knowledge find sqlite`, `snapshot`, `ALLOW_EMPTY_DB`, `createDb`).

## Out of scope
Full-text ranking, trigram result highlighting, read replicas, connection poolers (pgbouncer), data import from the old SQLite file.

## Open questions
