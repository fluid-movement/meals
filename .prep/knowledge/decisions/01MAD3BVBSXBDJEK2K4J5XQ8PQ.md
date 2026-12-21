---
type: decision
title: '`@lucide/svelte` is a devDependency'
description: This matches the removed Hugeicons packages and the other UI libraries (bits-ui, svelte-sonner).
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
scope:
  - package.json
---

adapter-node bundles devDependencies into the build, while runtime `dependencies` would stay external. The project's split is that UI libraries are dev deps and server runtime packages (pg, better-auth) are deps.
