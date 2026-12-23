Implementer: **opus**. It joins two pages, two queries and the navigation; layout judgement is needed.

Read first: row RC6 of section 5 and step 9 of section 8 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`; findings F2 and F3 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/r0-D4.md`, and F6 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/r0-D1.md`.

**Files:** `src/routes/meals/+page.svelte`, `src/routes/meals/+page.server.ts`, `src/routes/search/` (only a redirect stays), `src/lib/server/search.ts`, `src/lib/server/meals.ts` (`listMeals` goes into the one query builder), `src/lib/server/plan.ts` (`listPickerMeals`), `src/lib/search-filters.ts`, `src/lib/url-filters.svelte.ts`, `src/lib/components/meals/meal-row-menu.svelte`, `src/lib/components/app/nav-items.ts`, `src/routes/+layout.svelte` (the tab bar has one entry less), `src/lib/sw/pages.ts`, `src/lib/server/suggest.ts` (uses the same builder), `README.md`, `e2e/search.e2e.ts`.

- `/search` redirects to `/meals` with all its query parameters. `/meals?archived=1&q=…` keeps working.
- Filters use `FilterPanel` inside a closed `Collapsible`, with the number of active filters and a reset that is reachable while it is closed.
- Live search as on today's `/search`: the address follows the text, also for the back button.
- **Notes:** fold them in code with `normalizeName` when a text is searched. No stored column. (Default, not confirmed by the user.) The order stays; exact hits come before similar ones. The limit of 200 with its hint applies only when a text or a filter is set. Without them, in the archive and in the planner's picker (`listPickerMeals`) all meals are returned, as today.
- **Archive** is a filter: it shows archived meals, with "Wiederherstellen" instead of planning and wishing.
- `src/lib/sw/pages.ts`: `/search` leaves the list for refresh on focus. `/meals` with a filter is still never saved; offline it leads to the saved `/meals`.

**Must survive:** household scoping, dropping unknown tag ids, removing NUL from the search text, quick taps that add up, typo tolerance, suggestions from the whole library.

**AGENTS.md:** there is one query builder for lists of meals.
