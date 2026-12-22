---
title: Milestone integration audit after the UI and data-layer overhaul
kind: research
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFTVFNSF79V5M6J90Z48G9
  - 01MAD1CY7J0SC1CDC9X4DB8N0W
  - 01MAEK3D2GYKK1AS1NS108BYFP
  - 01MAEK3D51Y4V0WK4FBMNTC7WH
  - 01MAEKBJVGVXGHCB57JWB2MNG3
priority: high
---

## Requirement

Milestone integration audit (research, read-only): after the whole queue (PostgreSQL, service worker, icons, state bugs, design system, page UX, final polish) has landed, audit the app as a real user would, before anything is called done. Do not change code. The v1 milestone showed that per-issue checks miss cross-cutting bugs (e.g. a stale service worker cache), so this audit is a standing step at every milestone.

Method: build the production app and also run `pnpm dev`, against a throwaway PostgreSQL database (compose db or a temp database; never the user's data) with a throwaway user via the CLI. With Playwright (service worker on and blocked), at 375px and 1280px, dark and light, walk every route and every flow: login/logout, meals CRUD and archive, tags/categories/merge, search with include/exclude filters, planner (add/remove/reorder, multiple meals per slot), requests, history and last-had badges, hearts, suggestions/Surprise, dashboard, import/export with dry run, URL metadata prefill, share target, PWA offline reads. Verify specifically: every mutation is visible without reload; no console errors or hydration warnings; no unsaved-input loss on data refresh; German text only (informal du), no emojis, lucide icons only; 44px targets; no overflow with very long names; keyboard and screen-reader labels on interactive elements; offline fallback and the German stale/offline banner (shown only when content comes from the cache); no native selects anywhere (shadcn Select or Combobox only); logout clears cached data; performance sanity of search on a seeded library of ~2000 meals (trigram search latency).
Also run the AGENTS.md checks: pnpm check, lint, test:unit --run, test:e2e, and read the Definition of Done in prep.

Report: findings ranked by severity with reproductions and a list of suggested follow-up issues; state explicitly what could not be verified (real phone, iOS install, Android share sheet) so the user can run those.

## Open questions
