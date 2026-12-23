---
type: decision
title: Every message of a schema issue goes through messageOf
description: '`messageOf` is the only place that turns an issue into text, for the file and for rows.'
date: "2026-12-23"
issue: 01MAFKTZ4HF2NPGVG3CQ43M1S6
scope:
  - src/lib/server/import.ts
---

An issue without its own German message gets „{field}“ ist ungültig., or a sentence about the entry if it has no field. Fields added to the schema later are covered without a message of their own, and neither the marker nor zod's English text can reach the report.
