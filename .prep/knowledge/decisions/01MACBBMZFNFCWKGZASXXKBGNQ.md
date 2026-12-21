---
type: decision
title: '"Today" is shared state that the layout refreshes'
description: '`clientToday()` now reads a module-level `$state` that `refreshDeviceToday()` sets.'
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
scope:
  - src/lib/client-today.svelte.ts
---

The root layout calls it after mount and on focus. This keeps the existing decision (the device date wins after mount) and adds the focus refresh.
