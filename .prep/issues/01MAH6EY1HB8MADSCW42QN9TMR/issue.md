---
title: 'Notes as recipes: a simple WYSIWYG field and rendered markdown on the meal page'
kind: code
tags:
  - ui
priority: high
---

The notes of a meal hold a recipe that is easy to write on the phone and easy to read while cooking.

- On the meal page the notes show their formatting: headings, bullet and numbered lists, bold and italic text, links. The text is large enough to cook from.
- In the meal form, "Notizen" is a WYSIWYG field with a small toolbar for exactly these formats. Nobody has to know markdown.
- The notes stay stored as markdown text. Nobody loses text: saving a meal without touching its notes leaves them exactly as they were, and notes the field cannot represent are never damaged.
- Everything else about the form stays: place of the field, errors, length limit, input kept across an expired session.

Not part of this: a recipe template, ticking off, keeping the screen on, tables, images, notes of planned meals and wishes.

## Open questions
