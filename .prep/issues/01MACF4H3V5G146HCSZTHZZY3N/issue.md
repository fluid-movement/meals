---
title: 'Audit: Svelte and reactivity bugs (stale UI until refresh)'
kind: research
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
priority: high
---

## Requirement

Thorough read-only audit of the whole codebase for Svelte 5 / SvelteKit bugs, especially reactivity bugs. Do NOT change any code. The user reports that some changes do not show up until they refresh the page (possibly only the dev server, possibly real bugs). Find out which.

Look for, with file:line and a concrete failure scenario for each:
- Svelte 5 runes mistakes: state that is not `$state` / `$derived` but mutated and expected to update the UI; `$derived` vs `$effect` misuse (effects that set state, derived values that capture stale non-reactive values, destructuring props or state which breaks reactivity, `$state` initialised from props once and never updated when the prop changes, `$bindable` misuse, mutating props, `$state.raw` where deep reactivity was needed, reactive Maps/Sets (SvelteMap/SvelteSet) not used where needed, class fields with runes in .svelte.ts modules, module-level shared state leaking across requests on the server).
- SvelteKit data flow: `load` data not refreshed after form actions or fetches (missing `invalidate`/`invalidateAll`/`use:enhance` update behaviour, `enhance` callbacks that skip `update()`, actions that return but do not trigger rerun of load, `depends()` keys missing, cached/stale `fetch`, `goto` with `invalidateAll`, `replaceState` effects, `data` captured once into local state), server-only vs universal load mistakes, streaming promises, redirect/ cookie handling after login/logout, client-side navigation not re-running load because of identical URLs, keyed `{#each}` blocks missing keys, `{#key}` needs, stale closures in event handlers, `onMount` vs `$effect` timing, SSR/hydration mismatches (Date/Math.random/locale/timezone differences between server and client, `client-today.svelte.ts`).
- Service worker interactions that can make changes appear stale (the app has a service worker with offline reads, src/service-worker and src/lib/sw/offline.ts): cached HTML/data responses served stale, revalidation on focus, caching of POST/form action results, caching of authenticated data after logout, update flow of the SW itself. Decide whether stale UI after changes can be caused by the SW in dev or production; check whether the SW is active in `pnpm dev` and whether it should be.
- Dev-server-only causes (HMR quirks) versus real bugs; explain how to tell them apart and what to check in the browser (disable cache, unregister SW).
- Other Svelte/Kit bugs: a11y warnings from `pnpm check`, unused/duplicate event handlers, missing cleanup in effects/listeners/timers, memory leaks, uncontrolled/controlled input mismatches, `bind:` on derived values, store/rune mixing, and errors only visible in the browser console.

Method: read the code in src/routes and src/lib (components, .svelte.ts modules, hooks, service worker), run `pnpm check` (read-only) and, if useful, build and run the app against a TEMP data dir only (mktemp -d in a variable, check non-empty, absolute paths, no shell aliases, ALLOW_EMPTY_DB=1, a throwaway user via `pnpm cli` with DATA_DIR and a test BETTER_AUTH_SECRET in the environment) and use Playwright to reproduce stale-UI scenarios (create/edit/archive a meal, plan a meal, heart/like, tag changes, request add/remove, then check whether the page updates without reload, also with the service worker active). Never touch the repo's real .env or ./data, never write outside the repo or the temp dir, stop every server you start.

## Report format
Findings ranked by severity: confirmed bugs (with reproduction) first, then likely bugs, then dev-only causes, then a final prioritized list of suggested follow-up issues (title + one-line scope each).

## Open questions
