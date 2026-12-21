---
type: finding
title: Theme class switches after hydration
description: If the "Mehr" menu is clicked before hydration finishes, nothing opens.
date: "2026-12-21"
issue: 01MACF3WDS2QAQSMDATJ6AGNB7
---

Once hydrated, `.dark` is applied a few milliseconds after the click, so throwaway scripts need to wait for networkidle or retry their assertion.
