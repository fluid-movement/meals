<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		subtitle,
		emoji,
		actions
	}: { title: string; subtitle?: string; emoji?: string; actions?: Snippet } = $props();
</script>

<header class="mb-6 flex items-start justify-between gap-3">
	<div>
		<h1 class="font-display text-3xl font-semibold tracking-tight">
			{#if emoji}<span aria-hidden="true" class="mr-1">{emoji}</span>{/if}{title}
		</h1>
		{#if subtitle}<p class="mt-1 text-muted-foreground">{subtitle}</p>{/if}
	</div>
	{#if actions}<div class="flex shrink-0 items-center gap-2">{@render actions()}</div>{/if}
</header>
