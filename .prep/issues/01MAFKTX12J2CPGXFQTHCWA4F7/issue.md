---
title: 'A solid foundation: every change, saved page, import and list works by one clear rule'
kind: code
priority: high
---

The app as it stands today gets a solid base, so that it can be built on later. Nothing new is added; what patches kept covering up is fixed at its cause.

When this is done:

- Every current feature is still there, including import modes, restore, tag aliases and undo. All production data has survived every step.
- A change made in the app is confirmed at once and visible without a reload. Typed text is not lost when the session has expired, the connection fails or a new version is deployed. The accepted exceptions are listed at the end of section 4.2 of the plan.
- Pages that were opened stay readable offline, show the last state the app showed, and survive a deploy.
- What the app exports, it can restore. A dry run says exactly what the real import does, and no import loses a stored meal.
- "Gerichte" and "Suche" are one page.
- There is one way to submit a change, one lock for writes, one set of text limits and one way to write a meal.

The full plan: `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`. The confirmed requirements: `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/requirements.md`.

The two open decision issues 01MAEK3D7MXV2FGYZWXNXZWBRS and 01MAERJX9YRFBYMAVAPKWX34FA are not part of this and stay as they are.

## Open questions
