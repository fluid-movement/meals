---
type: decision
title: Pure `editLine(buffer, chunk)` holds all key handling
description: '- Enter (`\r` or `\n`) ends the line.'
date: "2026-12-21"
issue: 01MACE4FPPCYZ8TZM77E2AJESB
scope:
  - src/cli/password-input.ts
---

- Ctrl-C returns `interrupt` and drops the buffer.
- Ctrl-D returns `eof` only on an empty line and is ignored otherwise (shell-like).
- Backspace (`\x7f` or `\b`) removes the last code point, so umlauts and emoji are removed whole.
- Escape sequences (arrow keys, bracketed-paste markers) and other control characters are ignored.
- Anything after the first line end in a chunk is dropped. A paste of "pw\rpw\r" in one chunk therefore does not also answer the repeat prompt.
