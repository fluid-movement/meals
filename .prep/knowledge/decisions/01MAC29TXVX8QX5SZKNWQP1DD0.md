---
type: decision
title: 'PWA: Android install only, hand-rolled service worker, read-only offline'
description: 'Installable PWA targets Android only (manifest, maskable icons, safe-area insets). iOS and desktop use the site in the browser: no iOS install hint, no apple-touch-icon. Hand-rolled service worker: precache shell, stale-while-revalidate for an allowlist of meals/plan/requests reads, caches cleared on logout or when a revalidation hits login. No offline writes. Android Web Share Target at /share prefills a new meal; the new-meal form has a paste-URL button for everything else. Session lifetime stays 30+ days.'
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
supersedes:
  - 01MABZ01QJG7049MAJFMRTYZFQ
---


