<!-- One meal row card: the link to the meal and, inside the same surface, the row's actions. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { icons } from '#lib/components/app/icons.ts';
	import EffortIndicator from '#lib/components/meals/effort-indicator.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import { isHttpsUrl } from '#lib/meal-schema.ts';

	type Item = {
		id: string;
		name: string;
		image: string | null;
		effort: number | null;
		prep_minutes: number | null;
		cook_minutes: number | null;
		book_title: string | null;
		archived_at: Date | null;
	};

	let { meal, actions }: { meal: Item; actions?: Snippet } = $props();

	const minutes = $derived((meal.prep_minutes ?? 0) + (meal.cook_minutes ?? 0));
</script>

<div
	class="flex min-h-16 min-w-0 flex-1 items-center gap-1 card-surface p-2 transition-colors has-[>a:hover]:bg-muted sm:p-3"
>
	<!-- On phones the name gets the full width and the picture moves down to the meal facts. -->
	<a
		href={resolve('/meals/[id]', { id: meal.id })}
		class="press grid min-h-11 min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] content-center items-center rounded-card-inner"
	>
		<span
			class="col-span-2 min-w-0 font-display text-lg font-semibold wrap-anywhere sm:col-span-1 sm:col-start-2"
		>
			{meal.name}
		</span>
		{#if isHttpsUrl(meal.image)}
			<img
				src={meal.image}
				alt=""
				loading="lazy"
				referrerpolicy="no-referrer"
				class="col-start-1 row-start-2 mr-2 size-8 rounded-xl object-cover sm:row-span-2 sm:row-start-1 sm:mr-3 sm:size-12 sm:rounded-card-inner"
			/>
		{:else}
			<span
				aria-hidden="true"
				class="col-start-1 row-span-2 row-start-1 mr-3 hidden size-12 items-center justify-center rounded-card-inner bg-accent text-accent-foreground sm:flex"
			>
				<icons.meal aria-hidden="true" class="size-6 shrink-0" />
			</span>
		{/if}
		<span
			class="col-start-2 row-start-2 flex min-w-0 flex-wrap items-center gap-x-3 text-sm text-muted-foreground"
		>
			{#if meal.effort}<EffortIndicator level={meal.effort} />{/if}
			{#if minutes > 0}<span class="inline-flex items-center gap-1">
					<icons.time aria-hidden="true" class="size-4 shrink-0" />{t('meals.minutes', {
						n: minutes
					})}
				</span>{/if}
			{#if meal.book_title}<span class="inline-flex min-w-0 items-center gap-1">
					<icons.book aria-hidden="true" class="size-4 shrink-0" /><span class="truncate">
						{meal.book_title}
					</span>
				</span>{/if}
			{#if meal.archived_at}<span>{de.meals.archivedBadge}</span>{/if}
		</span>
	</a>
	{#if actions}
		<div class="flex shrink-0 items-center gap-1">{@render actions()}</div>
	{/if}
</div>
