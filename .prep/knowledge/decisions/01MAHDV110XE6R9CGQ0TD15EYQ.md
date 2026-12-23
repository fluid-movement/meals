---
type: decision
title: The meal form posts the cookbook through a hidden field
description: A Select item cannot have an empty value.
date: "2026-12-23"
issue: 01MAHCQKKEXK502QXH3RKEJJ3J
scope:
  - src/lib/components/meals/meal-fields.svelte
---

The hidden `book_id` field posts "" for "Kein Kochbuch", so neither the action nor the draft needs a sentinel. After a refused save the book that is gone is no longer offered.
