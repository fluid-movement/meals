---
type: decision
title: 'SW: network-first for __data.json and for HTML page loads (~3 s timeout, cache fallback)'
description: 'User decision: data requests of allowlisted routes are network-first with cache fallback only on network failure; HTML navigations of allowlisted pages are network-first with a ~3 s timeout, falling back to the cached page when offline or slow. Replaces stale-while-revalidate, which showed pre-mutation state.'
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
---


