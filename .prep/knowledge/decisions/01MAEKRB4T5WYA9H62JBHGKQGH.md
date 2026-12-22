---
type: decision
title: Import count limits are checked on the raw file, the others per row
description: Counts (tags, URLs, aliases, categories, requests) refuse the whole file in `parseImport`, before any database work.
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
scope:
  - src/lib/server/import.ts
  - src/lib/import-export/schema.ts
---

Name length, NUL and date range are row errors, like other field errors. The counts are also in the zod schema, so the JSON schemas list them.
