---
type: decision
title: Notes longer than the form's limit are not formatted
description: More than `MEAL_LIMITS.notes` (20,000) characters are shown as typed.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
scope:
  - src/lib/notes.ts
---

This covers longer notes from a restored backup, since the remaining cost grows with the square of the length. It changes one thing from the first report: a text refused as too long now comes back in the plain textarea, with its markdown visible, instead of in the editor. The text is kept.
