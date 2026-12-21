---
type: finding
title: End-to-end pty verification (python3 pty, temp DATA_DIR from mktemp -d, random secret)
description: '- `pnpm cli user create andre`: typed `correct horsx<BS>e bätt` and then `correct horse bätt` at the repeat prompt.'
date: "2026-12-21"
issue: 01MACE4FPPCYZ8TZM77E2AJESB
---

Result: "Created user andre … (new)", exit 0. The match shows that backspace and umlauts are handled. No password characters appeared in the pty output, only `Password: \r\nRepeat password: \r\n`.
- `node dist/cli.js user reset-password andre` (rebuilt via `pnpm build:cli`): "Password reset for andre…", exit 0.
- Different passwords at the two prompts gave "Passwords do not match.", exit 1.
- Ctrl-C at the prompt, run inside `sh -c 'pnpm cli user create carl; stty -a'`: exit 130, and `stty` afterwards reports `icanon echo`, so the terminal is restored.
- `printf 'piped password 12\n' | pnpm cli user create dora --password-stdin` created the user.
- `echo | pnpm cli user create eve` gave "No terminal available: pipe the password and pass --password-stdin.", exit 1.
- I did not run `docker exec -it`. It reaches the same TTY code path as the local runs, but it was not exercised in a container.
