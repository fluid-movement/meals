---
type: decision
title: reset-password looks for the account the way the login does
description: It uses `findCredentialAccount`, which the username login also uses and which has the same conditions as `updatePassword`.
date: "2026-12-22"
issue: 01MAFKTXFQBHH1GTHXAKRXQGSR
scope:
  - src/cli/commands.ts
---

So "found" means both that the update hits a row and that the login finds it.
