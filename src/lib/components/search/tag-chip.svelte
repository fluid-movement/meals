<!-- Tri-state tag chip: neutral -> include -> exclude -> neutral. -->
<script lang="ts">
	import { icons } from '#lib/components/app/icons.ts';
	import { t } from '#lib/i18n/de.ts';
	import { nextTagState, type TagState } from '#lib/search-filters.ts';
	import { cn } from '#lib/utils.js';

	let {
		name,
		state = 'neutral',
		onchange
	}: { name: string; state?: TagState; onchange?: (state: TagState) => void } = $props();

	const key = { neutral: 'tagNeutral', include: 'tagInclude', exclude: 'tagExclude' } as const;
	const label = $derived(t(`search.${key[state]}`, { name }));
</script>

<button
	type="button"
	data-state={state}
	aria-label={label}
	class={cn(
		'press inline-flex min-h-11 items-center gap-1 rounded-full border px-4 text-base transition-colors',
		state === 'neutral' && 'hover:bg-muted',
		state === 'include' && 'border-primary bg-primary/15',
		state === 'exclude' && 'border-destructive bg-destructive/10 line-through'
	)}
	onclick={() => onchange?.(nextTagState(state))}
>
	{#if state === 'include'}<icons.add aria-hidden="true" class="size-4 shrink-0" />{/if}
	{#if state === 'exclude'}<icons.exclude aria-hidden="true" class="size-4 shrink-0" />{/if}
	{name}
</button>
