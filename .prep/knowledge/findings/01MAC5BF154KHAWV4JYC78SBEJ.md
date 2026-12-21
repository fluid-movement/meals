---
type: finding
title: ESLint flags untyped inline callback params passed to typed component props
description: '`@typescript-eslint/no-unsafe-argument` fired on `onadd={(slot) => ...}` in a `.svelte` template.'
date: "2026-12-21"
issue: 01MABZ25TX0VEKT8SY00NWPKYA
---

Annotating the parameter (`(slot: PlanSlot) => ...`) fixes it.
