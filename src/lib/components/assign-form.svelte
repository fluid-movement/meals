<!--
	The form of the assign sheet. Created when the sheet opens, with the day, slot and cook given
	then: refreshed data (also `today`) must not reset the choices made while it is open.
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
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import CookChoice from '#lib/components/plan/cook-choice.svelte';
	import { submitForm } from '#lib/submit-form.ts';

	type Props = {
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
		cooks?: { id: string; name: string }[];
		cook?: string | null;
		/** Toast text on success. */
		success?: string;
		onsuccess?: () => void;
	};

	let {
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
	}: Props = $props();

	let date = $state(untrack(() => initialDate ?? today));
	let slot = $state<PlanSlot>(untrack(() => initialSlot ?? 'dinner'));
	let cookId = $state(untrack(() => initialCook ?? ''));

	const days = $derived(Array.from({ length: 7 }, (_, i) => addDays(today, i)));
	const dayLabel = (d: string) => {
		const diff = days.indexOf(d);
		return diff >= 0 && diff <= 2 ? relativeLabel(d, today) : formatDayShort(d);
	};

	const uid = $props.id();
</script>

<form
	method="POST"
	{action}
	class="flex flex-col gap-5 px-6 pb-6"
	{@attach submitForm({ success, onsuccess })}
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

	<Button type="submit" disabled={!isIsoDate(date)}>
		{submitLabel}
	</Button>
</form>
