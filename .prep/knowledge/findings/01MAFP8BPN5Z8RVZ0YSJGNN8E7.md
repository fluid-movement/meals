---
type: finding
title: Three groups of existing test cases changed because the decision changes the behaviour
description: '- `http://1572395042/` is the decimal form of the public address 93.184.216.34.'
date: "2026-12-22"
issue: 01MAFKTXRN9V4B0DBX373X9V4C
---

It was refused for its spelling and now passes.
- `::ffff:93.184.216.34` was allowed and is now refused.
- The `parseHostLiteral` tests are gone with the function.

The existing cases for size cap, timeout, ports and pinned address are unchanged.
