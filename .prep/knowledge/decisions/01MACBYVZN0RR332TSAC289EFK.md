---
type: decision
title: Raw-host check for numeric IPv4 literals
description: The WHATWG URL parser turns `2130706433`, `0177.0.0.1` and `0x7f.1` into `127.0.0.1`.
date: "2026-12-21"
issue: 01MABZ25ACNAYZ5D69CQV65GP9
scope:
  - src/lib/server/metadata.ts
---

To reject these forms as written (also when they point to public IPs), `checkUrl` pulls the host out of the raw URL string and classifies it with `parseHostLiteral`. Numeric hosts must be canonical dotted-decimal. Hosts with `%` and URLs with userinfo are also rejected. An absolute redirect `Location` is checked as written in the same way.
