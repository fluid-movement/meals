---
type: decision
title: --password-stdin and non-TTY paths unchanged
description: '`readPassword` still reads all of stdin for `--password-stdin` and still throws "No terminal available…" when stdin is not a TTY.'
date: "2026-12-21"
issue: 01MACE4FPPCYZ8TZM77E2AJESB
---

Only the TTY branch calls the new reader.
