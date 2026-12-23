---
type: decision
title: '`listMeals` in search.ts is the one query builder'
description: It replaces `searchMeals` and the old `listMeals` of `meals.ts`.
date: "2026-12-23"
issue: 01MAFKTZZD59R8ZKQTZSFV6A6S
scope:
  - src/lib/server/search.ts
  - src/lib/server/plan.ts
  - src/lib/server/suggest.ts
---

`name-match.ts` had no other user left and is merged into it. `listPickerMeals` lost its `query` argument: only a spec used it, the picker searches in the browser. The rule is in AGENTS.md.
