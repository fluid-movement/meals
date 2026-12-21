---
type: finding
title: 'CONFIRMED BUG 2 (high, dev ergonomics): the SW is registered under `pnpm dev`'
description: 'Where: vite.config.ts (no `serviceWorker` option), `src/service-worker/index.ts` exists, so SvelteKit auto-registers it.'
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
---

Proof: after login on :4411, `navigator.serviceWorker.getRegistrations()` returned `http://localhost:4411/service-worker.js` as activated, and `controller` was true.
It should not be active in dev. A dev SW multiplies the staleness of Bug 1 while the developer edits code and data, and it makes hot reload debugging confusing. Suggested: `kit.serviceWorker.register: false` plus manual registration only when `!dev` (or unregister in dev).

HMR itself is not the cause. I changed `de.meals.title` while the SW was on and while it was blocked. Hot reload applied the change and a reload showed it in both cases. The SW caches HTML and `__data.json` only for the four allowlisted routes, not JS modules.
