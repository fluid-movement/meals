---
type: finding
title: sw-freshness "sheet keeps unsaved input" has a latent click race
description: 'With `workers: 1` (tried, then reverted) it failed 3 of 3 full runs: the database showed its note saved on the golden path''s lunch item, not on the fixture''s dinner item.'
date: "2026-12-22"
issue: 01MACFTT1TP04MNENQJD03RW25
---

My inference is that its first click on `/plan` lands before hydration switches the day cards from collapsed to full and the layout shifts. It passed alone and in every parallel run afterwards. Not changed.
