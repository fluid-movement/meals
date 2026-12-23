---
title: Opened pages stay readable offline, show the last state and survive a deploy
kind: code
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
depends_on:
  - 01MAFKTYA266S2HBN9N63EZ79H
tags:
  - svelte
priority: high
---

Pages that were opened are there offline, and a new version of the app costs nothing.

- `/plan`, `/meals`, a meal's page and `/requests` open offline once they were visited, however they were opened, styled and marked as a saved copy. They show the last state the app showed: a heart or a planned meal set just before is in it. They survive a deploy.
- While the server is healthy, data and pages are always fresh. The saved copy is only the fallback for no answer, a server failure or a page load over 3 s, always with the banner. It goes with the next good answer.
- When a new version is deployed while the app is open, the app changes to it by itself, but not while something is typed, a save is running or an undo is on offer.
- An ended session or a server failure never replaces the open page or typed text.
- The saved pages are gone from the device after a logout, and as soon as the login page has been answered.
- During a slow tap something shows that the app is working.
- The accepted exceptions are the table "Accepted glitches" at the end of section 4.2 of the plan. They get no guard.

## Open questions
