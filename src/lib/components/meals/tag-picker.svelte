<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Toggle } from '#lib/components/ui/toggle/index.js';
	import { chip } from '#lib/components/app/chip.ts';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { TAG_NAME_MAX } from '#lib/meal-schema.ts';
	import { normalizeName } from '#lib/normalize.ts';
	import { groupTags } from '#lib/tag-groups.ts';

	type Picked = { id: string | null; name: string; category_id: string | null };
	type Tag = { id: string; name: string; category_id: string | null; aliases?: string[] };
	type Item = Picked & { aliases?: string[] };
	type Category = { id: string; name: string };

	/** How many matches are offered under the field. */
	const MATCHES_MAX = 6;

	let {
		selected,
		tags,
		categories,
		suggested = [],
		error
	}: {
		selected: Picked[];
		tags: Tag[];
		categories: Category[];
		/** Tags read from a recipe link: offered as chips, added only when tapped. */
		suggested?: Picked[];
		/** Why the server refused a new tag. */
		error?: string;
	} = $props();

	const p = de.tags.picker;
	const uid = $props.id();

	// Local state: seeded from the props, then edited freely. `picked` is posted as one hidden `tag`
	// field each; `created` are the new tags of this form, kept in the cloud also while unselected.
	// svelte-ignore state_referenced_locally
	let picked = $state<Picked[]>([...selected]);
	// svelte-ignore state_referenced_locally
	let created = $state<Picked[]>(selected.filter((x) => x.id === null));
	let newName = $state('');
	let field = $state<HTMLInputElement | null>(null);

	const keyOf = (item: Picked) => item.id ?? `new:${normalizeName(item.name)}`;
	const byName = (a: Picked, b: Picked) =>
		normalizeName(a.name).localeCompare(normalizeName(b.name)) || keyOf(a).localeCompare(keyOf(b));

	/** The tag with that folded name, else with that alias. */
	const find = (items: Item[], folded: string) =>
		items.find((x) => normalizeName(x.name) === folded) ??
		items.find((x) => x.aliases?.some((a) => normalizeName(a) === folded));

	// A new tag that the partner created meanwhile is the existing one.
	const fresh = $derived(created.filter((x) => !find(tags, normalizeName(x.name))));
	const known = $derived<Item[]>([...tags, ...fresh]);
	// A picked tag that was deleted or merged meanwhile stays visible; the server handles it.
	const gone = $derived(picked.filter((x) => x.id && !tags.some((tag) => tag.id === x.id)));
	const groups = $derived(groupTags([...known, ...gone].sort(byName), categories));
	// One group without a category needs no heading.
	const headings = $derived(groups.length > 1 || groups[0]?.key !== null);

	/** Whether the picked entry stands for this tag of the cloud. */
	const standsFor = (x: Picked, item: Item) =>
		x.id ? x.id === item.id : find([item], normalizeName(x.name)) !== undefined;
	const isPicked = (item: Item) => picked.some((x) => standsFor(x, item));

	function select({ id, name, category_id }: Item) {
		if (!isPicked({ id, name, category_id })) picked = [...picked, { id, name, category_id }];
	}

	function toggle(item: Item) {
		if (isPicked(item)) picked = picked.filter((x) => !standsFor(x, item));
		else select(item);
	}

	function create(name: string, category_id: string | null) {
		const tag = { id: null, name, category_id };
		created = [...created, tag];
		select(tag);
	}

	const typed = $derived(newName.trim().replace(/\s+/g, ' '));
	const folded = $derived(normalizeName(typed));
	const exact = $derived(folded ? find(known, folded) : undefined);
	const matches = $derived.by(() => {
		if (!folded) return [];
		const found = known.filter((x) =>
			[x.name, ...(x.aliases ?? [])].some((n) => normalizeName(n).includes(folded))
		);
		// The exact one first, so the limit cannot cut it off.
		found.sort((a, b) => Number(b === exact) - Number(a === exact) || byName(a, b));
		return found.slice(0, MATCHES_MAX);
	});

	/** Ends an entry by tap: the field is emptied and keeps the focus. */
	function done() {
		newName = '';
		field?.focus();
	}

	/** Enter and submit: the tag of that name or alias, else a new one without a category. */
	function addTyped() {
		if (!folded) return;
		if (exact) select(exact);
		else create(typed, null);
		newName = '';
	}

	let suggestionsHidden = $state(false);
	// Existing tags taken from a suggestion: tapping one off in the cloud does not offer it again.
	let accepted = $state.raw<string[]>([]);
	$effect(() => {
		// A new set of suggestions (another link) shows the row again.
		void suggested;
		suggestionsHidden = false;
		accepted = [];
	});

	// The server resolved names to existing tags; a match known only here is reused too.
	const existingFor = (s: Picked): Item | undefined =>
		s.id ? s : find(known, normalizeName(s.name));
	const isOffered = (s: Picked) => {
		const existing = existingFor(s);
		if (!existing) return true;
		// A new tag of this form is already in the cloud.
		if (!existing.id) return false;
		return !accepted.includes(existing.id) && !isPicked(existing);
	};
	const openSuggestions = $derived(suggestionsHidden ? [] : suggested.filter(isOffered));

	function accept(s: Picked) {
		const existing = existingFor(s);
		if (!existing) create(s.name, s.category_id);
		else {
			if (existing.id) accepted = [...accepted, existing.id];
			select(existing);
		}
	}

	/**
	 * Text still in "Neuer Tag" counts as added when the form is submitted. The hidden fields of the
	 * new state would render too late, so the picked tags go into the form data here.
	 */
	const addOnSubmit: Attachment<HTMLFieldSetElement> = (fieldset) => {
		const form = fieldset.form;
		if (!form) return;
		return on(form, 'formdata', ({ formData }) => {
			addTyped();
			formData.delete('tag');
			for (const item of picked) formData.append('tag', JSON.stringify(item));
		});
	};

	/** A chip that is not a choice yet. */
	const offer =
		'press inline-flex min-h-11 max-w-full items-center gap-1 rounded-full border border-dashed px-4 text-base wrap-anywhere transition-colors';
