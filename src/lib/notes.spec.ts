// What the form accepts as notes, and what markdown becomes.
import { expect, it } from 'vitest';
import { de } from './i18n/de.ts';
import { MEAL_LIMITS } from './meal-schema.ts';
import { notesFromMarkdown, notesInputSchema, notesText } from './notes.ts';

const messageOf = (value: string) => notesInputSchema.safeParse(value).error?.issues[0].message;
const doc = (...content: unknown[]) => JSON.stringify({ type: 'doc', content });
const text = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

it('refuses unknown nodes, other values, NUL and too much text', () => {
	const invalid = de.meals.errors.notes;
	expect(messageOf(doc({ type: 'image', attrs: { src: 'x' } }))).toBe(invalid);
	expect(messageOf(doc({ type: 'listItem', content: [text('a')] }))).toBe(invalid);
	expect(messageOf('kein JSON')).toBeDefined();
	expect(messageOf(doc(text('a\0b')))).toContain('ungültiges Zeichen');
	expect(messageOf(doc(text('a'.repeat(MEAL_LIMITS.notes))))).toBeUndefined();
	expect(messageOf(doc(text('a'.repeat(MEAL_LIMITS.notes + 1))))).toContain('höchstens');
});

it('takes notes without text for none', () => {
	expect(notesInputSchema.parse('')).toBeUndefined();
	expect(notesInputSchema.parse(doc({ type: 'paragraph' }))).toBeUndefined();
});

it('keeps every character of markdown the editor has no format for', () => {
	for (const typed of ['- [ ] Mehl\n- [x] Salz', '> `a` ~~b~~', '```\n1 < 2\n```', '---']) {
		expect(notesText(notesFromMarkdown(typed))).toBe(typed);
	}
});
