---
type: decision
title: Text match covers name, name_normalized and notes
description: The raw input is matched with LIKE on name and notes.
date: "2026-12-21"
issue: 01MABZ2523GMZZG4XS02GHYJV0
scope:
  - src/lib/server/search.ts
---

The normalized input is matched on `name_normalized`, so "kasespatzle" finds "Käsespätzle". LIKE wildcards in the input are escaped.
