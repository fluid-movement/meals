---
type: decision
title: 'PWA: hand-rolled service worker, read-only offline, iOS share-target gap'
description: 'Installable PWA from day one (manifest, maskable icons, apple-touch-icon, safe-area insets). Hand-rolled service worker: precache shell, stale-while-revalidate for meals/plan/requests reads, caches cleared on logout. No offline writes in v1. Web Share Target (Android only) at /share prefilling a new meal; iOS gets a paste-URL field that detects a URL on the clipboard. Session lifetime 30+ days because the installed iOS PWA has separate storage.'
date: "2026-12-21"
scope:
  - '**'
---


