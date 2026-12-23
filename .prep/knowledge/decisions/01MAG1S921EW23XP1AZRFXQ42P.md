---
type: decision
title: Sheet contents are components of their own
description: The sheet mounts its content on opening, so plain initial state replaces the seeding effects.
date: "2026-12-22"
issue: 01MAFKTYA266S2HBN9N63EZ79H
scope:
  - src/lib/components/plan/item-form.svelte
  - src/lib/components/plan/meal-picker.svelte
  - src/lib/components/assign-form.svelte
---

The board passes a new item object for every opening.
