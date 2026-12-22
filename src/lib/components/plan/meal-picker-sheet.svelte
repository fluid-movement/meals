<!--
	Slot picker sheet, see meal-picker.svelte. The optional `top` snippet is rendered above the meal
	list (the planner puts its "Wünsche" section and the suggestions there).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import SlotIcon from './slot-icon.svelte';
	import MealPicker from './meal-picker.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import { formatLongDate } from '#lib/i18n/format.ts';
	import type { PlanSlot } from '#lib/plan-view.ts';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import type { PlanMeal } from './types.ts';

	let {
		open = $bindable(false),
		date,
		slot,
		...rest
	}: {
		open?: boolean;
		date: string;
		slot: PlanSlot;
		meals: PlanMeal[];
		actionPrefix: string;
		top?: Snippet<[{ date: string; slot: PlanSlot; close: () => void }]>;
	} = $props();

	// On touch screens a focused search field would open the keyboard over the list meant for
	// tapping, so the title takes the focus there. With a mouse the default (search) stays.
	let title = $state<HTMLElement | null>(null);
	function onOpenAutoFocus(event: Event) {
		if (!matchMedia('(pointer: coarse)').matches) return;
		event.preventDefault();
		title?.focus();
	}
</script>

<Sheet.Root bind:open>
	<Sheet.Content {onOpenAutoFocus} side="bottom" class="h-[85dvh]">
		<Sheet.Header class="pb-3">
			<Sheet.Title bind:ref={title} tabindex={-1} class="text-xl outline-none">
				<SlotIcon of={slot} class="mr-1 inline-block size-5 align-[-0.15em] text-primary" />
				{t('plan.picker.title', { slot: de.plan.slots[slot], date: formatLongDate(date) })}
			</Sheet.Title>
			<Sheet.Description>{de.plan.picker.description}</Sheet.Description>
		</Sheet.Header>

		<MealPicker target={{ date, slot }} {...rest} onclose={() => (open = false)} />
	</Sheet.Content>
</Sheet.Root>
