// What the notes field of the meal form saves. The texts are invented.
import type { JSONContent } from '@tiptap/core';
import { afterEach, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { de } from '#lib/i18n/de.ts';
import { notesFromMarkdown } from '#lib/notes.ts';
import { emptyMealForm } from '#lib/server/meal-form.ts';
import MealFields from './meal-fields.svelte';

const f = de.meals.fields;
let form: HTMLFormElement;
afterEach(() => form.remove());

const field = page.getByRole('textbox', { name: f.notes, exact: true });
const tool = (name: keyof typeof f.notesFormats) =>
	page.getByRole('button', { name: f.notesFormats[name], exact: true });
/** What enhance and a native submit read. */
const saved = () => new FormData(form).get('notes') as string;
const blocks = () => (JSON.parse(saved()) as JSONContent).content;

async function openForm(markdown: string, error?: string) {
	const notes = markdown && JSON.stringify(notesFromMarkdown(markdown));
	form = document.body.appendChild(document.createElement('form'));
	await render(MealFields, {
		target: form,
		props: {
			values: { ...emptyMealForm(), notes },
			books: [],
			errors: error ? { notes: error } : {},
			detailsOpen: true
		}
	});
	await expect.element(field).toHaveAttribute('contenteditable', 'true');
	return notes;
}

/** A paste as the browser reports it. */
function paste(data: Record<string, string>) {
	const clipboardData = new DataTransfer();
	for (const [type, text] of Object.entries(data)) clipboardData.setData(type, text);
	const event = new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true });
	field.element().dispatchEvent(event);
}

it('saves what is typed and formatted, and nothing for an empty field', async () => {
	await openForm('');
	await page.getByText(f.notes, { exact: true }).click();
	await tool('heading').click();
	await userEvent.keyboard('Brühe{Enter}');
	await tool('orderedList').click();
	await tool('bold').click();
	await userEvent.keyboard('viel Dill{Enter}{Enter}');
	await tool('link').click();
	await page.getByLabelText(f.notesLink).fill('kein link');
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByText(de.meals.errors.url)).toBeVisible();
	await page.getByLabelText(f.notesLink).fill('example.com/a_b');
	await userEvent.keyboard('{Enter}');
	await expect.element(field.getByRole('link')).toHaveTextContent('https://example.com/a_b');
	expect(blocks()).toMatchObject([
		{ type: 'heading', attrs: { level: 2 }, content: [{ text: 'Brühe' }] },
		{
			type: 'orderedList',
			content: [{ content: [{ content: [{ text: 'viel Dill', marks: [{ type: 'bold' }] }] }] }]
		},
		{ content: [{ marks: [{ type: 'link', attrs: { href: 'https://example.com/a_b' } }] }] }
	]);
	await field.click();
	await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}{Delete}{Backspace}{Backspace}');
	await expect.poll(saved).toBe('');
});

it('leaves stored notes as they are until something is changed', async () => {
	const notes = await openForm('## Teig\n\n1. Mehl **sieben**\n   - fein');
	await field.click();
	expect(saved()).toBe(notes);
	getSelection()?.selectAllChildren(field.element().querySelector('h2')!);
	getSelection()?.collapseToEnd();
	await userEvent.keyboard(' eins');
	await expect
		.poll(blocks)
		.toEqual(notesFromMarkdown('## Teig eins\n\n1. Mehl **sieben**\n   - fein').content);
});

it('marks a refused text at the editor', async () => {
	await openForm('Zu lang', 'Fehler');
	await expect.element(field).toHaveAttribute('aria-invalid', 'true');
	await expect.element(field).toHaveAccessibleDescription('Fehler');
});

it('pastes markdown as formatting, but the formatted version first', async () => {
	const markdown = '## Teig\n- 200 g **Mehl**\n  - gesiebt\n\n[Video](https://example.com/v)';
	await openForm('');
	await field.click();
	paste({ 'text/plain': markdown });
	await expect.poll(blocks).toEqual(notesFromMarkdown(markdown).content);

	await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
	paste({ 'text/plain': '# Nein', 'text/html': '<p><em>Ja</em></p>' });
	await expect.poll(blocks).toEqual(notesFromMarkdown('*Ja*').content);
});

it('pastes the plain version of a table, whose cells would run together', async () => {
	await openForm('');
	await field.click();
	paste({
		'text/plain': 'Mehl\t200 g\nWasser\t1 l',
		'text/html': '<table><tr><td>Mehl</td><td>200 g</td></tr></table>'
	});
	await expect.poll(() => field.element().textContent).toBe('Mehl\t200 gWasser\t1 l');
});
