<script lang="ts">
	import { slotIcons } from '#lib/components/app/icons.ts';
	import type { PlanSlot } from '#lib/plan-view.ts';
	import { cn } from '#lib/utils.js';

	let { of, class: className }: { of: PlanSlot; class?: string } = $props();

	const Icon = $derived(slotIcons[of]);
</script>

<Icon aria-hidden="true" class={cn('size-4 shrink-0', className)} />
