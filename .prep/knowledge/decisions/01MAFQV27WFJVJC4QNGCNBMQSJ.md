---
type: decision
title: At most 100 entries are read from one comma-separated text
description: A keyword text could hold a million entries, each of which was normalized.
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
scope:
  - src/lib/server/metadata.ts
---

The limit of 100 per list already existed and now also covers entries split at commas. `textList` lost its second parameter, which was always `true`.
