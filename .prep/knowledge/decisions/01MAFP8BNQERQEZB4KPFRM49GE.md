---
type: decision
title: The Recipe closest to the top wins, over all JSON-LD blocks
description: The search is breadth-first over all blocks together.
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
scope:
  - src/lib/server/metadata.ts
---

A recipe teaser nested deeper in an earlier block does not replace the page's own recipe, and very deep JSON cannot overflow the stack.
