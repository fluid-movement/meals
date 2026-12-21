---
type: decision
title: '`handleError` logs only status, route id, message and stack'
description: This uses SvelteKit 3's `({ kind, error, event })` signature.
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
scope:
  - src/hooks.server.ts
---

It returns `{ status, message }`, with `de.errors.notFound` for 404 and `de.errors.generic` otherwise. I did not add a `+error.svelte`.
