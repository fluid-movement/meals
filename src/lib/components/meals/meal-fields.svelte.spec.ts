// The cookbook of the meal form: what it posts, and what it offers when a book is gone.
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de } from '#lib/i18n/de.ts';
import MealFields from './meal-fields.svelte';

const f = de.meals.fields;
const books = [
	{ id: 'b1', title: 'Ofen' },
	{ id: 'b2', title: 'Suppen' }
];
const values = (book_id: string) => ({
	name: 'Auflauf',
	urls: [],
	book_id,
	book_page: '12',
	notes: '',
	effort: ''
});
const posted = () => document.querySelector<HTMLInputElement>('[name=book_id]')!.value;
const trigger = () => page.getByLabelText(f.book, { exact: true });

it('posts the chosen book, and nothing for "no cookbook"', async () => {
	await render(MealFields, { values: values('b1'), books });
	await expect.element(trigger()).toHaveTextContent('Ofen');
	expect(posted()).toBe('b1');
	await trigger().click();
	await page.getByRole('option', { name: 'Suppen' }).click();
	await expect.poll(posted).toBe('b2');
	await trigger().click();
	await expect.element(page.getByRole('option').first()).toHaveTextContent(f.bookNone);
	await page.getByRole('option').first().click();
	await expect.poll(posted).toBe('');
});

it('does not offer the book of a refused save again', async () => {
	const errors = { book_id: de.meals.errors.bookGone };
	await render(MealFields, { values: values('b1'), books, errors });
	await expect.element(page.getByText(errors.book_id)).toBeVisible();
	await expect.element(trigger()).toHaveTextContent(f.bookNone);
	expect(posted()).toBe('');
});

it('leads to the sources while there are no cookbooks', async () => {
	await render(MealFields, { values: values(''), books: [] });
	await expect
		.element(page.getByRole('link', { name: f.booksAdd }))
		.toHaveAttribute('href', '/sources');
});
