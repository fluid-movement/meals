<!--
	The filters of /meals and /surprise: tags, minutes, effort, only hearts, only the archive and
	reset. Renders into the page's flex column. The text field of /meals is not part of it.
-->
<script lang="ts">
	import { chip } from '#lib/components/app/chip.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import EffortIndicator from '#lib/components/meals/effort-indicator.svelte';
	import TagChip from '#lib/components/search/tag-chip.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Toggle } from '#lib/components/ui/toggle/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import { de } from '#lib/i18n/de.ts';
	import { tagStateOf, withTagState, type TagState } from '#lib/search-filters.ts';
	import { groupTags } from '#lib/tag-groups.ts';
	import type { urlFilters } from '#lib/url-filters.svelte.ts';

	let {
		filters,
		tags,
		categories,
		active = false,
		labels,
		groupHeadings = false,
		enterkeyhint
	}: {
		filters: ReturnType<typeof urlFilters>;
		tags: { id: string; name: string; category_id: string | null }[];
		categories: { id: string; name: string }[];
		/** Whether "reset" is offered here. */
		active?: boolean;
		/** The page's wording; the hints and the archive are left out where a page has none. */
		labels: {
			tags: string;
			tagsHint?: string;
			maxMinutes: string;
			maxMinutesHint?: string;
			effort: string;
			liked: string;
			archived?: string;
			reset: string;
		};
		/** Shows the category names above the tags. */
		groupHeadings?: boolean;
		/** Label of the phone keyboard's Enter key in the minutes field. */
		enterkeyhint: 'done' | 'search';
	} = $props();

	const inputs = $derived(filters.inputs);
	const groups = $derived(groupTags(tags, categories));
	const effortValue = $derived(
		filters.current.effort === null ? 'any' : String(filters.current.effort)
	);
</script>

{#snippet chips(group: (typeof groups)[number])}
	<div class="flex flex-wrap gap-2">
		{#each group.tags as tag (tag.id)}
			<TagChip
				name={tag.name}
				state={tagStateOf(filters.current, tag.id)}
				onchange={(state: TagState) => filters.change((f) => withTagState(f, tag.id, state))}
			/>
		{/each}
	</div>
{/snippet}

{#if groups.length > 0}
	<fieldset class="flex flex-col gap-3">
		<legend class="inline-flex items-center gap-1.5 font-medium">
			<icons.tag aria-hidden="true" class="size-4 shrink-0" />{labels.tags}
		</legend>
		{#if labels.tagsHint}
			<p class="text-sm text-muted-foreground">{labels.tagsHint}</p>
		{/if}
		{#each groups as group (group.key)}
			{#if groupHeadings}
				<div class="flex flex-col gap-2">
					<h2 class="text-sm font-medium text-muted-foreground">{group.label}</h2>
					{@render chips(group)}
				</div>
			{:else}
				{@render chips(group)}
			{/if}
		{/each}
	</fieldset>
{/if}

<div class="flex flex-col gap-2">
	<label for="filter-minutes" class="inline-flex items-center gap-1.5 font-medium">
		<icons.time aria-hidden="true" class="size-4 shrink-0" />{labels.maxMinutes}
	</label>
	<Input
		id="filter-minutes"
		name="maxMinutes"
		type="number"
		{enterkeyhint}
		inputmode="numeric"
		min="1"
		bind:value={inputs.values.maxMinutes}
		oninput={inputs.typed}
		onkeydown={inputs.onenter}
		class="w-40"
	/>
	{#if labels.maxMinutesHint}
		<p class="text-sm text-muted-foreground">{labels.maxMinutesHint}</p>
	{/if}
</div>

<fieldset class="flex flex-col gap-2">
	<legend id="effort-legend" class="mb-1 inline-flex items-center gap-1.5 font-medium">
		<icons.effort aria-hidden="true" class="size-4 shrink-0" />{labels.effort}
	</legend>
	<!-- Client state (the URL): tapping the chosen chip again ("") keeps it chosen. -->
	<ToggleGroup.Root
		type="single"
		bind:value={
			() => effortValue,
			(v) => {
				if (v) filters.change((f) => ({ ...f, effort: v === 'any' ? null : Number(v) }));
			}
		}
		spacing={2}
		aria-labelledby="effort-legend"
		class="flex-wrap"
	>
		<ToggleGroup.Item value="any" class={chip}>{de.search.effortAny}</ToggleGroup.Item>
		{#each [1, 2, 3] as level (level)}
			<ToggleGroup.Item value={String(level)} class={chip}>
				<EffortIndicator {level} decorative />
				{de.meals.effort[level as 1 | 2 | 3]}
			</ToggleGroup.Item>
		{/each}
	</ToggleGroup.Root>
</fieldset>

<div class="flex flex-wrap items-center gap-2">
	<Toggle
		pressed={filters.current.liked}
		onPressedChange={(liked: boolean) => filters.change((f) => ({ ...f, liked }))}
		class={chip}
	>
		<icons.like aria-hidden="true" class="size-4 shrink-0" />
		{labels.liked}
	</Toggle>
	{#if labels.archived}
		<Toggle
			pressed={filters.current.archived}
			onPressedChange={(archived: boolean) => filters.change((f) => ({ ...f, archived }))}
			class={chip}
		>
			<icons.archive aria-hidden="true" class="size-4 shrink-0" />
			{labels.archived}
		</Toggle>
	{/if}
	{#if active}
		<Button type="button" variant="ghost" onclick={filters.reset}>
			{labels.reset}
		</Button>
	{/if}
</div>
