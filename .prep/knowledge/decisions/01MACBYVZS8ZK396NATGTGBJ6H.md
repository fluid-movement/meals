---
type: decision
title: Parsing details
description: 'Lookup order: - **JSON-LD:** every `application/ld+json` block is read, and broken blocks are skipped.'
date: "2026-12-21"
issue: 01MABZ25ACNAYZ5D69CQV65GP9
scope:
  - src/lib/server/metadata.ts
---

Arrays and nested `@graph` are flattened. A node counts as a recipe when `@type` is the string or array `Recipe`, or a URL or prefixed form ending in `Recipe`.
- **OpenGraph:** `og:title`/`twitter:title`, and `og:image:secure_url`/`og:image`/`og:image:url`/`twitter:image`.
- **Title:** `<title>`.

Name, image and tags each fall back separately: OpenGraph fills a missing JSON-LD name or image. Images are resolved against the final URL and must be https, otherwise they are dropped. Strings are entity-decoded and their whitespace collapsed. The body is decoded as UTF-8 regardless of the declared charset.
