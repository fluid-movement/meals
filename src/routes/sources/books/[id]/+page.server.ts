import { error } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { getBook } from '#lib/server/books.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { listMeals } from '#lib/server/search.ts';
import { de } from '#lib/i18n/de.ts';
import { emptyFilters } from '#lib/search-filters.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const book = await getBook(db, householdId, params.id);
	if (!book) error(404, de.sources.errors.notFound);
	return {
		book: { title: book.title, author: book.author },
		meals: await listMeals(db, householdId, emptyFilters, null, { book_id: book.id })
	};
};
