<!-- Reusable "Wünschen" form for meal cards; posts the meal id to the page's `request` action. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { fromAction } from 'svelte/attachments';
	import { toast } from 'svelte-sonner';
	import { icons } from '#lib/components/app/icons.ts';
	import { actionErrorMessage } from '#lib/action-errors.ts';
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
	let form: HTMLFormElement | undefined = $state();

	/** For callers that hide this form and trigger it elsewhere, e.g. from a row menu. */
	export function submit() {
		if (!busy) form?.requestSubmit();
	}

	const requestEnhance = fromAction(enhance, () => ({ formData }) => {
		busy = true;
		const note = formData.get('note');
		const typedNote = typeof note === 'string' && note.trim() !== '';
		return async ({ result, update }) => {
			busy = false;
			// Only the first note of a wish is stored: a second one stays in the field.
			let noteDropped = false;
			if (result.type === 'success') {
				if (result.data?.requested === 'exists') {
					noteDropped = typedNote;
					toast.info(noteDropped ? de.requests.noteNotSaved : de.requests.alreadyRequested);
				} else toast.success(de.requests.requested);
			} else if (result.type === 'failure' || result.type === 'error') {
				toast.error(actionErrorMessage(result));
			}
			// update() on an error would swap the whole page for the error page.
			if (result.type !== 'error') await update({ reset: !noteDropped });
		};
	});
</script>

<form
	bind:this={form}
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
			class="min-w-0 flex-1"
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
