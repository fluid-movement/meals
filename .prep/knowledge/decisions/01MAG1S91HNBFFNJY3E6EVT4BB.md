---
type: decision
title: Archive and restore answer with data, not with a redirect
description: Following a redirect loads the page before the toast, so a hanging or failing load would hold back or replace the confirmation.
date: "2026-12-22"
issue: 01MAFKTYA266S2HBN9N63EZ79H
scope:
  - src/routes/meals/[id]/+page.server.ts
  - src/routes/meals/new/+page.svelte
---

The new-meal form also posts to `restore`; its handler treats the success like the former redirect, and `update()` then leads to that meal.
