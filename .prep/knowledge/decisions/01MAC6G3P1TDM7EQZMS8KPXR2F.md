---
type: decision
title: How a restore handles existing rows
description: The restore check counts meals only, archived ones included.
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
scope:
  - src/lib/server/import.ts
---

Categories and tags that already exist by normalized name are reused, and the backup's category is assigned to the tag. An alias that already resolves to a tag is skipped. Requests and planned items are inserted in chunks of 500 to stay under SQLite's parameter limit.
