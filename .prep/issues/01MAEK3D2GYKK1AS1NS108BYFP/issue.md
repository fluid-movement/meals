---
title: 'Server hardening: plan write locks, log redaction, tags kept on save, input limits, health and shutdown'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
priority: high
---

Fix the server-side findings of the early integration audit (commit 825a7b2). Each item states the observed bug and the expected behaviour.

**1. Plan writes deadlock.** Two overlapping writes to one slot (two removes, two reorders) end in `deadlock detected` and a 500 for one user: `getItemRow` locks one row, then `renumber` updates all siblings (`src/lib/server/plan.ts`). Parallel adds give duplicate `sort_order` values. Expected: every transaction that writes `planned_item` first takes a per-household `pg_advisory_xact_lock` (own key, e.g. `hashtext('plan')`, `hashtext(householdId)`), before any row lock or read it relies on: create, quick-create, move, duplicate, reorder, update, delete, restore, `assignRequest` (`requests.ts`, before it locks the request row) and the backup restore in `import.ts` (after the import lock). `archiveMeal` (`meals.ts`) takes it too: it locks the meal and then deletes the request, while `assignRequest` locks the request and then needs the meal (foreign key), so the two can also deadlock (found by reading the code, not reproduced).

**2. Logs contain the session token and user content.** Drizzle's `DrizzleQueryError` puts `params: ...` into message and stack; `handleError` (`src/hooks.server.ts`) and Better Auth's own logger print it. Expected: one redaction helper used by both (Better Auth via its `logger.log` option). For a query error, also when nested as a `cause`, it logs the SQL without params, the stack frames without the message, and from the Postgres cause only code, constraint, table and column. The cause's message is logged only when it cannot quote a value (connection errors yes; `detail` and data errors of SQLSTATE class 22 and 23 no). Other errors keep message and stack.

**3. Tags are silently lost on meal save.** If the partner deleted or merged one picked tag meanwhile, `setMealTags` rejects the whole list and both meal routes ignore the `false`; the meal ends up without tags. Expected: a picked id that no longer exists in the household is resolved by its submitted name (tag or alias, so a merged tag becomes the surviving tag); if nothing matches it is dropped and never re-created; all other picked tags are kept. A foreign household's id is treated the same way and never linked. Meal and tags are saved in one transaction (new and edit), so a failure leaves neither. A tag deleted or merged at the same moment must not cause a 500 or a deadlock: the save and the tag/category rename, merge and delete functions serialize on a per-household advisory lock taken first.

**4. Values Postgres rejects give a 500.** Expected limits in `mealSchema` (so form and import share them) with a German field message: name and book title 300 characters, book page 100, notes 20,000, each URL and the image URL 2,000, at most 100 URLs, minutes at most 10,000, servings at most 1,000, no NUL character in any text. `isIsoDate` accepts only 1900-01-01 to 2999-12-31, and the import's `planned_items.date` uses the same rule. `?q=` on `/search` and `/meals` ignores NUL characters.

**5. Import has no limit on tags.** Expected: at most 100 tags (and 100 URLs, from item 4) per meal, 2,000 distinct tag names per file, and in a backup 2,000 tags, 500 categories, 100 aliases per tag and 2,000 requests; tag and category names at most 100 characters without NUL. A file over a limit is refused in the dry run with a German message, before any database work. Regenerate the JSON schema (`pnpm schema:generate`).

**6. A hung database hangs `/healthz`.** Expected: `/healthz` answers 503 after about 3 s. The app pool gets a `statement_timeout` of 30 s and a slightly longer client-side `query_timeout`; migrations use their own client and are unaffected.

**7. `docker stop` takes 10 s and ends in SIGKILL** because idle pool connections keep the process alive. Expected: close the pool on adapter-node's `sveltekit:shutdown` event; exit code 0.

**8. The CLI accepts passwords over 128 characters that can never log in.** Expected: one `MAX_PASSWORD_LENGTH = 128`, passed to Better Auth and checked by `assertPassword` with a clear English message.

**9. `pnpm db:up` fails without `BETTER_AUTH_SECRET`** (compose interpolates the whole file). Expected: `${BETTER_AUTH_SECRET:-}` in `docker-compose.yml`; the app still refuses to start without a valid secret.

**10. `docs/deploy.md` says `APP_TIMEZONE` defaults to `Europe/Berlin`, but unset means UTC.** Expected: the Dockerfile sets `APP_TIMEZONE=Europe/Berlin` as image default; the code fallback stays UTC (recorded decision: no hard-coded zone in code). The docs say that it is the image's default.

**11. Offline wording.** The stale banner will also appear on server errors (sibling issue "Service worker: server errors ..."), so `de.offline.stale` and `de.offline.title` must not claim that the user is offline. Suggested: 'Gerade keine Verbindung – du siehst den zuletzt gespeicherten Stand.' and 'Gerade keine Verbindung'. Change only these two values here; this issue owns `de.ts` so that the two issues do not touch the same file.

Out of scope: concurrent edits of the same meal overwriting each other (separate decision issue), `src/error.html` (in 01MACFTVFNSF79V5M6J90Z48G9), everything in the service worker.

## Open questions
