---
type: decision
title: NUL characters are stripped from picked tags and from search parameters
description: Picked tags are not covered by `mealSchema`, and a NUL in a tag name or id gave a 500.
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
scope:
  - src/lib/server/meal-form.ts
  - src/lib/search-filters.ts
  - src/routes/meals/+page.server.ts
---

`inc` and `exc` are stripped as well as `q`.
