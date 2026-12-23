---
type: decision
title: No index on `meal_url.website_id`
description: The table is small, its `meal_id` has no index either, and the app never deletes a website, so the foreign key never has to search for its links.
date: "2026-12-23"
issue: 01MAHCQKPXZQ6R8JA98XMH4RSQ
scope:
  - src/lib/server/db/schema.ts
---


