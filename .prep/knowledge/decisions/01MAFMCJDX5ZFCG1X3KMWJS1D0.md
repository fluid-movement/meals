---
type: decision
title: Addresses are checked after URL parsing, with BlockList
description: Check url.hostname, every resolved address and every redirect target with net.BlockList; no check of the host as written.
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
scope:
  - src/lib/server/metadata.ts
supersedes:
  - 01MACBYVZN0RR332TSAC289EFK
---

`new URL()` already normalises numeric spellings to dotted form, so checking the host as written added no protection. Node's `BlockList` with `isIP` agreed with the hand-written parser on 32 edge cases and 20,000 random addresses, except that it also refuses public IPv4 addresses embedded in IPv6, which is safe.

- Check `url.hostname` after parsing, every resolved address, and every redirect target.
- This changes 01MACBYVZP19PKR073TJQMN2AK in one point: embedded IPv4 addresses are refused instead of unpacked. Its list of ranges stays.
