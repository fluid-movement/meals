---
type: decision
title: A file with errors reports only the errors
description: The whole-file check gives no parsed rows when one is wrong, so the preview no longer lists the good rows beside the errors.
date: "2026-12-23"
issue: 01MAFKTZ4HF2NPGVG3CQ43M1S6
scope:
  - src/lib/server/import.ts
  - src/routes/settings/data/+page.svelte
---

The row status `error` and the action `none` are gone. Too many tags or links is now an error of the row.
