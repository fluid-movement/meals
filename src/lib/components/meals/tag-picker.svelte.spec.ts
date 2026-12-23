// The tag cloud of the meal form: what a tap, Enter and a submit post as picked tags.
import { afterEach, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { de, t } from '#lib/i18n/de.ts';
import TagPicker from './tag-picker.svelte';

const p = de.tags.picker;
const fast = { id: 't1', name: 'Schnell', category_id: null, aliases: ['Fix'] };
const cheese = { id: 't2', name: 'Käse', category_id: 'c1', aliases: [] };
const tags = [cheese, fast];
const categories = [{ id: 'c1', name: 'Küche' }];
const posted = ({ id, name, category_id }: typeof fast | typeof cheese) => ({
	id,
	name,
	category_id
});
let form: HTMLFormElement;

afterEach(() => form.remove());

async function renderPicker(props: Partial<Record<'selected' | 'suggested', unknown[]>> = {}) {
	form = document.body.appendChild(document.createElement('form'));
	return render(TagPicker, {
		target: form,
		props: { selected: [], tags, categories, ...props } as never
	});
}

// What enhance and a native submit read.
const submitted = () =>
	new FormData(form).getAll('tag').map((tag) => JSON.parse(tag as string) as unknown);
const field = () => page.getByLabelText(p.newLabel);
/** A tag of the cloud. The matches under the field are in their own list. */
const cloud = (name: string) =>
	page.getByRole('group', { name: /./ }).getByRole('button', { name, exact: true });
const matches = () => page.getByRole('list', { name: p.matches });
const createIn = (name: string) =>
	page.getByRole('group', { name: p.createIn }).getByRole('button', { name });

it('selects and deselects a tag of the cloud by tap', async () => {
	await renderPicker();
	await cloud('Schnell').click();
	await expect.element(cloud('Schnell')).toHaveAttribute('aria-pressed', 'true');
	expect(submitted()).toEqual([posted(fast)]);
	await cloud('Schnell').click();
	await expect.element(cloud('Schnell')).toHaveAttribute('aria-pressed', 'false');
	expect(submitted()).toEqual([]);
});

for (const [text, tag] of [
	['SCHNELL', fast],
	['fix', fast],
	['  kaese ', cheese]
] as const) {
	it(`selects the existing tag for "${text}" by Enter and on submit`, async () => {
		await renderPicker();
		await field().fill(text);
		await expect.element(page.getByText(p.createIn)).not.toBeInTheDocument();
		await userEvent.keyboard('{Enter}');
		await expect.element(field()).toHaveValue('');
		expect(submitted()).toEqual([posted(tag)]);
		await cloud(tag.name).click();
		await field().fill(text);
		expect(submitted()).toEqual([posted(tag)]);
	});
}

it('offers matches under the field, and a tap selects and keeps the focus there', async () => {
	await renderPicker();
	await field().fill('chn');
	await matches().getByRole('button', { name: 'Schnell' }).click();
	await expect.element(field()).toHaveValue('');
	await expect.element(field()).toHaveFocus();
	await expect.element(matches()).not.toBeInTheDocument();
	expect(submitted()).toEqual([posted(fast)]);
});

it('creates a tag in a category, and does not post it once tapped off', async () => {
	await renderPicker();
	await field().fill('  Scharf ');
	await createIn('Küche').click();
	await expect.element(cloud('Scharf')).toHaveAttribute('aria-pressed', 'true');
	await expect
		.element(page.getByRole('group', { name: 'Küche' }).getByText('Scharf'))
		.toBeVisible();
	await expect.element(field()).toHaveFocus();
	expect(submitted()).toEqual([{ id: null, name: 'Scharf', category_id: 'c1' }]);
	await cloud('Scharf').click();
	await expect.element(cloud('Scharf')).toHaveAttribute('aria-pressed', 'false');
	expect(submitted()).toEqual([]);
});

it('counts text left in the field as a new tag without a category, and nothing if blank', async () => {
	await renderPicker();
	await field().fill('   ');
	expect(submitted()).toEqual([]);
	await field().fill('Scharf');
	expect(submitted()).toEqual([{ id: null, name: 'Scharf', category_id: null }]);
	expect(submitted()).toHaveLength(1);
});

it('keeps a selected new tag of a refused save in the cloud', async () => {
	const tag = { id: null, name: 'Scharf', category_id: 'c1' };
	await renderPicker({ selected: [tag] });
	await cloud('Scharf').click();
	await cloud('Scharf').click();
	expect(submitted()).toEqual([tag]);
});

it('shows an accepted suggestion once after it is tapped off', async () => {
	await renderPicker({
		suggested: [{ id: null, name: 'Scharf', category_id: null }, posted(fast)]
	});
	const offer = (name: string) =>
		page.getByRole('button', { name: t('tags.picker.accept', { name }) });
	for (const name of ['Scharf', 'Schnell']) {
		await offer(name).click();
		await page.getByRole('button', { name, exact: true }).click();
		await expect.element(offer(name)).not.toBeInTheDocument();
		await expect.element(page.getByRole('button', { name, exact: true })).toBeVisible();
	}
	expect(submitted()).toEqual([]);
});

it('keeps a selected tag that was deleted meanwhile', async () => {
	const view = await renderPicker({ selected: [posted(fast)] });
	await view.rerender({ tags: [cheese] });
	await expect.element(cloud('Schnell')).toHaveAttribute('aria-pressed', 'true');
	expect(submitted()).toEqual([posted(fast)]);
});
