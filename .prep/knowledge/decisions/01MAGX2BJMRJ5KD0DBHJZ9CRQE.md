---
type: decision
title: Unsent text in a live search counts as typed
description: Text is in the address only after the 300 ms pause and the server's reply.
date: "2026-12-23"
issue: 01MAFKTZZD59R8ZKQTZSFV6A6S
scope:
  - src/lib/sw/client.svelte.ts
---

A refresh that met a new build in between loaded the page anew and lost the word if the field had no focus. `hasInput` now also sees a field in a `form[role=search]` whose value differs from the address parameter of the same name, so such fields need a `name`.
