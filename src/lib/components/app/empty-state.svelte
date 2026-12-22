<script lang="ts">
	import type { Snippet } from 'svelte';
	import { de } from '#lib/i18n/de.ts';
	import { icons, type IconComponent } from './icons.ts';

	let {
		icon: Icon = icons.meal,
		title = de.empty.title,
		text = de.empty.text,
		level = 2,
		children
	}: {
		icon?: IconComponent;
		title?: string;
		text?: string;
		/** Heading level: 1 where the empty state is the whole page. */
		level?: 1 | 2;
		children?: Snippet;
	} = $props();
</script>

<div
	class="flex flex-col items-center gap-2 rounded-3xl border-2 border-dashed bg-card px-6 py-12 text-center"
>
	<div class="bob text-primary" aria-hidden="true"><Icon aria-hidden="true" class="size-14" /></div>
	<svelte:element this={`h${level}`} class="font-display text-xl font-semibold">
		{title}
	</svelte:element>
	<p class="max-w-xs text-muted-foreground">{text}</p>
	{#if children}<div class="mt-3">{@render children()}</div>{/if}
</div>
