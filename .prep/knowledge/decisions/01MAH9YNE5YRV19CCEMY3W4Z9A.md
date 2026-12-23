---
type: decision
title: Notes are stored as the editor's document (JSON), markdown is import only
description: The app is still in development and the data format is free (user, 2026-12-23). Storing markdown behind a WYSIWYG field caused every bug of the first version.
date: "2026-12-23"
issue: 01MAH9YN7NNPXBMF8PFNCFQ0PV
supersedes:
  - 01MAH6EY8Y64ACZZDJE077GEPW
---

The first version stored markdown and converted it on every load and save. All its bugs came from there: formatting damaged in numbered lists, headings in items, escapes, line breaks. About 370 lines existed for the conversion and its safeguards. The document round-trips exactly, and all 38 recipes of the import file convert completely (tried 2026-12-23).

Accepted: the migration changes the type of the notes column at once, without a release in between, because the app is still in development.
