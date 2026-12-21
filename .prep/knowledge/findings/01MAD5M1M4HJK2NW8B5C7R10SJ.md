---
type: finding
title: Contrast helper and measured values
description: '`src/lib/server/test/contrast.ts` parses the `:root` and `.dark` blocks of `layout.css`, converts oklch to sRGB with the CSS Color 4 matrices (clamped to gamut), and alpha-composites tints in sRGB.'
date: "2026-12-21"
issue: 01MACF3WDS2QAQSMDATJ6AGNB7
---

It reproduced known values: white on black 21:1, #808080 on white 3.98:1, pure red on white 4.0:1.

The original values differ from the brief's estimates:
- light empty-slot marker (/70): 3.5
- light primary hover (/80): 4.1
- light border: 1.34; light input: 1.43
- dark destructive /20 on card: 4.36; dark hover /30: 3.6
