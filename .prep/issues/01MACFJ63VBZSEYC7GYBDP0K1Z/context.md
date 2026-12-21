Runs FIRST in the queue; every other open queue issue depends on it. No dependencies.

Files: src/lib/server/db/* (index.ts createDb, schema.ts, auth.schema.ts, migrate.ts), src/lib/normalize.ts (German folding change) and its spec, all data modules and their specs under src/lib/server, src/lib/server/test/db.ts, hooks.server.ts init, src/routes/healthz, src/cli/*, drizzle.config.ts, drizzle/ (regenerate), scripts/patch-auth-schema.js, vite.config.ts (vitest projects, global setup only for the server project), playwright.config.ts, e2e/global-setup.ts (+ new e2e/fixture.ts), e2e/user.ts, Dockerfile, docker-compose.yml, .env.example, docs/deploy.md, README.md, AGENTS.md Testing section.

Run `prep knowledge find sqlite`, `snapshot`, `ALLOW_EMPTY_DB`, `createDb` and supersede or update what conflicts. Planning decisions already recorded for this issue: German folding in app code + pg_trgm threshold 0.3, ORDER BY name_normalized, timestamptz.

This is a large cross-cutting change: work in steps (schema + migrations + createDb + test helper first, then data modules module by module keeping tests green, then startup/CLI/e2e global setup and fixture, then docker/docs).
