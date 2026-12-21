---
type: decision
title: Charts are plain CSS bars
description: Horizontal bars use the existing `--chart-*` theme colours, with long labels truncated.
date: "2026-12-21"
issue: 01MABZ26TW28K4GQS62FS2J90Y
scope:
  - src/routes/stats/+page.svelte
---

There is no chart dependency. The variety score is shown as a percentage with a "N verschiedene Gerichte bei M Mahlzeiten" caption.
