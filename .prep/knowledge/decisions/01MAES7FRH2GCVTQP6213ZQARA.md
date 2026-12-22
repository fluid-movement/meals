---
type: decision
title: debouncedUrlInputs no longer follows the URL itself
description: 'This changes decision 01MAD45763HJB71A17S1YFQBA1: the `known` comparison and `beforeNavigate` are gone, and `urlFilters` sets the inputs.'
date: "2026-12-22"
issue: 01MAERJX4QDPBRD4Q3HMX606Y0
scope:
  - src/lib/debounced-url-inputs.svelte.ts
---

Comparing values could not see a nav link to the same URL while text was waiting, and it treated the server's trimmed text as a foreign change. `commit` takes no values any more; `cancel` and `waiting` are new.
