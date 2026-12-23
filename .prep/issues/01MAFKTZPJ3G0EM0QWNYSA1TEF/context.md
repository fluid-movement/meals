Implementer: **sonnet**. Moves repeated markup into two components and a function.

Read first: row RC5 of section 5 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`.

**1. `src/lib/components/app/meal-thumb.svelte`** (picture with placeholder, size through a prop or class) in six places: `src/lib/components/meals/meal-list-item.svelte`, `src/lib/components/plan/meal-picker-sheet.svelte`, `src/lib/components/plan/plan-board.svelte`, `src/lib/components/rediscover-strip.svelte`, `src/routes/requests/+page.svelte`, `src/routes/surprise/+page.svelte`. The large picture on `src/routes/meals/[id]/+page.svelte` stays as it is.

**2. `src/lib/components/app/filter-panel.svelte`**: the controls that `src/routes/search/+page.svelte` and `src/routes/surprise/+page.svelte` repeat (tags, effort, minutes, only hearts, reset). The text field is not part of it.

**3. `groupTags()`** in `src/lib/`, a pure function with a spec: tags by category. Users: the filter panel and `src/lib/components/meals/tag-picker.svelte`.

**Must survive:** only https pictures (`isHttpsUrl`), `referrerpolicy="no-referrer"`, lazy loading; quick taps on filters add up (`src/lib/url-filters.svelte.ts`); the state in the address; `TagChip`, `chip.ts`.

**Do not add** components for the picker's rows, bottom sheets, form fields or confirm dialogs: they have one or two users each.

**AGENTS.md:** a small meal picture is always `MealThumb`; filters are always `FilterPanel`.
