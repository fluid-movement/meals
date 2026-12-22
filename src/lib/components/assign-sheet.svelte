<!--
	Shared "assign to day + slot" sheet: picks a date and a slot (and, when `cooks` is given, who
	cooks) and posts them as `date`, `slot` and `cook_user_id` to `action` together with the hidden
	`fields`. Used by the planner (move, duplicate) and by requests, search and suggestions. The
	other props go to the form, see assign-form.svelte.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import AssignForm from './assign-form.svelte';
	import * as Sheet from '#lib/components/ui/sheet/index.js';

	let {
		open = $bindable(false),
		title,
		description,
		onsuccess,
		...rest
	}: {
		open?: boolean;
		title: string;
		description?: string;
	} & ComponentProps<typeof AssignForm> = $props();
</script>

<Sheet.Root bind:open>
	<Sheet.Content side="bottom" class="max-h-[90dvh] overflow-y-auto">
		<Sheet.Header>
			<Sheet.Title class="text-xl">{title}</Sheet.Title>
			{#if description}<Sheet.Description>{description}</Sheet.Description>{/if}
		</Sheet.Header>
		<AssignForm
			{...rest}
			onsuccess={() => {
				open = false;
				onsuccess?.();
			}}
		/>
	</Sheet.Content>
</Sheet.Root>
