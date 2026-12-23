<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import AssignSheet from '#lib/components/assign-sheet.svelte';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import FilterPanel from '#lib/components/app/filter-panel.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import ArchiveDialog from '#lib/components/meals/archive-dialog.svelte';
	import LikeButton from '#lib/components/meals/like-button.svelte';
	import MealListItem from '#lib/components/meals/meal-list-item.svelte';
	import MealRowMenu from '#lib/components/meals/meal-row-menu.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { icons } from '#lib/components/app/icons.ts';
	import { clientToday } from '#lib/client-today.svelte.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { chip } from '#lib/components/app/chip.ts';
	import { filterCount, isFiltered, withTagState } from '#lib/search-filters.ts';
	import { submitForm } from '#lib/submit-form.ts';
	import { urlFilters } from '#lib/url-filters.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const today = clientToday(() => data.today);

	// The controls show the requested filters at once; the list and its texts come from `data`.
	const filters = urlFilters('/meals', () => data.filters);
	const { inputs } = filters;
	const count = $derived(filterCount(filters.current));
	// The tags that filter the list, to be seen and removed also while the filters are closed.
	const tagFilters = $derived(
		data.tags
			.map((tag) => ({ ...tag, excluded: filters.current.exc.includes(tag.id) }))
			.filter((tag) => tag.excluded || filters.current.inc.includes(tag.id))
	);

	const archived = $derived(data.filters.archived);
	const filtered = $derived(isFiltered(data.filters));

	// Form actions keep the current filters in the URL while posting.
	const actionUrl = (name: string) => `${page.url.search ? `${page.url.search}&` : '?'}/${name}`;

	let filterButton = $state<HTMLButtonElement | null>(null);

	/** A removed filter chip hands the focus on: to the next one, else the one before. */
	function removeTagFilter(button: HTMLElement, id: string) {
		const item = button.parentElement!;
		const neighbour = item.nextElementSibling ?? item.previousElementSibling;
		(neighbour?.querySelector('button') ?? filterButton)?.focus({ preventScroll: true });
		filters.change((f) => withTagState(f, id, 'neutral'));
	}

	let assignOpen = $state(false);
	let archiveOpen = $state(false);
	// A copy, not a lookup: a refresh that drops the meal from the list must not close the sheet.
	let chosen = $state.raw<{ id: string; name: string } | null>(null);
</script>

<svelte:head>
	<title>{archived ? de.meals.archiveTitle : de.meals.title} · {de.app.name}</title>
</svelte:head>

<PageHeader
	title={archived ? de.meals.archiveTitle : de.meals.title}
	subtitle={archived ? de.meals.archiveSubtitle : de.meals.subtitle}
