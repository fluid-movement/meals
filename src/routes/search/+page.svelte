<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import AssignSheet from '#lib/components/assign-sheet.svelte';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import LikeButton from '#lib/components/meals/like-button.svelte';
	import MealListItem from '#lib/components/meals/meal-list-item.svelte';
	import RequestButton from '#lib/components/meals/request-button.svelte';
	import TagChip from '#lib/components/search/tag-chip.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { debouncedUrlInputs } from '#lib/debounced-url-inputs.svelte.ts';
	import { clientToday } from '#lib/client-today.svelte.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import EffortIndicator from '#lib/components/meals/effort-indicator.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import {
		emptyFilters,
		serializeSearchFilters,
		tagStateOf,
		withTagState,
		type SearchFilters,
		type TagState
	} from '#lib/search-filters.ts';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const today = clientToday(() => data.today);

	// Text and minutes are edited locally and applied after a short pause (Enter applies at once);
	// everything else applies at once. The URL is the source of truth, so a search can be
	// bookmarked or shared, and the inputs follow it when it changes.
	const inputs = debouncedUrlInputs(
		() => ({
			q: data.filters.q,
			maxMinutes: data.filters.maxMinutes ? String(data.filters.maxMinutes) : ''
		}),
		({ q, maxMinutes }) => {
			const minutes = Number(maxMinutes);
			apply({
				...data.filters,
				q,
				maxMinutes: Number.isInteger(minutes) && minutes > 0 ? minutes : null
			});
		}
	);

	function apply(filters: SearchFilters) {
		const query = serializeSearchFilters(filters).toString();
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- same page, only the query changes
		void goto(`${resolve('/search')}${query ? `?${query}` : ''}`, {
			replace: true,
			reset: false
		});
	}

	function reset() {
		inputs.set({ q: '', maxMinutes: '' });
		apply(emptyFilters);
	}

	const groups = $derived(
		[
			...data.categories.map((c) => ({ key: c.id, label: c.name })),
			{ key: null, label: de.tags.picker.uncategorized }
		]
			.map((g) => ({
				...g,
				tags: data.tags.filter((tag) =>
					g.key === null
						? !data.categories.some((c) => c.id === tag.category_id)
						: tag.category_id === g.key
				)
			}))
			.filter((g) => g.tags.length > 0)
	);

	const active = $derived(
		!!data.filters.q ||
			data.filters.inc.length > 0 ||
			data.filters.exc.length > 0 ||
			data.filters.maxMinutes !== null ||
			data.filters.effort !== null ||
			data.filters.liked
	);

	// Form actions keep the current filters in the URL while posting.
	const actionUrl = (name: string) => `${page.url.search ? `${page.url.search}&` : '?'}/${name}`;

	let assignOpen = $state(false);
	let assignId = $state<string | null>(null);
	const assigning = $derived(data.meals.find((m) => m.id === assignId) ?? null);

	const chip =
		'press inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full border px-4 text-base transition-colors';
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
			class="h-12 min-w-0 text-base"
		/>
	</div>

	{#if groups.length > 0}
		<fieldset class="flex flex-col gap-3">
			<legend class="inline-flex items-center gap-1.5 font-medium">
				<icons.tag aria-hidden="true" class="size-4 shrink-0" />{de.search.tags}
			</legend>
			<p class="text-sm text-muted-foreground">{de.search.tagsHint}</p>
			{#each groups as group (group.key)}
				<div class="flex flex-col gap-2">
					<h2 class="text-sm font-medium text-muted-foreground">{group.label}</h2>
					<div class="flex flex-wrap gap-2">
						{#each group.tags as tag (tag.id)}
							<TagChip
								name={tag.name}
								state={tagStateOf(data.filters, tag.id)}
								onchange={(state: TagState) => apply(withTagState(data.filters, tag.id, state))}
							/>
						{/each}
					</div>
				</div>
			{/each}
		</fieldset>
	{/if}

	<div class="flex flex-col gap-2">
		<label for="search-minutes" class="inline-flex items-center gap-1.5 font-medium">
			<icons.time aria-hidden="true" class="size-4 shrink-0" />{de.search.maxMinutes}
		</label>
		<Input
			id="search-minutes"
			type="number"
			inputmode="numeric"
			min="1"
			bind:value={inputs.values.maxMinutes}
			oninput={inputs.typed}
			onkeydown={inputs.onenter}
			class="h-12 w-40 text-base"
		/>
		<p class="text-sm text-muted-foreground">{de.search.maxMinutesHint}</p>
	</div>

	<fieldset class="flex flex-col gap-2">
		<legend class="mb-1 inline-flex items-center gap-1.5 font-medium">
			<icons.effort aria-hidden="true" class="size-4 shrink-0" />{de.search.effort}
		</legend>
		<div class="flex flex-wrap gap-2">
			<button
				type="button"
				class={cn(
					chip,
					data.filters.effort === null ? 'border-primary bg-primary/15' : 'hover:bg-muted'
				)}
				aria-pressed={data.filters.effort === null}
				onclick={() => apply({ ...data.filters, effort: null })}
			>
				{de.search.effortAny}
			</button>
			{#each [1, 2, 3] as level (level)}
				<button
					type="button"
					class={cn(
						chip,
						data.filters.effort === level ? 'border-primary bg-primary/15' : 'hover:bg-muted'
					)}
					aria-pressed={data.filters.effort === level}
					onclick={() => apply({ ...data.filters, effort: level })}
				>
					<EffortIndicator {level} decorative />
					{de.meals.effort[level as 1 | 2 | 3]}
				</button>
			{/each}
		</div>
	</fieldset>

	<div class="flex flex-wrap items-center gap-2">
		<button
			type="button"
			class={cn(chip, data.filters.liked ? 'border-primary bg-primary/15' : 'hover:bg-muted')}
			aria-pressed={data.filters.liked}
			onclick={() => apply({ ...data.filters, liked: !data.filters.liked })}
		>
			<icons.like aria-hidden="true" class="size-4 shrink-0" />
			{de.search.liked}
		</button>
		{#if active}
			<Button
				type="button"
				variant="ghost"
				class="press h-11 rounded-full px-4 text-base"
				onclick={reset}
			>
				{de.search.reset}
			</Button>
		{/if}
	</div>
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
			<li class="flex items-stretch gap-2">
				<MealListItem {meal} />
				<LikeButton
					mealId={meal.id}
					liked={meal.liked}
					class="h-full min-h-12"
					action={actionUrl('toggleLike')}
				/>
				<RequestButton mealId={meal.id} class="h-full" action={actionUrl('request')} />
				<button
					type="button"
					class="press flex h-full min-h-12 min-w-12 shrink-0 items-center justify-center rounded-full px-3 text-base text-muted-foreground transition-colors hover:text-primary"
					aria-label={de.search.assign}
					onclick={() => {
						assignId = meal.id;
						assignOpen = true;
					}}
				>
					<icons.schedule aria-hidden="true" class="size-6" />
				</button>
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
