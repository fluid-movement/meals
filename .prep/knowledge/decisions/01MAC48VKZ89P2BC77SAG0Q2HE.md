---
type: decision
title: Generated shadcn dialog strings were translated
description: '- The generated "Close" labels now use `de.common.close`, because no English text may be visible.'
date: "2026-12-21"
issue: 01MABZ24GCWWPQQN4QVS6XH7Y7
scope:
  - src/lib/components/ui/dialog/dialog-content.svelte
  - src/lib/components/ui/dialog/dialog-footer.svelte
---

- I did not take the shadcn CLI's overwrite of the existing `button` component; it is unchanged.
