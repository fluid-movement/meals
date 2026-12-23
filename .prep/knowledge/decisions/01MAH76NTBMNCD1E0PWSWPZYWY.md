---
type: decision
title: Some unusual texts count as unsupported although their tokens are allowed
description: 'These are shown and edited as typed: a link with another scheme or with a title, a typed entity such as `&amp;`, a heading inside a list item, and nesting over 50 levels.'
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
scope:
  - src/lib/notes.ts
---

The editor would change or drop the first three. A bare mail address is ordinary text, not a reason for plain view.
