# findings

## Entries

* [Playwright starts the webServer before globalSetup](/findings/01MAC30MQG8TAFYXVJP20YGS1J.md) - `createGlobalSetupTasks` in `node_modules/playwright/lib/runner/index.js` runs plugin setup (webServer) before `globalSetups`.
* [SvelteKit 3 module locations](/findings/01MAC30MQGYW50M0100RJ2Z4Z1.md) - `building` and `dev` come from `$app/env`.
* [adapter-node bundles devDependencies and keeps `dependencies` external](/findings/01MAC30MQHSN91WD7VZXS35P64.md) - Only `better-sqlite3` is in `dependencies`.
* [Lint needed tooling ignores and two reformatted files](/findings/01MAC30MQHTTGEJMJ324Y7CZA8.md) - `pnpm lint` already failed at HEAD, for three reasons: - prettier flagged `.prep/`, `.agents/` and `skills-lock.json`; - eslint's project service flagged files under `.agents/`; - `src/lib/utils.ts` and `src/routes/layout.css` used double quotes.
* [APP_TIMEZONE was already declared](/findings/01MAC391AG1AQSG9BZNA003T0Q.md) - It is declared in `src/env.ts`, so `import { APP_TIMEZONE } from '$app/env/private'` works.
* [`shadcn-svelte add` downgraded tailwind-variants](/findings/01MAC391AGCW72YEV1156Q65KW.md) - The CLI changed `tailwind-variants` from ^4.1.0 to ^3.3.1 in package.json.
* [Menu contents are not visible in SSR](/findings/01MAC391AGJFW6AG0G6M5SG8N2.md) - The Mehr menu items render only after opening the dropdown.
