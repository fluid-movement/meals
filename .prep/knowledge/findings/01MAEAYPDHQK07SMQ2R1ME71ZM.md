---
type: finding
title: '`shadcn-svelte add` overwrote existing ui files although `-y`/`--overwrite` were not passed'
description: '`shadcn-svelte@1.8.2 add select radio-group toggle toggle-group collapsible popover command` needs a TTY, and it exits without doing anything when stdin is closed.'
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
---

Driven through `expect` with a 200-column pty, it asked whether to overwrite the existing dialog, button, input and textarea (the dependencies command pulls in), and the select prompt took a buffered keystroke as "Yes, overwrite everything". I restored the four directories with `git checkout --`; `diff -r` against a backup made beforehand showed them identical. `package.json` and `pnpm-lock.yaml` are unchanged, and `tailwind-variants` is still `^3.3.1`. Besides the seven requested components, the CLI added `input-group` and `separator` as command dependencies. Future runs should answer the overwrite select with "No, let me decide individually", or restore afterwards.
