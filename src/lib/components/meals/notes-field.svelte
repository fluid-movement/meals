<script lang="ts">
	import { Editor, type ChainedCommands } from '@tiptap/core';
	import { onMount } from 'svelte';
	import { icons } from '#lib/components/app/icons.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Toggle } from '#lib/components/ui/toggle/index.js';
	import { de } from '#lib/i18n/de.ts';
	import { isHttpUrl, MEAL_LIMITS } from '#lib/meal-schema.ts';
	import { extensions, pasteMarkdown } from '#lib/notes.ts';

	let {
		value,
		labelledby,
		...control
	}: {
		/** The document as JSON, or ''. */
		value: string;
		/** The label's id: `for` does not reach the editor, which is no form control. */
		labelledby: string;
		id: string;
		'aria-invalid'?: true;
		'aria-describedby'?: string;
	} = $props();

	// What is saved.
	// svelte-ignore state_referenced_locally
	let notes = $state(value);

	const f = de.meals.fields;
	const uid = $props.id();

	let element: HTMLElement;
	let editor: Editor;
	/** What is formatted at the cursor. */
	let active = $state.raw({
		heading: false,
		subheading: false,
		bold: false,
		italic: false,
		bulletList: false,
		orderedList: false,
		link: false
	});
	type Format = keyof typeof active;
	// svelte-ignore state_referenced_locally
	let empty = $state(!value);
	/** The typed address while the link row is open. */
	let address = $state<string | null>(null);
	let addressWrong = $state(false);

	onMount(() => {
		editor = new Editor({
			element,
			extensions,
			content: value ? JSON.parse(value) : '',
			editorProps: {
				// Keeps the cursor clear of the toolbar above and the phone's tab bar below.
				scrollThreshold: 90,
				scrollMargin: 90,
				handlePaste: (_, event) => pasteMarkdown(editor, event.clipboardData),
				attributes: {
					...Object.fromEntries(
						Object.entries(control).flatMap(([name, set]) => (set ? [[name, String(set)]] : []))
					),
					'aria-labelledby': labelledby,
					role: 'textbox',
					'aria-multiline': 'true',
					class: 'notes min-h-32 px-3 py-3 text-base outline-none'
				}
			},
			onUpdate: () => (notes = editor.isEmpty ? '' : JSON.stringify(editor.getJSON())),
			onTransaction: ({ editor }) => show(editor)
		});
		show(editor);
		return () => editor.destroy();
	});

	function show(editor: Editor) {
		active = {
			heading: editor.isActive('heading', { level: 2 }),
			subheading: editor.isActive('heading', { level: 3 }),
			bold: editor.isActive('bold'),
			italic: editor.isActive('italic'),
			bulletList: editor.isActive('bulletList'),
			orderedList: editor.isActive('orderedList'),
			link: editor.isActive('link')
		};
		empty = editor.isEmpty;
	}

	const tools: { format: Format; run: (chain: ChainedCommands) => ChainedCommands }[] = [
		{ format: 'heading', run: (chain) => chain.toggleHeading({ level: 2 }) },
		{ format: 'subheading', run: (chain) => chain.toggleHeading({ level: 3 }) },
		{ format: 'bold', run: (chain) => chain.toggleBold() },
		{ format: 'italic', run: (chain) => chain.toggleItalic() },
		{ format: 'bulletList', run: (chain) => chain.toggleBulletList() },
		{ format: 'orderedList', run: (chain) => chain.toggleOrderedList() }
	];

	function toggleLinkRow() {
		addressWrong = false;
		address = address === null ? ((editor.getAttributes('link').href as string) ?? '') : null;
		if (address === null) editor.commands.focus();
	}

	/** An empty address removes the link; without a selection the address itself becomes the text. */
	function setLink() {
		const typed = (address ?? '').trim();
		const href = !typed || /^[a-z]+:/i.test(typed) ? typed : `https://${typed}`;
		addressWrong = href !== '' && (/\s/.test(href) || !isHttpUrl(href));
		if (addressWrong) return;
		const chain = editor.chain().focus().extendMarkRange('link');
		if (!href) chain.unsetLink().run();
		else if (editor.state.selection.empty && !active.link) {
			chain
				.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] })
				.run();
		} else chain.setLink({ href }).run();
		address = null;
	}
</script>

<div
	class="rounded-(--radius-field) border border-input transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 has-[.ProseMirror[aria-invalid]]:border-destructive has-[.ProseMirror[aria-invalid]]:ring-[3px] has-[.ProseMirror[aria-invalid]]:ring-destructive/20 dark:bg-input/30"
>
	<!-- Sticky: a recipe is longer than the screen. -->
	<div
		class="sticky top-[env(safe-area-inset-top)] z-10 rounded-t-(--radius-field) border-b border-input bg-card py-1"
	>
		<!-- Over the border by a pixel: seven buttons of 44px then fit in one row at 375px. -->
		<div role="group" aria-label={f.notesFormat} class="-mx-px flex flex-wrap">
			{#snippet tool(format: Format, press: () => void, pressed = active[format])}
				{const Icon = $derived(icons[format])}
				<!-- mousedown would take the focus, and on a phone the keyboard, from the text. -->
				<Toggle
					bind:pressed={() => pressed, press}
					onmousedown={(event) => event.preventDefault()}
					aria-label={f.notesFormats[format]}
					class="size-11 p-0 aria-pressed:bg-accent aria-pressed:text-accent-foreground"
				>
					<Icon aria-hidden="true" class="size-5" />
				</Toggle>
			{/snippet}
			{#each tools as { format, run } (format)}
				{@render tool(format, () => run(editor.chain().focus()).run())}
			{/each}
			{@render tool('link', toggleLinkRow, active.link || address !== null)}
		</div>
		{#if address !== null}
			<div class="flex gap-2 p-1">
				<Input
					type="url"
					inputmode="url"
					bind:value={address}
					{@attach (input) => input.focus()}
					maxlength={MEAL_LIMITS.url}
					placeholder={f.urlPlaceholder}
					autocomplete="off"
					aria-label={f.notesLink}
					aria-invalid={addressWrong || undefined}
					aria-describedby={addressWrong ? `${uid}-link-error` : undefined}
					onkeydown={(event) => {
						if (event.key === 'Escape') {
							address = null;
							editor.commands.focus();
						}
						if (event.key !== 'Enter') return;
						event.preventDefault(); // it would send the form
						setLink();
					}}
				/>
				<Button size="icon-touch" aria-label={f.notesLinkSet} onclick={setLink}>
					<icons.confirm aria-hidden="true" class="size-5" />
				</Button>
			</div>
			{#if addressWrong}
				<p id="{uid}-link-error" class="px-2 pb-1 text-sm text-destructive">
					{de.meals.errors.url}
				</p>
			{/if}
		{/if}
	</div>
	<div class="relative" bind:this={element}>
		{#if empty}
			<p aria-hidden="true" class="pointer-events-none absolute p-3 text-muted-foreground">
				{f.notesPlaceholder}
			</p>
		{/if}
	</div>
</div>
<input type="hidden" name="notes" value={notes} />
