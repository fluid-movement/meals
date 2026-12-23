---
type: decision
title: An accepted suggestion of an existing tag is not offered again
description: '"Offered only while in neither `picked` nor `created`" covers new tags only: an existing tag tapped off would return to the dashed box while also in the cloud.'
date: "2026-12-23"
issue: 01MAHCQK96JKW4FWP3HZC1NTBG
scope:
  - src/lib/components/meals/tag-picker.svelte
---

The picker also remembers the accepted ids until the next set of suggestions.
