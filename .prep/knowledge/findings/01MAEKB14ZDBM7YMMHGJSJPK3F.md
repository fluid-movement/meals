---
type: finding
title: Finding unused `de.ts` keys by grep gives false results
description: Keys are read through aliases (`const s = de.data`), dynamic indexes (`s.modes[m]`), templates (``t(`search.${key[state]}`)``) and property chains that Prettier splits across lines (`{de.stats\n.mostEatenTitle}`).
date: "2026-12-22"
issue: 01MACFTVFNSF79V5M6J90Z48G9
---

A sweep has to handle all four. On the merged tree the only remaining grep hits are six split chains that are used (`meals.history.title`, `meals.detail.notes`, `meals.detail.source`, three `stats.*Title`).
