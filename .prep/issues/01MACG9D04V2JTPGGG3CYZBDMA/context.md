Run after 01MACFJ63VBZSEYC7GYBDP0K1Z (PostgreSQL; e2e global setup and fixture). Runs before the icon issue 01MACF6J8EADEYJ3HZ7A5257SG and the Svelte state issue 01MACG9DCNRTREJD2JHVMMDQVF, which extends `e2e/sw-freshness.spec.ts`. Merged in: 01MACG9D68WR3NW9HKPFWBNM2X (no SW under pnpm dev).

Read first: `src/service-worker/index.ts` (strategy around 75-114), `src/lib/sw/rules.ts` (allowlist, `cacheKey`) and its spec, `src/lib/sw/client.ts` (focus revalidation), `src/lib/sw/offline.ts`, `src/routes/+layout.svelte`, `svelte.config.js`, `vite.config.ts`, SvelteKit docs on `kit.serviceWorker.register`. Run `prep knowledge find sw` and `prep knowledge find offline`. Audit findings: /findings/01MACG6P15ZXP8Z1H04W3VGDW6.md, /findings/01MACG6P1699Q6RXCKT2CWCSHB.md; decision /decisions/01MACG6P15XW7TD92K4XEHS1DV.md (test SW active and blocked).

Reproduce: `pnpm db:up`, `pnpm build && node build` with DATABASE_URL pointing at the compose database, log in, navigate `/plan` → `/meals` twice, then edit/heart/create; compare with Playwright `serviceWorkers: 'block'`. Dev check: `pnpm dev`, log in, `navigator.serviceWorker.getRegistrations()` in the console.

Dev-server behaviour is verified by the checker with a throwaway Playwright script against `pnpm dev`; do not add a second committed Playwright config.
