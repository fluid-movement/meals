Run after 01MACF3WDS2QAQSMDATJ6AGNB7 (card token, contrast/button hover tokens), 01MACF6J8EADEYJ3HZ7A5257SG (lucide iconLibrary before `shadcn-svelte add`), 01MACG9DCNRTREJD2JHVMMDQVF (tags dialogs restructured, banner removed) and 01MACFJ63VBZSEYC7GYBDP0K1Z. Runs before the page-level issues 01MACFTTVEK8NREWNKBWVCKG20 and 01MACFTT1TP04MNENQJD03RW25, which use these components and button variants for any new buttons.

Merged in: 01MACFTTEG1KFWEW40G0EWBJJV (touch-size defaults).

Read first: `.agents/skills/shadcn-svelte/SKILL.md`, `cli.md`, `rules/forms.md`, `rules/composition.md`, `rules/styling.md`, `customization.md`; `components.json`; `ui/input/input.svelte`, `ui/button/button.svelte`, `ui/textarea/textarea.svelte`. Run `prep knowledge find ui`. Inventory: /findings/01MACFK1HDYY63H8FH25K518YR.md. Line numbers from the UI audit have shifted; search by content.

Work in two passes inside this issue: (a) components + Select/RadioGroup/ToggleGroup with the form-value checks, (b) Badge/Alert/Collapsible/Button href and the touch-size sweep. No new committed e2e: form flows and box sizes are verified by the checker with throwaway Playwright scripts; existing client tests for the tag filter chips must keep passing.
