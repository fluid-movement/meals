---
type: finding
title: Without statistics, the Postgres planner picks badly on bulk-loaded test tables
description: 'How I know: EXPLAIN ANALYZE on a scratch db (see the perf spec decision).'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
---

Any future perf-style test that bulk-inserts should `analyze` the tables first.
