---
type: decision
title: Time filter
description: Total minutes = coalesce(prep,0) + coalesce(cook,0).
date: "2026-12-21"
issue: 01MABZ2523GMZZG4XS02GHYJV0
scope:
  - src/lib/server/search.ts
---

Meals with neither value are excluded only when `maxMinutes` is set.
