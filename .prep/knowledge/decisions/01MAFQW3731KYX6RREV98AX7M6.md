---
type: decision
title: The AGENTS.md line on fetched pages also names the limits from the last round
description: The line now says that the HTML parser gets only single tags or text without tags, and that page text is limited in length before `normalizeName`.
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
---

The old wording ("only short pieces") missed both: a recipe name can hold nested tags, and long runs of combining marks froze the app through `normalizeName`.
