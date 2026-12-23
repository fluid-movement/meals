---
type: finding
title: drizzle does not release a connection whose `begin` fails
description: '`transaction()` in `drizzle-orm/node-postgres/session.js` sends `begin` before its `try`, so the pool slot is not released if the connection dies at that moment.'
date: "2026-12-23"
issue: 01MAFKTZ4HF2NPGVG3CQ43M1S6
---

I found it by reading the code after my first version of the lost-connection spec hung. It is older than this change, and I left it alone. The spec now ends the connection while the import waits to write.
