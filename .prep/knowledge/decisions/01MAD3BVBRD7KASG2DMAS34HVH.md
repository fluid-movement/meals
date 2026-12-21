---
type: decision
title: SlotIcon component with an `of` prop
description: The prop is named `of` because Svelte reserves `slot` as an attribute on components rendered inside other components; `slot={…}` fails svelte-check.
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
scope:
  - src/lib/components/plan/slot-icon.svelte
---

`de.plan.slotEmoji` is gone from de.ts.
