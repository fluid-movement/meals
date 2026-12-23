---
type: decision
title: List items are written by our own code
description: Tiptap does not indent the second line of a list item.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
scope:
  - src/lib/notes-editor.ts
---

The extended random test showed that marked then sometimes reads the lines after it as headings or as text outside the list. The lines are now indented to the item's text. Older notes without the indentation still open; they get it with the next edit.
