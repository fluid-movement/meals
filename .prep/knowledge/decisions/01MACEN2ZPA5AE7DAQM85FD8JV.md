---
type: decision
title: Feature list only names what the code backs
description: 'Each feature maps to a route or module: meals/search/plan/requests/surprise/stats/tags/settings/data/share routes, `src/lib/server/{search,plan,requests,history,suggest,stats,import}.ts`, `static/manifest.webmanifest` (share_target), `src/lib/sw/offline.ts` (read-only offline for /plan, /meals, /requests).'
date: "2026-12-21"
issue: 01MACE9ZQZZ10A41K2S9E50JXZ
scope:
  - README.md
---

The planner slots are listed as they appear in `slots` in `src/lib/server/db/schema.ts` (breakfast, lunch, dinner, snack). The German labels "Wünsche" and "Überrasch uns" are quoted from `src/lib/i18n/de.ts`.
