---
type: decision
title: '`saveMeal` returns a result and checks the cookbook'
description: 'It returns `{ ok: true, id }` or `{ ok: false, reason }` with `not_found` or `book_not_found`, so a refusal rolls back.'
date: "2026-12-23"
issue: 01MAHCQKKEXK502QXH3RKEJJ3J
scope:
  - src/lib/server/meal-save.ts
---

`createMeal` and `updateMeal` do not check the book: their other caller with a book, the import, gets the id from `books.ts`.
