---
type: decision
title: The name filter matches a substring of `name_normalized`
description: '- Typing "spatz" finds "Käsespätzle".'
date: "2026-12-21"
issue: 01MABZ24GCWWPQQN4QVS6XH7Y7
scope:
  - src/lib/server/meals.ts
---

- LIKE wildcards are escaped (`escape '\'`), so `%` and `_` match literally.
- The list is sorted by `name_normalized`.
