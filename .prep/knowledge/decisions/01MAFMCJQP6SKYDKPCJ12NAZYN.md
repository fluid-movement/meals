---
type: decision
title: Similar names are found with word_similarity() directly, without index or connection setting
description: word_similarity(...) >= 0.3 in the query; the trigram index and the setting on each connection go, pg_trgm stays. The address index and its second length limit go too.
date: "2026-12-22"
issue: 01MAFKTY18Q47CNP9JZKN04PRR
scope:
  - src/lib/server/name-match.ts
  - src/lib/server/db/**
  - src/lib/meal-schema.ts
supersedes:
  - 01MACXFD3BD279VNKA9Z5R983J
  - 01MAD0AWRJCPMWA1Q32BH1F9H9
  - 01MAEKRB4KXPCZ6K7XSQVWZ61X
---

For a few hundred names the index brings nothing: 5.4 ms against 5.1 ms with 2,000 meals. It forced a hidden setting on every connection, and a connection without it silently used another threshold. `pg_trgm` stays, because the function needs it.

The index on normalised addresses goes in the same migration, because no query uses it. With it goes the second length limit for addresses, which only made them fit into that index. The limit of 2,000 typed characters stays.
