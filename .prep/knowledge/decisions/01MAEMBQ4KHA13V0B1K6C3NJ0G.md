---
type: decision
title: Import and category creation take the tag lock
description: '`runImport` takes `lockTags` right after `lockImport`, before any row lock, for both file kinds and dry runs.'
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
scope:
  - src/lib/server/import.ts
  - src/lib/server/tags.ts
  - src/lib/server/locks.ts
---

`createCategory` takes it too, because the import inserts categories without on-conflict handling. Lock order is import, then tags, then plan; nothing holding the plan lock takes the tag lock. A meal save made during an import now waits for it, and that wait counts towards the 30 s `statement_timeout`.
