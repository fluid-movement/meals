---
type: decision
title: Field names follow the shared meal schema, not the short names in the brief
description: 'Meal rows reuse `mealSchema` as it is: `book_title`, `book_page`, `prep_minutes`, `cook_minutes`, `servings` and `image`, plus `external_id` (snake_case) and `tags`.'
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
scope:
  - src/lib/import-export/schema.ts
---

Renaming the fields to "book/page/times/externalId" would have needed a second mapping layer over the shared schema. `image` (https only) comes with the shared schema, so the file carries it too.
