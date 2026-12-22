---
type: decision
title: RadioGroup.Item renders children as a chip, the dot only without children
description: The generated item had no children prop and always drew the dot.
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/lib/components/ui/radio-group/radio-group-item.svelte
---

I changed it: with children, it renders them and uses only `outline-none` as its base, so the chip class styles it. Without children, it keeps the generated dot markup.
