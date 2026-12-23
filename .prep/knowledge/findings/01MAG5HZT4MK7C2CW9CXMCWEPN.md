---
type: finding
title: svelte-sonner never ends a toast that slid through a resting mouse
description: Its `mouseleave` handler ignores a leave without mouse movement, so the toast stays "expanded" and its timer stays paused.
date: "2026-12-23"
issue: 01MAFKTYVTYBVSNNXNCBK0JT13
---

"Entfernen" in the item sheet lies exactly there: in the probe the undo toast was still open after 12 s, with and without a deploy. This already happened on main. With the CSS rule it ends after 8 s. By touch (emulated, with the rule) it ends too.
