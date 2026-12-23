---
type: decision
title: JSON wrappers are removed by cutting to the outermost brackets
description: CDATA markers are removed, then the text from the first opening to the last closing bracket is parsed.
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
scope:
  - src/lib/server/metadata.ts
---

One rule covers the HTML comment, `//` and `/* */` around it, and the trailing semicolon. Control characters become spaces, which covers raw line breaks.
