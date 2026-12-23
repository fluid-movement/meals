<!-- One meal row card: the link to the meal and, inside the same surface, the row's actions. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { icons } from '#lib/components/app/icons.ts';
	import EffortIndicator from '#lib/components/meals/effort-indicator.svelte';
	import { de } from '#lib/i18n/de.ts';

	type Item = {
		id: string;
		name: string;
		effort: number | null;
		book_title: string | null;
		archived_at: Date | null;
	};

	let { meal, actions }: { meal: Item; actions?: Snippet } = $props();
</script>

<div
	class="flex min-h-16 min-w-0 flex-1 items-center gap-1 card-surface p-2 transition-colors has-[>a:hover]:bg-muted sm:p-3"
>
	<a
		href={resolve('/meals/[id]', { id: meal.id })}
		class="press flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-card-inner"
	>
		<span class="font-display text-lg font-semibold wrap-anywhere">
			{meal.name}
		</span>
		<span class="flex min-w-0 flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
			{#if meal.effort}<EffortIndicator level={meal.effort} />{/if}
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
