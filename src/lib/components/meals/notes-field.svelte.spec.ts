// What the notes field of the meal form saves. The texts are invented.
import { afterEach, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { de } from '#lib/i18n/de.ts';
import { emptyMealForm } from '#lib/server/meal-form.ts';
import MealFields from './meal-fields.svelte';

const f = de.meals.fields;
let form: HTMLFormElement;
afterEach(() => form.remove());

const field = page.getByRole('textbox', { name: f.notes, exact: true });
const tool = (name: keyof typeof f.notesFormats) =>
	page.getByRole('button', { name: f.notesFormats[name], exact: true });
/** What enhance and a native submit read. */
const saved = () => new FormData(form).getAll('notes');

async function openForm(notes: string, error?: string) {
	form = document.body.appendChild(document.createElement('form'));
	await render(MealFields, {
		target: form,
		props: {
			values: { ...emptyMealForm(), notes },
			errors: error ? { notes: error } : {},
			detailsOpen: true
		}
	});
}
const editorOpen = () => expect.element(field).toHaveAttribute('contenteditable', 'true');

it('leaves notes as they were until something is changed, and then keeps every word', async () => {
	const notes =
		'## Teig\n* ~200 g Mehl_Typ & Salz\n* 1 < 2\r\n\r\n\r\n__Tipp:__ 5 - 6 Min.  \nruhen';
	await openForm(notes);
	await editorOpen();
	await field.click();
	expect(saved()).toEqual([notes]);

	getSelection()?.selectAllChildren(field.element().lastElementChild!);
	getSelection()?.collapseToEnd();
	await userEvent.keyboard(' lassen');
	await expect
		.poll(saved)
		.toEqual([
			'## Teig\n\n- \\~200 g Mehl_Typ & Salz\n- 1 \\< 2\n\n**Tipp:** 5 - 6 Min.\nruhen lassen'
		]);
});

it('keeps the formatting in numbered lists over several edits', async () => {
	let notes = [
		'1. Mehl **sieben**\n2. ruhen \\< 5 Min, *kalt*, [Video](https://example.com/v)\n   - mit \\~ 1 TL **Salz**',
		'- Teig\n  1. **kneten**\n  2. \\*fertig\\*',
		'a. kein **Punkt**\niv. *auch* nicht'
	].join('\n\n');
	for (const word of [' eins', ' zwei']) {
		await openForm(notes);
		await editorOpen();
		getSelection()?.selectAllChildren(field.element().lastElementChild!);
		getSelection()?.collapseToEnd();
		await userEvent.keyboard(word);
		notes += word;
		await expect.poll(saved).toEqual([notes]);
		form.remove();
	}
});

it('takes over a line break and the cursor from the plain field', async () => {
	await openForm('');
	const plain = document.querySelector('textarea')!;
	plain.focus();
	plain.value = 'Zutaten:\n\n- Mehl\n';
	plain.setSelectionRange(8, 8);
	plain.dispatchEvent(new InputEvent('input', { bubbles: true }));
	await editorOpen();
	await userEvent.keyboard(' (für 2)');
	await expect.poll(saved).toEqual(['Zutaten: (für 2)\n\n- Mehl']);
	form.remove();

	await openForm('');
	const typed = document.querySelector('textarea')!;
	typed.focus();
	typed.value = '**Zutaten:**\n';
	typed.dispatchEvent(new InputEvent('input', { bubbles: true }));
	await editorOpen();
	expect(saved()).toEqual(['**Zutaten:**\n']);
	await userEvent.keyboard('Mehl');
	await expect.poll(saved).toEqual(['**Zutaten:**\nMehl']);
});

it('gives the focus back to the text when the link row closes', async () => {
	await openForm('Mehl');
	await editorOpen();
	await tool('link').click();
	await expect.element(page.getByLabelText(f.notesLink)).toHaveFocus();
	await tool('link').click();
	await expect.element(field).toHaveFocus();
});

it('stores what is typed and formatted as markdown', async () => {
	await openForm('');
	await editorOpen();
	await page.getByText(f.notes, { exact: true }).click();
	await tool('heading').click();
	await userEvent.keyboard('Brühe{Enter}');
	await tool('bulletList').click();
	await userEvent.keyboard('Salz & Pfeffer <frisch>{Enter}');
	await tool('bold').click();
	await expect.element(tool('bold')).toHaveAttribute('aria-pressed', 'true');
	await userEvent.keyboard(
		'viel Dill{Enter}{Enter}Zeile{Shift>}{Enter}{/Shift}- kein Punkt{Enter}'
	);
	await tool('link').click();
	await page.getByLabelText(f.notesLink).fill('kein link');
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByText(de.meals.errors.url)).toBeVisible();
	await page.getByLabelText(f.notesLink).fill('example.com/a_b');
	await userEvent.keyboard('{Enter}');
	await expect
		.poll(saved)
		.toEqual([
			'## Brühe\n\n- Salz & Pfeffer \\<frisch\\>\n- **viel Dill**\n\nZeile\n\\- kein Punkt\n\n[https://example.com/a_b](https://example.com/a_b)'
		]);
});

