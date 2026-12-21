Run after 01MACFTT7Z79H87BZB5NSTRG7C (DS2a: Select/Combobox, RadioGroup, Toggle, Collapsible, field height/radius token), which itself follows 01MACF3WDS2QAQSMDATJ6AGNB7, 01MACF6J8EADEYJ3HZ7A5257SG, 01MACG9DCNRTREJD2JHVMMDQVF and 01MACG9D04V2JTPGGG3CYZBDMA. Runs before the page issues 01MACFTTVEK8NREWNKBWVCKG20 and 01MACFTT1TP04MNENQJD03RW25 (they use the touch variants for any new buttons), the final polish 01MACFTVFNSF79V5M6J90Z48G9 and the integration audit 01MACH4NXCETDM2QMG1ZQTGHKJ.

Split from the original "Design system 2" issue (pre-mortem split proposal): this issue holds Badge, Alert, Button href and the touch-size sweep; DS2a holds the form controls. Merged in earlier: 01MACFTTEG1KFWEW40G0EWBJJV (touch-size defaults).

Read first: `.agents/skills/shadcn-svelte/SKILL.md`, `cli.md`, `rules/styling.md`, `customization.md`; `ui/button/button.svelte`, `ui/sheet/sheet-content.svelte`, `ui/dialog/dialog-content.svelte`, `plan/day-card.svelte`, `plan/rediscover-strip.svelte`, `src/routes/+layout.svelte`, `e2e/auth.e2e.ts` (relies on `getByRole('alert')`). Run `prep knowledge find ui`. Inventory: /findings/01MACFK1HDYY63H8FH25K518YR.md. Line numbers from the UI audit have shifted; search by content.

Implementation hints (from the pre-mortem):
- Button: add `touch` (h-11 px-5 text-base) and `icon-touch` (size-11 pointer-fine:size-9) in `tv()`; keep `default` unchanged to avoid a global layout shift; then migrate the `press h-12 rounded-full …` call sites.
- Close buttons: `size-11`; `pr-12` on Sheet/Dialog headers.
- Checker script: one throwaway Playwright file with `devices['iPhone 13']` plus `hasTouch` that loops over the route list, measures every `button,a,[role=option],[role=radio],[aria-pressed],input,textarea` box (>= 44), checks `scrollWidth <= clientWidth` on html and open sheets/dialogs, checks title/close-button bounding-box intersection, and opens each sheet and dialog; then a 1024px coarse-pointer pass and a 1280px fine-pointer pass. Use the seeded e2e DB or a throwaway DB, never the real one.

Verification: no new committed e2e; `pnpm test:e2e` (auth, smoke, sw-freshness, golden-path) must stay green.
