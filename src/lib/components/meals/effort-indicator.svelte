<script lang="ts">
	import { icons } from '#lib/components/app/icons.ts';
	import { t } from '#lib/i18n/de.ts';
	import { cn } from '#lib/utils.js';

	// `decorative` hides it from assistive tech where nearby text already names the effort.
	let {
		level,
		decorative = false,
		class: className
	}: { level: number; decorative?: boolean; class?: string } = $props();

	const Flame = icons.effort;
</script>

<span
	class={cn('inline-flex items-center gap-0.5 text-primary', className)}
	role={decorative ? undefined : 'img'}
	aria-label={decorative ? undefined : t('meals.effortLevel', { n: level })}
	aria-hidden={decorative ? 'true' : undefined}
>
	{#each { length: level }, i (i)}
		<Flame aria-hidden="true" class="size-4 shrink-0" />
	{/each}
</span>
