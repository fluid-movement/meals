---
type: finding
title: 'Medium 3: tapping two filters quickly loses the first one'
description: '- Repro: on `/search` with 150 ms network latency, tap "Gemüse", then "Schnell" 100 ms later.'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

Only "Schnell" is active, 5 of 5 times. On `/surprise`, a tag followed by an effort chip lost one of them 5 of 5 times.
- With no added latency it still happens when both taps come before the first reply.
- Tapping one chip twice quickly gives "dabei" instead of "nicht dabei". The chip also shows no reaction until the server replies.
- Cause: each tap builds the new URL from `data.filters`, which is the last loaded state, not the last requested one.
- Fix: keep the requested filters in local state, show them at once, and derive the URL from them.
