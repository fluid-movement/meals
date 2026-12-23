Implementer: **opus**. Security and startup: a mistake here locks people out or lets a broken release go live.

Read first: rows RC7 and RC8 of section 5, the paragraph "Skipped migrations" below that table, and N10 in section 3 of `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`.

**1. Auth over HTTP.** Files: `src/lib/server/route-guard.ts`, `src/lib/server/auth-handle.ts`, `src/lib/server/auth.ts`. Everything under `/api/auth` answers 404 before the session lookup. `AUTH_API_ALLOWLIST`, the access state `auth-api` and `DISABLED_AUTH_PATHS` go, with the test cases that only repeat them. `src/lib/server/sign-in.ts` keeps calling `auth.handler` inside the process, so Better Auth's rate limit still applies. Sign-up stays disabled in the config. Closing all endpoints is a default, not confirmed by the user; if they say no, the three allowlisted paths stay and only the deny list goes. In AGENTS.md (Security) replace "only the allowlisted `/api/auth` endpoints are reachable" by "no `/api/auth` endpoint is reachable over HTTP".

**2. Skipped migrations.** File: `src/lib/server/db/migrate.ts`. Drizzle applies only entries newer than the newest applied one, so a migration from a parallel branch can be skipped silently. Under the existing lock and **before** `migrate()`, compare `when` of each entry in the journal (`drizzle/meta/_journal.json`) with `created_at` in `drizzle.__drizzle_migrations`. An entry older than the newest recorded one and not recorded itself: throw. The error names the file and the remedy (generate it again, with a newer date). Do not compare hashes. Extra recorded rows are fine (a rollback). A fresh database skips the check.

**3. Rule for migrations** in `docs/deploy.md` and AGENTS.md: every migration works with the previous release still running; a column or table that release reads or writes is removed one release after its last use; an index may go at once.

**4. CLI.** `resetPassword` in `src/cli/commands.ts` creates the credential account when there is none. (The issue for the household lock changes `deleteUser` and `linkUser` in the same file at the same time; leave those alone.)

**5. Headers and log.** `vite.config.ts`: add `frame-ancestors 'none'`, `base-uri 'none'`, `form-action 'self'`. `src/hooks.server.ts`: `X-Content-Type-Options: nosniff` on every answer; `handleError` logs only status 500 and above.

**6. Missing tests:** the handler for pool errors, and the session that extends itself.

**Must survive:** the public list and redirect guard, `/healthz` and static files without a database query, the migration lock, `redact.ts`, `env-check.ts`, `scripts/patch-auth-schema.js`.

**Order in the hook** (decision 01MAC3RK0NCYVA4RB7J0QR15ZX): stays, without the step that passes allowlisted endpoints on.
