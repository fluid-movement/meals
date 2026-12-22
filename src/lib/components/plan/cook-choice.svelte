<script lang="ts">
	import { chip } from '#lib/components/app/chip.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import { de } from '#lib/i18n/de.ts';

	type Cook = { id: string; name: string };

	let {
		cooks,
		value = $bindable(''),
		name = 'cook_user_id'
	}: { cooks: Cook[]; value?: string; name?: string } = $props();

	const uid = $props.id();
	// "Niemand" is the empty value: the hidden input then posts `cook_user_id=`.
	const options = $derived([{ id: '', name: de.plan.item.cookNone }, ...cooks]);
</script>

<fieldset class="flex flex-col gap-2">
	<legend id="{uid}-legend" class="mb-2 inline-flex items-center gap-1.5 font-medium">
		<icons.cookPerson aria-hidden="true" class="size-4 shrink-0" />{de.plan.item.cook}
	</legend>
	<RadioGroup.Root
		bind:value
		{name}
		orientation="horizontal"
		aria-labelledby="{uid}-legend"
		class="flex flex-wrap gap-2"
	>
		{#each options as option (option.id)}
			<RadioGroup.Item value={option.id} class={chip}>{option.name}</RadioGroup.Item>
		{/each}
	</RadioGroup.Root>
</fieldset>
