---
type: finding
title: 'Medium 4: "Überrasch uns" tells people with meals to create or import meals'
description: '- Repro: a household with 3 meals, all planned for this week.'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

`/surprise` shows "Noch nichts zu entdecken. Leg ein Gericht an oder importiere deine Sammlung" and hides all filters. The strip on `/stats` says the same.
- It is likely in a small library: meals eaten in the last 14 days or planned for the next 7 are left out.
- Cause: `libraryEmpty` in `src/routes/surprise/+page.svelte` means "no filter and an empty pool", not "no meals". `rediscover-strip.svelte` has the same assumption.
- Fix: a separate text ("Alles gerade erst gegessen oder schon geplant"), or fall back to the meals eaten longest ago.
