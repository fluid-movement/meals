**File footprint** (sibling issue 01MAEK3D2GYKK1AS1NS108BYFP runs in parallel): this issue owns `src/service-worker/**`, `src/lib/sw/**`, `src/routes/+layout.svelte`, `src/routes/settings/data/+page.svelte`, `e2e/sw-freshness.e2e.ts`, `e2e/sw.ts` and `README.md`. Do not touch `src/lib/i18n/de.ts` (the sibling makes the banner wording neutral), `src/lib/server/**`, `src/hooks.server.ts` or any `+page.server.ts`. If a refresh loses input on one of the four pages, the fix in that page's `+page.svelte` or its component belongs here.

01MACFTVFNSF79V5M6J90Z48G9 also edits `+layout.svelte` (Toaster) and `settings/data/+page.svelte` (file picker); if it is not merged yet, expect small merges. It adds `src/error.html`; nothing here depends on it.

**Pointers**
- Put the classification into `src/lib/sw/rules.ts` as pure functions next to `isStorableResponse` and `dataRedirectLocation` (they already read a clone of the JSON body), and the focus rule next to `isCacheableRequest`. Worker and page share them.
- `networkFirst`: the server-failure branch belongs where `null` (network error) is handled, in the timed and the untimed path. After a failure do not post SERVED_FROM_NETWORK. A late failure after the 3 s timeout must not post REVALIDATED.
- The `offline-fallback` strategy in `index.ts` only catches network errors today; 502-504 need the same fallback.
- `REVALIDATED` with `updated: false` is ignored by the page today; it can drive the banner. The worker only answers REVALIDATE for cached pages.
- A page the worker does not cache can never come from the cache, so clearing the flag after navigating to one cannot race with SERVED_FROM_CACHE. Do not clear it on navigation to cached pages, where the worker's messages decide.
- `/search` inputs: `src/lib/debounced-url-inputs.svelte.ts` keeps typed text while the URL is unchanged.
- Login return: `RETURN_TO_PARAM` is `redirectTo` (`src/lib/server/return-to.ts`, server-only module; do not import it into the page).
- Data requests answered with a redirect to `/login` arrive as 200 `{"type":"redirect"}`; for the page's own check that counts as success, `invalidateAll()` then leads to the login page.

**Tests:** the bulk goes into `rules.spec.ts`, `network-first.spec.ts` and `src/service-worker/index.spec.ts` (loads the worker with mocked `$app` modules). Committed e2e: at most two new tests, in `sw-freshness.e2e.ts`. Simulate the 5xx with `context.route`; Playwright 1.66 should route the worker's own requests too (not verified here, `setOffline` does reach them). If it does not, keep the outage case in the worker spec and leave the end-to-end proof to the checker. The existing focus test blocks the worker and waits for the first `/plan/__data.json` response, which is now the check request.

**Risks to check before coding:** a 5xx that is stored would poison the cache; a banner that never clears; a loop of failed revalidations; `invalidateAll()` after a successful check can still hit a 5xx on a page the worker does not cache (tiny window, accepted).

**Checker:** reproduce the outage with the production build and your own throwaway Postgres container (stop it, focus, start it again); never stop the shared compose database.
