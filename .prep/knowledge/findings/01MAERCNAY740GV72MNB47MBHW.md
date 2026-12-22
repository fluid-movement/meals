---
type: finding
title: 'Medium 6: correcting an import file as instructed ends in "Keine Verbindung"'
description: '- Repro: pick a JSON file with an error; the page says "Korrigier die Datei und probier es nochmal".'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

Fix the file on disk and tap "Vorschau": the toast is "Keine Verbindung. Probier es gleich nochmal."
- Cause (inferred): the browser refuses to read a file that changed after it was picked, and the `catch` in `send()` reports every error as a network error.
- Choosing the same file again probably does nothing either, because browsers send no `change` event for the same path (not tested). "Andere Datei" clears the input.
- Fix: read the file when it is picked, reset the input value after each pick, and show a "Datei neu auswählen" message.
