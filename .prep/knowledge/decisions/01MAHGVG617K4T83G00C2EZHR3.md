---
type: decision
title: A moved tag's edit button takes the focus both when it mounts and when the dialog closes
description: The refresh that moves the row and the dialog's own focus return come in either order, so both places focus it, and the dialog's return to the old button is prevented.
date: "2026-12-23"
issue: 01MAHCQK96JKW4FWP3HZC1NTBG
scope:
  - src/routes/tags/+page.svelte
---

It applies only after a saved category change.
