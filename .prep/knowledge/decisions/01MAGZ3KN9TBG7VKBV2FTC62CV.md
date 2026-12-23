---
type: decision
title: The tag list is closed on both meal forms, and again after a refused save
description: The brief closes the unchosen tags; this also applies to editing a meal.
date: "2026-12-23"
issue: 01MAFKV08DH47NWMY18X7WXQX8
scope:
  - src/lib/components/meals/tag-picker.svelte
---

The open state is not kept across the rebuild that a refused save causes. Chosen tags stay listed above.
