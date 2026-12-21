<script lang="ts">
	import { resolve } from '$app/paths';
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

	let { meal }: { meal: Item } = $props();

	const minutes = $derived((meal.prep_minutes ?? 0) + (meal.cook_minutes ?? 0));
</script>

<a
	href={resolve('/meals/[id]', { id: meal.id })}
	class="press flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-3xl border bg-card p-3 transition-colors hover:bg-muted"
>
	{#if isHttpsUrl(meal.image)}
		<img
			src={meal.image}
			alt=""
			loading="lazy"
			referrerpolicy="no-referrer"
			class="size-12 shrink-0 rounded-2xl object-cover"
		/>
	{:else}
		<span
			aria-hidden="true"
			class="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-2xl"
		>
			🍽️
		</span>
	{/if}
	<span class="flex min-w-0 flex-col">
		<span class="truncate font-display text-lg font-semibold">{meal.name}</span>
		<span class="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
			{#if meal.effort}<span>{'🔥'.repeat(meal.effort)}</span>{/if}
			{#if minutes > 0}<span>⏱️ {t('meals.minutes', { n: minutes })}</span>{/if}
			{#if meal.book_title}<span class="truncate">📖 {meal.book_title}</span>{/if}
			{#if meal.archived_at}<span>{de.meals.archivedBadge}</span>{/if}
		</span>
	</span>
</a>
