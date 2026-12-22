---
type: finding
title: Smoke run of the outage flows
description: Production build on port 4611 with an own Postgres container (removed afterwards).
date: "2026-12-22"
issue: 01MAEKBJVGVXGHCB57JWB2MNG3
---

Kept page and German message: heart (Postgres stopped), `/tags` rename (inline, value kept, retry saved), `/meals/new` (value kept, retry saved), planner remove (app stopped, sheet stayed open), login (Postgres stopped). Not smoked: planner add and move, restore, `/meals/[id]/edit`.
