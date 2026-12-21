---
type: decision
title: A navigation timeout with nothing cached keeps waiting for the network
description: Serving the offline page after 3 s while the network may still answer would be worse than waiting.
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
scope:
  - src/lib/sw/network-first.ts
---

The offline page is served only when the network actually fails.
