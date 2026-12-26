<!-- The planner surface shared by the plan and day pages: day cards plus the planner sheets. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import AssignSheet from '#lib/components/assign-sheet.svelte';
	import RediscoverStrip from '#lib/components/rediscover-strip.svelte';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { formatDayMonth } from '#lib/i18n/format.ts';
	import { submitForm, toastGone } from '#lib/submit-form.ts';
	import { weekBreak, type PlanSlot } from '#lib/plan-view.ts';
	import { cn } from '#lib/utils.js';
	import DayCard from './day-card.svelte';
	import ItemSheet from './item-sheet.svelte';
	import MealPickerSheet from './meal-picker-sheet.svelte';
	import type { PlanCook, PlanItem, PlanMeal } from './types.ts';

	let {
		dates,
		items,
		meals,
		cooks,
		requests = [],
		suggestions = [],
		today,
		actionPrefix,
		variant
	}: {
		dates: string[];
		items: PlanItem[];
		meals: PlanMeal[];
		cooks: PlanCook[];
		/** Open requests, offered at the top of the slot picker. */
		requests?: { id: string; meal: PlanMeal }[];
		/** "Not had in a while" meals for the Wiederentdecken strip. */
		suggestions?: PlanMeal[];
		today: string;
		actionPrefix: string;
		/** list: collapsed cards on phones, full cards from lg; day: one card with all slots. */
		variant: 'list' | 'day';
	} = $props();

	// Tailwind's lg breakpoint: the list shows every slot from here, in as many columns as fit.
	const desktop = new MediaQuery('min-width: 64rem', false);
	const full = $derived(variant === 'day' || desktop.current);

	let pickerOpen = $state(false);
	let pickerTarget = $state<{ date: string; slot: PlanSlot }>({ date: '', slot: 'dinner' });

	let itemOpen = $state(false);
	// The sheet shows the item as it was when it opened; the fresh data only say whether it still
	// exists, and its place among the items of the same day and slot.
	let openedItem = $state.raw<PlanItem | null>(null);
	const activeItem = $derived(items.find((i) => i.id === openedItem?.id));
	const activeSiblings = $derived(
		activeItem ? items.filter((i) => i.date === activeItem.date && i.slot === activeItem.slot) : []
	);
	const activePosition = $derived({
		index: activeSiblings.findIndex((i) => i.id === activeItem?.id),
		count: activeSiblings.length
	});

	// The open item can vanish from the data: the partner removed it. An own removal closes the
	// sheet before the data are refreshed.
	$effect(() => {
		if (!itemOpen || activeItem) return;
		untrack(() => {
			itemOpen = false;
			// Other days are on screen (browser back): the item is not gone.
			if (openedItem && dates.includes(openedItem.date)) toastGone(de.plan.errors.not_found);
		});
	});

	let assignOpen = $state(false);
	let assignMode = $state<'move' | 'duplicate'>('move');
	let assignItem = $state<PlanItem | null>(null);

	function openPicker(date: string, slot: PlanSlot) {
		pickerTarget = { date, slot };
		pickerOpen = true;
	}

	function openItem(item: PlanItem) {
		openedItem = { ...item };
		itemOpen = true;
	}

	function openAssign(item: PlanItem, mode: 'move' | 'duplicate') {
		assignItem = item;
		assignMode = mode;
		assignOpen = true;
	}
</script>

<!-- From lg every column is at least 12.5rem, so item names keep about 140px: seven columns only
	fit on wide screens (about 1900px with the sidebar), fewer below. -->
<div
	class={cn(
		'grid gap-3',
		variant === 'list'
			? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(12.5rem,1fr))] lg:gap-2'
			: 'grid-cols-1'
	)}
>
	{#each dates as date (date)}
		{const week = $derived(variant === 'list' ? weekBreak(date, today) : null)}
		{#if week}
			<!-- Only in the single column: in a grid the heading would tear the rows apart. -->
			<h2 class="mt-3 font-display text-lg font-semibold text-muted-foreground sm:hidden">
				{week === 1 ? de.plan.nextWeek : t('plan.weekFrom', { date: formatDayMonth(date) })}
			</h2>
		{/if}
		<DayCard
			{date}
			items={items.filter((i) => i.date === date)}
			{today}
			{full}
			showDayLink={variant === 'list'}
			onadd={(slot: PlanSlot) => openPicker(date, slot)}
			onopen={openItem}
		/>
	{/each}
</div>

{#if variant === 'day' && items.length === 0}
	<div class="mt-4 card-surface">
		<RediscoverStrip
			meals={suggestions}
			action="{actionPrefix}/plan"
			fields={{ date: dates[0], slot: 'dinner' }}
		/>
	</div>
{/if}

<MealPickerSheet
	bind:open={pickerOpen}
	date={pickerTarget.date || today}
	slot={pickerTarget.slot}
	{meals}
	{actionPrefix}
>
	{#snippet top({ date, slot, close }: { date: string; slot: PlanSlot; close: () => void })}
		{#if requests.length > 0}
			<section class="flex flex-col gap-1">
				<h3 class="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
					<icons.wish aria-hidden="true" class="size-4 shrink-0" />
					{de.requests.pickerHeading}
				</h3>
				<form
					method="POST"
					action="{actionPrefix}/assignRequest"
					class="flex flex-col gap-1"
					{@attach submitForm({ success: de.requests.assigned, onsuccess: close })}
				>
					<input type="hidden" name="date" value={date} />
					<input type="hidden" name="slot" value={slot} />
					{#each requests as r (r.id)}
						<button
							type="submit"
							name="id"
							value={r.id}
							class="press flex min-h-12 w-full items-center gap-3 rounded-card-inner px-3 py-2 text-left text-base transition-colors hover:bg-muted"
						>
							<span class="min-w-0 truncate">{r.meal.name}</span>
						</button>
					{/each}
				</form>
			</section>
		{/if}
		<RediscoverStrip
			meals={suggestions}
			action="{actionPrefix}/plan"
			fields={{ date, slot }}
			onsuccess={close}
		/>
	{/snippet}
</MealPickerSheet>

<ItemSheet
	bind:open={itemOpen}
	item={openedItem}
	position={activePosition}
	{cooks}
	{actionPrefix}
	onmove={(item: PlanItem) => openAssign(item, 'move')}
	onduplicate={(item: PlanItem) => openAssign(item, 'duplicate')}
/>

{#if assignItem}
	<AssignSheet
		bind:open={assignOpen}
		title={assignMode === 'move' ? de.plan.assign.moveTitle : de.plan.assign.duplicateTitle}
		description={assignItem.meal.name}
		submitLabel={assignMode === 'move' ? de.plan.assign.moveSubmit : de.plan.assign.duplicateSubmit}
		action="{actionPrefix}/{assignMode}"
		fields={{ id: assignItem.id }}
		{today}
		date={assignItem.date}
		slot={assignItem.slot}
		success={assignMode === 'move' ? de.plan.toast.moved : de.plan.toast.duplicated}
	/>
{/if}
