---
type: decision
title: Raw-mode reader instead of readline for hidden input
description: '`readHiddenLine(prompt, input, output)` switches the TTY to raw mode, reads `data` chunks (utf8 encoding, so multi-byte characters split across chunks decode correctly) and feeds them to `editLine`.'
date: "2026-12-21"
issue: 01MACE4FPPCYZ8TZM77E2AJESB
scope:
  - src/cli/password-input.ts
  - src/cli/index.ts
---

It restores the previous `isRaw` state on Enter, Ctrl-C, Ctrl-D and stream end. A `process.on('exit')` handler also restores it if the process exits mid-prompt. Nothing is echoed; only the prompt and a newline go to stderr. Input and output are parameters so the reader can be tested with a fake TTY.
