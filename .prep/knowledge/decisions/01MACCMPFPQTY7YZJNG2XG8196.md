---
type: decision
title: ajv command
description: The skill validates with `npx --yes -p ajv-cli@5 -p ajv-formats@2 ajv validate --spec=draft2020 -c ajv-formats --strict=false`.
date: "2026-12-21"
issue: 01MABZ27CQ1PJ2DF9RE41EWB21
---

ajv is not a project dependency, and the transitive ajv is v6, which has no draft 2020-12 support.
