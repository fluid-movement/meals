---
type: decision
title: assign-sheet.svelte is form-based
description: 'Props: `action` (form action URL), hidden `fields`, `today`, initial `date`/`slot`, and optional `cooks` with an initial `cook`.'
date: "2026-12-21"
issue: 01MABZ25TX0VEKT8SY00NWPKYA
scope:
  - src/lib/components/assign-sheet.svelte
---

When `cooks` is given, a who-cooks choice is shown and posted as `cook_user_id`, with "" meaning unset. It posts `date`, `slot` and `cook_user_id` through `use:enhance`, shows a toast, closes, then calls `onsuccess`. Later issues only need their own action that reads these fields.
