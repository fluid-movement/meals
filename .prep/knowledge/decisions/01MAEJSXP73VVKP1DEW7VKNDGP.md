---
type: decision
title: Rows show like plus the overflow menu; request is in the menu on /meals too
description: '`/search` offers request and plan in the menu, `/meals` only request (it had no plan action, none was added).'
date: "2026-12-22"
issue: 01MACFTT1TP04MNENQJD03RW25
scope:
  - src/routes/meals/+page.svelte
  - src/routes/search/+page.svelte
---

The archive view keeps like plus the restore button. The golden path was changed to open the menu before requesting.
