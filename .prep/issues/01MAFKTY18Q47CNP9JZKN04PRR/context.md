Implementer: **opus**. Concurrency and transactions across all data modules.

Read first: N1 and N2 in section 3, the table under "Data function" in 4.1, row RC3 of section 5 and "Step 4, details" in section 8 of `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`.

Working code (not in git; read it at this path): `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/w5-prototype/household-write.ts.txt` becomes `src/lib/server/db/write.ts`. Its probes are in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/w5-prototype/household-write.spec.ts.txt`; write proper specs from them (`useTestDb()`).

**1. The wrapper.** `householdWrite(db, householdId, fn)`: transaction, the household's advisory lock, `fn`. A result with `ok: false` rolls back and is returned. Before the commit one trivial query runs, so that an aborted transaction throws instead of vanishing. A result of plain `false` commits, so check before you write. Nested calls get the transaction, never `db`.

**2. The type.** Data functions take `ReadDb`, which has no `insert`, `update`, `delete`, `with`, `transaction`, `execute` and `$client`. Exceptions: creating a household or a login, and the export's read-only snapshot in `src/lib/server/export.ts`.

**3. Use it for every write** in `src/lib/server/meals.ts`, `meal-save.ts`, `tags.ts`, `plan.ts`, `requests.ts`, `import.ts` (all under `src/lib/server/`) and in `src/cli/commands.ts`. Delete `src/lib/server/locks.ts`, the lock order and every `.for('update')` and `.for('share')`. The import keeps its behaviour; only its locks change.

**4. `updateTag`** in `src/lib/server/tags.ts` saves name and category in one transaction and returns `{ ok: true }` or `{ ok: false, reason }` with `blank`, `name_taken`, `not_found`. `RenameResult` goes. `src/routes/tags/+page.server.ts` maps the reasons to today's texts.

**5. CLI.** `deleteUser` locks the user's household and deletes the user row inside the wrapper; the hand-written clearing of columns goes (only in `deleteUser`: the foreign keys do it; `linkUser` keeps its two updates, because the user row stays). `linkUser` locks the **old** household and changes the user row in the same transaction. Sessions are deleted after it, as today. (`resetPassword` in the same file belongs to another issue.)

**6. Search.** `src/lib/server/name-match.ts` calls `word_similarity(...) >= 0.3` directly; `FUZZY_CONNECTION_OPTIONS` goes. One migration drops `meal_name_normalized_trgm_idx` and `meal_url_household_url_normalized_idx`. The extension `pg_trgm` stays. `MAX_INDEXED_URL` in `src/lib/meal-schema.ts` goes.

**7. Dead code:** `toggleLike` in `meals.ts` (specs use `setLiked`; the form action of that name stays), the `isFiltered` branch in `src/lib/server/suggest.ts`, the slot sort in `listPlan`, `lastEaten` and `timesEaten` on the meal page (they equal `history[0]` and `history.length`), the slot list written out in `src/lib/server/db/schema.ts` and `src/lib/server/history.ts` (one shared list; the check in the database does not change).

**Must survive:** the tests for parallel writes and deadlocks, the migration lock, renumbering a slot after move, delete, reorder and restore (01MAC5BF123JHCSDK0SBVGXKAY; undo needs it), one transaction for a meal and its tags (01MAEKRB49JDJ7Q7WKBPSVZ97E; only its lock changes), household scoping.

**Accepted cost:** any write waits while an import runs. Do not add a lint rule, a scope object or an action wrapper.

**AGENTS.md:** every write to household data goes through `householdWrite`; one submit is one transaction, and `ok: false` leaves nothing behind.
