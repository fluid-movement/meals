---
type: decision
title: Meal input is parsed only through `mealSchema`, which accepts raw form strings and typed JSON
description: '- Empty strings and null count as "not given".'
date: "2026-12-21"
issue: 01MABZ24GCWWPQQN4QVS6XH7Y7
scope:
  - src/lib/meal-schema.ts
  - src/lib/server/meal-form.ts
---

Numbers are coerced from strings. Blank URL rows are dropped.
- The form layer (`readMealForm` / `validateMealForm`) only collects `FormData` and flattens zod errors to one German message per field.
- The import issue can call `mealSchema.parse` directly on JSON values.
- Error messages come from `de.meals.errors`.
