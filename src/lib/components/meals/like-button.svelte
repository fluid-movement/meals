<script lang="ts">
	import { enhance } from '$app/forms';
	import { fromAction } from 'svelte/attachments';
	import { toast } from 'svelte-sonner';
	import { icons } from '#lib/components/app/icons.ts';
	import { actionErrorMessage } from '#lib/action-errors.ts';
	import { t } from '#lib/i18n/de.ts';
	import { cn } from '#lib/utils.js';

	let {
		mealId,
		name,
		liked,
		action = '?/toggleLike',
		class: className
	}: {
		mealId: string;
		/** The meal's name, for the heart's label. */
		name: string;
		liked: boolean;
		action?: string;
		class?: string;
	} = $props();

	const HeartIcon = icons.like;

	// Optimistic value while requests are in flight: the state the latest tap asked for.
	// null means "use the server value".
	let optimistic = $state<boolean | null>(null);
	const shown = $derived(optimistic ?? liked);
	let latest = 0;

	const likeEnhance = fromAction(enhance, () => ({ formData }) => {
		// Send the desired state, not "toggle": a fast double tap then ends in the last tap's state.
		const desired = !shown;
		optimistic = desired;
		formData.set('liked', desired ? '1' : '0');
		const mine = ++latest;
		return async ({ result, update }) => {
			// A newer tap owns the display; its own response settles it.
			if (mine !== latest) return;
			// update() on an error would swap the whole page for the error page.
			if (result.type === 'error') toast.error(actionErrorMessage(result));
			else await update({ reset: false });
			if (mine === latest) optimistic = null;
		};
	});
</script>

<form method="POST" {action} class="flex" {@attach likeEnhance}>
	<input type="hidden" name="id" value={mealId} />
	<button
		type="submit"
		aria-pressed={shown}
		aria-label={t('meals.like', { name })}
		class={cn(
			'press flex size-12 shrink-0 items-center justify-center rounded-full transition-colors',
			shown ? 'text-primary' : 'text-muted-foreground hover:text-primary',
			className
		)}
	>
		<HeartIcon aria-hidden="true" class="size-6" fill={shown ? 'currentColor' : 'none'} />
	</button>
</form>
