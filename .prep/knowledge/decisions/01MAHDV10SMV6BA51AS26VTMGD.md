---
type: decision
title: Form and file have separate meal schemas
description: '`mealSchema` (typed meals) has `book_id`; `fileMealSchema` and `storedMealSchema` have `book_title`.'
date: "2026-12-23"
issue: 01MAHCQKKEXK502QXH3RKEJJ3J
scope:
  - src/lib/meal-schema.ts
---

`MEAL_FIELDS` holds only the optional fields that are the same in both, so the book is handled explicitly in `meals.ts`, `import.ts` and `export.ts`.
