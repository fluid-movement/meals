**Table** `book`: id, household_id, title, `title_normalized` (`normalizeName`), author nullable; unique on (household_id, title_normalized). `meal.book_id`: nullable foreign key, on delete set null. `meal.book_page` stays, and a page without a book is still allowed as today. A title that folds to nothing is refused, as for tags.

**Migration.** `meal.book_title` is dropped in the same generated migration that adds `book`. Data is ephemeral: no backfill of typed titles.

**Data module** `src/lib/server/books.ts`, on the pattern of `tags.ts`: `ReadDb`, `householdWrite`, always scoped to the household. A `book_id` posted by the meal form must belong to the household, else `errors.book_id` ("gibt es nicht mehr") and nothing is saved. Deleting clears `book_page` of the meals in the same transaction.

**Pages:** `/sources` and `/sources/books/[id]`. The list of meals comes from `listMeals` (`search.ts`), extended by a condition for the source, active meals only; the counts use the same rule. Do not write a second query builder and do not add it to `SearchFilters`. Dialogs as on the tags page: created on opening with a snapshot, own error, `submitForm`, and the dialog closes when the partner deleted the entry. Rows reuse `meal-list-item.svelte`, which also shows the book title, so `listMeals` joins `book`.

The websites follow in the next issue as a second section of `/sources`; build the page so that it fits in.

**Form:** shadcn `Select` (no native select) with "Kein Kochbuch" first, `book_id` in the form values and in `meal-draft.ts`.

**Import and export:** in both file kinds a meal keeps `book_title` and `book_page`. The import looks the book up by folded title or creates it, before `createMeal` / `updateMeal`. Merge fills a missing book and never replaces one; two spellings of one title are no conflict. The report gets `newBooks` next to `newTags`, shown in the preview. The backup gets a section `books` with title and author; it is restored first. `pnpm schema:generate`, then SKILL.md if the wording no longer fits.

**Worker** (`src/lib/sw/pages.ts`): `/sources` like `/tags` (refresh on focus), `/sources/books/[id]` like a meal page (also opens offline).

**AGENTS.md:** one line, if a rule binds later code (for example that the title is resolved only through `books.ts`).
