---
type: decision
title: History helpers return Maps
description: '`lastEaten` and `timesEaten` return `Map<mealId, value>` with never-eaten meals absent, so suggestions and the dashboard can look up many meals with one query.'
date: "2026-12-21"
issue: 01MABZ26323R3A11TE7TRXRNM9
scope:
  - src/lib/server/history.ts
---

`mealHistory` orders newest first (date desc, then dinner > lunch > breakfast, then sort_order).
