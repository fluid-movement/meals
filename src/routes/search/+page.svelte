<script lang="ts">
	import { page } from '$app/state';
	import AssignSheet from '#lib/components/assign-sheet.svelte';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import FilterPanel from '#lib/components/app/filter-panel.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import LikeButton from '#lib/components/meals/like-button.svelte';
	import MealListItem from '#lib/components/meals/meal-list-item.svelte';
	import MealRowMenu from '#lib/components/meals/meal-row-menu.svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import { urlFilters } from '#lib/url-filters.svelte.ts';
	import { clientToday } from '#lib/client-today.svelte.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { isFiltered } from '#lib/search-filters.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const today = clientToday(() => data.today);

	// The controls show the requested filters at once; results and counts come from `data`.
	const filters = urlFilters('/search', () => data.filters);
	const { inputs } = filters;

	const active = $derived(isFiltered(filters.current));

	// Form actions keep the current filters in the URL while posting.
	const actionUrl = (name: string) => `${page.url.search ? `${page.url.search}&` : '?'}/${name}`;

	let assignOpen = $state(false);
	// A copy, not a lookup: a refresh that drops the meal from the results must not close the sheet.
	let assigning = $state.raw<{ id: string; name: string } | null>(null);
</script>

<svelte:head>
	<title>{de.search.title} · {de.app.name}</title>
</svelte:head>

<PageHeader title={de.search.title} subtitle={de.search.subtitle} />

<form
	role="search"
	class="mb-6 flex flex-col gap-5"
	onsubmit={(e) => {
		e.preventDefault();
		inputs.flush();
	}}
>
	<div class="flex flex-col gap-2">
		<label for="search-q" class="sr-only">{de.search.label}</label>
		<Input
			id="search-q"
			type="search"
			bind:value={inputs.values.q}
			oninput={inputs.typed}
			onkeydown={inputs.onenter}
			enterkeyhint="search"
			placeholder={de.search.placeholder}
			autocomplete="off"
			class="min-w-0"
		/>
	</div>

	<FilterPanel
		{filters}
		tags={data.tags}
		categories={data.categories}
		{active}
		labels={de.search}
		groupHeadings
		enterkeyhint="done"
	/>
</form>

<p class="mb-3 text-sm text-muted-foreground" aria-live="polite">
	{data.meals.length === 1
		? de.search.resultCountOne
		: t('search.resultCount', { n: data.meals.length })}
</p>

{#if data.meals.length === 0}
	<EmptyState icon={icons.search} title={de.search.emptyTitle} text={de.search.emptyText} />
{:else}
	<ul class="flex flex-col gap-3">
		{#each data.meals as meal (meal.id)}
			<li class="flex">
				<MealListItem {meal}>
					{#snippet actions()}
						<LikeButton
							mealId={meal.id}
							name={meal.name}
							liked={meal.liked}
							class="size-11"
							action={actionUrl('toggleLike')}
						/>
						<MealRowMenu
							mealId={meal.id}
							name={meal.name}
							requestAction={actionUrl('request')}
							onassign={() => {
								assigning = { id: meal.id, name: meal.name };
								assignOpen = true;
							}}
						/>
					{/snippet}
				</MealListItem>
			</li>
		{/each}
	</ul>
	{#if data.meals.length >= data.limit}
		<p class="mt-4 text-sm text-muted-foreground">{t('search.limited', { n: data.limit })}</p>
	{/if}
{/if}

{#if assigning}
	<AssignSheet
		bind:open={assignOpen}
		title={de.search.assignTitle}
		description={assigning.name}
		submitLabel={de.search.assign}
		action={actionUrl('plan')}
		fields={{ meal_id: assigning.id }}
		today={today.current}
		cooks={data.cooks}
		success={de.search.assigned}
	/>
{/if}
