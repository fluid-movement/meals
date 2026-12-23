---
type: decision
title: Backup numbers are limited to what an integer column holds
description: Everything that can be stored passes, and a bigger number still gets an error that names the row.
date: "2026-12-23"
issue: 01MAFKTZ4HF2NPGVG3CQ43M1S6
scope:
  - src/lib/meal-schema.ts
  - src/lib/import-export/schema.ts
---

Effort stays 1 to 3, like the check in the database.
