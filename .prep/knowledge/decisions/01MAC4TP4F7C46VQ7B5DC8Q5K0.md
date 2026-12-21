---
type: decision
title: Duplicate suggestions
description: The plural stem strips one of `en`, `er`, `n`, `e`, `s`, and only when at least 3 characters remain.
date: "2026-12-21"
issue: 01MABZ24RMC5VX40HXJB0CD22Y
scope:
  - src/lib/server/tags.ts (`suggestDuplicates`
  - '`pluralStem`'
  - '`levenshtein`)'
---

Two names match if their normalized forms or stems are equal. Otherwise Levenshtein distance ≤ 2 applies when both normalized names have ≥ 5 characters. The distance limit follows the brief literally (1-2), so short 5-letter pairs like Pasta/Pizza are flagged. The pure helper is generic over `{name}` items and returns `{a, b, reason}`.
