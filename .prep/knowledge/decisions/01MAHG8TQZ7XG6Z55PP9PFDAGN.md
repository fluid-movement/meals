---
type: decision
title: A new tag that exists meanwhile counts as the existing one
description: If the partner creates the same name (or alias) while the form is open, the cloud shows only the stored tag, highlighted.
date: "2026-12-23"
issue: 01MAHCQK96JKW4FWP3HZC1NTBG
scope:
  - src/lib/components/meals/tag-picker.svelte
---

What is posted stays `{id: null, ...}`, which the server resolves.
