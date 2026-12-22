---
type: decision
title: Only the latest check counts, and every navigation voids a running one
description: Comparing URLs alone would let a slow, older failure bring the banner back after a newer check succeeded, or after the user left the page and came back.
date: "2026-12-22"
issue: 01MAEK3D51Y4V0WK4FBMNTC7WH
scope:
  - src/lib/sw/page-freshness.ts
---

A counter covers both cases.
