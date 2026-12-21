---
type: decision
title: Wiederentdecken strip posts to the stats page
description: The page reuses `RediscoverStrip` with `loadSuggestions(...).scored.slice(0, 4)`.
date: "2026-12-21"
issue: 01MABZ26TW28K4GQS62FS2J90Y
scope:
  - src/routes/stats/+page.server.ts
---

It posts to a `plan` action on `/stats`, which re-exports `planActions.plan` the way `/surprise` does, with `date=today` and `slot=dinner`.
