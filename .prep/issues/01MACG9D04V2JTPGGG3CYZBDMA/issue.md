---
title: 'Service worker: serve __data.json network-first so mutations show up immediately'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - svelte
priority: high
---

The "changes don't show until I refresh" symptom is a real bug (audit CONFIRMED BUG 1, high), not an HMR quirk. It reproduces in the production build and disappears when the service worker (SW) is blocked.

**Mechanism.** `src/service-worker/index.ts:75-92` answers SvelteKit `__data.json` requests stale-while-revalidate (`staleWhileRevalidate`) for the allowlisted routes `/meals`, `/meals/[id]`, `/plan`, `/requests` (`src/lib/sw/rules.ts:206-211`). Every enhanced form calls `update()`, which runs `invalidateAll()` and fetches e.g. `GET /meals/__data.json?x-sveltekit-invalidated=01`. `cacheKey` (`src/lib/sw/rules.ts:241-247`) strips `x-sveltekit-invalidated`, so the SW finds the old cached entry and returns it at once. The network refresh only lands in the cache, and the UI shows the state from before the action. The parameter cannot be used to tell an explicit invalidation from an ordinary navigation: plain `/plan` → `/meals` client navigations carry `x-sveltekit-invalidated=01` too, so "bypass the cache when the parameter is present" is not a correct fix on its own.

**Confirmed symptoms (SW on, caches warmed; all correct with SW blocked):**
- A. Edit a meal: the 303 redirect to `/meals/{id}` shows the old name for more than 3s (`src/routes/meals/[id]/edit/+page.server.ts`, `src/routes/meals/[id]/+page.svelte`).
- B. Heart a meal on `/meals` or `/meals/[id]`: the heart flips on, then back off when `update()` resolves with stale `liked` (`src/lib/components/meals/like-button.svelte:17-25`), although the server stored the like.
- C. Create a meal, click "Zurück" to `/meals`: the new meal is missing for more than 4s, until a window `focus` event.
- D. Request a meal, open `/requests`: the list shows 0 entries instead of 1.
- E. Plan a meal on `/plan`: the count lags one action behind non-deterministically (5→6, 6→6, 6→7); the planner picker (`loadPickerMeals`) can miss a newly created meal.
- Focus revalidation (`src/lib/sw/client.ts:61-82`, `src/routes/+layout.svelte:37-40`) hides the bug on the next focus, which is why switching tabs "fixes" it.

**Expected.** `__data.json` requests go network-first: a successful network response is returned and written to the cache; the cache is used only when the network fails (offline fallback, including the existing offline behaviour of the allowlisted pages). HTML navigations may keep SWR (or network-first with a short timeout). Logout cache clearing (`data-*` cache, `Clear-Site-Data`) keeps working. Update the pure rule helpers in `src/lib/sw/rules.ts` so the strategy choice is a testable function. Any offline/stale UI text stays German with informal "du"; no emojis.

## Open questions
