---
type: finding
title: The skipped-migration check holds with 0001_drop_unused_indexes
description: Tried with the real files on a throwaway database (dropped again).
date: "2026-12-22"
issue: 01MAFKTXFQBHH1GTHXAKRXQGSR
---

With only `0000_init` recorded, as in production before this release, the start applies `0001` and both indexes are gone. Starting afterwards with a journal that holds only `0000_init`, as after a rollback, is not blocked.
