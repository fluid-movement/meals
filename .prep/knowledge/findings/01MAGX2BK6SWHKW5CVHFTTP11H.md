---
type: finding
title: Searching stays fast with long notes
description: 'Measured with a throwaway spec against Postgres, time for one search that has to fold every note: 500 meals with 500 characters 10 ms, 2000 with 1000 39 ms, 2000 with 5000 124 ms, 500 with 20,000 98 ms, 2000 with 20,000 (40 MB) about 375 ms.'
date: "2026-12-23"
issue: 01MAFKTZZD59R8ZKQTZSFV6A6S
---

One hostile note of 20,000 combining marks makes no measurable difference. Before the change to `normalizeName` it alone took about 110 ms to fold, now 0.7 ms.
