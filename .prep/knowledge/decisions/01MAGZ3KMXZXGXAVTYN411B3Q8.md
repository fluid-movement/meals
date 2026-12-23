---
type: decision
title: A tags dialog holds one object with snapshot, field values and error
description: '`dialog` carries the entity as it was on open plus what its form holds, and `{#key dialog}` rebuilds the forms per opening.'
date: "2026-12-23"
issue: 01MAFKV08DH47NWMY18X7WXQX8
scope:
  - src/routes/tags/+page.svelte
---

Option lists (merge targets, categories) stay live, so something deleted meanwhile is not offered. `mergeable` (is there a second category) is part of the snapshot, so the category merge form does not vanish while the dialog closes. The page-level "new category" error now has its own id `category-name-error`, because it and a dialog error can exist at the same time.
