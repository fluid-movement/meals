---
type: decision
title: Matches under the field show their selected state
description: Already selected tags are listed too (with `aria-pressed`), so an exact match never leaves the space under the field empty.
date: "2026-12-23"
issue: 01MAHCQK96JKW4FWP3HZC1NTBG
scope:
  - src/lib/components/meals/tag-picker.svelte
---

The exact match comes first, so the limit of 6 cannot cut it off. A tap there only selects.
