<!-- Reusable "Wünschen" form for meal cards; posts the meal id to the page's `request` action. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { fromAction } from 'svelte/attachments';
	import { toast } from 'svelte-sonner';
	import { icons } from '#lib/components/app/icons.ts';
	import { de } from '#lib/i18n/de.ts';
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';

	let {
		mealId,
		action = '?/request',
		withNote = false,
		class: className
	}: { mealId: string; action?: string; withNote?: boolean; class?: string } = $props();

	let busy = $state(false);

	const requestEnhance = fromAction(enhance, () => () => {
		busy = true;
		return async ({ result, update }) => {
			busy = false;
			if (result.type === 'success') {
				if (result.data?.requested === 'exists') toast.info(de.requests.alreadyRequested);
				else toast.success(de.requests.requested);
			} else if (result.type === 'failure') toast.error(de.meals.notFound);
			else if (result.type === 'error') toast.error(de.errors.generic);
			await update({ reset: true });
		};
	});
</script>

<form
	method="POST"
	{action}
	class={cn('flex items-center gap-2', className)}
	{@attach requestEnhance}
>
	<input type="hidden" name="id" value={mealId} />
	{#if withNote}
		<label class="sr-only" for="request-note-{mealId}">{de.requests.noteLabel}</label>
		<Input
			id="request-note-{mealId}"
			name="note"
			maxlength={500}
			autocomplete="off"
			placeholder={de.requests.notePlaceholder}
			class="h-11 min-w-0 flex-1 text-base"
		/>
	{/if}
	<button
		type="submit"
		disabled={busy}
		aria-label={withNote ? undefined : de.requests.request}
		class="press flex h-12 min-w-12 shrink-0 items-center justify-center gap-1 rounded-full px-3 text-base text-muted-foreground transition-colors hover:text-primary disabled:opacity-50"
	>
		<icons.wish aria-hidden="true" class="size-6" />
		{#if withNote}{de.requests.request}{/if}
	</button>
</form>
