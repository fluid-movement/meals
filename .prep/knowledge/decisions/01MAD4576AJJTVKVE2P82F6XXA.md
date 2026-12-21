---
type: decision
title: New search e2e does not compare to an exact unfiltered count
description: All spec files share one e2e database and run in parallel, and golden-path creates a meal.
date: "2026-12-21"
issue: 01MACG9DCNRTREJD2JHVMMDQVF
scope:
  - e2e/search.e2e.ts
---

An exact "count equals the count read earlier" check failed on that (12 vs 13). The test asserts 2 hits for "Suppe", then that the unfiltered list shows Käsespätzle and the count is at least the earlier total.
