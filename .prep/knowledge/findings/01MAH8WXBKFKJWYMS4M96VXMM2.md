---
type: finding
title: Extreme texts take about a second when the form opens
description: At nearly 20,000 characters, one row of spaces took 0.9 s and one unbroken `a.a.a.…@` 1.1 s in Node, because the text is read several times.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
---

Ordinary text of that length took 3 ms, a list with 5,000 items 58 ms.
