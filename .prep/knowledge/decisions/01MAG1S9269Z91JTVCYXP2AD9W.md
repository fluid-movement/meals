---
type: decision
title: The tags page ties a refused name to one opening of a dialog
description: A late refusal never shows in the next dialog; if its dialog is closed, the reason becomes a toast.
date: "2026-12-22"
issue: 01MAFKTYA266S2HBN9N63EZ79H
scope:
  - src/routes/tags/+page.svelte
---

The dialog also closes, with a message, when its tag or category is gone, because the refresh after a 404 would otherwise leave it empty.
