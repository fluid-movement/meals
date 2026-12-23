// What the meal page makes of stored notes. The texts are invented.
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import NotesView from './notes-view.svelte';

async function show(notes: string) {
	const { container } = await render(NotesView, { notes });
	return container;
}
const words = (text: string | null) => text?.replace(/\s+/g, ' ').trim();
const texts = (root: Element, selector: string) =>
	[...root.querySelectorAll(selector)].map((element) => words(element.textContent));

it('shows headings, lists, bold, italic, links and single line breaks', async () => {
	const page = await show(
		[
			'# Zutaten',
			'- 200 g **Mehl**',
			'- Teig',
			'  1. *kalte* Butter',
			'  2. Salz & Pfeffer \\~ 1 TL',
			'### Schritte',
			'3. Kneten',
			'4. Ruhen lassen',
			'',
			'Erste Zeile',
			'zweite Zeile mit [Video](https://example.com/v) und https://example.com/b',
			'Fragen an koch@example.com'
		].join('\n')
	);
	expect(texts(page, 'h2')).toEqual(['Zutaten']);
	expect(texts(page, 'h3')).toEqual(['Schritte']);
	expect(texts(page, 'ul > li > ol > li')).toEqual(['kalte Butter', 'Salz & Pfeffer ~ 1 TL']);
	expect(texts(page, 'strong')).toEqual(['Mehl']);
	expect(texts(page, 'em')).toEqual(['kalte']);
	expect(page.querySelector('ol[start="3"]')?.children).toHaveLength(2);
	expect(page.querySelectorAll('p br')).toHaveLength(2);
	const links = [...page.querySelectorAll('a')];
	expect(links.map((a) => a.href)).toEqual(['https://example.com/v', 'https://example.com/b']);
	expect(links.every((a) => a.target === '_blank' && a.rel === 'noopener noreferrer')).toBe(true);
	expect(words(page.textContent)).toBe(
		'Zutaten200 g MehlTeigkalte ButterSalz & Pfeffer ~ 1 TLSchritteKnetenRuhen lassen' +
			'Erste Zeilezweite Zeile mit Video und https://example.com/bFragen an koch@example.com'
	);
});

it.each([
	['a table', '## Mengen\n\n| Mehl | Wasser |\n| --- | --- |\n| 200 g | 1 l |'],
	['HTML', 'Erst <b onclick="alert(1)">rühren</b>\n<script>alert(1)</script>'],
	['an image', '![Kuchen](https://example.com/k.jpg)'],
	['a link that is not http', '**Los** [hier](javascript:alert(1))'],
	['an entity', 'Salz &amp; Pfeffer'],
	['tasks', '- [ ] Mehl'],
	['deep nesting', '>'.repeat(20_000)],
	['too much emphasis', '**Mehl** '.repeat(500)],
	['too many tildes', '## Teig\n' + '1 ~ 2 '.repeat(1000)],
	['more than the form accepts', '## Teig\n' + 'Mehl '.repeat(4000)]
])('shows %s as typed', async (_, notes) => {
	const page = await show(notes);
	expect(page.querySelector('p')?.textContent).toBe(notes);
	expect(page.querySelector('p')?.children).toHaveLength(0);
	expect(page.querySelectorAll('a, b, img, script, table, h2, strong')).toHaveLength(0);
});

it('still formats a recipe with a lot of emphasis', async () => {
	const page = await show('- **Mehl** und *Salz*\n'.repeat(120));
	expect(page.querySelectorAll('li > strong')).toHaveLength(120);
});
