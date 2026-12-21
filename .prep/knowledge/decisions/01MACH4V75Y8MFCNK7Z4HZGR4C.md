---
type: decision
title: 'Process: freshness contracts, pre-mortems for risky areas, golden-path e2e, milestone integration audit'
description: 'After the v1 milestone shipped a service worker that served stale data, the user approved: (1) cross-cutting Definition of Done items in prep dod (changes visible without reload with the service worker on and in dev; 375px/dark/light; German, no emojis, lucide); (2) a permanent golden-path e2e with the service worker active, run by every checker; (3) any caching/offline requirement states a freshness contract and has a test; (4) risky cross-cutting areas (caching, auth, database, data flow) get a pre-mortem review before implementation; (5) every milestone ends with an integration audit by a research agent walking the app like a user.'
date: "2026-12-21"
scope:
  - '**'
---


