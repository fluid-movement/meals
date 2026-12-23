---
type: decision
title: '`deleteUser` no longer calls Better Auth'
description: It deletes the user row inside the wrapper.
date: "2026-12-22"
issue: 01MAFKTY18Q47CNP9JZKN04PRR
scope:
  - src/cli/commands.ts
---

Sessions and accounts go through their foreign keys (cascade), cook and requested-by become null (set null).
