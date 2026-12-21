---
type: finding
title: adapter-node bundles devDependencies and keeps `dependencies` external
description: Only `better-sqlite3` is in `dependencies`.
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
---

The production `node_modules` in the image is 28 MB, and the container runs fine with it.
