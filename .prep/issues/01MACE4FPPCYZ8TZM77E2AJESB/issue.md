---
title: Fix interactive password prompt in CLI ('No input received')
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACE23P0PB6JTDXY46N45PZF
priority: high
---

## Requirement

Interactive password entry in the CLI is broken: `pnpm cli user create andre` prints `Password:` and then fails immediately with `Error: No input received.` although the user is typing. Reproduced by the user in a normal macOS terminal through `pnpm cli` (tsx). Make interactive entry reliable locally (pnpm cli, `node dist/cli.js`) and deployed (`docker exec -it <container> cli user create ...`), for create (with repeat prompt) and reset-password.

## Context

src/cli/index.ts: `readLine(prompt, muted)` creates a readline Interface per prompt on process.stdin with a muted Writable as output and `terminal: process.stdin.isTTY`, and rejects with 'No input received.' on the interface's 'close' event (which also fires after our own rl.close()). Suspected causes: the muted-output readline in terminal mode / re-creating interfaces on the same stdin, or stdin closing under pnpm/tsx. Reproduce with a real pseudo-terminal (python3 `pty` module or `script -q /dev/null`), NOT with a pipe, then fix; a robust option is to read the password once-per-prompt in raw mode yourself (setRawMode(true), handle Enter, Backspace, Ctrl-C/Ctrl-D, no echo, restore the terminal state on every exit path). Keep `--password-stdin` working. Extract the line-editing logic into a small pure function/module that can be unit-tested (backspace, Enter, Ctrl-C, multi-byte/paste), and verify the end-to-end flow through a pty in your own check (note the result in the report). Do not write outside the repo; use mktemp -d for DATA_DIR and temp env files; never touch the real .env or ./data.

## Open questions
