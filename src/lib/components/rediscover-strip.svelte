<!--
	"Wiederentdecken" strip: the top few "not had in a while" meals. Tapping one posts it as
	`meal_id` (plus the hidden `fields`, e.g. date and slot) to `action`. With no meals it shows a
	short empty state pointing to "Gericht anlegen" and "Importieren". Also used by the dashboard.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { icons } from '#lib/components/app/icons.ts';
	import { de } from '#lib/i18n/de.ts';
	import { isHttpsUrl } from '#lib/meal-schema.ts';
	import { planForm } from '#lib/components/plan/plan-form.ts';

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

	let busy = $state(false);
	const shown = $derived(meals.slice(0, limit));
</script>

<section class="flex flex-col gap-1" aria-label={de.suggest.stripHeading}>
	<h3 class="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
		<icons.suggestion aria-hidden="true" class="size-4 shrink-0" />{de.suggest.stripHeading}
	</h3>
	{#if shown.length === 0}
		<div class="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3 text-sm">
			<p class="text-muted-foreground">{de.suggest.emptyText}</p>
			<div class="flex flex-wrap gap-2">
				<a
					href={resolve('/meals/new')}
					class="press inline-flex min-h-11 items-center rounded-full border px-4 font-medium hover:bg-muted"
				>
					{de.suggest.create}
				</a>
				<a
					href={resolve('/settings/data')}
					class="press inline-flex min-h-11 items-center rounded-full border px-4 font-medium hover:bg-muted"
				>
					{de.suggest.import}
				</a>
			</div>
		</div>
	{:else}
		<form
			method="POST"
			{action}
			class="flex flex-col gap-1"
			{@attach planForm({ success, onbusy: (b) => (busy = b), onsuccess })}
		>
			{#each Object.entries(fields) as [key, value] (key)}
				<input type="hidden" name={key} {value} />
			{/each}
			{#each shown as meal (meal.id)}
				<button
					type="submit"
					name="meal_id"
					value={meal.id}
					disabled={busy}
					class="press flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-base transition-colors hover:bg-muted disabled:opacity-50"
				>
					{#if isHttpsUrl(meal.image)}
						<img
							src={meal.image}
							alt=""
							loading="lazy"
							referrerpolicy="no-referrer"
							class="size-9 shrink-0 rounded-xl object-cover"
						/>
					{:else}
						<span
							aria-hidden="true"
							class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
						>
							<icons.meal aria-hidden="true" class="size-5 shrink-0" />
						</span>
					{/if}
					<span class="min-w-0 truncate">{meal.name}</span>
				</button>
			{/each}
		</form>
	{/if}
</section>
