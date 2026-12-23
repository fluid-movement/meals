---
type: decision
title: '`renameTag` and `setCategory` are gone, not kept beside `updateTag`'
description: The tags page was their only caller.
date: "2026-12-22"
issue: 01MAFKTY18Q47CNP9JZKN04PRR
scope:
  - src/lib/server/tags.ts
---

The specs reach the same behaviour through `updateTag`. The case "category set while it is deleted" is tested through `updateTag`.
