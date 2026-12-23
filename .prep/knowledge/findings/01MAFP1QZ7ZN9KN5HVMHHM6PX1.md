---
type: finding
title: The migration check cannot stop an existing production database because of old journals
description: Git history holds only one PostgreSQL journal (`0000_init`, `when` 1797864727979), never regenerated.
date: "2026-12-22"
issue: 01MAFKTXFQBHH1GTHXAKRXQGSR
---

The earlier journals were SQLite.
