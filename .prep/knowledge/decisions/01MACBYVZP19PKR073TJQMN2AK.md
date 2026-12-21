---
type: decision
title: IPv6 allowlist instead of blocklist
description: '`isAllowedAddress` allows IPv6 only in 2000::/3, minus 2001:db8::/32 (documentation), 2001::/32 (Teredo) and 2002::/16 (6to4).'
date: "2026-12-21"
issue: 01MABZ25ACNAYZ5D69CQV65GP9
scope:
  - src/lib/server/metadata.ts
---

This covers ::, ::1, fc00::/7, fe80::/10 and multicast automatically. IPv4-mapped (::ffff:a.b.c.d, including the hex form ::ffff:7f00:1), IPv4-compatible (::a.b.c.d) and NAT64 64:ff9b::/96 addresses are checked as their embedded IPv4. The IPv4 blocklist also includes the documentation ranges, 192.0.0/24, 192.88.99/24, 198.18/15, multicast and 240/4.
