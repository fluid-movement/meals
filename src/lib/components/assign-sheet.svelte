<!--
	Shared "assign to day + slot" sheet: picks a date and a slot (and, when `cooks` is given, who
	cooks) and posts them as `date`, `slot` and `cook_user_id` to `action` together with the hidden
	`fields`. Used by the planner (move, duplicate) and by requests, search and suggestions.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { addDays, isIsoDate, relativeLabel } from '#lib/date.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import SlotIcon from '#lib/components/plan/slot-icon.svelte';
	import { de } from '#lib/i18n/de.ts';
	import { formatDayShort } from '#lib/i18n/format.ts';
	import { SLOTS, type PlanSlot } from '#lib/plan-view.ts';
	import { chip } from '#lib/components/app/chip.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import CookChoice from '#lib/components/plan/cook-choice.svelte';
	import { planForm } from '#lib/components/plan/plan-form.ts';

	type Cook = { id: string; name: string };

	let {
		open = $bindable(false),
		title,
		description,
		submitLabel,
		action,
		fields = {},
		today,
		date: initialDate,
		slot: initialSlot,
		cooks,
		cook: initialCook = null,
		success,
		onsuccess
	}: {
		open?: boolean;
		title: string;
		description?: string;
		submitLabel: string;
		/** Form action URL, e.g. "?/move". */
		action: string;
		/** Extra hidden fields, e.g. { id }. */
		fields?: Record<string, string>;
		/** The client's today (YYYY-MM-DD); quick day choices start here. */
		today: string;
		date?: string;
		slot?: PlanSlot;
		/** When given, a who-cooks choice is shown (empty = unspecified). */
		cooks?: Cook[];
		cook?: string | null;
		/** Toast text on success. */
		success?: string;
		onsuccess?: () => void;
	} = $props();

	let date = $state('');
	let slot = $state<PlanSlot>('dinner');
	let cookId = $state('');
	let busy = $state(false);

	// Start from the given values every time the sheet opens.
	$effect(() => {
		if (!open) return;
		// `today` refreshes on focus; it must not reset the choices made while open.
		untrack(() => {
			date = initialDate ?? today;
			slot = initialSlot ?? 'dinner';
			cookId = initialCook ?? '';
		});
	});

	const days = $derived(Array.from({ length: 7 }, (_, i) => addDays(today, i)));
	const dayLabel = (d: string) => {
		const diff = days.indexOf(d);
		return diff >= 0 && diff <= 2 ? relativeLabel(d, today) : formatDayShort(d);
	};

	const uid = $props.id();
</script>

<Sheet.Root bind:open>
	<Sheet.Content
		side="bottom"
		class="mx-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl pb-[env(safe-area-inset-bottom)]"
	>
		<Sheet.Header>
			<Sheet.Title class="font-display text-xl">{title}</Sheet.Title>
			{#if description}<Sheet.Description>{description}</Sheet.Description>{/if}
		</Sheet.Header>
		<form
			method="POST"
			{action}
			class="flex flex-col gap-5 px-6 pb-6"
			{@attach planForm({
				success,
				onbusy: (b) => (busy = b),
				onsuccess: () => {
					open = false;
					onsuccess?.();
				}
			})}
		>
			{#each Object.entries(fields) as [key, value] (key)}
				<input type="hidden" name={key} {value} />
			{/each}

			<fieldset class="flex flex-col gap-2">
				<legend id="{uid}-date" class="mb-2 inline-flex items-center gap-1.5 font-medium">
					<icons.plan aria-hidden="true" class="size-4 shrink-0" />{de.plan.assign.date}
				</legend>
				<ToggleGroup.Root
					type="single"
					bind:value={
						() => date,
						(next) => {
							// Client state only (the date Input posts the date). Tapping the chosen chip again
							// sets "" in a single ToggleGroup: ignored, so the date stays.
							if (next) date = next;
						}
					}
					spacing={2}
					aria-labelledby="{uid}-date"
					class="flex-wrap"
				>
					{#each days as d (d)}
						<ToggleGroup.Item value={d} class={chip}>{dayLabel(d)}</ToggleGroup.Item>
					{/each}
				</ToggleGroup.Root>
				<label class="mt-1 flex items-center gap-3">
					<span class="shrink-0 text-sm text-muted-foreground">{de.plan.assign.otherDate}</span>
					<Input type="date" name="date" required bind:value={date} class="min-w-0 flex-1" />
				</label>
			</fieldset>

			<fieldset class="flex flex-col gap-2">
				<legend id="{uid}-slot" class="mb-2 inline-flex items-center gap-1.5 font-medium">
					<icons.meal aria-hidden="true" class="size-4 shrink-0" />{de.plan.assign.slot}
				</legend>
				<RadioGroup.Root
					bind:value={() => slot, (v: string) => (slot = v as PlanSlot)}
					name="slot"
					orientation="horizontal"
					aria-labelledby="{uid}-slot"
					class="grid grid-cols-2 gap-2"
				>
					{#each SLOTS as s (s)}
						<RadioGroup.Item value={s} class={chip}>
							<SlotIcon of={s} />
							{de.plan.slots[s]}
						</RadioGroup.Item>
					{/each}
				</RadioGroup.Root>
			</fieldset>

			{#if cooks}
				<CookChoice {cooks} bind:value={cookId} />
			{/if}

			<Button
				type="submit"
				disabled={busy || !isIsoDate(date)}
				class="press h-12 rounded-full px-6 text-base"
			>
				{submitLabel}
			</Button>
		</form>
	</Sheet.Content>
</Sheet.Root>
