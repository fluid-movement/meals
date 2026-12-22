---
type: finding
title: 'Low 7: an open item sheet goes blank when the partner removes the item'
description: '- Repro: anna has the sheet of a planned item open and is typing a note; ben removes the item; anna''s window regains focus.'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

The dialog stays open with only the "Schließen" button over a dimmed page, and the note is gone.
- Fix: close the sheet with "Diesen Eintrag gibt es nicht (mehr)." (`plan-board.svelte`, `item-sheet.svelte`).
