---
type: decision
title: The meal forms toast a failure that has `error` and skip `update()` for it
description: With `fail(404)` instead of `error(404)`, `update()` would rebuild the edit form without the typed values, and would take the new-meal form to the other meal's page.
date: "2026-12-22"
issue: 01MAFKTYA266S2HBN9N63EZ79H
scope:
  - src/routes/meals/new/+page.svelte
  - src/routes/meals/[id]/edit/+page.svelte
---


