---
type: finding
title: 'Root cause: rl.close() emitted ''close'' before the line was resolved'
description: I reproduced the error in a python3 `pty.fork` harness with both `pnpm cli` and `node dist/cli.js`.
date: "2026-12-21"
issue: 01MACE4FPPCYZ8TZM77E2AJESB
---

It is not caused by pnpm or tsx. A trace of stdin events showed the typed bytes arriving and the `line` event firing. The old handler then called `rl.close()`, which emits `close` synchronously. That ran the `close` listener's `reject(new CliError('No input received.'))` before `resolveLine(line)`, so every typed password failed. A minimal readline script without this ordering worked in the same pty.
