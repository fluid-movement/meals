Runs LAST, after every other queue issue (01MACFJ63VBZSEYC7GYBDP0K1Z, 01MACG9D04V2JTPGGG3CYZBDMA, 01MACF6J8EADEYJ3HZ7A5257SG, 01MACG9DCNRTREJD2JHVMMDQVF, 01MACF3WDS2QAQSMDATJ6AGNB7, 01MACFTT7Z79H87BZB5NSTRG7C, 01MAD1CY7J0SC1CDC9X4DB8N0W, 01MACFTTVEK8NREWNKBWVCKG20, 01MACFTT1TP04MNENQJD03RW25): they all edit `de.ts`, so the address-form rewrite and the unused-string sweep are only final now.

Merged in: 01MACFTVP5HD1J704X66TTAQ0K (PWA iOS polish and toast safe area).

Read first: `src/lib/i18n/de.ts`, `src/lib/i18n/format.ts`, `src/lib/date.ts`, `routes/settings/data/+page.svelte`, `src/app.html`, `static/manifest.webmanifest`, `static/icons/`, `ui/sonner/sonner.svelte`, `src/routes/+layout.svelte`, the SW precache list in `src/service-worker/index.ts` / `src/lib/sw/`. Run `prep knowledge find i18n` and `prep knowledge find ui`.

No new committed e2e. Chromium cannot emulate `env(safe-area-inset-top)`, so the toast offset is checked by its CSS value, not by measuring. The checker verifies the file picker with a throwaway Playwright script in an English locale. The iPhone install check is done by the user.
