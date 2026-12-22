---
type: decision
title: The removed meal's name is captured when the remove form is set up
description: '`onsuccess` read `item.meal.name` lazily.'
date: "2026-12-22"
issue: 01MAERJX7AXHBMKCSR1ZF4V3BV
scope:
  - src/lib/components/plan/item-sheet.svelte
---

A focus refresh landing while the removal is in flight makes `item` null, so the undo toast would have thrown.
