---
type: decision
title: Household assignment rules
description: '- `--household` matches an id first, then an exact name.'
date: "2026-12-21"
issue: 01MABZ246D0NJ3M1V8D0S6S24R
scope:
  - src/cli/households.ts
---

- With zero households, `--household <name>` creates the first one under that name. Without the flag it is named "Household".
- With one household, a new user joins it.
- With several households and no flag, the command errors and lists them.
- A name that matches nothing, when households exist, is an error. It does not create a new household, so a typo cannot create one silently.
