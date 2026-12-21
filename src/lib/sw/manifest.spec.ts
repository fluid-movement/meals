import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { de } from '#lib/i18n/de.ts';

const STATIC_DIR = join(import.meta.dirname, '../../../static');

type Icon = { src: string; sizes: string; type: string; purpose?: string };
type Manifest = {
	name: string;
	short_name: string;
	description: string;
	lang: string;
	start_url: string;
	display: string;
	theme_color: string;
	background_color: string;
	icons: Icon[];
	share_target: { action: string; method: string; params: Record<string, string> };
};

const manifest = JSON.parse(
	readFileSync(join(STATIC_DIR, 'manifest.webmanifest'), 'utf8')
) as Manifest;

describe('web app manifest', () => {
	it('is German and installable as a standalone app', () => {
		expect(manifest.name).toBe(de.app.name);
		expect(manifest.short_name).toBeTruthy();
		expect(manifest.description).toBe(de.app.description);
		expect(manifest.lang).toBe('de');
		expect(manifest.start_url).toMatch(/^\//);
		expect(manifest.display).toBe('standalone');
		expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
		expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i);
	});

	it('has 192, 512 and maskable icons that exist on disk', () => {
		const find = (sizes: string, purpose: string) =>
			manifest.icons.find((icon) => icon.sizes === sizes && (icon.purpose ?? 'any') === purpose);
		expect(find('192x192', 'any')).toBeDefined();
		expect(find('512x512', 'any')).toBeDefined();
		expect(manifest.icons.some((icon) => icon.purpose?.split(' ').includes('maskable'))).toBe(true);
		for (const icon of manifest.icons) {
			expect(existsSync(join(STATIC_DIR, icon.src)), icon.src).toBe(true);
		}
	});

	it('registers /share as the Android share target for url and text', () => {
		expect(manifest.share_target).toEqual({
			action: '/share',
			method: 'GET',
			params: expect.objectContaining({ url: 'url', text: 'text' }) as Record<string, string>
		});
	});
});
