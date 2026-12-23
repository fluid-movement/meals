---
type: decision
title: An error outside the rows is still shown alone
description: Row errors of the same file appear only after the file's error is fixed.
date: "2026-12-23"
issue: 01MAFKTZ4HF2NPGVG3CQ43M1S6
scope:
  - src/lib/server/import.ts
---

Stopping at the first such error is also what keeps a file with millions of junk rows from producing one message per row beside "too many meals"; showing both would need an extra rule for that case.
