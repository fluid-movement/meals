---
type: decision
title: The plan sheet on /search keeps a copy of its meal
description: The sheet looked its meal up in the results, so a focus refresh that drops the meal would have closed the sheet and lost the chosen day.
date: "2026-12-22"
issue: 01MAEK3D51Y4V0WK4FBMNTC7WH
scope:
  - src/routes/search/+page.svelte
---

It now holds the meal's id and name. This case was not in the brief's list, but follows from "a refresh never loses input". It has no test of its own.
