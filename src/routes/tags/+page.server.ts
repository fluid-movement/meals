import { fail } from '@sveltejs/kit';
import { categoryIdOf } from '#lib/category-choice.ts';
import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import {
	createCategory,
	deleteCategory,
	deleteTag,
	listCategories,
	listTags,
	mergeCategories,
	mergeTags,
	renameCategory,
	suggestDuplicates,
	updateTag,
	type UpdateResult
} from '#lib/server/tags.ts';
import { de } from '#lib/i18n/de.ts';
import type { Actions, PageServerLoad } from './$types';

const e = de.tags.errors;

export const load: PageServerLoad = async ({ locals }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const tags = await listTags(db, householdId);
	const suggestions = suggestDuplicates(tags).map((s) => ({
		a: s.a.id,
		b: s.b.id,
		reason: s.reason
	}));
	return { tags, categories: await listCategories(db, householdId), suggestions };
};

async function read(request: Request) {
	const form = await request.formData();
	const text = (name: string) => {
		const value = form.get(name);
		return typeof value === 'string' ? value : '';
	};
	return { text };
}

const notFound = () => fail(404, { error: e.notFound });

/** For the two forms with a name field: a refused name is shown there. */
function respond(result: UpdateResult) {
	if (result.ok) return { ok: true };
	if (result.reason === 'name_taken') return fail(409, { errors: { name: e.conflict } });
	if (result.reason === 'blank') return fail(400, { errors: { name: e.blank } });
	return notFound();
}

export const actions: Actions = {
	renameTag: async ({ locals, request }) => {
		const { text } = await read(request);
		return respond(
			await updateTag(getDb(), householdIdOf(locals), text('id'), {
				name: text('name'),
				category_id: categoryIdOf(text('category_id'))
			})
		);
	},
	deleteTag: async ({ locals, request }) => {
		const { text } = await read(request);
		if (!(await deleteTag(getDb(), householdIdOf(locals), text('id')))) return notFound();
		return { ok: true };
	},
	mergeTags: async ({ locals, request }) => {
		const { text } = await read(request);
		if (!(await mergeTags(getDb(), householdIdOf(locals), text('source_id'), text('target_id')))) {
			return notFound();
		}
		return { ok: true };
	},
	createCategory: async ({ locals, request }) => {
		const { text } = await read(request);
		if (!(await createCategory(getDb(), householdIdOf(locals), text('name')))) {
			return fail(400, { errors: { name: e.blank } });
		}
		return { ok: true };
	},
	renameCategory: async ({ locals, request }) => {
		const { text } = await read(request);
		return respond(await renameCategory(getDb(), householdIdOf(locals), text('id'), text('name')));
	},
	deleteCategory: async ({ locals, request }) => {
		const { text } = await read(request);
		if (!(await deleteCategory(getDb(), householdIdOf(locals), text('id')))) return notFound();
		return { ok: true };
	},
	mergeCategories: async ({ locals, request }) => {
		const { text } = await read(request);
		if (
			!(await mergeCategories(getDb(), householdIdOf(locals), text('source_id'), text('target_id')))
		) {
			return notFound();
		}
		return { ok: true };
	}
};
