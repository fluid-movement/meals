---
type: decision
title: Weight formula and constants
description: weight = min(days since last eaten, 120) x 1.5 if liked.
date: "2026-12-21"
issue: 01MABZ26CJN844P74ZB09AHHJR
scope:
  - src/lib/suggest.ts
---

A never-eaten meal counts as the 120-day cap, so it ties with the stalest eaten meals and does not outrank them. Ties break by id. The constants are DEFAULT_EXCLUDE_DAYS=14, MAX_STALENESS_DAYS=120 and LIKED_BONUS=1.5. A meal eaten fewer than 14 days ago is excluded, so exactly 14 days ago is kept.
