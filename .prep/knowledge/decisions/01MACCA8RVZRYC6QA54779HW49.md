---
type: decision
title: Surprise page
description: The pool is the scored list.
date: "2026-12-21"
issue: 01MABZ26CJN844P74ZB09AHHJR
scope:
  - src/routes/surprise/**
---

If it is empty, open requests fill in with equal weight. Random picking uses Math.random in the component, never in tested logic. Reroll avoids repeating the current meal when another exists. Filters (tags, max minutes, effort, liked) use the same URL format as search. Accept opens `assign-sheet.svelte` posting to the page's own `?/plan` action (`planActions.plan`). The Mehr menu already linked /surprise.
