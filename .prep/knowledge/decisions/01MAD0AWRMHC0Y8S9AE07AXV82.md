---
type: decision
title: The meal list and the search share one name-matching rule
description: '- **`listMeals({ query })`** (meal list and planner picker): matches folded substring OR fuzzy.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - src/lib/server/meals.ts
  - src/lib/server/search.ts
---

- **`searchMeals`:** matches `name ilike` OR folded `name_normalized like` OR `notes ilike`, or fuzzy on the name. The old SQLite LIKE was case-insensitive, hence ILIKE.
- **Ordering:** both order by `case when <substring> then 0 else 1 end, name_normalized, id`.
- **`id` tie-breaker:** every other name- or tag-sorted query now ends with `id`.
