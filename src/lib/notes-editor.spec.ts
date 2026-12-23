// Notes survive the way through the editor: what it writes reads the same on the meal page and in the
// editor again. Random documents, with a fixed seed.
import { getSchema, type JSONContent } from '@tiptap/core';
import { expect, it } from 'vitest';
import { extensions, notesOf, readNotes } from './notes-editor.ts';
import { childrenOf, parseNotes } from './notes.ts';
import type { Token } from 'marked';

let seed = 7;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const upTo = (max: number) => 1 + Math.floor(random() * max);
const pick = <T>(from: T[]) => from[Math.floor(random() * from.length)];
const many = <T>(max: number, make: () => T) => Array.from({ length: upTo(max) }, make);

/** Words that could be read as markdown; the last ones only between plain words. */
const WORDS =
	'Mehl 200 g - # ## 1. 2) + * a. iv. <b> & &amp; &lt; < > ~200 ~~ _x_ a_b | --- === [x] (y) ! ` ``` \\ : ½ koch@example.com'.split(
		' '
	);
const MARKS: NonNullable<JSONContent['marks']> = [
	{ type: 'bold' },
	{ type: 'italic' },
	{ type: 'link', attrs: { href: 'https://example.com/a_(b)?c=1&d=2' } }
];

/** Formatting starts and ends with a letter: `**Tipp:**Text` is no markdown. */
const inline = (): JSONContent[] =>
	many(4, () => {
		const words = many(3, () => pick(WORDS)).join(' ');
		const marks = MARKS.filter(() => random() < 0.25);
		if (random() < 0.1) return [{ type: 'hardBreak' }, { type: 'text', text: `b ${words} e` }];
		return [
			{ type: 'text', text: marks.length ? `b ${words} e` : words, marks },
			{ type: 'text', text: ' ' }
		];
	}).flat();
const paragraph = (): JSONContent => ({ type: 'paragraph', content: inline() });
const heading = (): JSONContent => ({
	type: 'heading',
	attrs: { level: pick([2, 3]) },
	content: [...inline().filter((node) => node.type !== 'hardBreak'), { type: 'text', text: 'Ende' }]
});
const list = (depth = 0): JSONContent => ({
	type: pick(['bulletList', 'orderedList']),
	content: many(3, () => ({
		type: 'listItem',
		content: [paragraph(), ...(depth < 3 && random() < 0.3 ? [list(depth + 1)] : [])]
	}))
});

const letters = (text: string) => text.replace(/\s/g, '');
const typed = (node: JSONContent): string => node.text ?? (node.content ?? []).map(typed).join('');
const shown = (token: Token): string => {
	const parts = childrenOf(token);
	if (parts.length) return parts.map(shown).join('');
	return ['br', 'space'].includes(token.type) ? '' : (token as { text: string }).text;
};

it('reads back what it wrote, with every word and all formatting', () => {
	const schema = getSchema(extensions);
	for (let i = 0; i < 1500; i++) {
		// Two lists in a row would be read as one.
		const content = many(2, () => [pick([paragraph, heading])(), list()]).flat();
		const document = schema.nodeFromJSON({ type: 'doc', content }).toJSON() as JSONContent;
		const notes = notesOf(document);
		expect(letters((parseNotes(notes) ?? []).map(shown).join('')), notes).toBe(
			letters(typed(document))
		);
		const again = readNotes(notes);
		expect(again && notesOf(again.content), notes).toBe(notes);
	}
});

it.each([
	['a heading over several lines', 'Teig\nund Belag\n---\nKneten'],
	['two lists that would become one', '- Mehl\n\n* Salz'],
	['a table', '| Mehl |\n| --- |\n| 200 g |']
])('refuses %s, which it would change', (_, notes) => {
	expect(readNotes(notes)).toBeNull();
});

it.each([
	['other markers', '* Mehl\n* Salz\n\n1) Kneten\n2) Ruhen'],
	['a list that starts at 0', '0. Vorbereiten\n1. Kochen'],
	['blank lines and spaces', 'Eins  \nzwei\r\n\r\n\r\n\r\n__drei__   vier '],
	['nested formatting', '***a*** **[b](https://example.com/b_(c))** *c **d***'],
	['an empty last item', '- Mehl\n- '],
	['nothing', '']
])('accepts %s, only spelled differently', (_, notes) => {
	expect(readNotes(notes)).not.toBeNull();
});

it('puts the cursor at the end when it was inside the markdown itself', () => {
	expect(readNotes('- Mehl\n- Salz', 3)?.cursor).toBe(4);
	expect(readNotes('- Mehl\n- Salz', 1)?.cursor).toBe('end');
	expect(readNotes('[Video](https://example.com)', 15)?.cursor).toBe('end');
});
