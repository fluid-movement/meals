---
type: finding
title: Menu items must hand focus back before opening a sheet
description: Opening the assign sheet from a dropdown item left focus on `body` after closing.
date: "2026-12-22"
issue: 01MACFTT1TP04MNENQJD03RW25
---

Focusing the menu trigger first fixes it for Escape and the close path; after a successful submit focus was still on `body` in my check. I did not compare that with the old direct button.
