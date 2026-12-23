---
title: 'Recipe links: no freeze on nested pages, more recipe markup, simpler address check'
kind: code
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
depends_on:
  - 01MAFKTX736E1HVDQFWP79XNHD
---

Reading a recipe from a link is robust.

- A link to a hostile or badly nested page does not freeze the app for the other person.
- Pages that hold their recipe in one of the common markup variants prefill the form, not only the title. Umlauts on older pages are read correctly.
- Addresses inside the own network stay unreachable, also in unusual spellings and after a redirect.

## Open questions
