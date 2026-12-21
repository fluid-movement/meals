<script lang="ts">
	import { enhance } from '$app/forms';
	import { fromAction } from 'svelte/attachments';
	import { icons } from '#lib/components/app/icons.ts';
	import { de } from '#lib/i18n/de.ts';
	import { cn } from '#lib/utils.js';

	let {
		mealId,
		liked,
		action = '?/toggleLike',
		class: className
	}: { mealId: string; liked: boolean; action?: string; class?: string } = $props();

	const HeartIcon = icons.like;

	// Optimistic value while the request is in flight; null means "use the server value".
	let optimistic = $state<boolean | null>(null);
	const shown = $derived(optimistic ?? liked);

	const likeEnhance = fromAction(enhance, () => () => {
		optimistic = !liked;
		return async ({ update }) => {
			await update({ reset: false });
			optimistic = null;
		};
	});
</script>

<form method="POST" {action} class="flex" {@attach likeEnhance}>
	<input type="hidden" name="id" value={mealId} />
	<button
		type="submit"
		aria-pressed={shown}
		aria-label={shown ? de.meals.unlike : de.meals.like}
		class={cn(
			'press flex size-12 shrink-0 items-center justify-center rounded-full transition-colors',
			shown ? 'text-primary' : 'text-muted-foreground hover:text-primary',
			className
		)}
	>
		<HeartIcon aria-hidden="true" class="size-6" fill={shown ? 'currentColor' : 'none'} />
	</button>
</form>
