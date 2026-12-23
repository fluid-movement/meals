---
type: decision
title: '`renameCategory` returns the same result type as `updateTag`'
description: '`RenameResult` had to go and `renameCategory` used it too.'
date: "2026-12-22"
issue: 01MAFKTY18Q47CNP9JZKN04PRR
scope:
  - src/lib/server/tags.ts
  - src/routes/tags/+page.server.ts
---

Both now return `UpdateResult`, and the page maps it in one place to today's texts and status codes.
