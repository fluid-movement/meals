---
type: decision
title: The draft module maps the form data itself
description: '`readMealForm` is in `src/lib/server`, which browser code cannot import, and moving it was outside the footprint.'
date: "2026-12-22"
issue: 01MAERJX26TA7GYZNZZ6MK2HYB
scope:
  - src/lib/meal-draft.ts
---

The mapping is typed with `MealFormValues`, so a new field fails the type check there.
