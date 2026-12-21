---
title: 'Service worker freshness: network-first data and pages, no SW under pnpm dev'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFJ63VBZSEYC7GYBDP0K1Z
tags:
  - svelte
priority: high
---

The "changes don't show until I refresh" symptom is a real bug (audit CONFIRMED BUG 1, high), not an HMR quirk; it reproduces in the production build and disappears when the service worker (SW) is blocked. In addition the SW is registered under `pnpm dev` (audit CONFIRMED BUG 2), which multiplies the staleness during development. This issue fixes both and adds the SW-active e2e spec that later reactivity fixes extend.

**1. Data requests network-first.** `src/service-worker/index.ts:75-114` answers SvelteKit `__data.json` requests stale-while-revalidate (the SWR call is at `index.ts:114`) for the allowlisted routes `/meals`, `/meals/[id]`, `/plan`, `/requests` (allowlist and `cacheKey` live in `src/lib/sw/rules.ts`, 106 lines; `cacheKey` strips `x-sveltekit-invalidated`). After every enhanced form, `update()` runs `invalidateAll()`; the SW returns the old cached entry at once and the UI shows the state from before the action. The parameter cannot tell an explicit invalidation from a plain client navigation (both carry `x-sveltekit-invalidated=01`), so "bypass the cache when the parameter is present" is not a fix on its own.
Confirmed symptoms (SW on, caches warmed; all correct with SW blocked): A. edit a meal, the redirect to `/meals/{id}` shows the old name for >3s; B. heart a meal, it flips on then back off; C. create a meal and click "Zurück", `/meals` misses it for >4s; D. request a meal, `/requests` shows 0 entries; E. plan a meal, the count lags one action behind. Focus revalidation (`src/lib/sw/client.ts`, `src/routes/+layout.svelte`) hides the bug on the next focus.
Expected: `__data.json` requests are network-first: a successful network response is returned and written to the cache; the cache is used only when the network fails.

**2. HTML navigations network-first with timeout (user decision).** Allowlisted HTML page loads (opening the installed app, reloads) are also stale-while-revalidate today. Expected: network-first with a ~3 s timeout; if the network fails or times out, serve the cached page (the existing offline behaviour of the allowlisted pages keeps working); a late network response still updates the cache.

**3. Strategy as a pure function.** The choice per request (data request, HTML navigation, static asset) is a pure, tested function in `src/lib/sw/rules.ts`; `index.ts` only dispatches. Logout cache clearing (`data-*` cache, `Clear-Site-Data`) keeps working.

**4. No SW under `pnpm dev`.** `svelte.config.js`/`vite.config.ts` set no `serviceWorker` option and `src/service-worker/index.ts` exists, so SvelteKit auto-registers it. Expected: `kit.serviceWorker.register: false` and manual registration only when `!dev` (from `$app/environment`), e.g. in `src/lib/sw/client.ts` or the root layout `onMount`. In dev, actively unregister any existing registration for the origin and delete its caches (`data-*` and the app shell caches), so machines that already have a dev SW get clean without manual steps. Production behaviour unchanged: the SW registers, controls the page after the first load, and focus revalidation keeps working.

**5. README.** A short development section (English) on checking for and unregistering a stale SW: DevTools > Application > Service Workers > Unregister, then clear Cache Storage; a hard reload does not bypass the SW. Slot it into the README the PostgreSQL issue rewrote.

**6. Regression spec.** New `e2e/sw-freshness.spec.ts`, SW active (`serviceWorkers: 'allow'`, caches warmed by two client-side navigations), using the shared e2e fixture from the PostgreSQL issue. At most 4 tests now (group assertions); 01MACG9DCNRTREJD2JHVMMDQVF later adds at most 2 cases. Keep it the only committed SW spec.

Any offline/stale UI text stays German with informal "du"; no emojis.

## Open questions
