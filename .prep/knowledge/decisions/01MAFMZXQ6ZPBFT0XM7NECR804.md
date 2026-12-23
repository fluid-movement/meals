---
type: decision
title: Toasts are at the bottom at every width, 5rem above the edge
description: '`position="bottom-center"` with `offset={{ bottom: ''calc(5rem + env(safe-area-inset-bottom))'' }}`.'
date: "2026-12-22"
issue: 01MAFKTX736E1HVDQFWP79XNHD
scope:
  - src/routes/+layout.svelte
---

`mobileOffset` is gone: sonner switches to it at 600px but the tab bar stays up to `md`, so one offset for all widths has no gap. On desktop toasts moved from top to bottom as well, so they cannot cover header buttons there either.
