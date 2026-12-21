---
type: finding
title: 'undici fetch with `redirect: ''manual''` returns the real 3xx response'
description: Unlike browsers, Node/undici give access to the status and `Location` header, so manual hop-by-hop validation works.
date: "2026-12-21"
issue: 01MABZ25ACNAYZ5D69CQV65GP9
---

Confirmed by the manual smoke test (example.com) and by the redirect tests with a fake fetch.
