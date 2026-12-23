---
type: decision
title: Links are stored as the file has them
description: Create, overwrite and restore no longer drop a second spelling of the same link.
date: "2026-12-23"
issue: 01MAFKTZ4HF2NPGVG3CQ43M1S6
scope:
  - src/lib/server/import.ts
---

The forms never did, and a restore lost a stored link that way. Merge still adds only links the meal does not have.
