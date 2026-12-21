---
type: decision
title: Data functions return `false` or `undefined` for foreign ids; routes turn that into 404
description: '- Every query filters by `household_id` together with the id, so a meal of another household cannot be told apart from a missing one.'
date: "2026-12-21"
issue: 01MABZ24GCWWPQQN4QVS6XH7Y7
scope:
  - src/lib/server/meals.ts
  - src/routes/meals/**
---

- `householdIdOf(locals)` in `src/lib/server/household.ts` is the only source of the household id.
- Meal URL rows are written with the caller's `household_id`.
