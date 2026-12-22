// Text typed under "Neuer Tag" must be saved without a tap on "Hinzufügen".
import { afterEach, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de } from '#lib/i18n/de.ts';
import TagPicker from './tag-picker.svelte';

const p = de.tags.picker;
const existing = { id: 't1', name: 'Schnell', category_id: null };
let form: HTMLFormElement;

afterEach(() => form.remove());

async function renderPicker() {
	form = document.body.appendChild(document.createElement('form'));
	await render(TagPicker, {
		target: form,
		props: { selected: [], tags: [existing], categories: [{ id: 'c1', name: 'Küche' }] }
	});
}

// What enhance and a native submit read.
const submitted = () =>
	new FormData(form).getAll('tag').map((tag) => JSON.parse(tag as string) as unknown);

it('submits a typed tag with the chosen category and keeps it as a picked tag', async () => {
	await renderPicker();
	await page.getByLabelText(p.newLabel).fill('  Scharf ');
	await page.getByLabelText(p.category).click();
	await page.getByRole('option', { name: 'Küche' }).click();

	const tag = { id: null, name: 'Scharf', category_id: 'c1' };
	expect(submitted()).toEqual([tag]);
	await expect.element(page.getByLabelText(p.newLabel)).toHaveValue('');
	expect(submitted()).toEqual([tag]);
});

it('submits the existing tag for a matching name, once', async () => {
	await renderPicker();
	await page.getByLabelText(p.newLabel).fill('schnell');
	expect(submitted()).toEqual([existing]);
	await page.getByLabelText(p.newLabel).fill('SCHNELL');
	expect(submitted()).toEqual([existing]);
});

it('submits nothing for blank text', async () => {
	await renderPicker();
	await page.getByLabelText(p.newLabel).fill('   ');
	expect(submitted()).toEqual([]);
});
