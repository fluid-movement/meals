---
type: decision
title: Meal forms re-key on `form` (and meal id on edit)
description: '`{#key form}` replaces `{#key values}`; edit also wraps it in `{#key data.id}`.'
date: "2026-12-21"
issue: 01MACG9DCNRTREJD2JHVMMDQVF
scope:
  - src/routes/meals/new/+page.svelte
  - src/routes/meals/[id]/edit/+page.svelte
---

A failed submit returns a new `form`, so the fields rebuild with the submitted values and errors. Invalidation keeps the same `form` object. `MealFields` and `TagPicker` already take their initial values only once.
