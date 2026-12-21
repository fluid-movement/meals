---
type: finding
title: The built-in sign-in rule is 3 per 10 s
description: Better Auth's default special rule for `/sign-in*` is 3 attempts per 10 s.
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
---

The custom rule replaces it, and the test sees exactly `[401×5, 429]`.
