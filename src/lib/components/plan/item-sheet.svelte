<!-- Actions on one planned item, see item-form.svelte. -->
<script lang="ts">
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import ItemForm from './item-form.svelte';
	import type { PlanCook, PlanItem } from './types.ts';

	let {
		open = $bindable(false),
		item,
		...rest
	}: {
		open?: boolean;
		/** The item as it was when the sheet opened: a new object for every opening. */
		item: PlanItem | null;
		position: { index: number; count: number };
		cooks: PlanCook[];
		actionPrefix: string;
		onmove: (item: PlanItem) => void;
		onduplicate: (item: PlanItem) => void;
	} = $props();
</script>

<Sheet.Root bind:open>
	<Sheet.Content side="bottom" class="max-h-[90dvh] overflow-y-auto">
		{#if item}
			<!-- Opened again while it still closes, the sheet starts over. -->
			{#key item}
				<ItemForm {item} {...rest} onclose={() => (open = false)} />
			{/key}
		{/if}
	</Sheet.Content>
</Sheet.Root>
