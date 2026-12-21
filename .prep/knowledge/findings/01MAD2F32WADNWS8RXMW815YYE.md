---
type: finding
title: 'Dev still serves /service-worker.js with register: false'
description: Kit's dev middleware serves `import '/@fs/…/src/service-worker/index.ts'` whatever the `register` setting is.
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
---

This made the leftover-registration check possible without an older build.
