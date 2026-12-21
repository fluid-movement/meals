---
type: decision
title: Seed-on-open keyed on a derived id
description: The item sheet seeds `note` and `cookId` in an `$effect` that depends only on `seedKey = $derived(open ?
date: "2026-12-21"
issue: 01MACG9DCNRTREJD2JHVMMDQVF
scope:
  - src/lib/components/plan/item-sheet.svelte
  - src/lib/components/assign-sheet.svelte
---

item?.id : null)`, and reads the rest through `untrack`. A plain `item?.id` read inside the effect still reruns on every new `item` object, and my first attempt failed the e2e test for that reason. A `$derived` only changes when the id changes. The assign sheet reads `open` in the effect and the rest through `untrack`, so a refreshed `today` no longer resets it.
