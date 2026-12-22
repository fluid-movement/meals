import { availableParallelism } from 'node:os';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: adapter(),

			// The root layout registers the worker in the build only, so `pnpm dev` runs without one.
			serviceWorker: { register: false },

			// Nonces for SSR pages, hashes for prerendered ones. Meal images are external https URLs.
			// Inline style attributes stay allowed: bits-ui and svelte-sonner position with them.
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'img-src': ['self', 'https:', 'data:'],
					'connect-src': ['self'],
					'style-src': ['self', 'unsafe-inline'],
					'frame-ancestors': ['none'],
					'base-uri': ['none'],
					'form-action': ['self']
				}
			}
		})
	],
	test: {
		expect: { requireAssertions: true },
		// Each server worker clones a database and holds a small pool; more workers than this mostly
		// add contention on Postgres.
		maxWorkers: Math.max(2, Math.min(6, availableParallelism() - 1)),
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},

			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					// Real Postgres (`pnpm db:up`): one migrated template per run, cloned per test file.
					globalSetup: ['src/lib/server/test/global-setup.ts'],
					// Generous for hooks that create databases and for password hashing on a busy machine.
					hookTimeout: 60_000,
					testTimeout: 30_000,
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
