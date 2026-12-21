---
type: finding
title: Coolify's own healthcheck would fail on this image without the Dockerfile HEALTHCHECK
description: The runtime image is bookworm-slim, which has no curl or wget.
date: "2026-12-21"
issue: 01MABZ27XSV771XEYMZAGRXFBW
---

Coolify's UI healthcheck runs one of them inside the container. From what I know of Coolify v4, it uses a Dockerfile `HEALTHCHECK` when one is present. I did not check this against the live instance (no Coolify calls), so the docs list it as something to confirm on the first deploy.
