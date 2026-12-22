---
type: decision
title: The undo toast posts with fetch, not through a form
description: The removing component (item sheet, wish row) is gone by the time "Rückgängig" is tapped.
date: "2026-12-22"
issue: 01MACFTT1TP04MNENQJD03RW25
scope:
  - src/lib/undo-toast.ts
---

The toast lasts 8 s and its button is 44px high. It refreshes the data before it announces the restore.
