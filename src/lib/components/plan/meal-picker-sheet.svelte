<!--
	Slot picker: search over the household's non-archived meals, plan one with a tap, or
	quick-create a meal from the typed name and plan it in one step. The optional `top` snippet is
	rendered above the meal list (the requests issue inserts its "Wünsche" section there).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { icons } from '#lib/components/app/icons.ts';
	import SlotIcon from './slot-icon.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import { formatLongDate } from '#lib/i18n/format.ts';
	import { isHttpsUrl } from '#lib/meal-schema.ts';
	import { normalizeName } from '#lib/normalize.ts';
	import type { PlanSlot } from '#lib/plan-view.ts';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { planForm } from './plan-form.ts';
	import type { PlanMeal } from './types.ts';

	let {
		open = $bindable(false),
		date,
		slot,
		meals,
		actionPrefix,
		top
	}: {
		open?: boolean;
		date: string;
		slot: PlanSlot;
		meals: PlanMeal[];
		/** Query prefix for form actions, e.g. "?week=2026-12-21&". */
		actionPrefix: string;
		/** Extra section above the meal list, e.g. open requests. */
		top?: Snippet<[{ date: string; slot: PlanSlot; close: () => void }]>;
	} = $props();

	let query = $state('');
	let busy = $state(false);

	$effect(() => {
		if (open) query = '';
	});

	const needle = $derived(normalizeName(query));
	const matches = $derived(
		needle ? meals.filter((m) => normalizeName(m.name).includes(needle)) : meals
	);
	const exact = $derived(meals.some((m) => normalizeName(m.name) === needle));
	const close = () => (open = false);

	// On touch screens a focused search field would open the keyboard over the list meant for
	// tapping, so the title takes the focus there. With a mouse the default (search) stays.
	let title = $state<HTMLElement | null>(null);
	function onOpenAutoFocus(event: Event) {
		if (!matchMedia('(pointer: coarse)').matches) return;
		event.preventDefault();
		title?.focus();
	}

	const submitted = (success: string) =>
		planForm({ success, onbusy: (b) => (busy = b), onsuccess: close });

	const row =
		'press flex min-h-12 w-full items-center gap-3 rounded-card-inner px-3 py-2 text-left text-base transition-colors hover:bg-muted disabled:opacity-50';
</script>

<Sheet.Root bind:open>
	<Sheet.Content
		{onOpenAutoFocus}
		side="bottom"
		class="mx-auto flex h-[85dvh] w-full max-w-lg flex-col rounded-t-3xl pb-[env(safe-area-inset-bottom)]"
	>
		<Sheet.Header class="pb-3">
			<Sheet.Title bind:ref={title} tabindex={-1} class="font-display text-xl outline-none">
				<SlotIcon of={slot} class="mr-1 inline-block size-5 align-[-0.15em] text-primary" />
				{t('plan.picker.title', { slot: de.plan.slots[slot], date: formatLongDate(date) })}
			</Sheet.Title>
			<Sheet.Description>{de.plan.picker.description}</Sheet.Description>
		</Sheet.Header>

		<div class="px-6 pb-3">
			<label for="plan-picker-search" class="sr-only">{de.plan.picker.searchLabel}</label>
			<Input
				id="plan-picker-search"
				type="search"
				bind:value={query}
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
					<input type="hidden" name="date" value={date} />
					<input type="hidden" name="slot" value={slot} />
					<button
						type="submit"
						disabled={busy}
						class="{row} border-2 border-dashed border-primary/60 font-medium text-primary"
					>
						<icons.add aria-hidden="true" class="size-5 shrink-0" />
						<span class="min-w-0">
							{t('plan.picker.quickCreate', { name: query.trim() })}
						</span>
					</button>
				</form>
			{/if}

			{#if top}{@render top({ date, slot, close })}{/if}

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
						<input type="hidden" name="date" value={date} />
						<input type="hidden" name="slot" value={slot} />
						{#each matches as meal (meal.id)}
							<button type="submit" name="meal_id" value={meal.id} disabled={busy} class={row}>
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
	</Sheet.Content>
</Sheet.Root>
