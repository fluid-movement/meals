---
title: 'Meal forms: no false success or lost input on an expired session, keep a typed tag, right error text'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - svelte
priority: high
---

Three problems found by the integration audit (01MACH4NXCETDM2QMG1ZQTGHKJ) where a form loses input or says something untrue about a save.

1. **Expired session (High 1).** Saving `/meals/new` or `/meals/[id]/edit`, or archiving/restoring a meal, with an expired session shows the success toast ("Gericht gespeichert. Lecker!"), lands on `/login`, and nothing was saved. The typed input is gone after signing in. The handlers treat every `redirect` result as success, including the auth guard's redirect to `/login`.
   Expected: a redirect to `/login` never shows a success toast. For the new and edit forms the submitted input (all fields, links and picked tags) is kept in the browser tab; after signing in, the form opens again with that input, and the user saves by tapping Speichern. Nothing is submitted automatically. The kept input is used once and then removed. Archive and restore just lead to `/login` and back to the meal.
2. **Typed tag dropped (Medium 5).** Text in "Neuer Tag" that was not confirmed with "Hinzufügen" is dropped on save, and also cleared after a validation error. Expected: on submit, pending text counts as if "Hinzufügen" had been tapped (same trimming, category and matching of existing tags).
3. **Wrong error text when the database is down (known).** A failed form action says "Keine Verbindung" although the server answered 500. Expected: the existing server-error text (`de.errors.server`) when a server or proxy answered with an error, and `de.errors.network` only when there was no answer. The undo toast ("Rückgängig") must also show the server-error text; from the code it shows nothing in this case.

Out of scope: a new "session expired" message (the refilled form is enough, and other forms also go to `/login` silently), drafts for other forms, a warning on leaving an unsaved form (separate decision), conflicts between two editors (01MAEK3D7MXV2FGYZWXNXZWBRS).

## Open questions
