---
type: finding
title: TRUNCATE does not remove triggers or functions a spec creates
description: 'How I know: the converted meals and requests specs.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
---

They create plpgsql trigger functions (the port of the SQLite `raise(abort)` triggers) and drop them in `finally` blocks. Otherwise the triggers would leak into later tests in the same per-file database.
