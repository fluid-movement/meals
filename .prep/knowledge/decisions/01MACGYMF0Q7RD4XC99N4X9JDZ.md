---
type: decision
title: 'Postgres search: German folding in app code, pg_trgm on name_normalized, folded ordering, timestamptz'
description: normalizeName folds German in app code (ä->ae, ö->oe, ü->ue, ß->ss, strip other diacritics) for stored normalized columns and queries; unaccent is not used (not IMMUTABLE, maps ä->a). Fuzzy name search uses a gin_trgm_ops index on meal.name_normalized with word_similarity threshold 0.3, substring hits first. Name-sorted lists ORDER BY name_normalized, id (no ICU collations). Timestamps are timestamptz.
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
---


