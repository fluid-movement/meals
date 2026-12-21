---
type: finding
title: Drizzle wraps Postgres errors
description: 'How I know: the converted meals spec.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
---

A trigger error ("boom") surfaces as a `DrizzleQueryError` whose message is the SQL. The original Postgres message is on `error.cause`, so specs assert on `cause`.
