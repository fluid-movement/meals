---
type: decision
title: Two contrived broken-markup cases may hide a recipe from the page scan
description: 'Accepted: an unquoted attribute value ending in =" (<a href=/s?q=">) and an end tag with an attribute containing <!-- make scanPage miss a later JSON-LD block. The old parser read both, but they are too rare in real pages to justify more scanner code. Revisit if a real recipe page fails this way.'
date: "2026-12-22"
scope:
  - src/lib/server/metadata.ts
---


