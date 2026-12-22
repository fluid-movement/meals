---
type: finding
title: 'Low 9: double tapping a wish in the slot picker shows a false error'
description: '- Repro: two clicks in a row on a wish.'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

The meal is planned once, but both "Eingeplant. Wunsch erfüllt!" and "Diesen Wunsch gibt es nicht (mehr)." appear.
- Cause: the wishes form in `plan-board.svelte` has no busy state; the other lists in the picker do.
