---
type: decision
title: A removed filter chip passes the focus to the next chip, else the previous one, else the filter button
description: It does so for a tap too, with `preventScroll`; the targets are buttons, so no keyboard opens.
date: "2026-12-23"
issue: 01MAHCQK96JKW4FWP3HZC1NTBG
scope:
  - src/routes/meals/+page.svelte
---

A tap in a touch browser at 375px left the focus on the filter button without scrolling.
