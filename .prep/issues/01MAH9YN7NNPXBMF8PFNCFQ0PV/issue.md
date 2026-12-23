---
title: Store meal notes in the editor's own format instead of markdown
kind: code
tags:
  - ui
priority: high
---

Writing, saving and showing meal notes needs no conversion, so what the field shows is what is stored and what the meal page shows.

- The field, the stored notes and the meal page use the same document. Every format the toolbar offers works everywhere, also in combination.
- Markdown is only read, never written: once when a meals file is imported, and when markdown is pasted into the field.
- Search finds words in notes as before. A backup restores the notes exactly.
- Notes already stored stay readable as text.

## Open questions
