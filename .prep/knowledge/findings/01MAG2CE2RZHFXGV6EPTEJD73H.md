---
type: finding
title: Sonner keeps a toast that slides through a resting mouse pointer
description: Its `mouseleave` handler ignores a leave without mouse movement, so the toast stays "expanded" and its timer never runs.
date: "2026-12-22"
issue: 01MAFKTYA266S2HBN9N63EZ79H
---

Measured after copying an item: still there after 9 s with `pointer-events: auto` on all toasts, gone after 4 s with the narrowed rule. From reading the code, an undo toast could still be caught this way on desktop until the mouse passes over it again.
