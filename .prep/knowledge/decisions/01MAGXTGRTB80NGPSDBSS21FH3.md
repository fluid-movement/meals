---
type: decision
title: Notes are matched in two foldings against one search text
description: The new `foldWithoutDots` folds ä to a, ö to o, ü to u and is otherwise the same code as `normalizeName`, which returns what it did before.
date: "2026-12-23"
issue: 01MAFKTZZD59R8ZKQTZSFV6A6S
scope:
  - src/lib/server/search.ts
  - src/lib/normalize.ts
---

A note matches when either folding contains the text folded with `normalizeName`. The text is not folded the second way too, as the check suggested: "öl" would become "ol" and find "Vollkorn". A spec covers this. The price: a search that mixes both spellings, such as "Spätzle mit Kase", does not find "Spätzle mit Käse" in notes.
