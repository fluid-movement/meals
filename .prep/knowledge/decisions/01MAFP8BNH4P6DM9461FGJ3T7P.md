---
type: decision
title: Text values are stripped of tags before the HTML parser decodes them
description: A recipe name, keyword or title can itself hold hundreds of KB of nested tags, which would freeze the app just like a nested page.
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
scope:
  - src/lib/server/metadata.ts
---

`cleanText` removes tags with a linear regex and escapes what is left, so the parser only decodes entities. Single tags over 4096 characters are skipped, and only the first 100 entries of each cuisine, category or keyword list are read (10 suggestions are returned).
