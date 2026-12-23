<!--
	A meal's small picture, or the placeholder when it has none, the address is not https or the
	picture does not load.
-->
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import { icons } from '#lib/components/app/icons.ts';
	import { isHttpsUrl } from '#lib/meal-schema.ts';
	import { cn } from '#lib/utils.js';

	/** `row` is the meal list's: smaller on phones, where it shows no placeholder. */
	const sizes = {
		sm: { box: 'size-9 rounded-xl', fallback: 'flex', icon: 'size-5' },
		row: {
			box: 'size-8 rounded-xl sm:size-12 sm:rounded-card-inner',
			fallback: 'hidden sm:flex',
			icon: 'size-6'
		},
		md: { box: 'size-12 rounded-card-inner', fallback: 'flex', icon: 'size-6' },
		lg: { box: 'size-32 rounded-3xl', fallback: 'flex', icon: 'size-12' }
	};

	let {
		image,
		size = 'sm',
		class: className
	}: { image: string | null; size?: keyof typeof sizes; class?: string } = $props();

	// The address that did not load; another one gets its own try.
	let failed = $state<string | null>(null);
	const look = $derived(sizes[size]);

	// An attachment, not `onerror`: for that Svelte renders an inline handler, which the CSP blocks.
	// So the error may have happened before this runs, and `decode` finds it.
	const watch: Attachment<HTMLImageElement> = (img) => {
		const fail = () => (failed = img.getAttribute('src'));
		if (img.complete && img.naturalWidth === 0) img.decode().catch(fail);
		return on(img, 'error', fail);
	};
</script>

{#if isHttpsUrl(image) && image !== failed}
	<img
		src={image}
		alt=""
		loading="lazy"
		referrerpolicy="no-referrer"
		class={cn('shrink-0 object-cover', look.box, className)}
		{@attach watch}
	/>
{:else}
	<span
		aria-hidden="true"
		class={cn(
			'shrink-0 items-center justify-center bg-accent text-accent-foreground',
			look.box,
			look.fallback,
			className
		)}
	>
		<icons.meal aria-hidden="true" class={cn('shrink-0', look.icon)} />
	</span>
{/if}
