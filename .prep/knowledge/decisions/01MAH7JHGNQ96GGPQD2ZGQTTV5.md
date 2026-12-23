---
type: decision
title: At most 750 emphasis marks, tildes included
description: Notes with more than 750 of `*`, `_` and `~` together are shown and edited as typed, decided before marked runs.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
scope:
  - src/lib/notes.ts
---

Worst case found at 20,000 characters, for the slower of page and editor reading: 500 marks 25 ms, 750 marks 65 ms, 1,000 marks 146 ms, 2,000 marks 1.4 s. 750 marks are 187 bold words; the 38 recipes contain no `*` or `_` at all. `~` counts because it was the other slow family: 1.2 s for 20,000 characters of `~a `.
