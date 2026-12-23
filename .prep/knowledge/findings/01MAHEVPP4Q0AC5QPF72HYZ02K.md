---
type: finding
title: Hosts with umlauts are stored in their ASCII form
description: '`new URL()` turns "jürgen.de" into "xn--jrgen-kva.de" before `normalizeUrl` sees it, so that is what Quellen shows.'
date: "2026-12-23"
issue: 01MAHCQKPXZQ6R8JA98XMH4RSQ
---

It follows from the host rule in the brief; showing the umlaut would need a decoder for display.
