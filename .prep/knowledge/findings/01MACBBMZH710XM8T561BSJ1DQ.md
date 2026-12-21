---
type: finding
title: Kit's CSRF check blocks POSTs without an Origin header
description: A Playwright `request.post('/logout')` without an `Origin` header got a response with no Clear-Site-Data.
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
---

With `origin` set, it returned 303 with the header. Browser form posts send Origin, so real logouts are fine.
