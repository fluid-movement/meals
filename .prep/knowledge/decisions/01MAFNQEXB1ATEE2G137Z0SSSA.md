---
type: decision
title: Toasts are at the bottom at every width, 5rem above the edge
description: 'offset and mobileOffset both get the same value, calc(5rem + safe area): sonner switches to mobileOffset at 600px but the tab bar stays up to md, so one value for all widths leaves no gap. On desktop toasts moved from top to bottom as well, so they cannot cover header buttons there either.'
date: "2026-12-22"
issue: 01MAFKTX736E1HVDQFWP79XNHD
scope:
  - src/routes/+layout.svelte
supersedes:
  - 01MAFMZXQ6ZPBFT0XM7NECR804
---


