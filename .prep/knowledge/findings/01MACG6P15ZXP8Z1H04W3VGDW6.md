---
type: finding
title: 'CONFIRMED BUG 1 (high): the SW serves stale `__data.json` right after mutations, so the UI lags or never updates'
description: 'Where: src/service-worker/index.ts:75-92 (`staleWhileRevalidate`), src/lib/sw/rules.ts:206-211 (allowlist `/meals`, `/meals/[id]`, `/plan`, `/requests`), src/lib/sw/rules.ts:241-247 (`cacheKey` drops `x-sveltekit-invalidated`).'
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
---

Mechanism:
- Every enhanced form calls `update()`, which runs `invalidateAll()`. This triggers `GET /meals/__data.json?x-sveltekit-invalidated=01`.
- The SW strips that parameter in `cacheKey`, finds the cached entry and returns it immediately. The refresh happens in the background and the UI never sees it. The next request returns the version before.
- The SW cannot tell an explicit invalidation from an ordinary navigation, because both carry the parameter. I saw `x-sveltekit-invalidated=01` on the plain /plan to /meals navigations too.

Reproductions (user tester, caches warmed by two client-side navigations first):
- **A. Edit a meal, redirect to its detail page.** SW on: the old name is shown for more than 3s. SW blocked: the new name shows at once. Reproduced in dev and prod. The edit action redirects with 303 to `/meals/{id}`, which is an allowlisted page, so its cached data is stale. Files: src/routes/meals/[id]/edit/+page.server.ts, src/routes/meals/[id]/+page.svelte.
- **B. Heart a meal.** `aria-pressed` stayed `false` at 100ms, 800ms and 2s (dev and prod). With the SW blocked it is `true` at 100ms and stays. The optimistic state in src/lib/components/meals/like-button.svelte:17-25 flips to the stale `liked` as soon as `update()` resolves. The user sees the heart flip and flip back, though the server stored the like. Same on /meals and /meals/[id].
- **C. Create a meal, then click "Zurück" to /meals.** The new meal is missing for more than 4s, and appears only after a `focus` event (dev and prod). With the SW blocked it is there at once.
- **D. Request a meal, then open /requests.** The list shows 0 entries (SW) versus 1 (blocked).
- **E. Plan a meal on /plan.** The count lags one action behind. Three consecutive additions showed 5→6, then 6→6 (missing), then 6→7. The result is non-deterministic: it depends on whether the background revalidation finished before the next fetch.
- The same stale `loadPickerMeals` data means a newly created meal can be missing from the planner picker.
- Not stale: /tags, /search, /surprise, /stats, /settings/data and /plan/[date]. They are not on the allowlist, so only the allowlisted pages are affected.
- Focus revalidation (src/lib/sw/client.ts:61-82, src/routes/+layout.svelte:37-40) does fix the page on the next window focus, which is why "refresh or switch tabs" cures it.

Suggested fix direction (not implemented):
- Make `__data.json` network-first, with the cache as the offline fallback.
- Keep SWR only for HTML navigations, or cap HTML with a short network timeout.
- Alternatively, bypass the cache when the request is the result of an invalidation. The `x-sveltekit-invalidated` parameter alone cannot tell the two cases apart (see mechanism above).
