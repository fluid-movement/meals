---
type: decision
title: Names and notes are matched folded only
description: 'The extra match of the raw text with `ilike` is gone: the folded match covers it.'
date: "2026-12-23"
issue: 01MAFKTZZD59R8ZKQTZSFV6A6S
scope:
  - src/lib/server/search.ts
---

With a text, SQL applies the other filters and returns the notes of meals whose name does not match; the code folds them. A hit in the notes ranks with a hit in the name, before similar names.