it.each([
	['a table', '| Mehl |\n| --- |\n| 200 g |'],
	['HTML', 'Erst <b>rühren</b>'],
	['an image', '![Kuchen](https://example.com/k.jpg)'],
	['a heading the editor would cut', 'Teig\nund Belag\n---\nKneten'],
	['deep nesting', '>'.repeat(20_000)]
])('keeps %s in the plain field', async (_, notes) => {
	await openForm(notes);
	// Long enough for the editor to load, had it been asked for.
	await import('./notes-editor.svelte');
	await new Promise((resolve) => setTimeout(resolve, 100));
	await expect.element(field).toHaveValue(notes);
	expect(saved()).toEqual([notes]);
});

it('marks a refused text at the editor', async () => {
	await openForm('Zu lang', 'Fehler');
	await editorOpen();
	await expect.element(field).toHaveAttribute('aria-invalid', 'true');
	await expect.element(field).toHaveAccessibleDescription('Fehler');
	await expect.element(field).toHaveTextContent('Zu lang');
});

/** A paste as the browser reports it. */
function paste(data: Record<string, string>) {
	const clipboardData = new DataTransfer();
	for (const [type, text] of Object.entries(data)) clipboardData.setData(type, text);
	const event = new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true });
	field.element().dispatchEvent(event);
}

it('pastes markdown as formatting, into the text at the cursor', async () => {
	await openForm('Vorher');
	await editorOpen();
	await field.click();
	await userEvent.keyboard('{End}{Enter}');
	paste({
		'text/plain':
			'## Teig\r\n- 200 g **Mehl**\r\n  - gesiebt\r\n1. Kneten\r\n\r\n[Video](https://example.com/v)'
	});
	await userEvent.keyboard(' ansehen');
	await expect
		.poll(saved)
		.toEqual([
			'Vorher\n\n## Teig\n\n- 200 g **Mehl**\n  - gesiebt\n\n1. Kneten\n\n[Video](https://example.com/v) ansehen'
		]);
});

it('keeps headings out of lists, by paste and by button', async () => {
	await openForm('- Mehl');
	await editorOpen();
	await field.click();
	await userEvent.keyboard('{End}');
	paste({ 'text/html': '<p>, Salz</p><h2>Teig</h2>' });
	await expect.poll(saved).toEqual(['- Mehl, Salz\n\n## Teig']);
	form.remove();

	await openForm('- Mehl\n\n  Teig');
	await editorOpen();
	getSelection()?.selectAllChildren(field.element().querySelector('p:last-child')!);
	await tool('heading').click();
	await expect.poll(saved).toEqual(['- Mehl\n\n## Teig']);
});

it('makes only the line with the cursor a heading, without line breaks in it', async () => {
	await openForm('Zutaten\n200 g Mehl\n2 Eier');
	await editorOpen();
	getSelection()?.collapse(field.element().querySelector('p')!.firstChild, 3);
	await tool('heading').click();
	await expect.poll(saved).toEqual(['## Zutaten\n\n200 g Mehl\n2 Eier']);
	await userEvent.keyboard('{End}{Shift>}{Enter}{/Shift}für 2');
	await expect.poll(saved).toEqual(['## Zutaten\n\nfür 2\n\n200 g Mehl\n2 Eier']);
});

it('pastes a table as typed, and the formatted version where there is one', async () => {
	await openForm('');
	await editorOpen();
	await field.click();
	const table = ['## Mengen', '| Mehl | Wasser |', '| --- | --- |', '| 200 g | 1 l |'];
	paste({ 'text/plain': table.join('\n') });
	await expect.poll(() => field.element().textContent).toBe(table.join(''));

	await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
	paste({ 'text/plain': '# Nein', 'text/html': '<p><em>Ja</em></p>' });
	await expect.poll(saved).toEqual(['*Ja*']);
});

it('pastes the plain version of a table, whose cells would run together', async () => {
	await openForm('');
	await editorOpen();
	await field.click();
	paste({
		'text/plain': 'Mehl\t200 g\nWasser\t1 l',
		'text/html':
			'<table><tr><td>Mehl</td><td>200 g</td></tr><tr><td>Wasser</td><td>1 l</td></tr></table>'
	});
	await expect.poll(() => field.element().textContent).toBe('Mehl\t200 gWasser\t1 l');
	await expect.poll(saved).toEqual(['Mehl\t200 g\n\nWasser\t1 l']);
});
