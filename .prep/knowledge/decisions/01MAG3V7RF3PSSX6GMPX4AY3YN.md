---
type: decision
title: A refresh gives the focus back to a moved element
description: '`apply` remembers the focused element, waits for Svelte''s `tick()` after `refreshAll()`, because the rows may move only then, and focuses the element again without scrolling.'
date: "2026-12-23"
issue: 01MAFKTYA266S2HBN9N63EZ79H
scope:
  - src/lib/sw/client.svelte.ts
---

It does so only if the element is still in the page and the focus has fallen to `body`. So it never takes the focus from something else the user has moved to, and a field that is gone is left alone.

It covers every refresh through `refreshPage`: after a save, on focus, and after undo. It does not cover navigations, where SvelteKit sets the focus.
