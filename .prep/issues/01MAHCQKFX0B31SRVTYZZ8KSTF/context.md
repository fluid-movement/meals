Do this before the books and websites issues; they build on the shorter form.

**Columns.** `meal.prep_minutes`, `cook_minutes`, `servings` and `image` leave `src/lib/server/db/schema.ts`, and the generated migration drops them as it is.

**Where the fields are used** (grep for `prep_minutes|cook_minutes|servings|prepMinutes|cookMinutes|totalMinutes|maxMinutes|image|MealThumb|pasteUrl`): `src/lib/meal-schema.ts` (MEAL_FIELDS, limits, `httpsUrl`, `isHttpsUrl`), `src/lib/meal-draft.ts`, `src/lib/server/meal-form.ts`, `search.ts`, `metadata.ts` (with `durationToMinutes` and the image functions), `src/lib/search-filters.ts`, `src/lib/url-filters.svelte.ts`, `src/lib/components/app/filter-panel.svelte`, `src/lib/components/app/meal-thumb.svelte` with its spec, `src/lib/components/meals/meal-fields.svelte` and `meal-list-item.svelte`, `src/lib/components/rediscover-strip.svelte`, `src/lib/components/plan/plan-board.svelte` and `meal-picker.svelte`, the pages `requests`, `surprise`, `meals/[id]`, `meals/new`, `src/lib/i18n/de.ts`, `src/lib/components/app/icons.ts`, `e2e/`. Remove what is unused afterwards, strings and icons included.

**CSP:** `img-src` in `vite.config.ts` no longer needs `https:`; check first that nothing else shows an outside picture.

**Import and export:** no code or tests for older files. Run `pnpm schema:generate`. Update `skills/meal-import/SKILL.md` with its examples, the README, and AGENTS.md (the sentence about `MealThumb` goes, and the rule about the previous release is replaced: data is ephemeral, a migration may drop or rebuild anything).

**Must survive:** the prefill of name and tags from a pasted, typed or shared link (`/share`), with its URL and address checks; the draft across the login; the "more" section opens by itself when it holds values or errors.
