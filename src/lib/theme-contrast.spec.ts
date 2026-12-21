// The theme tokens in layout.css keep WCAG contrast for the pairs the UI relies on. Tints use the
// same alpha as the component classes (e.g. `bg-destructive/10`, the destructive Button's /15-/20).
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	contrast,
	oklchToRgba,
	over,
	readThemes,
	token,
	type Theme
} from '#lib/server/test/contrast.ts';

const themes = readThemes(join(import.meta.dirname, '..', 'routes', 'layout.css'));

/** The surfaces text and controls sit on: page background and cards. */
const surfaces = (theme: Theme) => [token(theme, 'background'), token(theme, 'card')];

describe.each(Object.entries(themes))('%s theme', (name, theme) => {
	it('muted text (the empty-slot marker) reads at 4.5:1 on every surface', () => {
		const fg = token(theme, 'muted-foreground');
		const card = token(theme, 'card');
		const under = [
			...surfaces(theme),
			token(theme, 'muted'),
			over(token(theme, 'muted'), card, 0.6) // item rows: bg-muted/60 on a card
		];
		for (const bg of under) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
	});

	it('the primary button keeps 4.5:1 at rest and on hover', () => {
		const fg = token(theme, 'primary-foreground');
		expect(contrast(fg, token(theme, 'primary'))).toBeGreaterThanOrEqual(4.5);
		expect(contrast(fg, token(theme, 'primary-hover'))).toBeGreaterThanOrEqual(4.5);
	});

	it('destructive text keeps 4.5:1 on its tints (alerts, destructive button at rest and hover)', () => {
		const fg = token(theme, 'destructive');
		const alphas = name === 'dark' ? [0.1, 0.15, 0.2] : [0.1, 0.15];
		for (const bg of surfaces(theme)) {
			for (const alpha of alphas) {
				expect(contrast(fg, over(fg, bg, alpha))).toBeGreaterThanOrEqual(4.5);
			}
		}
	});
});

describe('light theme borders', () => {
	it('input and card borders reach 3:1 against background and card (WCAG 1.4.11)', () => {
		const theme = themes.light;
		for (const bg of surfaces(theme)) {
			expect(contrast(over(token(theme, 'input'), bg), bg)).toBeGreaterThanOrEqual(3);
			expect(contrast(over(token(theme, 'border'), bg), bg)).toBeGreaterThanOrEqual(3);
		}
	});
});

describe('contrast helper', () => {
	it('matches known WCAG values', () => {
		const white = { r: 1, g: 1, b: 1, a: 1 };
		const black = { r: 0, g: 0, b: 0, a: 1 };
		expect(contrast(white, black)).toBeCloseTo(21, 5);
		expect(contrast(oklchToRgba('oklch(1 0 0)'), black)).toBeCloseTo(21, 3);
		// 50% black over white is #808080: about 3.98:1 against white.
		expect(contrast(over(black, white, 0.5), white)).toBeCloseTo(3.98, 1);
		// oklch(0.628 0.2577 29.23) is pure red #ff0000: 4.0:1 against white.
		expect(contrast(oklchToRgba('oklch(0.628 0.2577 29.23)'), white)).toBeCloseTo(4, 1);
	});
});
