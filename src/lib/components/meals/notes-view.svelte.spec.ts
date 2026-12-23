// What the meal page makes of stored notes. The texts are invented.
import type { JSONContent } from '@tiptap/core';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { notesFromMarkdown } from '#lib/notes.ts';
import NotesView from './notes-view.svelte';

async function show(notes: JSONContent) {
	const { container } = await render(NotesView, { notes });
	return container;
}
const texts = (root: Element, selector: string) =>
	[...root.querySelectorAll(selector)].map((element) => element.textContent?.trim());

it('shows headings, nested lists, bold, italic, links and line breaks', async () => {
	const page = await show(
		notesFromMarkdown(
			[
				'# Zutaten',
				'- 200 g **Mehl**\n- Teig\n  1. *kalte* Butter\n  2. ***Salz***',
				'### Schritte',
				'3. Kneten\n4. Ruhen lassen',
				'Erste Zeile\nzweite mit [Video](https://example.com/v)'
			].join('\n\n')
		)
	);
	expect(texts(page, 'h2')).toEqual(['Zutaten']);
	expect(texts(page, 'h3')).toEqual(['Schritte']);
	expect(texts(page, 'ul > li > ol > li')).toEqual(['kalte Butter', 'Salz']);
	expect(texts(page, 'strong')).toEqual(['Mehl', 'Salz']);
	expect(texts(page, 'em')).toEqual(['kalte', 'Salz']);
	expect(page.querySelector('ol[start="3"]')?.children).toHaveLength(2);
	expect(page.querySelectorAll('p br')).toHaveLength(1);
	const link = page.querySelector('a')!;
	expect([link.href, link.target, link.rel]).toEqual([
		'https://example.com/v',
		'_blank',
		'noopener noreferrer'
	]);
});

it('shows a link that is not http(s) and HTML as text', async () => {
	const marks = [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }];
	const content = [
		{ type: 'text', text: 'hier', marks },
		{ type: 'text', text: ' <b>fett</b>' }
	];
	const page = await show({ type: 'doc', content: [{ type: 'paragraph', content }] });
	expect(page.textContent?.trim()).toBe('hier <b>fett</b>');
	expect(page.querySelectorAll('a, b')).toHaveLength(0);
});
