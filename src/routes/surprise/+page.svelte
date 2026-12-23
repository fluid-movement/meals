<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import AssignSheet from '#lib/components/assign-sheet.svelte';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import FilterPanel from '#lib/components/app/filter-panel.svelte';
	import MealThumb from '#lib/components/app/meal-thumb.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { urlFilters } from '#lib/url-filters.svelte.ts';
	import { clientToday } from '#lib/client-today.svelte.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import { de } from '#lib/i18n/de.ts';
	import { isFiltered } from '#lib/search-filters.ts';
	import { pickWeighted } from '#lib/suggest.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const today = clientToday(() => data.today);

	// The pool is the scored list; open requests (unscored) only fill in when nothing is scored.
	const pool = $derived(
		data.scored.length > 0 ? data.scored : data.requested.map((m) => ({ ...m, weight: 1 }))
	);

	let pickedId = $state<string | null>(null);
	const picked = $derived(pool.find((m) => m.id === pickedId) ?? null);

	function roll() {
		const others = pool.filter((m) => m.id !== pickedId);
		// Reroll avoids repeating the same meal while there is an alternative.
		pickedId = pickWeighted(others.length > 0 ? others : pool, Math.random)?.id ?? null;
	}

	// The controls show the requested filters at once; the pool comes from `data`.
	const filters = urlFilters('/surprise', () => data.filters, {
		onchange: () => (pickedId = null)
	});

	// This page has no text control, so a `q` in the URL does not count as an active filter.
	const active = $derived(isFiltered({ ...filters.current, q: '' }));
	// The library is empty (not just filtered away) when nothing exists without a filter. Asks the
	// loaded filters, which belong to the pool, not the requested ones.
	const libraryEmpty = $derived(!isFiltered({ ...data.filters, q: '' }) && pool.length === 0);

	const actionUrl = (name: string) => `${page.url.search ? `${page.url.search}&` : '?'}/${name}`;

	let assignOpen = $state(false);
</script>

<svelte:head>
	<title>{de.suggest.surpriseTitle} · {de.app.name}</title>
</svelte:head>

<PageHeader title={de.suggest.surpriseTitle} subtitle={de.suggest.surpriseSubtitle} />

{#if libraryEmpty}
	<EmptyState icon={icons.meal} title={de.suggest.emptyTitle} text={de.suggest.emptyText}>
		<div class="flex flex-wrap justify-center gap-2">
			<Button href={resolve('/meals/new')}>
				{de.suggest.create}
			</Button>
			<Button href={resolve('/settings/data')} variant="secondary">
				{de.suggest.import}
			</Button>
		</div>
	</EmptyState>
{:else}
	<section class="mb-6 flex flex-col items-center gap-4 rounded-3xl border bg-card p-6 text-center">
		{#if pool.length === 0}
			<p class="text-muted-foreground">{de.suggest.surpriseNone}</p>
		{:else if !picked}
			<div class="bob text-primary" aria-hidden="true">
				<icons.surprise aria-hidden="true" class="size-16 shrink-0" />
			</div>
			<Button class="px-8" onclick={roll}>
				{de.suggest.pick}
			</Button>
		{:else}
			<MealThumb image={picked.image} size="lg" />
			<h2 class="font-display text-2xl font-semibold" aria-live="polite">
				{picked.name}
			</h2>
			<div class="flex flex-wrap justify-center gap-2">
				<Button onclick={() => (assignOpen = true)}>
					<icons.schedule data-icon="inline-start" aria-hidden="true" />
					{de.suggest.accept}
				</Button>
				<Button variant="secondary" onclick={roll}>
					<icons.surprise data-icon="inline-start" aria-hidden="true" />
					{de.suggest.reroll}
				</Button>
			</div>
		{/if}
	</section>

	<div class="flex flex-col gap-5">
		<FilterPanel
			{filters}
			tags={data.tags}
			categories={data.categories}
			{active}
			labels={de.suggest}
			enterkeyhint="search"
		/>
	</div>
{/if}

{#if picked}
	<AssignSheet
		bind:open={assignOpen}
		title={de.suggest.acceptTitle}
		description={picked.name}
		submitLabel={de.suggest.accept}
		action={actionUrl('plan')}
		fields={{ meal_id: picked.id }}
		today={today.current}
		cooks={data.cooks}
		success={de.suggest.accepted}
		onsuccess={() => (pickedId = null)}
	/>
{/if}
