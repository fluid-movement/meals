---
type: decision
title: The limit follows from the filters
description: The default of `limit` is 200 when a text or a filter is set, else none, so no caller can forget it.
date: "2026-12-23"
issue: 01MAFKTZZD59R8ZKQTZSFV6A6S
scope:
  - src/lib/server/search.ts
---

`null` still returns every match (suggestions). The archive alone does not count as a filter here (`isFiltered`), but it does count in the number on the filter row (`filterCount`). The search text is not in that number, because its field shows it.
