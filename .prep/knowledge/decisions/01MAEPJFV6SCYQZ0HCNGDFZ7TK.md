---
type: decision
title: A /tags error toasts if the dialog is already closed
description: '`dialogError` is only rendered inside a dialog, so a submit whose dialog was dismissed while in flight would otherwise say nothing.'
date: "2026-12-22"
issue: 01MAEKBJVGVXGHCB57JWB2MNG3
scope:
  - src/routes/tags/+page.svelte
---

This applies to `failure` results too, which before set an invisible `dialogError` in that case.
