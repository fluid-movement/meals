<!-- Reusable "Wünschen" form for meal cards; posts the meal id to the page's `request` action. -->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { icons } from '#lib/components/app/icons.ts';
	import { de } from '#lib/i18n/de.ts';
	import { WISH_NOTE_MAX } from '#lib/meal-schema.ts';
	import { Input } from '#lib/components/ui/input/index.js';
	import { submitForm } from '#lib/submit-form.ts';
	import { cn } from '#lib/utils.js';

	let {
		mealId,
		action = '?/request',
		withNote = false,
		class: className
	}: { mealId: string; action?: string; withNote?: boolean; class?: string } = $props();

	let note = $state('');
	let form: HTMLFormElement | undefined = $state();

	/** For callers that hide this form and trigger it elsewhere, e.g. from a row menu. */
	export function submit() {
		form?.requestSubmit();
	}

	function requested(data: Record<string, unknown> | undefined) {
		// Only the first note of a wish is stored: a second one stays in the field.
		if (data?.requested === 'exists') {
			toast.info(note.trim() ? de.requests.noteNotSaved : de.requests.alreadyRequested);
		} else {
			toast.success(de.requests.requested);
			note = '';
		}
	}
</script>

<form
	bind:this={form}
	method="POST"
	{action}
	class={cn('flex items-center gap-2', className)}
	{@attach submitForm({ onsuccess: requested })}
>
	<input type="hidden" name="id" value={mealId} />
	{#if withNote}
		<label class="sr-only" for="request-note-{mealId}">{de.requests.noteLabel}</label>
		<Input
			id="request-note-{mealId}"
			name="note"
			bind:value={note}
			maxlength={WISH_NOTE_MAX}
			autocomplete="off"
			placeholder={de.requests.notePlaceholder}
			class="min-w-0 flex-1"
		/>
	{/if}
	<button
		type="submit"
		aria-label={withNote ? undefined : de.requests.request}
		class="press flex h-12 min-w-12 shrink-0 items-center justify-center gap-1 rounded-full px-3 text-base text-muted-foreground transition-colors hover:text-primary"
	>
		<icons.wish aria-hidden="true" class="size-6" />
		{#if withNote}{de.requests.request}{/if}
	</button>
</form>
