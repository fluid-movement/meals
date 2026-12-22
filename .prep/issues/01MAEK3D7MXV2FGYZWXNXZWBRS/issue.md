---
title: 'Decide: two people editing the same meal at once (later save overwrites)'
kind: decision
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
---

Decision for the user: what should happen when both people edit the same meal at the same time?

**Today:** the meal form saves the whole meal and the later save wins without a warning. Reproduced in the early audit: both open the edit form, Anna saves notes and a link, Ben then saves only the servings, and Anna's notes and link are gone. For plan items, last-write-wins is documented in `src/lib/server/plan.ts`; for the meal form no decision was found.

**Options**
- **A. Accept it.** No work. Rare with two people, but the loss is silent and there is no history to restore from.
- **B. Warn on conflict (recommended).** The form sends the `updated_at` it was opened with. If the meal changed since, nothing is saved; the form keeps the typed input and says in German that the meal was changed meanwhile, with the choice to load the current version or to save anyway. Small change: the check, one message, one test.
- **C. Save only changed fields.** Edits to different fields merge silently; two edits to the same field still overwrite each other. More logic, especially for links and tags.

**Recommendation: B.** It prevents silent loss at low cost and works the same for every field. Point to settle with B: whether toggling the heart or archiving counts as a change (recommended: no, only edits of the form's own fields and tags).

Not ready for implementation: the user chooses first. After the choice, record it with `prep decide` and create a code issue if it is B or C.

## Open questions
