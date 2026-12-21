---
type: decision
title: Focus revalidation goes through the worker and only on allowlisted pages
description: On focus or visibilitychange (throttled to once per 2 s), the layout re-derives today and, on cacheable pages, asks the worker to revalidate the page and its `__data.json`.
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
scope:
  - src/lib/sw/client.ts
  - src/routes/+layout.svelte
---

When the worker replies `updated`, the app calls `invalidateAll()`. Without a controlling worker it calls `invalidateAll()` directly. Other pages are never invalidated on focus, because on `/meals/new` that would re-key the form and wipe what the user typed.
