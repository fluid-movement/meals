---
type: finding
title: 'High 2: suggestions only ever use the alphabetically first 200 meals'
description: '- Repro: import 2000 meals and press "Nochmal würfeln" on `/surprise` 300 times.'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

Every result started with "Bunte", the first of ten name prefixes.
- Cause: `loadSuggestions` (`src/lib/server/suggest.ts`) takes its candidates from `searchMeals`, which sorts by name and stops at `SEARCH_LIMIT = 200` (`src/lib/server/search.ts`). The recorded reason for that cap is only that the search page has no pagination.
- It also affects the "Wiederentdecken" strip on `/plan`, `/plan/[date]` and `/stats` (from the code: they call the same function). Libraries of up to 200 meals are not affected.
- Fix: load the suggestion candidates without the limit, and test with more than 200 meals.
