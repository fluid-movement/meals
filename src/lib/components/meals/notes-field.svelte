<script lang="ts">
	import { onMount } from 'svelte';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { de } from '#lib/i18n/de.ts';
	import { MEAL_LIMITS } from '#lib/meal-schema.ts';
	import { parseNotes } from '#lib/notes.ts';

	let {
		value,
		labelledby,
		...control
	}: {
		value: string;
		/** The label's id: `for` does not reach the editor, which is no form control. */
		labelledby: string;
		id: string;
		'aria-invalid'?: true;
		'aria-describedby'?: string;
	} = $props();

	// What is saved: the stored text itself until something is changed.
	// svelte-ignore state_referenced_locally
	let notes = $state(value);
	let textarea = $state<HTMLTextAreaElement | null>(null);

	// The editor is loaded only here and only when it can hold the text; until then, or without a
	// connection, the plain field does.
	type Module = typeof import('./notes-editor.svelte');
	let NotesEditor = $state.raw<Module['default']>();
	let start = $state.raw<ReturnType<Module['readNotes']>>(null);
	onMount(() => {
		let mounted = true;
		if (parseNotes(notes)) {
			import('./notes-editor.svelte').then(
				(module) => {
					if (!mounted) return;
					// Read only now: something may have been typed meanwhile.
					const focused = textarea && document.activeElement === textarea;
					start = module.readNotes(notes, focused ? textarea!.selectionStart : null);
					NotesEditor = module.default;
				},
				() => {}
			);
		}
		return () => {
			mounted = false;
		};
	});

	const attributes = $derived(
		Object.fromEntries(
			Object.entries({ ...control, 'aria-labelledby': labelledby })
				.filter(([, set]) => set !== undefined)
				.map(([name, set]) => [name, String(set)])
		)
	);
</script>

{#if NotesEditor && start}
	<NotesEditor bind:notes {start} {attributes} />
	<input type="hidden" name="notes" value={notes} />
{:else}
	<Textarea
		{...control}
		bind:ref={textarea}
		name="notes"
		bind:value={notes}
		maxlength={MEAL_LIMITS.notes}
		placeholder={de.meals.fields.notesPlaceholder}
		rows={4}
		class="text-base"
	/>
{/if}
