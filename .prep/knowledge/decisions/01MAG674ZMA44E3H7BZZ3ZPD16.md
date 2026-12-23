---
type: decision
title: A row whose stored meal is already claimed is a duplicate, even if another meal has the same name
description: The stored meal a name means is always the first by `findSameName` (active before archived, then oldest).
date: "2026-12-23"
issue: 01MAFKTZ4HF2NPGVG3CQ43M1S6
scope:
  - src/lib/server/import.ts
---

If another row has claimed it, the row is skipped and names that row. It does not fall through to a second meal of that name, which could be an archived one.
