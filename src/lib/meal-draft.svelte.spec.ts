import { afterEach, expect, it, vi } from 'vitest';
import { keepMealDraft, takeMealDraft } from './meal-draft.ts';

afterEach(() => {
	vi.restoreAllMocks();
	sessionStorage.clear();
});

const tag = { id: null, name: 'Scharf', category_id: 'c1' };

function mealForm() {
	const form = new FormData();
	form.append('name', 'Linsensuppe');
	form.append('url', 'https://a.example');
	form.append('url', 'https://b.example');
	form.append('effort', '2');
	form.append('book_id', 'b1');
	form.append('book_page', '12');
	form.append('tag', JSON.stringify(tag));
	return form;
}

it('hands the input back once, and only to the same address', () => {
	keepMealDraft('/meals/new?name=a', mealForm());
	expect(takeMealDraft('/meals/new')).toBeNull();
	expect(takeMealDraft('/meals/m1/edit')).toBeNull();

	const draft = takeMealDraft('/meals/new?name=a');
	expect(draft?.values).toMatchObject({
		name: 'Linsensuppe',
		urls: ['https://a.example', 'https://b.example'],
		effort: '2',
		book_id: 'b1',
		book_page: '12',
		notes: ''
	});
	expect(draft?.picked).toEqual([tag]);
	expect(takeMealDraft('/meals/new?name=a')).toBeNull();
});

it('does not throw when the storage refuses', () => {
	vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
		throw new DOMException('full', 'QuotaExceededError');
	});
	expect(() => keepMealDraft('/meals/new', mealForm())).not.toThrow();
	expect(takeMealDraft('/meals/new')).toBeNull();
});
