---
title: 'Clean-up first: unused files gone, touch size as the default, the meal picker fits the screen'
kind: code
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
tags:
  - ui
priority: high
---

Remove what nothing uses and set today's repeated overrides as defaults, before the larger steps touch the same files.

- The planner's meal picker fits on the screen: title, search field and close button are visible with a real library (60 meals), on the phone and on desktop.
- Messages (toasts) no longer cover the buttons in the page header.
- A heart names its meal for screen readers. One serving reads "1 Portion", not "1 Portionen".
- A wrong path in `t()` is a type error instead of a crash on the page.
- `pnpm lint` takes a fraction of today's time.
- Apart from these points the app looks and works as before.

## Open questions
