---
type: decision
title: Bottom-sheet classes are behind `data-[side=bottom]:`
description: '`mx-auto w-full max-w-lg rounded-t-3xl pb-[env(safe-area-inset-bottom)]` apply to bottom sheets only.'
date: "2026-12-22"
issue: 01MAFKTX736E1HVDQFWP79XNHD
scope:
  - src/lib/components/ui/sheet/sheet-content.svelte
---

Call sites keep only their height and overflow.
