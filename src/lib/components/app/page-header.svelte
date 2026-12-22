<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { de } from '#lib/i18n/de.ts';
	import { icons } from './icons.ts';

	let {
		title,
		subtitle,
		actions,
		backHref
	}: {
		title: string;
		subtitle?: string;
		actions?: Snippet;
		/** Fixed parent page of the back link; never browser history. */
		backHref?: string;
	} = $props();
</script>

<header class="mb-6">
	{#if backHref}
		<div class="mb-4">
			<Button
				href={backHref}
				variant="ghost"
				size="touch"
				class="press -ml-3 px-3 text-muted-foreground"
			>
				<icons.back data-icon="inline-start" aria-hidden="true" />
				{de.common.back}
			</Button>
		</div>
	{/if}
	<div class="flex items-start justify-between gap-3">
		<div class="min-w-0">
			<h1 class="font-display text-3xl font-semibold tracking-tight">{title}</h1>
			{#if subtitle}<p class="mt-1 text-muted-foreground">{subtitle}</p>{/if}
		</div>
		{#if actions}<div class="flex shrink-0 items-center gap-2">{@render actions()}</div>{/if}
	</div>
</header>
