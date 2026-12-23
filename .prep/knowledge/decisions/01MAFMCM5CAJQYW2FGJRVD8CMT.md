---
type: decision
title: 'Tags dialogs: each form is created on open with a snapshot'
description: No remembered last state; an error lives in the form that was refused; the tags page stays one file.
date: "2026-12-22"
issue: 01MAFKV08DH47NWMY18X7WXQX8
scope:
  - src/routes/tags/**
supersedes:
  - 01MAD45767RXPFHSEZAAQVSNVY
---

The content that an open dialog shows was remembered by hand (`lastOpen`) so that a deleted tag does not empty it while it closes. A snapshot taken when the dialog opens does the same without extra state.

- Each form is created on open with a snapshot of its entity.
- Errors live in the form that was refused.
- The page stays one file: splitting it moves 528 lines and changes nothing for the user.
