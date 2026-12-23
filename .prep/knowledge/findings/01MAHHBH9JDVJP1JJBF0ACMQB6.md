---
type: finding
title: An attachment written as `{@attach fn(item)}` runs again with every new item object
description: '`untrack` inside it does not prevent that: the expression `fn(item)` is re-evaluated when a refresh delivers a new object, and the element stays the same.'
date: "2026-12-23"
issue: 01MAHCQK96JKW4FWP3HZC1NTBG
---

A one-off effect in such an attachment needs its own flag that is consumed. The new tests show it by re-rendering with equal data in new objects.
