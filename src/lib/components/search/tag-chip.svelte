<!-- Tri-state tag chip: neutral -> include -> exclude -> neutral. -->
<script lang="ts">
	import { chip } from '#lib/components/app/chip.ts';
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
		chip,
		state === 'include' && 'border-primary bg-primary/15 hover:bg-primary/15',
		state === 'exclude' &&
			'border-destructive bg-destructive/10 line-through hover:bg-destructive/10'
	)}
	onclick={() => onchange?.(nextTagState(state))}
>
	{#if state === 'include'}<icons.add aria-hidden="true" class="size-4 shrink-0" />{/if}
	{#if state === 'exclude'}<icons.exclude aria-hidden="true" class="size-4 shrink-0" />{/if}
	{name}
</button>
