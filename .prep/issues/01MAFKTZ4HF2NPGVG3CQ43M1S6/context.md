Implementer: **opus**. Real data can be lost here; the rules depend on their order.

Read first: section 4.3 with its table, N5 to N8 in section 3, row RC4 in section 5 and the rows of step 7 under "Checks that matter most" in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`. Background and measurements: `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/r0-D2.md`, probes in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/r0-D2/probe-import.spec.ts`.

**Files:** `src/lib/server/import.ts`, `src/lib/server/import.spec.ts`, `src/lib/server/export.ts`, `src/lib/import-export/schema.ts`, `src/lib/server/meals.ts`, `src/lib/server/tags.ts`, `src/routes/settings/data/+page.svelte`, `src/routes/settings/data/import/+server.ts`, `src/routes/meals/new/+page.server.ts`, `scripts/generate-import-schema.ts` (run `pnpm schema:generate`).

**1. Parse once** with the published schema plus a check of references; map each issue to section and row. The hand-written envelope, count and reference checks go.

**2. One write path.** Everything in one `householdWrite`, through the functions the forms use (`createMeal`, `updateMeal`, the tag functions). The import's own insert functions for meals and tags go. Planned items and wishes of a backup keep today's direct insert in batches, inside the same `householdWrite`, because `createPlannedItem` refuses archived meals. Load names, links and the tag map once per import. One exported list of meal fields serves form, import and export.

**3. Dry run = real run, rolled back:** `fn` returns `{ ok: !dryRun && report.ok, report }`; the caller uses only `report`. The report lists what was really created.

**4. Meals file: the order decides.**
1. In file order, each row whose `external_id` a stored meal has claims that meal; a later row with the same ID is a repeat.
2. Then the other rows in file order. A row whose ID or name an **earlier-handled** row already used is a repeat.
3. Otherwise a stored meal with the same name is claimed, active before archived.
4. Otherwise a stored meal with the same link: conflict, never written.
5. Otherwise new.

Two rows of one file that share only a link are two meals. What each mode writes and reports is the table in 4.3. Tags are written only for rows that are written.

**5. Backup file.** Only into a household without meals; never matched against meals, every row is created. Tags and categories with an existing name are reused. Its schema checks types, dates, references and NUL, but no lengths and no counts.

**6. Values the database refuses.** Caught **outside** the `householdWrite`, read from `cause.code`: class 22, 23514 and 54000 become one German error for the file. Everything else stays a server error.

**7. `findSameName`** in `meals.ts` serves the import and the duplicate hint of the new-meal form. Quick-create in the planner stays as it is.

**Defaults not confirmed by the user:** a restore accepts over-long old names; a meals file does not change the category of an existing tag; an archived match stays archived.

**Must survive:** both kinds of file, three modes, the 5 MB limit, German row errors, the confirmation before overwrite and restore, format version 1, examples and skill in `skills/meal-import/`. Overwrite keeps heart, archive state, wishes and plan, and sets `external_id` only when the file has one (01MAC6G3P04ED1TVEXGNE7X8DP). A restore keeps heart, archive date, creation date, `external_id`, aliases and the order in a slot, and gives a reused tag the category of the backup (01MAC6G3P1TDM7EQZMS8KPXR2F).

**AGENTS.md:** the import writes meals and tags through the same functions as the forms; two meals are the same by import ID or name, never by link.
