---
type: decision
title: '"Total time" mapped onto the existing prep/cook fields'
description: The meal has `prep_minutes` and `cook_minutes` but no total-time field.
date: "2026-12-21"
issue: 01MABZ25ACNAYZ5D69CQV65GP9
scope:
  - src/lib/components/meals/meal-fields.svelte
---

Metadata returns prep, cook and total minutes. The form fills prep from prepTime and cook from cookTime. When cookTime is missing, cook is set to totalTime minus prepTime (or the whole totalTime if there is no prepTime). I did not add a schema field because the brief adds no migration.
