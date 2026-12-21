---
type: decision
title: Results capped at 200
description: '`SEARCH_LIMIT` is 200, and the page shows a hint when the cap is hit.'
date: "2026-12-21"
issue: 01MABZ2523GMZZG4XS02GHYJV0
scope:
  - src/lib/server/search.ts
---

This is not in the brief. I added it because the page has no pagination and the library can reach thousands of meals.
