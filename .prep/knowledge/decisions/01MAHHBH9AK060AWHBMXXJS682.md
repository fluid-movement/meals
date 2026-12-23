---
type: decision
title: A moved tag's focus is consumed by whichever of dialog close and new row comes second
description: This replaces the earlier decision on the moved edit button.
date: "2026-12-23"
issue: 01MAHCQK96JKW4FWP3HZC1NTBG
scope:
  - src/routes/tags/+page.svelte
---

`moved` is cleared once the closed dialog and the new row have met. When the row arrives after the dialog closed, the button takes the focus only if it is lost (`isFocusLost`, now exported from `src/lib/sw/client.svelte.ts`), so a user who went elsewhere during a slow refresh stays there.
