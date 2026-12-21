---
type: decision
title: Foreign tag ids are dropped in two places
description: '`ownTagIds` filters ids to the household''s tags inside `searchMeals`.'
date: "2026-12-21"
issue: 01MABZ2523GMZZG4XS02GHYJV0
scope:
  - src/lib/server/search.ts
  - src/routes/search/+page.server.ts
---

The load also filters them before returning `filters`, so the chips never show a filter that does nothing.
