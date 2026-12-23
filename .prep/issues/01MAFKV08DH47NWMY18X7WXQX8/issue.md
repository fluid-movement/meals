---
title: 'Tags page and meal form: simple selection, clean dialogs, the wrong field in view'
kind: code
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
depends_on:
  - 01MAFKTZZD59R8ZKQTZSFV6A6S
tags:
  - ui
---

The tags page and the meal form are simpler to use and to maintain.

- Merging a tag offers the other tags in the same kind of selection as everywhere else; typing jumps to an entry.
- Each dialog on the tags page shows only its own input and its own errors, also when the tag is changed or deleted meanwhile.
- When saving a meal fails, the page goes to the first wrong field.
- On an empty meal form the long list of tags is closed until it is opened; chosen tags are always visible.
- The README describes the app as it now is.

## Open questions
