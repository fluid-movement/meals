import { fail } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import {
	createBook,
	deleteBook,
	listBooks,
	updateBook,
	type BookInput,
	type BookResult
} from '#lib/server/books.ts';
import { formText } from '#lib/server/form.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { listWebsites } from '#lib/server/websites.ts';
import { de } from '#lib/i18n/de.ts';
import { bookAuthorError, bookTitleError } from '#lib/meal-schema.ts';
import type { Actions, PageServerLoad } from './$types';

const e = de.sources.errors;

export const load: PageServerLoad = async ({ locals }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const [books, websites] = await Promise.all([
		listBooks(db, householdId),
		listWebsites(db, householdId)
	]);
	return { books, websites };
};

const notFound = () => fail(404, { error: e.notFound });

/** Reads and checks the two typed fields, then saves them. */
async function saveBook(form: FormData, save: (input: BookInput) => Promise<BookResult>) {
	const input = { title: formText(form, 'title'), author: formText(form, 'author') };
	const errors = { title: bookTitleError(input.title), author: bookAuthorError(input.author) };
	if (errors.title || errors.author) return fail(400, { errors });
	const result = await save(input);
	if (result.ok) return { ok: true };
	if (result.reason === 'title_taken') return fail(409, { errors: { title: e.conflict } });
	if (result.reason === 'blank') return fail(400, { errors: { title: e.blank } });
	return notFound();
}

export const actions: Actions = {
	createBook: async ({ locals, request }) =>
		saveBook(await request.formData(), (input) =>
			createBook(getDb(), householdIdOf(locals), input)
		),
	updateBook: async ({ locals, request }) => {
		const form = await request.formData();
		return saveBook(form, (input) =>
			updateBook(getDb(), householdIdOf(locals), formText(form, 'id'), input)
		);
	},
	deleteBook: async ({ locals, request }) => {
		const id = formText(await request.formData(), 'id');
		if (!(await deleteBook(getDb(), householdIdOf(locals), id))) return notFound();
		return { ok: true };
	}
};
