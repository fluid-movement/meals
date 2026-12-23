<!--
	"Wiederentdecken" strip: the top few "not had in a while" meals. Tapping one posts it as
	`meal_id` (plus the hidden `fields`, e.g. date and slot) to `action`. With no meals it shows a
	short empty state pointing to "Gericht anlegen" and "Importieren". Also used by the dashboard.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import MealThumb from '#lib/components/app/meal-thumb.svelte';
	import { icons } from '#lib/components/app/icons.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { de } from '#lib/i18n/de.ts';
	import { submitForm } from '#lib/submit-form.ts';

	type StripMeal = { id: string; name: string; image: string | null };

	let {
		meals,
		action,
		fields = {},
		success = de.plan.toast.planned,
		onsuccess,
		limit = 4
	}: {
		meals: StripMeal[];
		action: string;
		fields?: Record<string, string>;
		success?: string;
		onsuccess?: () => void;
		/** How many suggestions to show at most. */
		limit?: number;
	} = $props();

	const shown = $derived(meals.slice(0, limit));
</script>

<section class="flex flex-col gap-1" aria-label={de.suggest.stripHeading}>
	<h3 class="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
		<icons.suggestion aria-hidden="true" class="size-4 shrink-0" />{de.suggest.stripHeading}
	</h3>
	{#if shown.length === 0}
		<div class="flex flex-col gap-2 text-sm">
			<p class="text-muted-foreground">{de.suggest.emptyText}</p>
			<div class="flex flex-wrap gap-2">
				<Button href={resolve('/meals/new')} variant="outline">
					{de.suggest.create}
				</Button>
				<Button href={resolve('/settings/data')} variant="outline">
					{de.suggest.import}
				</Button>
			</div>
		</div>
	{:else}
		<form
			method="POST"
			{action}
			class="flex flex-col gap-1"
			{@attach submitForm({ success, onsuccess })}
		>
			{#each Object.entries(fields) as [key, value] (key)}
				<input type="hidden" name={key} {value} />
			{/each}
			{#each shown as meal (meal.id)}
				<button
					type="submit"
					name="meal_id"
					value={meal.id}
					class="press flex min-h-12 w-full items-center gap-3 rounded-card-inner px-3 py-2 text-left text-base transition-colors hover:bg-muted"
				>
					<MealThumb image={meal.image} />
					<span class="min-w-0 truncate">{meal.name}</span>
				</button>
			{/each}
		</form>
	{/if}
</section>
