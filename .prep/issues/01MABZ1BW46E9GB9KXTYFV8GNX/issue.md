---
title: 'Scaffold app: SvelteKit, Drizzle schema, migrations, Dockerfile'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
priority: high
---

Build on the existing sv-create scaffold (SvelteKit 3, Svelte 5, Tailwind 4, shadcn-svelte, Better Auth) and switch the DB layer to better-sqlite3 with drizzle-orm/better-sqlite3 on Node 24 LTS (see the stack decision). Remove demo routes, the example task table and example tests. Switch adapter-auto to adapter-node.

Database and startup:
- DATA_DIR (env; /data in Docker, ./data locally) holds everything persistent; the DB file is DATA_DIR/app.db. DATABASE_URL is dropped; drizzle.config.ts derives the path from DATA_DIR too.
- A `createDb(path)` factory in src/lib/server/db/index.ts opens a better-sqlite3 connection, sets PRAGMA journal_mode=WAL, foreign_keys=ON, busy_timeout=5000 and returns the drizzle instance. Data modules never import a global db: every data function takes a `db` argument (tests pass a throwaway SQLite file). The app's own instance is created lazily on first use (getDb()) and never during `vite build` (guard with SvelteKit's `building` flag), so `docker build` works without DATA_DIR or secrets.
- Startup (hooks.server.ts `init`): validate env in production (BETTER_AUTH_SECRET at least 32 chars; ORIGIN must be https except for localhost/127.0.0.1 hosts; DATA_DIR set), fail fast with a clear message.
- Missing-mount protection: if DATA_DIR/app.db does not exist, startup refuses to create a fresh DB unless ALLOW_EMPTY_DB=1 is set (prevents a silently empty DB when a Coolify volume mount is missing). Local dev scripts and e2e set ALLOW_EMPTY_DB=1.
- Migrations run at startup with drizzle-orm/better-sqlite3/migrator. migrationsFolder is resolved reliably (absolute path from an env or from the app root, works both in dev and in the built image). Before applying pending migrations to an existing DB, take a `VACUUM INTO` snapshot DATA_DIR/backups/pre-migrate-<UTC timestamp>.db and keep only the last 5. Migrations are additive only (no column drops/renames in v1).
- /healthz route: unauthenticated GET, runs SELECT 1, 200 "ok" or 503.

Auth factory: refactor src/lib/server/auth.ts into `createAuth(db, opts)` that does not import SvelteKit virtual modules, so the CLI and `pnpm auth:schema` can load it; the app wraps it with its env. The scaffold owns the user.household_id field: Better Auth additionalField `household_id` (string, required, input:false), regenerate auth.schema.ts, column NOT NULL referencing household(id).

Schema (src/lib/server/db/schema.ts next to the generated auth schema). Ids are text (crypto.randomUUID), dates are TEXT YYYY-MM-DD, timestamps integer UTC ms. Every data table has household_id NOT NULL. No vote, event or reaction tables.
- household(id, name, created_at)
- meal(id, household_id, name, name_normalized, notes, effort int 1-3 nullable, prep_minutes, cook_minutes, servings, book_title, book_page, image, liked boolean default false, external_id nullable, archived_at nullable, created_at, updated_at); partial unique index (household_id, external_id) where external_id is not null; index (household_id, name_normalized), not unique (duplicates get a warning, not an error). meal.image holds an external https URL only (v1 never downloads images, so DATA_DIR holds no image files).
- meal_url(id, household_id, meal_id FK cascade, url, url_normalized, sort_order); index (household_id, url_normalized).
- tag_category(id, household_id, name, normalized; unique (household_id, normalized))
- tag(id, household_id, name, normalized, category_id FK ON DELETE SET NULL; unique (household_id, normalized))
- tag_alias(id, household_id, tag_id FK cascade, name, normalized; unique (household_id, normalized))
- meal_tag(household_id, meal_id FK cascade, tag_id FK cascade; PK (meal_id, tag_id))
- requested_meal(id, household_id, meal_id NOT NULL FK cascade, requested_by FK user ON DELETE SET NULL nullable, note, requested_at); unique (household_id, meal_id): a request row is deleted when it is fulfilled or removed, so every row is an open request and this index enforces one open request per meal.
- planned_item(id, household_id, date, slot text enum breakfast|lunch|dinner|snack, meal_id NOT NULL FK ON DELETE RESTRICT (meals are archived, never hard-deleted), sort_order, note, cook_user_id FK user ON DELETE SET NULL nullable, created_at, updated_at); index (household_id, date).

Docker: multi-stage Dockerfile on a Node 24 LTS base image (pinned), pnpm installed explicitly (npm i -g pnpm@<pinned>, no corepack), adapter-node output in /app/build, production node_modules (better-sqlite3 native binary built for the runtime image), the drizzle/ migrations folder copied into the runtime image, the CLI bundle (built by the CLI issue, leave the stage ready for it). No VOLUME directive. .env.example lists DATA_DIR, ORIGIN, BETTER_AUTH_SECRET, ALLOW_EMPTY_DB, APP_TIMEZONE.

Tests: shared vitest helper src/lib/server/test/db.ts creating a throwaway SQLite file via createDb with real migrations applied; Playwright webServer runs the built app with ORIGIN=http://localhost:4173, a temp DATA_DIR, ALLOW_EMPTY_DB=1 and a test secret, and global setup only creates the schema (seeding the login user belongs to the auth issue). Make pnpm check, lint and unit tests pass.

## Open questions
