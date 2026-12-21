---
type: decision
title: Effort filter means "up to"
description: The brief only says "effort".
date: "2026-12-21"
issue: 01MABZ2523GMZZG4XS02GHYJV0
scope:
  - src/lib/server/search.ts
  - src/routes/search/**
---

I treated it like max time: effort N returns meals with effort <= N, and meals without an effort are excluded when it is set. A single-select chip row (Egal / 1 / 2 / 3) drives it.
