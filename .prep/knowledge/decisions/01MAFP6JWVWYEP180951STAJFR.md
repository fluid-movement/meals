---
type: decision
title: 'Helpers that write take `tx: Db`, everything else takes `ReadDb`'
description: Internal write helpers (`insertUrls`, `renumber`, `insertItem`, the import's helpers) and the exported `applyPickedTags` do not open a transaction themselves; they are called inside `householdWrite`.
date: "2026-12-22"
issue: 01MAFKTY18Q47CNP9JZKN04PRR
scope:
  - src/lib/server/*.ts
---

The parameter name and type show it. The type does not stop someone from passing the app's own `db` (`AppDb` is also a `Db`); some import specs do that with `applyPickedTags`.
