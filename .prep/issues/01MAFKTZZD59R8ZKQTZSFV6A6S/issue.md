---
title: Gerichte and Suche become one library page
kind: code
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
depends_on:
  - 01MAFKTYVTYBVSNNXNCBK0JT13
  - 01MAFKTZ4HF2NPGVG3CQ43M1S6
  - 01MAFKTZPJ3G0EM0QWNYSA1TEF
tags:
  - ui
priority: high
---

"Gerichte" and "Suche" are one page.

- `/meals` is the library: a search field that finds while typing, one closed row for the filters that shows how many are active, and the results right below. Results are visible on the phone without scrolling past filters.
- Every filter of today is there: text, tags with and without, time, effort, only hearts, and the archive.
- Every meal in the list has the same actions, planning included, except where the archive forbids it.
- The search finds text in notes as it does in names: "Spaetzle" finds "Spätzle".
- Going back from a meal keeps the filters. Old links to `/search` lead to the same result.
- Offline the library opens without filters, as before.

## Open questions
