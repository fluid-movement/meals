---
type: decision
title: Skipped rows do not use up their ID or name
description: Repeats and link conflicts are not written, so a later row with the same ID or name is still handled normally.
date: "2026-12-23"
issue: 01MAFKTZ4HF2NPGVG3CQ43M1S6
scope:
  - src/lib/server/import.ts
---

Otherwise a meal could be missing without any row having stored it.
