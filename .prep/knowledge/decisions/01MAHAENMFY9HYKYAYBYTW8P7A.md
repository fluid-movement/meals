---
type: decision
title: '`src/lib/notes.ts` is the only module that brings the editor'
description: Formats, document check, text for search and limits, markdown reading.
date: "2026-12-23"
issue: 01MAH9YN7NNPXBMF8PFNCFQ0PV
---

The meal page draws with `notes-view.svelte` and loads no editor code (checked in the browser). `mealSchema` therefore has no notes; form, meals file and backup add their own.
Scope: src/lib/notes.ts, src/lib/meal-schema.ts, src/lib/components/meals/notes-view.svelte
