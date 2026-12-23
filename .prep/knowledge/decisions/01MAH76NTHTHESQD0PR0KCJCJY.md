---
type: decision
title: Tiptap's markdown output is corrected in one file
description: A throwaway test with 20,000 random documents showed where text did not come back as typed.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
scope:
  - src/lib/notes-editor.ts
---

The overrides stop HTML for overlapping bold and italic, escape line starts that would become a heading, list or table, turn off Tiptap's own "a." list reader, turn entities back into `&`, `\<` and `\>`, and drop empty list items.
