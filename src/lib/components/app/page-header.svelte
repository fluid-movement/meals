<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, subtitle, actions }: { title: string; subtitle?: string; actions?: Snippet } =
		$props();
</script>

<header class="mb-6 flex items-start justify-between gap-3">
	<div class="min-w-0 wrap-anywhere">
		<h1 class="font-display text-3xl font-semibold tracking-tight">{title}</h1>
		{#if subtitle}<p class="mt-1 text-muted-foreground">{subtitle}</p>{/if}
	</div>
	{#if actions}<div class="flex shrink-0 items-center gap-2">{@render actions()}</div>{/if}
</header>
