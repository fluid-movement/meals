---
type: decision
title: '`App.Error.noAnswer` marks errors without a server answer'
description: The client `handleError` sets it for `unknown` errors except a `SyntaxError`, which means an answer arrived but was not readable.
date: "2026-12-22"
issue: 01MAERJX26TA7GYZNZZ6MK2HYB
scope:
  - src/hooks.client.ts
  - src/lib/action-errors.ts
---

It logs unknown errors itself, because defining the hook replaces SvelteKit's default that did so.
