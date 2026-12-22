<!-- Actions on one planned item: order in its slot, note and who cooks, move, duplicate, remove. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { icons } from '#lib/components/app/icons.ts';
	import SlotIcon from './slot-icon.svelte';
	import { de, t } from '#lib/i18n/de.ts';
	import { formatLongDate } from '#lib/i18n/format.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import CookChoice from './cook-choice.svelte';
	import { planForm } from './plan-form.ts';
	import { undoToast } from '#lib/undo-toast.ts';
	import type { RemovedItem } from '#lib/server/plan.ts';
	import type { PlanCook, PlanItem } from './types.ts';

	let {
		open = $bindable(false),
		busy = $bindable(false),
		item,
		position,
		cooks,
		actionPrefix,
		onmove,
		onduplicate
	}: {
		open?: boolean;
		/** True while one of the sheet's own actions is in flight. */
		busy?: boolean;
		item: PlanItem | null;
		/** The item's place among the items of its day and slot (0-based index). */
		position: { index: number; count: number };
		cooks: PlanCook[];
		actionPrefix: string;
		onmove: (item: PlanItem) => void;
		onduplicate: (item: PlanItem) => void;
	} = $props();

	let note = $state('');
	let cookId = $state('');

	// Seed the fields only when the sheet opens or a different item is shown; refreshed data
	// (focus revalidation, the other user's change) must not overwrite what is being typed.
	// A $derived only changes when the id does, so a refreshed `item` object does not re-seed.
	const seedKey = $derived(open ? (item?.id ?? null) : null);
	$effect(() => {
		if (!seedKey) return;
		untrack(() => {
			note = item?.note ?? '';
			cookId = item?.cook_user_id ?? '';
		});
	});

	const close = () => (open = false);

	/** Removal happens at once; the toast's "Rückgängig" posts the removed values back. */
	function removed(data: Record<string, unknown> | undefined, action: URL, name: string) {
		close();
		const gone = data?.removed as RemovedItem | undefined;
		if (!gone) return;
		const restoreUrl = action.href.replace(/\/remove$/, '/restore');
		undoToast(t('plan.toast.removed', { name }), restoreUrl, {
			id: gone.id,
			date: gone.date,
			slot: gone.slot,
			sort_order: String(gone.sort_order),
			note: gone.note ?? '',
			cook_user_id: gone.cook_user_id ?? '',
			meal_id: gone.meal_id
		});
	}
	const onbusy = (b: boolean) => (busy = b);

	// The name is taken when the form is set up: a focus refresh can drop `item` while the
	// removal is still in flight.
	const removeForm = (name: string) =>
		planForm({ onbusy, onsuccess: (data, action) => removed(data, action, name) });
</script>

<Sheet.Root bind:open>
	<Sheet.Content
		side="bottom"
		class="mx-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl pb-[env(safe-area-inset-bottom)]"
	>
		{#if item}
			<Sheet.Header>
				<Sheet.Title class="font-display text-xl">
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
							<form
								method="POST"
								action="{actionPrefix}/reorder"
								class="flex"
								{@attach planForm({ onbusy })}
							>
								<input type="hidden" name="id" value={item.id} />
								<input type="hidden" name="direction" value={btn.dir} />
								<Button
									type="submit"
									variant="outline"
									disabled={busy || btn.off}
									size="touch"
									class="press w-full"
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
					class="flex flex-col gap-4"
					{@attach planForm({ success: de.plan.toast.saved, onbusy, onsuccess: close })}
				>
					<input type="hidden" name="id" value={item.id} />
					<div class="flex flex-col gap-2">
						<Label for="plan-item-note" class="text-base">
							<icons.note aria-hidden="true" class="size-4 shrink-0" />{de.plan.item.note}
						</Label>
						<Textarea
							id="plan-item-note"
							name="note"
							bind:value={note}
							rows={2}
							placeholder={de.plan.item.notePlaceholder}
							class="text-base"
						/>
					</div>
					<CookChoice {cooks} bind:value={cookId} />
					<Button type="submit" disabled={busy} size="touch" class="press">
						{de.plan.item.save}
					</Button>
				</form>

				<div class="grid grid-cols-2 gap-2">
					<Button
						type="button"
						variant="secondary"
						size="touch"
						class="press"
						onclick={() => {
							close();
							onmove(item);
						}}
					>
						<icons.move data-icon="inline-start" aria-hidden="true" />
						{de.plan.item.move}
					</Button>
					<Button
						type="button"
						variant="secondary"
						size="touch"
						class="press"
						onclick={() => {
							close();
							onduplicate(item);
						}}
					>
						<icons.duplicate data-icon="inline-start" aria-hidden="true" />
						{de.plan.item.duplicate}
					</Button>
					<Button
						href={resolve('/meals/[id]', { id: item.meal.id })}
						variant="outline"
						size="touch"
						class="press"
					>
						<icons.meal data-icon="inline-start" aria-hidden="true" />
						{de.plan.item.showMeal}
					</Button>
					<form
						method="POST"
						action="{actionPrefix}/remove"
						class="flex"
						{@attach removeForm(item.meal.name)}
					>
						<input type="hidden" name="id" value={item.id} />
						<Button
							type="submit"
							variant="destructive"
							disabled={busy}
							size="touch"
							class="press w-full"
						>
							<icons.delete data-icon="inline-start" aria-hidden="true" />
							{de.plan.item.remove}
						</Button>
					</form>
				</div>
			</div>
		{/if}
	</Sheet.Content>
</Sheet.Root>
