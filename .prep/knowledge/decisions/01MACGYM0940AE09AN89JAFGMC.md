---
type: decision
title: 'E2E budget: a handful of committed flow and reactivity tests; layout checks are throwaway'
description: 'User decision (queue review default accepted): committed Playwright tests stay about 10-12 in total: the existing auth/smoke tests, the AGENTS.md flows, one e2e/sw-freshness.spec.ts, one search URL sync test, one undo test, one 404 case. Layout measurements (radius ratios, widths, 44px boxes, baselines, header overflow, active nav styles, screenshots) and secondary flows are verified by checkers with throwaway Playwright scripts that are not committed.'
date: "2026-12-21"
scope:
  - '**'
---


