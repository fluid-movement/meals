**File footprint** (sibling issue 01MAEK3D2GYKK1AS1NS108BYFP runs in parallel): this issue owns `src/service-worker/**`, `src/lib/sw/**`, `src/routes/+layout.svelte`, `src/routes/settings/data/+page.svelte`, `e2e/sw-freshness.e2e.ts`, `e2e/sw.ts` and `README.md`. Do not touch `src/lib/i18n/de.ts` (the sibling makes the banner wording neutral), `src/lib/server/**`, `src/hooks.server.ts` or any `+page.server.ts`. If a refresh loses input on one of the four pages (known for `src/routes/tags/+page.svelte`), the fix in that page's `+page.svelte` or its component belongs here. Form submit handling belongs to 01MAEKBJVGVXGHCB57JWB2MNG3.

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

**Implementation hints (from the pre-mortem)**
- One `isServerFailure(response)`: status 500-599, or JSON with `nodes.some((n) => n?.type === 'error' && n.error?.status >= 500)`. Nodes can be null. Read a clone; parse the body once and share it with `dataRedirectLocation`. `isStorableResponse` additionally rejects any error node.
- `updated` means: both replies are non-null and neither is a server failure. Never derive it from "storable", or an expired session leaves the old page with the banner forever.
- Keep `fetchAndStore` returning the response and let the callers classify it: a 5xx with nothing cached must still be passed through.
- Compare message URLs with `cacheKey` after removing the `/__data.json` suffix. A message without a URL (an old worker right after a deploy) counts as the current page.
- Keep the stale state as a small map by page URL in `client.ts`. A message about a navigation arrives before `location` changes, so store it, do not drop it. The CACHE_STATUS reply carries the URL too.
- The page's own check: capture `location.href` before it, compare afterwards, and request `__data.json` without the invalidated parameter (complete reply).
- `/tags`: seed the name when the dialog opens, like `renameCategory`; do the same for the category rename dialog.
- Import: test `response.redirected && new URL(response.url).pathname === '/login'` in `send()` before parsing, so preview and confirm are both covered; go to `/login?redirectTo=%2Fsettings%2Fdata`.
- `THROTTLE_MS` is 2000: tests and checkers dispatch focus events more than 2 s apart and wait for a request or the banner, not a fixed time. Otherwise "the page stays" passes because nothing happened.

**Tests:** the bulk goes into `rules.spec.ts`, `network-first.spec.ts` and `src/service-worker/index.spec.ts` (loads the worker with mocked `$app` modules). Committed e2e, both in `sw-freshness.e2e.ts` and no more: the 5xx fallback on `/plan` and one focus refresh on `/tags`. Simulate the 5xx with `context.route`; Playwright 1.66 attaches its network manager to service workers by default (from its source, not run), so confirm with `request.serviceWorker()` that the handler saw the worker's request. The existing focus test blocks the worker and waits for the first `/plan/__data.json` response, which is now the check request; it must wait for the request with `x-sveltekit-invalidated`.

**Risks to check before coding:** a 5xx that is stored would poison the cache; a banner that never clears; a loop of failed revalidations; `invalidateAll()` after a successful check can still hit a 5xx on a page the worker does not cache (tiny window, accepted).

**Checker:** reproduce the outage with the production build and your own throwaway Postgres container (stop it, focus, start it again; rename one table for the case where only a `load` fails); never stop the shared compose database.
