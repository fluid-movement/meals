---
title: Do not register the service worker under pnpm dev
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACG9D04V2JTPGGG3CYZBDMA
tags:
  - svelte
priority: high
---

Audit CONFIRMED BUG 2 (high, dev ergonomics): the SW is active in development. `vite.config.ts` / `svelte.config.js` set no `serviceWorker` option and `src/service-worker/index.ts` exists, so SvelteKit auto-registers it. After login on the dev server, `navigator.serviceWorker.getRegistrations()` returned `http://localhost:<port>/service-worker.js` as activated and `navigator.serviceWorker.controller` was set. A dev SW multiplies the staleness of the `__data.json` bug (draft 01) while code and data change, and makes debugging confusing. HMR itself is fine: a changed `de.meals.title` was hot-applied with the SW on and off.

**Expected.**
- Set `kit.serviceWorker.register: false` and register the SW manually only when `!dev` (from `$app/environment`), e.g. in `src/lib/sw/client.ts` or `src/routes/+layout.svelte` `onMount`.
- In dev, actively unregister any existing registration for the origin and delete its caches (`data-*` and the app shell caches), so machines that already have a dev SW get clean without manual steps.
- Production behaviour is unchanged: the SW registers, controls the page after the first load, and the focus revalidation in `src/lib/sw/client.ts:61-82` keeps working.
- Document in the README (development section, English) how to check for and unregister a stale SW: DevTools > Application > Service Workers > Unregister, then clear Cache Storage; a hard reload does not bypass the SW.

## Open questions
