---
type: decision
title: '`press` is in the Button base, `touch` the default size'
description: The `default` (36px) size variant stays in the kit but nothing uses it now.
date: "2026-12-22"
issue: 01MAFKTX736E1HVDQFWP79XNHD
scope:
  - src/lib/components/ui/button/button.svelte
---

The dialog and sheet close buttons get the press squish too, which they did not have before.
