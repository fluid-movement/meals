---
type: decision
title: On merge, the page of another cookbook fills no gap
description: Merge fills field by field.
date: "2026-12-23"
issue: 01MAHCQKKEXK502QXH3RKEJJ3J
scope:
  - src/lib/server/import.ts
---

If the stored meal has book X without a page and the row names book Y with a page, that page would have ended up under X. The row is reported as a conflict in `book_title`, and its page is left out.
