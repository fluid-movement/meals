---
type: decision
title: One library page at /meals with one query for lists of meals
description: Live search, one closed filter row, archive as a filter, the same actions on every row; /search redirects (user, 2026-12-22, O3). Notes are folded in code.
date: "2026-12-22"
issue: 01MAFKTZZD59R8ZKQTZSFV6A6S
scope:
  - src/routes/meals/**
  - src/routes/search/**
  - src/lib/server/search.ts
---

The user, 2026-12-22 (O3): "Merge into one page". The two lists had different search rules and different actions.

- `/meals` is the library: live search, one closed filter row, results, the archive as a filter, the same row actions. `/search` redirects with its filters.
- One query builder for lists of meals, also for suggestions.
- Notes are folded in code when a text is searched; no stored column, because the folding rule cannot be backfilled in SQL. Default, not confirmed by the user.
- `/meals` is saved for offline use only without filters.
