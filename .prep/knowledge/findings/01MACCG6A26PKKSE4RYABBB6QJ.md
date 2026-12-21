---
type: finding
title: 375px check was on the empty state only
description: I ran a temporary Playwright spec (since deleted) against the built app with the seeded e2e DB.
date: "2026-12-21"
issue: 01MABZ26TW28K4GQS62FS2J90Y
---

`/stats` at 375px had scrollWidth 375 and clientWidth 375, so no horizontal scroll. The e2e DB has no meals, so only the empty states were rendered. The populated layout has not been checked in a browser. The bars use `min-w-0 truncate`, a grid of 3 columns and `break-words` to avoid overflow.
