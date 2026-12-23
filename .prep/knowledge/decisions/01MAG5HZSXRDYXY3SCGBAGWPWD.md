---
type: decision
title: The dev clean-up no longer reloads the tab
description: 'As in the prototype: the worker takes pages from the network first, so removing the registration and its caches is enough.'
date: "2026-12-23"
issue: 01MAFKTYVTYBVSNNXNCBK0JT13
scope:
  - src/lib/sw/client.svelte.ts
---

I kept a guard for a missing `caches` (plain http from a phone).
