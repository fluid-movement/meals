---
type: decision
title: Fuzzy matching only for folded queries of 4+ characters
description: With threshold 0.3, a 2–3 letter query fuzzy-matches nearly every word that starts with the same letter.
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - src/lib/server/name-match.ts
---

For example, "ei" shares 1 of 3 trigrams with any word starting with "e". Shorter queries therefore match as substrings only. The brief does not specify this; it is easy to change via `FUZZY_MIN_LENGTH`.
