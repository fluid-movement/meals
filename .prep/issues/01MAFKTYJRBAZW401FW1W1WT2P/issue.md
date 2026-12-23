---
title: Limits for typed text in one place, checked wherever text comes in
kind: code
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
depends_on:
  - 01MAFKTYA266S2HBN9N63EZ79H
---

Limits for typed text are the same everywhere and live in one place.

- A name that is too long is refused at its field with a German sentence, instead of being stored and later breaking the app's own backup.
- A note that is too long is refused with a message, not cut silently and not answered with an error page.
- Pasted invisible characters that the database cannot store never lead to an error page.
- Over-long names and notes that are already stored stay as they are and are still shown.

## Open questions
