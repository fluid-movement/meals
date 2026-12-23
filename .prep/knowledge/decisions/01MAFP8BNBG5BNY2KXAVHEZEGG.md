---
type: decision
title: The page is scanned forward once and an unclosed element ends the scan
description: '`scanPage` looks for comments, `<script>`, `<title>` and `<meta>`.'
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
scope:
  - src/lib/server/metadata.ts
---

When a comment, quoted value, script or title never ends, the scan stops, as a browser would swallow the rest. Searching on from the next start would be quadratic again. What was found before that point is kept.
