---
type: finding
title: Without an IP header, production mode uses one shared bucket per path
description: '`getIP` falls back to `127.0.0.1` only in test and dev mode.'
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
---

In production, a request without `x-real-ip` gets the key `no-trusted-ip` and logs a warning; the e2e web server shows this. Behind Traefik the header is always set.
