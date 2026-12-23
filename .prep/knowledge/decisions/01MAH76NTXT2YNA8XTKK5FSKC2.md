---
type: decision
title: The label focuses its field by click handler
description: '`for` does not reach a contenteditable.'
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
scope:
  - src/lib/components/meals/meal-fields.svelte
---

The label now has an id, which the editor uses as `aria-labelledby`, and a click focuses the field.
