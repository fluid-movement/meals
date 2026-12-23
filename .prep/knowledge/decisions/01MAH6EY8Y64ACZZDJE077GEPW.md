---
type: decision
title: Notes that use anything beyond the supported formats are shown and edited as plain text
description: One allowlist of token types decides for the meal page and the field. Tiptap returns an empty text for a table.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
---

In a trial Tiptap gave back an empty text for a table and turned HTML into entities; `marked` overflows its stack on 20,000 times `>`. One function answers "can we represent this text?" from marked's tokens (unknown type or an exception: no). If not, the page shows the text as typed with its line breaks, and the form shows the plain textarea as before. This saves a rule per special case.
