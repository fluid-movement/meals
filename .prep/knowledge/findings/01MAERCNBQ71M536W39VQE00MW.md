---
type: finding
title: Performance with 2000 meals
description: '- Search data request, median and maximum of 12: all meals 7 and 18 ms, "suppe" 12 and 13 ms, a typo 13 and 32 ms, no match 10 and 12 ms.'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

From typing to the visible result took 825 ms, including the 300 ms pause.
- `/meals` sends 382 kB and renders all 2000 rows; `/plan` sends 203 kB. The slot picker opens in 162 ms, or 614 ms with a 4x slower CPU.
- These are local numbers without network delay.
