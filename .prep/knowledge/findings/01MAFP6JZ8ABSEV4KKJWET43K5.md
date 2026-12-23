---
type: finding
title: During a rolling update the old and the new release do not exclude each other
description: The old release locks with other keys, so for the short overlap two writes through different releases are not serialized.
date: "2026-12-22"
issue: 01MAFKTY18Q47CNP9JZKN04PRR
---

I kept the existing `on conflict do nothing` clauses, which still catch duplicate tags, categories and wishes in that window. This is from reading the code, not tested.
