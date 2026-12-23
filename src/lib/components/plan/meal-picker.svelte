<!--
	The content of the meal picker sheet: search over the household's non-archived meals, plan one
	with a tap, or quick-create a meal from the typed name and plan it in one step. Created when the
	sheet opens, so the search starts empty.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { isHttpsUrl, MEAL_LIMITS } from '#lib/meal-schema.ts';
	import { normalizeName } from '#lib/normalize.ts';
	import type { PlanSlot } from '#lib/plan-view.ts';
	import { Input } from '#lib/components/ui/input/index.js';
	import { submitForm } from '#lib/submit-form.ts';
	import type { PlanMeal } from './types.ts';

	let {
		target,
		meals,
		actionPrefix,
		top,
		onclose
	}: {
		target: { date: string; slot: PlanSlot };
		meals: PlanMeal[];
		/** Query prefix for form actions, e.g. "?week=2026-12-21&". */
		actionPrefix: string;
		/** Extra sections above the meal list, e.g. open requests; hidden while searching. */
		top?: Snippet<[{ date: string; slot: PlanSlot; close: () => void }]>;
		onclose: () => void;
	} = $props();

	let query = $state('');

	const needle = $derived(normalizeName(query));
	const matches = $derived(
		needle ? meals.filter((m) => normalizeName(m.name).includes(needle)) : meals
	);
	const exact = $derived(meals.some((m) => normalizeName(m.name) === needle));

	const submitted = (success: string) => submitForm({ success, onsuccess: onclose });

	const row =
		'press flex min-h-12 w-full items-center gap-3 rounded-card-inner px-3 py-2 text-left text-base transition-colors hover:bg-muted';
</script>

<div class="px-6 pb-3">
	<label for="plan-picker-search" class="sr-only">{de.plan.picker.searchLabel}</label>
	<Input
		id="plan-picker-search"
		type="search"
		bind:value={query}
		maxlength={MEAL_LIMITS.name}
		placeholder={de.plan.picker.searchPlaceholder}
		autocomplete="off"
	/>
</div>

<div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pb-6">
	{#if query.trim() && !exact}
		<form
			method="POST"
			action="{actionPrefix}/quickCreate"
			{@attach submitted(de.plan.toast.created)}
		>
			<input type="hidden" name="name" value={query.trim()} />
			<input type="hidden" name="date" value={target.date} />
			<input type="hidden" name="slot" value={target.slot} />
			<button
				type="submit"
				class="{row} border-2 border-dashed border-primary/60 font-medium text-primary"
			>
				<icons.add aria-hidden="true" class="size-5 shrink-0" />
				<span class="min-w-0">
					{t('plan.picker.quickCreate', { name: query.trim() })}
				</span>
			</button>
		</form>
	{/if}

	{#if top && !needle}{@render top({ ...target, close: onclose })}{/if}

	<section class="flex flex-col gap-1">
		<h3 class="text-sm font-semibold text-muted-foreground">{de.plan.picker.mealsHeading}</h3>
		{#if meals.length === 0}
			<p class="py-4 text-muted-foreground">{de.plan.picker.empty}</p>
		{:else if matches.length === 0}
			<p class="py-4 text-muted-foreground">{de.plan.picker.noMatch}</p>
		{:else}
			<form
				method="POST"
				action="{actionPrefix}/plan"
				class="flex flex-col gap-1"
				{@attach submitted(de.plan.toast.planned)}
			>
				<input type="hidden" name="date" value={target.date} />
				<input type="hidden" name="slot" value={target.slot} />
				{#each matches as meal (meal.id)}
					<button type="submit" name="meal_id" value={meal.id} class={row}>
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
</div>
