import { fail } from '@sveltejs/kit';
import { categoryIdOf } from '#lib/category-choice.ts';
import { getDb } from '#lib/server/app.ts';
import { formText } from '#lib/server/form.ts';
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
import { tagNameError } from '#lib/meal-schema.ts';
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
	return { text: (name: string) => formText(form, name) };
}

const notFound = () => fail(404, { error: e.notFound });
const badName = (message: string) => fail(400, { errors: { name: message } });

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
		const name = text('name');
		const tooLong = tagNameError(name);
		if (tooLong) return badName(tooLong);
		return respond(
			await updateTag(getDb(), householdIdOf(locals), text('id'), {
				name,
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
		const name = text('name');
		const tooLong = tagNameError(name);
		if (tooLong) return badName(tooLong);
		if (!(await createCategory(getDb(), householdIdOf(locals), name))) return badName(e.blank);
		return { ok: true };
	},
	renameCategory: async ({ locals, request }) => {
		const { text } = await read(request);
		const name = text('name');
		const tooLong = tagNameError(name);
		if (tooLong) return badName(tooLong);
		return respond(await renameCategory(getDb(), householdIdOf(locals), text('id'), name));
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
