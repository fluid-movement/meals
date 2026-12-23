---
type: decision
title: The scan steps over every tag, not only the ones it reads
description: This replaces the earlier rule that looked only for `<script>`, `<title>` and `<meta>`.
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
scope:
  - src/lib/server/metadata.ts
---

Each tag is skipped to its real end, including quoted values. The contents of `script`, `style`, `title`, `textarea`, `iframe`, `xmp`, `noembed` and `noframes` are skipped as text. `<noscript>` is still read as markup, as before. An unclosed quoted value in any tag now ends the scan, as it does in a browser; what was found before it is kept.
