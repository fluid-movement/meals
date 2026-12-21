---
type: decision
title: 'Import/export: versioned JSON with JSON Schema, dry run, dedupe, merge modes; full backup carries liked and plan'
description: 'Format {format:''meal-inspo'', version:1, meals[]} with a published JSON Schema generated from zod (source of truth; meal fields reuse the shared meal schema, URLs http/https only). Agent format: name, urls[], book, page, notes, effort, times, servings, tags as strings or {name,category}, optional externalId; no server ids. Full backup format adds liked, archivedAt, createdAt, tag categories and aliases, open requests and planned items (no reactions or separate history: history is derived from the plan). Import: dry run, preview (new/duplicate/conflict, per-row errors), confirm, one transaction. Dedupe key: externalId, else normalized name, else normalized URL. Merge modes: skip (default), merge (union tags and URLs, fill blanks, never overwrite non-empty), overwrite. Full restore only into a household with no meals; incoming ids and household are ignored, all references remapped, cook_user_id and requested_by set to null. Limits: 5 MB body, 2000 meals per file. An agent skill ships the schema plus examples.'
date: "2026-12-21"
issue: 01MABZ272WJ2V1DBTTSCPF6VGF
supersedes:
  - 01MABZ01S7B1VY2KQM20D0079P
---


