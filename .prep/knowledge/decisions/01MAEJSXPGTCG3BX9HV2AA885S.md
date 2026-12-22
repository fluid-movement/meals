---
type: decision
title: Undo spec runs in its own Playwright project after the others
description: It removes and restores the fixture's planned item, which `sw-freshness.e2e.ts` reads in parallel.
date: "2026-12-22"
issue: 01MACFTT1TP04MNENQJD03RW25
scope:
  - playwright.config.ts
---

Project `after` depends on `chromium` and uses the same web server. Consequence: it is skipped when a `chromium` test fails.
