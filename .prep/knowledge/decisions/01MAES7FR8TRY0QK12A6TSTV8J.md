---
type: decision
title: The result limit is chosen by the caller of searchMeals
description: '`searchMeals(db, householdId, filters, limit = SEARCH_LIMIT)`; `null` returns every match.'
date: "2026-12-22"
issue: 01MAERJX4QDPBRD4Q3HMX606Y0
scope:
  - src/lib/server/search.ts
  - src/lib/server/suggest.ts
---

`loadSuggestions` passes `null`, the search page keeps the default 200. There is still one filter builder. This replaces the sentence "The loader reuses `searchMeals`, so its 200-result cap applies" in decision 01MACCA8RT9R1H1CR7JR421Q6Y; the rest of that decision stays.
