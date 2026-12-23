---
type: finding
title: A tap on a toast that lies over the sheet never counts as outside
description: bits-ui 2.24.3 compares the tap's coordinates with the sheet's box (`isClickTrulyOutside`).
date: "2026-12-22"
issue: 01MAFKTYA266S2HBN9N63EZ79H
---

With the normal layout the mutant "sheet does not ignore the tap" survived. `e2e/foundation.e2e.ts` therefore moves the toaster to the top of the screen for that step.
