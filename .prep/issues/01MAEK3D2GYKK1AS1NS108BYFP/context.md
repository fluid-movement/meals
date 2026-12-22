**File footprint** (sibling issue 01MAEK3D51Y4V0WK4FBMNTC7WH runs in parallel): this issue owns `src/lib/server/**`, `src/hooks.server.ts`, `src/lib/meal-schema.ts`, `src/lib/date.ts`, `src/lib/search-filters.ts`, `src/lib/import-export/**`, `src/lib/i18n/de.ts`, `src/routes/meals/**/+page.server.ts`, `src/routes/healthz/`, `src/cli/**`, `Dockerfile`, `docker-compose.yml`, `docs/deploy.md`, the generated schemas (`static/meal-inspo.schema.json`, `skills/meal-import/schema.json`). Do not touch `src/service-worker/**`, `src/lib/sw/**`, `src/routes/+layout.svelte`, `src/routes/settings/data/+page.svelte`, `e2e/**` or `README.md`.

01MACFTVFNSF79V5M6J90Z48G9 also edits `de.ts`; if it is not merged yet, expect a small merge there.

**Pointers**
- Put the lock helper in its own small module (e.g. `src/lib/server/locks.ts`): `plan.ts` imports `meals.ts`, so a helper in `plan.ts` would create an import cycle for `archiveMeal`. Model: the import lock in `import.ts` (`runImport`). Advisory xact locks are re-entrant, so `assignRequest` calling `createPlannedItem` in a nested transaction is fine.
- Lock order: import lock, then plan lock. Nothing holding the plan lock may take the import lock.
- READ COMMITTED: read the slot after taking the lock, then the numbering is correct. Fix the header comment of `plan.ts` where it no longer matches.
- Tags: `resolveTag` finds a tag by name or alias; `createTag` would re-create a deleted tag, so use it only for entries submitted without an id. `tags.spec.ts` asserts today's all-or-nothing `setMealTags`; adapt it. Move the save (meal plus tags) into one data function taking `db`, so it is testable without a route.
- `DrizzleQueryError` is exported by drizzle-orm (`query`, `params`, `cause`); its message is `Failed query: <sql>\nparams: <params>` and the stack starts with that message.
- `resolveWeek` (`src/lib/plan-view.ts`) already falls back to the current week when `isIsoDate` is false.
- Import limits: `tooManyMeals`/`tooManyPlanned` in `de.data.errors` show how a limit is reported.
- Keep the healthz logic testable with an injected ping function; that is not a database mock, the ping is the seam.
- Tests that need overlap should use two pooled connections and `Promise.all` over several rounds, as in the audit (10 rounds of parallel removes failed 10 of 10 times).

**Decisions to follow:** row locks and import lock (01MACXFD3GQRES7V9NSRR11CPQ), startup and pool (01MACXFD3HV2B12TVBM2XVW9DW), time zone (01MAD45768D64CY08XCMB3HCNZ), merge keeps aliases (01MABZ01TVPF68Y8RFWV7M3B9H). Items 1 and 3 change 01MACXFD3GQRES7V9NSRR11CPQ and 01MAC4TP4E98DH1F4TAGMBJB24 (tags outside the transaction): report this as decisions for the records.

**Risks to check before coding:** a write path that takes a row lock before the advisory lock brings the deadlock back; existing rows longer than the new limits stay readable but cannot be saved or restored from a backup until shortened (accepted, the limits are generous); `statement_timeout` also counts time spent waiting for a lock.

**Checker:** use your own throwaway Postgres container for the outage, pause and stop checks, never the shared compose database.
