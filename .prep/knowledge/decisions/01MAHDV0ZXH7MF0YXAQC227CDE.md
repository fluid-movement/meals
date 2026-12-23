---
type: decision
title: The delete dialog also counts archived meals
description: The list counts active meals only, by the same rule as the list of a book.
date: "2026-12-23"
issue: 01MAHCQKKEXK502QXH3RKEJJ3J
scope:
  - src/lib/server/books.ts
  - src/routes/sources/+page.svelte
---

Deleting also takes book and page from archived meals, so `listBooks` returns `archived_count` too, and the dialog names the total and how many of them are in the archive.
