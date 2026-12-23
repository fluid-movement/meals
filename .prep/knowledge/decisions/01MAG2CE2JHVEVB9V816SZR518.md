---
type: decision
title: Only a toast with a button takes taps over an open sheet
description: 'This narrows the brief, which asked for `pointer-events: auto` on the toaster.'
date: "2026-12-22"
issue: 01MAFKTYA266S2HBN9N63EZ79H
scope:
  - src/lib/components/ui/sonner/sonner.svelte
---

With it on every toast, a plain confirmation covered the sheet's buttons for 4 s, and could stay for good (see Findings). The class is `has-data-button:pointer-events-auto`, so undo and login still work over a sheet.