</script>

<fieldset class="flex min-w-0 flex-col gap-3 card-surface" {@attach addOnSubmit}>
	<legend class="inline-flex items-center gap-1.5 px-1 font-medium">
		<icons.tag aria-hidden="true" class="size-4 shrink-0" />{p.label}
	</legend>

	{#each picked as item (keyOf(item))}
		<input type="hidden" name="tag" value={JSON.stringify(item)} />
	{/each}

	{#if openSuggestions.length > 0}
		<div class="flex flex-col gap-2 rounded-card-inner border-2 border-dashed border-accent p-3">
			<div class="flex items-start justify-between gap-2">
				<div>
					<p class="flex items-center gap-1.5 text-sm font-medium">
						<icons.suggestion aria-hidden="true" class="size-4 shrink-0" />{p.suggested}
					</p>
					<p class="text-xs text-muted-foreground">{p.suggestedHint}</p>
				</div>
				<Button
					type="button"
					variant="ghost"
					size="icon-touch"
					class="shrink-0"
					aria-label={p.dismiss}
					onclick={() => (suggestionsHidden = true)}
				>
					<icons.remove aria-hidden="true" class="size-5" />
				</Button>
			</div>
			<ul class="flex flex-wrap gap-2">
				{#each openSuggestions as s (keyOf(s))}
					<li class="max-w-full">
						<button
							type="button"
							class={offer}
							aria-label={t('tags.picker.accept', { name: s.name })}
							onclick={() => accept(s)}
						>
							<icons.add aria-hidden="true" class="size-4 shrink-0" />
							{s.name}
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	{#if groups.length === 0}
		<p class="text-sm text-muted-foreground">{p.empty}</p>
	{/if}
	{#each groups as group (group.key ?? 'none')}
		{const heading = $derived(`${uid}-${group.key ?? 'none'}`)}
		<div
			class="flex flex-col gap-2"
			role={headings ? 'group' : undefined}
			aria-labelledby={headings ? heading : undefined}
		>
			{#if headings}
				<h2 id={heading} class="text-sm font-medium wrap-anywhere text-muted-foreground">
					{group.label}
				</h2>
			{/if}
			<ul class="flex flex-wrap gap-2">
				{#each group.tags as tag (keyOf(tag))}
					<li class="max-w-full">
						<Toggle
							bind:pressed={() => isPicked(tag), () => toggle(tag)}
							class="{chip} max-w-full wrap-anywhere"
						>
							{tag.name}
						</Toggle>
					</li>
				{/each}
			</ul>
		</div>
	{/each}

	<div class="flex flex-col gap-2">
		<Label for="new-tag-name">{p.newLabel}</Label>
		<Input
			id="new-tag-name"
			bind:ref={field}
			bind:value={newName}
			maxlength={TAG_NAME_MAX}
			aria-invalid={error ? true : undefined}
			aria-describedby={error ? 'new-tag-error' : undefined}
			placeholder={p.newPlaceholder}
			autocomplete="off"
			onkeydown={(e: KeyboardEvent) => {
				if (e.key === 'Enter') {
					e.preventDefault();
					addTyped();
				}
			}}
		/>
		{#if error}<p id="new-tag-error" class="text-sm text-destructive">{error}</p>{/if}

		{#if matches.length > 0}
			<ul class="flex flex-wrap gap-2" aria-label={p.matches}>
				{#each matches as tag (keyOf(tag))}
					<li class="max-w-full">
						<button
							type="button"
							class="{chip} max-w-full wrap-anywhere"
							aria-pressed={isPicked(tag)}
							onclick={() => {
								select(tag);
								done();
							}}
						>
							{tag.name}
						</button>
					</li>
				{/each}
			</ul>
		{/if}

		{#if folded && !exact}
			{#if categories.length > 0}
				<div class="flex flex-wrap items-center gap-2" role="group" aria-labelledby="{uid}-create">
					<span id="{uid}-create" class="text-sm font-medium">{p.createIn}</span>
					{#each [...categories, { id: null, name: p.noCategory }] as category (category.id)}
						<button
							type="button"
							class={offer}
							onclick={() => {
								create(typed, category.id);
								done();
							}}
						>
							<icons.add aria-hidden="true" class="size-4 shrink-0" />
							{category.name}
						</button>
					{/each}
				</div>
			{:else}
				<Button
					type="button"
					variant="outline"
					class="self-start"
					onclick={() => {
						create(typed, null);
						done();
					}}
				>
					<icons.add data-icon="inline-start" aria-hidden="true" />
					{p.create}
				</Button>
			{/if}
		{/if}
	</div>
</fieldset>
