<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import AssignSheet from '#lib/components/assign-sheet.svelte';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import TagChip from '#lib/components/search/tag-chip.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { debouncedUrlInputs } from '#lib/debounced-url-inputs.svelte.ts';
	import { clientToday } from '#lib/client-today.svelte.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import EffortIndicator from '#lib/components/meals/effort-indicator.svelte';
	import { de } from '#lib/i18n/de.ts';
	import { isHttpsUrl } from '#lib/meal-schema.ts';
	import {
		emptyFilters,
		serializeSearchFilters,
		tagStateOf,
		withTagState,
		type SearchFilters,
		type TagState
	} from '#lib/search-filters.ts';
	import { pickWeighted } from '#lib/suggest.ts';
	import { cn } from '#lib/utils.js';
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

	// The minutes input follows the URL and is applied after a short pause (Enter applies at once).
	const inputs = debouncedUrlInputs(
		() => ({ maxMinutes: data.filters.maxMinutes ? String(data.filters.maxMinutes) : '' }),
		({ maxMinutes }) => {
			const minutes = Number(maxMinutes);
			apply({
				...data.filters,
				maxMinutes: Number.isInteger(minutes) && minutes > 0 ? minutes : null
			});
		}
	);

	function apply(filters: SearchFilters) {
		pickedId = null;
		const query = serializeSearchFilters(filters).toString();
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- same page, only the query changes
		void goto(`${resolve('/surprise')}${query ? `?${query}` : ''}`, {
			replace: true,
			reset: false
		});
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
		data.filters.inc.length > 0 ||
			data.filters.exc.length > 0 ||
			data.filters.maxMinutes !== null ||
			data.filters.effort !== null ||
			data.filters.liked
	);
	// The library is empty (not just filtered away) when no filter is active and nothing exists.
	const libraryEmpty = $derived(!active && pool.length === 0);

	const actionUrl = (name: string) => `${page.url.search ? `${page.url.search}&` : '?'}/${name}`;

	let assignOpen = $state(false);

	const chip =
		'press inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full border px-4 text-base transition-colors';
</script>

<svelte:head>
	<title>{de.suggest.surpriseTitle} · {de.app.name}</title>
</svelte:head>

<PageHeader title={de.suggest.surpriseTitle} subtitle={de.suggest.surpriseSubtitle} />

{#if libraryEmpty}
	<EmptyState icon={icons.meal} title={de.suggest.emptyTitle} text={de.suggest.emptyText}>
		<div class="flex flex-wrap justify-center gap-2">
			<Button href={resolve('/meals/new')} class="press h-11 rounded-full px-6 text-base">
				{de.suggest.create}
			</Button>
			<Button
				href={resolve('/settings/data')}
				variant="secondary"
				class="press h-11 rounded-full px-6 text-base"
			>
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
			<Button class="press h-12 rounded-full px-8 text-base" onclick={roll}>
				{de.suggest.pick}
			</Button>
		{:else}
			{#if isHttpsUrl(picked.image)}
				<img
					src={picked.image}
					alt=""
					referrerpolicy="no-referrer"
					class="size-32 rounded-3xl object-cover"
				/>
			{:else}
				<div
					class="flex size-32 items-center justify-center rounded-3xl bg-muted text-muted-foreground"
					aria-hidden="true"
				>
					<icons.meal aria-hidden="true" class="size-12 shrink-0" />
				</div>
			{/if}
			<h2 class="font-display text-2xl font-semibold break-words" aria-live="polite">
				{picked.name}
			</h2>
			<div class="flex flex-wrap justify-center gap-2">
				<Button class="press h-12 rounded-full px-6 text-base" onclick={() => (assignOpen = true)}>
					<icons.schedule data-icon="inline-start" aria-hidden="true" />
					{de.suggest.accept}
				</Button>
				<Button variant="secondary" class="press h-12 rounded-full px-6 text-base" onclick={roll}>
					<icons.surprise data-icon="inline-start" aria-hidden="true" />
					{de.suggest.reroll}
				</Button>
			</div>
		{/if}
	</section>

	<div class="flex flex-col gap-5">
		{#if groups.length > 0}
			<fieldset class="flex flex-col gap-3">
				<legend class="inline-flex items-center gap-1.5 font-medium">
					<icons.tag aria-hidden="true" class="size-4 shrink-0" />{de.suggest.tags}
				</legend>
				{#each groups as group (group.key)}
					<div class="flex flex-wrap gap-2">
						{#each group.tags as tag (tag.id)}
							<TagChip
								name={tag.name}
								state={tagStateOf(data.filters, tag.id)}
								onchange={(state: TagState) => apply(withTagState(data.filters, tag.id, state))}
							/>
						{/each}
					</div>
				{/each}
			</fieldset>
		{/if}

		<div class="flex flex-col gap-2">
			<label for="surprise-minutes" class="inline-flex items-center gap-1.5 font-medium">
				<icons.time aria-hidden="true" class="size-4 shrink-0" />{de.suggest.maxMinutes}
			</label>
			<Input
				id="surprise-minutes"
				type="number"
				inputmode="numeric"
				min="1"
				bind:value={inputs.values.maxMinutes}
				oninput={inputs.typed}
				onkeydown={inputs.onenter}
				enterkeyhint="search"
				class="h-12 w-40 text-base"
			/>
		</div>

		<fieldset class="flex flex-col gap-2">
			<legend class="mb-1 inline-flex items-center gap-1.5 font-medium">
				<icons.effort aria-hidden="true" class="size-4 shrink-0" />{de.suggest.effort}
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
				{de.suggest.liked}
			</button>
			{#if active}
				<Button
					type="button"
					variant="ghost"
					class="press h-11 rounded-full px-4 text-base"
					onclick={() => {
						inputs.set({ maxMinutes: '' });
						apply(emptyFilters);
					}}
				>
					{de.suggest.reset}
				</Button>
			{/if}
		</div>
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