>
	{#snippet actions()}
		{#if !archived}
			<Button href={resolve('/meals/new')}>
				<icons.add data-icon="inline-start" aria-hidden="true" />
				{de.meals.newShort}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

<form
	role="search"
	class="mb-4 flex flex-col gap-3"
	onsubmit={(e) => {
		e.preventDefault();
		inputs.flush();
	}}
>
	<label for="search-q" class="sr-only">{de.search.label}</label>
	<Input
		id="search-q"
		name="q"
		type="search"
		bind:value={inputs.values.q}
		oninput={inputs.typed}
		onkeydown={inputs.onenter}
		enterkeyhint="search"
		placeholder={de.search.placeholder}
		autocomplete="off"
		class="min-w-0"
	/>

	<Collapsible.Root>
		<div class="flex items-center gap-2">
			<Collapsible.Trigger
				bind:ref={filterButton}
				class="group flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-card border bg-card px-4 text-left font-medium outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
			>
				<icons.filter aria-hidden="true" class="size-5 shrink-0" />
				{de.search.filters}
				{#if count > 0}<Badge>{t('search.activeFilters', { n: count })}</Badge>{/if}
				<icons.expand
					aria-hidden="true"
					class="ml-auto size-5 shrink-0 transition-transform group-data-[state=open]:rotate-180"
				/>
			</Collapsible.Trigger>
			{#if count > 0 || isFiltered(filters.current)}
				<Button type="button" variant="ghost" class="shrink-0" onclick={filters.reset}>
					{de.search.reset}
				</Button>
			{/if}
		</div>
		{#if tagFilters.length > 0}
			<ul class="flex flex-wrap gap-2 pt-3" aria-label={de.search.tagFilters}>
				{#each tagFilters as tag (tag.id)}
					<li class="max-w-full">
						<button
							type="button"
							class={[
								chip,
								'max-w-full wrap-anywhere',
								tag.excluded
									? 'border-destructive bg-destructive/10 line-through hover:bg-destructive/10'
									: 'border-primary bg-primary/15 hover:bg-primary/15'
							]}
							aria-label={t(tag.excluded ? 'search.removeExclude' : 'search.removeInclude', {
								name: tag.name
							})}
							onclick={(e) => removeTagFilter(e.currentTarget, tag.id)}
						>
							{#if tag.excluded}
								<icons.exclude aria-hidden="true" class="size-4 shrink-0" />
							{/if}
							{tag.name}
							<icons.remove aria-hidden="true" class="size-4 shrink-0" />
						</button>
					</li>
				{/each}
			</ul>
		{/if}
		<Collapsible.Content class="flex flex-col gap-5 pt-4 pb-2">
			<FilterPanel
				{filters}
				tags={data.tags}
				categories={data.categories}
				labels={de.search}
				groupHeadings
			/>
		</Collapsible.Content>
	</Collapsible.Root>
</form>

<p class="mb-3 text-sm text-muted-foreground" aria-live="polite">
	{data.meals.length === 1
		? de.search.resultCountOne
		: t('search.resultCount', { n: data.meals.length })}
</p>

{#if data.meals.length === 0}
	{#if filtered}
		<EmptyState icon={icons.search} title={de.search.emptyTitle} text={de.search.emptyText} />
	{:else if archived}
		<EmptyState
			icon={icons.archive}
			title={de.meals.emptyArchiveTitle}
			text={de.meals.emptyArchiveText}
		/>
	{:else}
		<EmptyState icon={icons.meal} title={de.meals.emptyTitle} text={de.meals.emptyText}>
			<Button href={resolve('/meals/new')}>
				{de.meals.new}
			</Button>
		</EmptyState>
	{/if}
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
						{#if meal.archived_at}
							<form
								method="POST"
								action={actionUrl('restore')}
								class="flex"
								{@attach submitForm({ success: de.meals.restored })}
							>
								<input type="hidden" name="id" value={meal.id} />
								<Button type="submit" variant="secondary" class="min-w-11 px-3">
									<icons.restore aria-hidden="true" class="size-5" />
									<span class="sr-only sm:not-sr-only">{de.meals.restore}</span>
								</Button>
							</form>
						{:else}
							<MealRowMenu
								mealId={meal.id}
								name={meal.name}
								requestAction={actionUrl('request')}
								onassign={() => {
									chosen = meal;
									assignOpen = true;
								}}
								onarchive={() => {
									chosen = meal;
									archiveOpen = true;
								}}
							/>
						{/if}
					{/snippet}
				</MealListItem>
			</li>
		{/each}
	</ul>
	{#if filtered && data.meals.length >= data.limit}
		<p class="mt-4 text-sm text-muted-foreground">{t('search.limited', { n: data.limit })}</p>
	{/if}
{/if}

{#if chosen}
	<AssignSheet
		bind:open={assignOpen}
		title={de.search.assignTitle}
		description={chosen.name}
		submitLabel={de.search.assign}
		action={actionUrl('plan')}
		fields={{ meal_id: chosen.id }}
		today={today.current}
		cooks={data.cooks}
		success={de.search.assigned}
	/>
	<ArchiveDialog
		bind:open={archiveOpen}
		mealId={chosen.id}
		name={chosen.name}
		action={actionUrl('archive')}
	/>
{/if}
