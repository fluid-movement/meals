---
type: decision
title: planForm and the like button are tested through real components
description: '`planForm` is an attachment, so the spec drives it through `RediscoverStrip` (it has a visible busy state).'
date: "2026-12-22"
issue: 01MAEKBJVGVXGHCB57JWB2MNG3
scope:
  - src/lib/components/action-errors.svelte.spec.ts
---

`enhance` is stubbed like in `request-button.svelte.spec.ts`, but each submit waits for the test to answer it, so the busy state and stale responses can be asserted. The two error tests fail when `plan-form.ts` and `like-button.svelte` are reverted.
