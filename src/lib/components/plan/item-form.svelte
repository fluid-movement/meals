<!--
	The content of the item sheet: order in its slot, note and who cooks, move, duplicate, remove.
	Created when the sheet opens, with the item as it was then: refreshed data (focus, the other
	user's change) must not overwrite what is being typed, or empty the sheet while it closes.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { icons } from '#lib/components/app/icons.ts';
	import SlotIcon from './slot-icon.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import { formatLongDate } from '#lib/i18n/format.ts';
	import { MEAL_LIMITS } from '#lib/meal-schema.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import CookChoice from './cook-choice.svelte';
	import { submitForm } from '#lib/submit-form.ts';
	import { undoToast } from '#lib/undo-toast.ts';
	import type { RemovedItem } from '#lib/server/plan.ts';
	import type { PlanCook, PlanItem } from './types.ts';

	let {
		item,
		position,
		cooks,
		actionPrefix,
		onclose,
		onmove,
		onduplicate
	}: {
		item: PlanItem;
		/** The item's place among the items of its day and slot (0-based index), always current. */
		position: { index: number; count: number };
		cooks: PlanCook[];
		actionPrefix: string;
		onclose: () => void;
		onmove: (item: PlanItem) => void;
		onduplicate: (item: PlanItem) => void;
	} = $props();

	let note = $state(untrack(() => item.note ?? ''));
	let cookId = $state(untrack(() => item.cook_user_id ?? ''));

	/** Removal happens at once; the toast's "Rückgängig" posts the removed values back. */
	function removed(data: Record<string, unknown> | undefined, action: URL) {
		onclose();
		const gone = data?.removed as RemovedItem | undefined;
		if (!gone) return;
		const restoreUrl = action.href.replace(/\/remove$/, '/restore');
		undoToast(t('plan.toast.removed', { name: item.meal.name }), restoreUrl, {
			id: gone.id,
			date: gone.date,
			slot: gone.slot,
			sort_order: String(gone.sort_order),
			note: gone.note ?? '',
			cook_user_id: gone.cook_user_id ?? '',
			meal_id: gone.meal_id
		});
	}
</script>

<Sheet.Header>
	<Sheet.Title class="text-xl">
		<SlotIcon of={item.slot} class="mr-1 inline-block size-5 align-[-0.15em] text-primary" />
		{item.meal.name}
	</Sheet.Title>
	<Sheet.Description>
		{de.plan.slots[item.slot]} · {formatLongDate(item.date)}
	</Sheet.Description>
</Sheet.Header>

<div class="flex flex-col gap-5 px-6 pb-6">
	{#if position.count > 1}
		<!-- Reordering keeps the sheet open, so an item can move several places. -->
		<div class="grid grid-cols-2 gap-2" role="group" aria-label={de.plan.item.order}>
			{#each [{ dir: 'up', label: de.plan.moveUp, icon: icons.moveUp, off: position.index <= 0 }, { dir: 'down', label: de.plan.moveDown, icon: icons.moveDown, off: position.index >= position.count - 1 }] as btn (btn.dir)}
				<form method="POST" action="{actionPrefix}/reorder" class="flex" {@attach submitForm()}>
					<input type="hidden" name="id" value={item.id} />
					<input type="hidden" name="direction" value={btn.dir} />
					<!-- Not `disabled` at the ends of the list: that would drop the keyboard focus. -->
					<Button
						type="submit"
						variant="outline"
						aria-disabled={btn.off}
						onclick={(event: MouseEvent) => {
							if (btn.off) event.preventDefault();
						}}
						class="w-full aria-disabled:pointer-events-none aria-disabled:opacity-50"
					>
						<btn.icon data-icon="inline-start" aria-hidden="true" />
						{btn.label}
					</Button>
				</form>
			{/each}
		</div>
	{/if}
	<form
		method="POST"
		action="{actionPrefix}/update"
		novalidate
		class="flex flex-col gap-4"
		{@attach submitForm({ success: de.plan.toast.saved, onsuccess: onclose })}
	>
		<input type="hidden" name="id" value={item.id} />
		<div class="flex flex-col gap-2">
			<Label for="plan-item-note" class="text-base">
				<icons.note aria-hidden="true" class="size-4 shrink-0" />{de.plan.item.note}
			</Label>
			<Textarea
				id="plan-item-note"
				name="note"
				maxlength={MEAL_LIMITS.notes}
				bind:value={note}
				rows={2}
				placeholder={de.plan.item.notePlaceholder}
				class="text-base"
			/>
		</div>
		<CookChoice {cooks} bind:value={cookId} />
		<Button type="submit">
			{de.plan.item.save}
		</Button>
	</form>

	<div class="grid grid-cols-2 gap-2">
		<Button
			type="button"
			variant="secondary"
			onclick={() => {
				onclose();
				onmove(item);
			}}
		>
			<icons.move data-icon="inline-start" aria-hidden="true" />
			{de.plan.item.move}
		</Button>
		<Button
			type="button"
			variant="secondary"
			onclick={() => {
				onclose();
				onduplicate(item);
			}}
		>
			<icons.duplicate data-icon="inline-start" aria-hidden="true" />
			{de.plan.item.duplicate}
		</Button>
		<Button href={resolve('/meals/[id]', { id: item.meal.id })} variant="outline">
			<icons.meal data-icon="inline-start" aria-hidden="true" />
			{de.plan.item.showMeal}
		</Button>
		<form
			method="POST"
			action="{actionPrefix}/remove"
			class="flex"
			{@attach submitForm({ onsuccess: removed })}
		>
			<input type="hidden" name="id" value={item.id} />
			<Button type="submit" variant="destructive" class="w-full">
				<icons.delete data-icon="inline-start" aria-hidden="true" />
				{de.plan.item.remove}
			</Button>
		</form>
	</div>
</div>
