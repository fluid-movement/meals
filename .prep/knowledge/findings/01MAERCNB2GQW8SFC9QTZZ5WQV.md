---
type: finding
title: 'Low 8: a second wish for the same meal drops the note'
description: '- Repro: wish for a meal with a note, then again with the note "mit Guacamole".'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

The toast says "schon gewünscht" and the field is cleared; the note is not stored.
- Storing only the first note is a recorded decision; clearing the field without saying so is not. Fix: keep the text and say that the note was not saved.
