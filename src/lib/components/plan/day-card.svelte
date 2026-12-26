<script lang="ts">
	import { resolve } from '$app/paths';
	import { icons } from '#lib/components/app/icons.ts';
	import SlotIcon from './slot-icon.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import {
		formatDayMonth,
		formatDayShort,
		formatLongDate,
		formatWeekdayShort
	} from '#lib/i18n/format.ts';
	import { addDays } from '#lib/date.ts';
	import { collapsedDay, SLOTS, type PlanSlot } from '#lib/plan-view.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils.js';
	import type { PlanItem } from './types.ts';

	let {
		date,
		items,
		today,
		full,
		showDayLink = true,
		onadd,
		onopen
	}: {
		date: string;
		/** This day's items, already in slot and sort order. */
		items: PlanItem[];
		today: string;
		/** true: all four slots (desktop grid, day view); false: collapsed phone view. */
		full: boolean;
		/** false on the day page, whose own header already names the date. */
		showDayLink?: boolean;
		onadd: (slot: PlanSlot) => void;
		onopen: (item: PlanItem) => void;
	} = $props();

	let extrasOn = $state(false);

	const isToday = $derived(date === today);
	const dayName = $derived(
		isToday ? de.plan.today : date === addDays(today, 1) ? de.plan.tomorrow : null
	);
	const bySlot = $derived(
		Object.fromEntries(SLOTS.map((s) => [s, items.filter((i) => i.slot === s)])) as Record<
			PlanSlot,
			PlanItem[]
		>
	);
	const filled = $derived(new Set(SLOTS.filter((s) => bySlot[s].length > 0)));
	const collapsed = $derived(collapsedDay(filled, extrasOn));
	const shownSlots = $derived(full ? SLOTS : collapsed.shown);
</script>

<section
	aria-label={formatLongDate(date)}
	class={cn(
		'flex min-w-0 flex-col card-surface',
		full ? 'gap-3' : 'gap-2',
		isToday && 'border-2 border-primary shadow-md'
	)}
>
	{#if showDayLink}
		<header class="flex items-center justify-between gap-2">
			<a
				href={resolve('/plan/[date]', { date })}
				class="press flex min-h-11 min-w-0 items-center hover:underline"
			>
				<span class="flex min-w-0 flex-wrap items-baseline gap-x-2">
					<span class="font-display text-lg font-semibold">
						{dayName ?? formatWeekdayShort(date)}
					</span>
					<span class="text-sm text-muted-foreground">
						{dayName ? formatDayShort(date) : formatDayMonth(date)}
					</span>
				</span>
			</a>
			<div class="flex shrink-0 items-center gap-1">
				{#if !full && collapsed.canToggle}
					<Button
						variant="ghost"
						size="icon-touch"
						class="text-muted-foreground"
						aria-label={de.plan.showExtras}
						aria-expanded={extrasOn}
						onclick={() => (extrasOn = !extrasOn)}
					>
						<icons.expand aria-hidden="true" class={cn('size-5', extrasOn && 'rotate-180')} />
					</Button>
				{/if}
			</div>
		</header>
	{/if}

	{#each shownSlots as slot (slot)}
		<div class="flex flex-col gap-1.5">
			<div class="flex items-center justify-between gap-1">
				<h3 class="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-muted-foreground">
					<SlotIcon of={slot} />
					<span class="min-w-0">{de.plan.slots[slot]}</span>
				</h3>
				<Button
					variant="ghost"
					size="icon-touch"
					class="text-muted-foreground"
					aria-label={t('plan.addTo', { slot: de.plan.slots[slot] })}
					onclick={() => onadd(slot)}
				>
					<icons.add aria-hidden="true" class="size-5" />
				</Button>
			</div>
			{#if bySlot[slot].length > 0}
				<ul class="flex flex-col gap-1.5">
					{#each bySlot[slot] as item (item.id)}
						<li class="flex rounded-card-inner bg-muted/60">
							<button
								type="button"
								class="press flex min-h-12 min-w-0 flex-1 flex-col items-start justify-center rounded-card-inner px-3 py-2 text-left transition-colors hover:bg-muted"
								aria-label={t('plan.openItem', { name: item.meal.name })}
								onclick={() => onopen(item)}
							>
								<span class="w-full font-medium">
									{item.meal.name}
									{#if item.meal.archived_at}
										<span class="text-xs text-muted-foreground">({de.plan.archivedMeal})</span>
									{/if}
								</span>
								{#if item.cook_name}
									<span class="inline-flex items-center gap-1 text-xs text-muted-foreground">
										<icons.cookPerson aria-hidden="true" class="size-3.5 shrink-0" />
										{t('plan.cooks', { name: item.cook_name })}
									</span>
								{/if}
								{#if item.note}
									<span
										class="flex w-full min-w-0 items-center gap-1 text-xs text-muted-foreground"
									>
										<icons.note aria-hidden="true" class="size-3.5 shrink-0" /><span
											class="truncate"
										>
											{item.note}
										</span>
									</span>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="text-muted-foreground">
					<icons.empty aria-hidden="true" class="size-4" />
				</p>
			{/if}
		</div>
	{/each}

	{#if !full}
		{#if collapsed.shown.length === 0}
			<p class="text-sm text-muted-foreground">{de.plan.dayEmpty}</p>
		{/if}
		<div class="flex flex-wrap gap-2">
			{#each collapsed.addable as slot (slot)}
				<button
					type="button"
					class="press inline-flex min-h-11 items-center gap-1 rounded-full border border-dashed px-3 text-sm font-medium transition-colors hover:bg-muted"
					onclick={() => onadd(slot)}
				>
					<icons.add aria-hidden="true" class="size-4 shrink-0" />
					<SlotIcon of={slot} />
					{de.plan.slots[slot]}
				</button>
			{/each}
		</div>
	{/if}
</section>
