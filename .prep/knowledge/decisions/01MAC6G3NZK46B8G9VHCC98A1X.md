---
type: decision
title: Per-row validation instead of one parse of the whole file
description: '`parseImport` checks the following in order and refuses the file with a German message at the first failure: 1.'
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
scope:
  - src/lib/server/import.ts
---

size
2. JSON syntax
3. envelope (format, version, kind)
4. that sections are arrays
5. limits

It then validates each row with its own row schema. Backups also get a cross-reference check: unique ids, unique external ids, every reference resolves, at most one request per meal. Field errors from the meal schema keep their German messages; other zod issues become "„path“ ist ungültig." If there is any error, nothing is written, even rows that are valid on their own.
