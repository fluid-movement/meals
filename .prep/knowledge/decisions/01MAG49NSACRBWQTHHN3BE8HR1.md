---
type: decision
title: A refused new tag answers as `errors.tags`
description: '`validateMealForm(values, picked)` now requires the picked tags, so a meal action cannot validate without them.'
date: "2026-12-23"
issue: 01MAFKTYJRBAZW401FW1W1WT2P
scope:
  - src/lib/server/meal-form.ts
  - src/lib/components/meals/tag-picker.svelte
---

Only tags without an id are checked (only those can be created). The message shows under the "Neuer Tag" field.
