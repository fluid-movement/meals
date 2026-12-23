---
title: Drop the unused meal columns, one release later
kind: code
parent: 01MAHCQKCBEJJSH8EADP9F2K0Y
depends_on:
  - 01MAHCQKPXZQ6R8JA98XMH4RSQ
---

The database no longer holds what the app stopped using: the columns `prep_minutes`, `cook_minutes`, `servings`, `image` and `book_title` of `meal` are dropped, with their contents.

Do this only when the release with the three issues before it runs in production, and ship it as a later release: the release before this one must not read or write the columns any more.

## Open questions
