---
type: decision
title: 'Tags: open flag separate from payload'
description: '`open` is a separate flag.'
date: "2026-12-21"
issue: 01MACG9DCNRTREJD2JHVMMDQVF
scope:
  - src/routes/tags/+page.svelte
---

`dialog` is cleared in `onOpenChangeComplete(false)`. Entities shown in the dialog (`current`, `mergeSource`, ...) are remembered from the last open render, so a deleted or merged entity does not blank the dialog while it closes. The page banner is removed. Dialog failures set `dialogError = { action, text }`, rendered inline by `errorLine(action)` next to the failing form, and cleared on open and on each submit. The category rename and merge forms share one dialog, so the action key keeps their errors apart. Only the create-category form, which has no dialog, toasts.
