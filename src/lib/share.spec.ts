import { describe, expect, it } from 'vitest';
import { firstHttpUrl, shareTarget } from './share';

describe('firstHttpUrl', () => {
	it('finds the first http(s) URL inside shared text', () => {
		expect(firstHttpUrl('Schau mal: https://chefkoch.example/rezept/1 lecker!')).toBe(
			'https://chefkoch.example/rezept/1'
		);
		expect(firstHttpUrl('erst http://a.example dann https://b.example')).toBe('http://a.example');
	});

	it('drops sentence punctuation around the link', () => {
		expect(firstHttpUrl('Das hier (https://x.example/a?b=1).')).toBe('https://x.example/a?b=1');
	});

	it('checks the texts in order and skips empty ones', () => {
		expect(firstHttpUrl(null, '', 'nix', 'via https://c.example/x')).toBe('https://c.example/x');
		expect(firstHttpUrl('https://first.example', 'https://second.example')).toBe(
			'https://first.example'
		);
	});

	it('ignores other schemes and returns null without a URL', () => {
		expect(firstHttpUrl('javascript:alert(1) ftp://x.example mailto:a@b.example')).toBeNull();
		expect(firstHttpUrl('Nur Text', undefined)).toBeNull();
	});
});

describe('shareTarget', () => {
	it('prefers the url parameter', () => {
		const params = new URLSearchParams({
			url: 'https://a.example/r',
			text: 'https://b.example/r'
		});
		expect(shareTarget(params)).toBe('/meals/new?url=https%3A%2F%2Fa.example%2Fr');
	});

	it('falls back to the first URL in text (Android puts links there)', () => {
		const params = new URLSearchParams({
			title: 'Lasagne',
			text: 'Lasagne https://b.example/r?x=1'
		});
		expect(shareTarget(params)).toBe('/meals/new?url=https%3A%2F%2Fb.example%2Fr%3Fx%3D1');
	});

	it('opens an empty new meal when nothing usable was shared', () => {
		expect(shareTarget(new URLSearchParams({ text: 'nur Text' }))).toBe('/meals/new');
		expect(shareTarget(new URLSearchParams())).toBe('/meals/new');
	});
});
