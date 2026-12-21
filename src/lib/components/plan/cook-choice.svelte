<script lang="ts">
	import { icons } from '#lib/components/app/icons.ts';
	import { de } from '#lib/i18n/de.ts';
	import { cn } from '#lib/utils.js';

	type Cook = { id: string; name: string };

	let {
		cooks,
		value = $bindable(''),
		name = 'cook_user_id'
	}: { cooks: Cook[]; value?: string; name?: string } = $props();

	const options = $derived([{ id: '', name: de.plan.item.cookNone }, ...cooks]);
</script>

<fieldset class="flex flex-col gap-2">
	<legend class="mb-2 inline-flex items-center gap-1.5 font-medium">
		<icons.cookPerson aria-hidden="true" class="size-4 shrink-0" />{de.plan.item.cook}
	</legend>
	<div class="flex flex-wrap gap-2">
		{#each options as option (option.id)}
			<label
				class={cn(
					'press inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-base transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
					value === option.id ? 'border-primary bg-primary/15' : 'hover:bg-muted'
				)}
			>
				<input type="radio" class="sr-only" {name} value={option.id} bind:group={value} />
				{option.name}
			</label>
		{/each}
	</div>
</fieldset>
