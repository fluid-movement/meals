---
type: decision
title: Picker section via the existing `top` snippet
description: PlanBoard takes an optional `requests` prop and renders the Wünsche section through MealPickerSheet's `top` snippet.
date: "2026-12-21"
issue: 01MABZ25MF1DC6QMTB990VB9XR
scope:
  - src/lib/components/plan/plan-board.svelte
---

The section only renders when there are open requests. The snippet parameters are explicitly typed because the lint rule `no-unsafe-assignment` flagged the inferred `close` as `any`.
