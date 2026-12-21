---
type: decision
title: 'Playwright: webServer runs the built app; global setup only ensures the schema'
description: '- The webServer command is `pnpm run build && node build` with `PORT=4173` and `ORIGIN=http://localhost:4173`.'
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
scope:
  - playwright.config.ts
  - e2e/
---

- `DATA_DIR` is a temp dir, memoised in `process.env.E2E_DATA_DIR` so workers do not each create their own.
- The env also sets `ALLOW_EMPTY_DB=1` and a test secret.
- `e2e/global-setup.ts` applies migrations to that DB; it is the hook where the auth issue will seed the login user.
- E2e tests moved from `src/routes/page.svelte.e2e.ts` to `e2e/`.
