---
title: 'Planner, import, labels and wording: small fixes from the integration audit'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - svelte
---

Smaller findings of the integration audit (01MACH4NXCETDM2QMG1ZQTGHKJ) in the planner, the import page, labels and wording.

1. **Item sheet goes blank (Low 7).** When the partner removes the item whose sheet is open, the sheet stays open and empty. Expected: it closes with the message "Diesen Eintrag gibt es nicht (mehr)." (existing text). Removing or moving the item yourself shows no such message.
2. **Double tap on a wish (Low 9)** in the slot picker plans it once but also shows a false error. Expected: the wish buttons are disabled while a submit runs, like the other lists there.
3. **Corrected import file (Medium 6).** After fixing the file on disk as instructed, "Vorschau" says "Keine Verbindung". Expected: a file that can no longer be read gives a German message to choose the file again and clears the selection; choosing the same file again works; the "Das passt noch nicht" text says to correct the file and choose it again. Network errors keep the network text.
4. **Second wish drops the note (Low 8).** Only the first note is stored (recorded decision, stays). Expected: when a meal is already wished for and a note was typed, the text stays in the field and the message says the note was not saved. Without a note everything stays as today.
5. **Misleading empty text (Medium 4).** With all meals recently eaten or planned, "Überrasch uns" and the "Wiederentdecken" strip say to create or import meals as if there were none. Expected: one wording that is true both for an empty library and for one where everything was just eaten or is already planned. The two buttons stay.
6. **Labels (Low 10).** The toast region gets a German name; the icon buttons on `/tags` (tags and categories) name their tag or category; the search field in the combobox gets a label; the error page has an `h1`.
7. **Wording and layout (Low 11, 12).** Deleting a tag used once says "1 Gericht" correctly; "Keine Datei ausgewählt" does not break inside a word at 375px; the effort filter on `/search` and `/surprise` says that it means "at most"; the backup hint says that who cooks and who made a wish are not included.

Out of scope: storing a second note, exporting names, tags on the meal page, a warning for unsaved forms, shared titles, offline logout (separate decision issue).

## Open questions
