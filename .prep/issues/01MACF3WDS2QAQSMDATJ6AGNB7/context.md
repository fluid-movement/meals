Run after 01MACFJ63VBZSEYC7GYBDP0K1Z, 01MACF6J8EADEYJ3HZ7A5257SG (lucide icons, EmptyState icon prop), 01MACG9D04V2JTPGGG3CYZBDMA and 01MACG9DCNRTREJD2JHVMMDQVF (item sheet seed logic). Runs before 01MACFTT7Z79H87BZB5NSTRG7C (controls and touch sizes build on this card surface and these tokens).

Merged in: 01MACFTV9ADDNR2MTYGK2KG4XR (contrast fixes and theme switch).

Read first: `src/routes/layout.css` (`:root`/`.dark` tokens, radius tokens around 33 and 117), `.agents/skills/shadcn-svelte/SKILL.md`, `rules/styling.md`, `customization.md`, `ui/card/card.svelte`, `ui/button/button.svelte`, `src/app.html`, mode-watcher docs. Run `prep knowledge find ui`. Contrast numbers: /decisions/01MACFK1HDBD9VXSEFG90C9KQA.md.

Contrast test: a Vitest `server` test parses the tokens from `layout.css` and computes WCAG contrast with a small oklch→sRGB converter written in the test helper (no new dependency).

Committed e2e (budget): one "plan a meal" flow test that plans a meal into a slot and reorders it from the item sheet (add the AGENTS.md flow if it does not exist yet, otherwise extend it). Radius/padding ratios, grid widths, heading overflow, theme persistence and light/dark screenshots are verified by the checker with throwaway Playwright scripts, not committed.
