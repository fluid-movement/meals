---
title: 'Every form saves the same way: confirmed at once, page and typed text stay'
kind: code
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
depends_on:
  - 01MAFKTY18Q47CNP9JZKN04PRR
tags:
  - svelte
priority: high
---

Every change in the app behaves the same way.

- A stored change is confirmed at once, even if reloading the page's data fails or hangs. The page stays at its address, and the keyboard focus stays where it was.
- With an expired session the page and everything typed stay. A message offers a login that opens in a new tab, and it can be tapped while a sheet is open. After signing in there, saving works and the message goes.
- If the answer to a save is lost, the user is told that it may be stored, and the page shows what is stored as soon as the server answers.
- A refused save shows its reason at the form that was refused, and nowhere else. The next dialog is clean.
- A saved form is closed or empty again. A wish whose note was not stored keeps the note.
- No button is disabled only because a save is running; a second tap does not save twice.
- A heart shows the last tap, undo works from anywhere, and the partner's later changes appear.
- The forms for a new and an edited meal keep today's behaviour, including the draft across the login.

## Open questions
