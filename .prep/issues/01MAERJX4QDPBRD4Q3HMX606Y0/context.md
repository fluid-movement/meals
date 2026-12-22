**Footprint (parallel worktrees, stay inside it):** `src/lib/server/suggest.ts`, `src/lib/server/suggest.spec.ts`, `src/lib/server/search.ts`, `src/lib/server/search.spec.ts`, `src/routes/search/+page.svelte`, `src/routes/surprise/+page.svelte`, `src/lib/debounced-url-inputs.svelte.ts`, `src/lib/search-filters.ts`, a new shared filter-state helper in `src/lib/` with its spec, `e2e/search.e2e.ts`.
Do NOT edit `src/lib/i18n/de.ts` or `README.md` (owned by the planner/import/wording issue); no new strings are needed. Also not `rediscover-strip.svelte`, `plan-board.svelte` or the stats page.

**Suggestions**
- Make the limit a choice of the caller (search keeps `SEARCH_LIMIT`), and keep one filter builder. Decision 01MACCA8RT9R1H1CR7JR421Q6Y says the 200 cap applies to the loader; this issue replaces that sentence, the rest of the decision stays. Say so in the report.
- `lastEaten` gets all candidate ids (up to 2000 per import file, more over time); that is fine for Postgres parameters at this size.

**Filters**
- Both pages share the same pattern (`apply({ ...data.filters, … })`, `debouncedUrlInputs`): use one helper for both rather than two copies.
- The debounced text and minutes inputs commit through the same `apply`, so they must also start from the requested filters. A chip tapped while typed text is still waiting must not lose the text.
- Following the URL: a navigation started by the page itself must not reset newer taps; one started elsewhere (nav link, back/forward) replaces the requested state. A data refresh on window focus creates a new `data.filters` object with equal values and must not undo a pending tap.
- The server drops unknown tag ids from `filters`; once the reply for the latest request is in, the controls show the server's filters.
- Results and the hit count still come from `data`; only the controls are optimistic. Keep the single ToggleGroup handling (decision 01MAEAYPD7BJZAWE22D4HG728B).

Route: opus.
