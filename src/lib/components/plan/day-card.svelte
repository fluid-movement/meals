<script lang="ts">
	import { resolve } from '$app/paths';
	import { icons } from '#lib/components/app/icons.ts';
	import SlotIcon from './slot-icon.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import { formatDayMonth, formatWeekdayShort, formatLongDate } from '#lib/i18n/format.ts';
	import { collapsedDay, SLOTS, type PlanSlot } from '#lib/plan-view.ts';
	import { cn } from '#lib/utils.js';
	import { planForm } from './plan-form.ts';
	import type { PlanItem } from './types.ts';

	let {
		date,
		items,
		today,
		full,
		actionPrefix,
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
		/** Query prefix for form actions, e.g. "?week=2026-12-21&". */
		actionPrefix: string;
		showDayLink?: boolean;
		onadd: (slot: PlanSlot) => void;
		onopen: (item: PlanItem) => void;
	} = $props();

	let extrasOn = $state(false);

	const isToday = $derived(date === today);
	const bySlot = $derived(
		Object.fromEntries(SLOTS.map((s) => [s, items.filter((i) => i.slot === s)])) as Record<
			PlanSlot,
			PlanItem[]
		>
	);
	const filled = $derived(new Set(SLOTS.filter((s) => bySlot[s].length > 0)));
	const collapsed = $derived(collapsedDay(filled, extrasOn));
	const shownSlots = $derived(full ? SLOTS : collapsed.shown);

	const iconBtn =
		'press flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted disabled:opacity-30 lg:size-8';
</script>

<section
	aria-label={formatLongDate(date)}
	class={cn(
		'flex min-w-0 flex-col gap-3 rounded-3xl border bg-card p-3',
		isToday && 'border-2 border-primary shadow-md'
	)}
>
	<header class="flex items-center justify-between gap-2">
		<svelte:element
			this={showDayLink ? 'a' : 'div'}
			href={showDayLink ? resolve('/plan/[date]', { date }) : undefined}
			class={cn('flex items-baseline gap-2', showDayLink && 'press hover:underline')}
		>
			<span class="font-display text-lg font-semibold">{formatWeekdayShort(date)}</span>
			<span class="text-sm text-muted-foreground">{formatDayMonth(date)}</span>
		</svelte:element>
		{#if isToday}
			<span
				class="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground"
			>
				{de.plan.today}
			</span>
		{/if}
	</header>

	{#each shownSlots as slot (slot)}
		<div class="flex flex-col gap-1.5">
			<div class="flex items-center justify-between gap-1">
				<h3 class="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-muted-foreground">
					<SlotIcon of={slot} />
					<span class="truncate">{de.plan.slots[slot]}</span>
				</h3>
				<button
					type="button"
					class={iconBtn}
					aria-label={t('plan.addTo', { slot: de.plan.slots[slot] })}
					onclick={() => onadd(slot)}
				>
					<icons.add aria-hidden="true" class="size-5" />
				</button>
			</div>
			{#if bySlot[slot].length > 0}
				<ul class="flex flex-col gap-1.5">
					{#each bySlot[slot] as item, i (item.id)}
						<li class="flex items-stretch gap-1 rounded-2xl bg-muted/60">
							<button
								type="button"
								class="press flex min-h-12 min-w-0 flex-1 flex-col items-start justify-center rounded-2xl px-3 py-2 text-left transition-colors hover:bg-muted"
								aria-label={t('plan.openItem', { name: item.meal.name })}
								onclick={() => onopen(item)}
							>
								<span class="w-full font-medium break-words">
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
							{#if bySlot[slot].length > 1}
								<div class="flex shrink-0 flex-col justify-center">
									{#each [{ dir: 'up', label: de.plan.moveUp, icon: icons.moveUp, off: i === 0 }, { dir: 'down', label: de.plan.moveDown, icon: icons.moveDown, off: i === bySlot[slot].length - 1 }] as btn (btn.dir)}
										<form method="POST" action="{actionPrefix}/reorder" {@attach planForm()}>
											<input type="hidden" name="id" value={item.id} />
											<input type="hidden" name="direction" value={btn.dir} />
											<button
												type="submit"
												class={iconBtn}
												aria-label={btn.label}
												disabled={btn.off}
											>
												<btn.icon aria-hidden="true" class="size-4" />
											</button>
										</form>
									{/each}
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="text-muted-foreground/70">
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
					class="press inline-flex min-h-11 items-center gap-1 rounded-full border border-dashed px-4 text-sm font-medium transition-colors hover:bg-muted"
					onclick={() => onadd(slot)}
				>
					<icons.add aria-hidden="true" class="size-4 shrink-0" />
					<SlotIcon of={slot} />
					{de.plan.slots[slot]}
				</button>
			{/each}
			{#if collapsed.canToggle}
				<button
					type="button"
					class="press inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm text-muted-foreground transition-colors hover:bg-muted"
					aria-expanded={extrasOn}
					onclick={() => (extrasOn = !extrasOn)}
				>
					{#if extrasOn}
						{de.plan.hideExtras}
					{:else}
						<icons.add aria-hidden="true" class="size-4 shrink-0" />
						{de.plan.showExtras}
					{/if}
				</button>
			{/if}
		</div>
	{/if}
</section>
