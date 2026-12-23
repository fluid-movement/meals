---
type: decision
title: A toast takes no pointer while it slides in
description: See the first finding.
date: "2026-12-23"
issue: 01MAFKTYVTYBVSNNXNCBK0JT13
scope:
  - src/routes/layout.css
---

One CSS animation of 500 ms on `[data-sonner-toast]`. Without it the undo toast can stay for good, and the new build never comes by itself.
