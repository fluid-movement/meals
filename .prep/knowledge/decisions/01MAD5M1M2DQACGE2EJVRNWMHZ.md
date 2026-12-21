---
type: decision
title: Plan flow e2e is a new file, not part of the golden path
description: The golden path deliberately never reloads, and this criterion needs a reload.
date: "2026-12-21"
issue: 01MACF3WDS2QAQSMDATJ6AGNB7
scope:
  - e2e/plan.e2e.ts
---

The new test plans two meals into breakfast on a day 60 days ahead in the day view, so it stays clear of other specs' plans. It reorders from the sheet and checks the order after a reload. That makes 9 committed e2e tests in total.
