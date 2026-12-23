---
type: finding
title: Self-closing scripts no longer hide what follows
description: '`<script src="a.js"/>` made the old code lose everything after it.'
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
---

The scan treats it as empty, which matters for XHTML pages.
