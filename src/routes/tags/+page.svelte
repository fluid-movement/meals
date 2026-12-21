<script lang="ts">
	import { enhance } from '$app/forms';
	import { fromAction } from 'svelte/attachments';
	import { toast } from 'svelte-sonner';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type Dialogs =
		| { kind: 'tag'; id: string }
		| { kind: 'merge'; source: string; target: string }
		| { kind: 'delete'; id: string }
		| { kind: 'category'; id: string }
		| { kind: 'deleteCategory'; id: string }
		| null;

	// `open` is separate from the payload: the payload (and the content shown) stays until the
	// close animation has finished.
	let open = $state(false);
	let dialog = $state<Dialogs>(null);
	// The one error surface of an open dialog, shown inline next to its fields.
	let dialogError = $state<{ action: string; text: string } | null>(null);
	let busy = $state(false);

	function openDialog(next: NonNullable<Dialogs>) {
		dialogError = null;
		dialog = next;
		open = true;
	}

	const s = de.tags;
	const tagById = $derived(new Map(data.tags.map((x) => [x.id, x])));
	const categoryName = (id: string | null) =>
		data.categories.find((c) => c.id === id)?.name ?? s.noCategory;
	const count = (n: number) => (n === 1 ? s.mealCountOne : t('tags.mealCount', { n }));

	const dialogId = $derived(dialog && 'id' in dialog ? dialog.id : undefined);
	const live = $derived({
		current: dialogId ? tagById.get(dialogId) : undefined,
		currentCategory: data.categories.find((c) => c.id === dialogId),
		mergeSource: dialog?.kind === 'merge' ? tagById.get(dialog.source) : undefined,
		mergeTarget: dialog?.kind === 'merge' ? tagById.get(dialog.target) : undefined
	});
	// Remembers what the open dialog showed, so a deleted or merged entity does not empty the
	// dialog while it animates out (the refreshed data no longer has it).
	// svelte-ignore state_referenced_locally
	let lastOpen = live;
	$effect.pre(() => {
		if (open) lastOpen = live;
	});
	const view = $derived(open ? live : lastOpen);
	const current = $derived(view.current);
	const currentCategory = $derived(view.currentCategory);
	const mergeSource = $derived(view.mergeSource);
	const mergeTarget = $derived(view.mergeTarget);

	/** `inDialog` forms show failures inline in the dialog; the others toast. */
	const submit = (message: string, inDialog = true) =>
		fromAction(enhance, () => ({ action }) => {
			busy = true;
			dialogError = null;
			return async ({ result, update }) => {
				if (result.type === 'success') {
					toast.success(message);
					open = false;
				} else if (result.type === 'failure') {
					const text = (result.data as { error?: string } | undefined)?.error ?? s.errors.generic;
					if (inDialog) dialogError = { action: action.search.replace(/^.*\//, ''), text };
					else toast.error(text);
				}
				await update({ reset: false });
				busy = false;
			};
		});

	const select = 'h-12 w-full rounded-md border border-input bg-transparent px-3 text-base';
	const pill = 'press h-11 rounded-full px-4 text-base';
</script>

<svelte:head>
	<title>{s.title} · {de.app.name}</title>
</svelte:head>

<PageHeader title={s.title} subtitle={s.subtitle} />

{#if data.suggestions.length > 0}
	<section class="mb-6 flex flex-col gap-3 rounded-3xl border-2 border-accent bg-accent/30 p-4">
		<h2 class="flex items-center gap-2 font-display text-lg font-semibold">
			<icons.suggestion
				aria-hidden="true"
				class="size-5 shrink-0 text-primary"
			/>{s.suggestionsTitle}
		</h2>
		<p>{s.suggestionsText}</p>
		<ul class="flex flex-col gap-2">
			{#each data.suggestions as pair (pair.a + pair.b)}
				<li class="flex flex-wrap items-center gap-2">
					<span class="font-medium">{tagById.get(pair.a)?.name} · {tagById.get(pair.b)?.name}</span>
					<Button
						type="button"
						variant="secondary"
						class={pill}
						onclick={() => openDialog({ kind: 'merge', source: pair.a, target: pair.b })}
					>
						<icons.merge data-icon="inline-start" aria-hidden="true" />
						{s.merge}
					</Button>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if data.tags.length === 0}
	<EmptyState icon={icons.tag} title={s.emptyTitle} text={s.emptyText} />
{:else}
	<ul class="flex flex-col gap-2">
		{#each data.tags as tag (tag.id)}
			<li class="flex flex-col gap-2 rounded-3xl border bg-card p-3">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div class="min-w-0">
						<p class="font-display text-lg font-semibold break-words">{tag.name}</p>
						<p class="text-sm text-muted-foreground">
							{categoryName(tag.category_id)} · {count(tag.meal_count)}
						</p>
						{#if tag.aliases.length > 0}
							<p class="text-sm text-muted-foreground">
								{t('tags.aliases', { names: tag.aliases.join(', ') })}
							</p>
						{/if}
					</div>
					<div class="flex gap-1">
						<Button
							type="button"
							variant="ghost"
							class="press size-11 rounded-full"
							aria-label={s.rename}
							onclick={() => openDialog({ kind: 'tag', id: tag.id })}
						>
							<icons.edit aria-hidden="true" class="size-5" />
						</Button>
						<Button
							type="button"
							variant="ghost"
							class="press size-11 rounded-full"
							aria-label={s.merge}
							disabled={data.tags.length < 2}
							onclick={() =>
								openDialog({
									kind: 'merge',
									source: tag.id,
									target: data.tags.find((x) => x.id !== tag.id)!.id
								})}
						>
							<icons.merge aria-hidden="true" class="size-5" />
						</Button>
						<Button
							type="button"
							variant="ghost"
							class="press size-11 rounded-full"
							aria-label={de.common.delete}
							onclick={() => openDialog({ kind: 'delete', id: tag.id })}
						>
							<icons.delete aria-hidden="true" class="size-5" />
						</Button>
					</div>
				</div>
			</li>
		{/each}
	</ul>
{/if}

<section class="mt-8 flex flex-col gap-3">
	<h2 class="flex items-center gap-2 font-display text-xl font-semibold">
		<icons.category aria-hidden="true" class="size-5 shrink-0 text-primary" />{s.categoriesTitle}
	</h2>
	<p class="text-muted-foreground">{s.categoriesText}</p>
	<ul class="flex flex-col gap-2">
		{#each data.categories as category (category.id)}
			<li class="flex items-center justify-between gap-2 rounded-3xl border bg-card p-3">
				<span class="min-w-0 font-medium break-words">{category.name}</span>
				<span class="flex gap-1">
					<Button
						type="button"
						variant="ghost"
						class="press size-11 rounded-full"
						aria-label={s.rename}
						onclick={() => openDialog({ kind: 'category', id: category.id })}
					>
						<icons.edit aria-hidden="true" class="size-5" />
					</Button>
					<Button
						type="button"
						variant="ghost"
						class="press size-11 rounded-full"
						aria-label={de.common.delete}
						onclick={() => openDialog({ kind: 'deleteCategory', id: category.id })}
					>
						<icons.delete aria-hidden="true" class="size-5" />
					</Button>
				</span>
			</li>
		{/each}
	</ul>
	<form
		method="POST"
		action="?/createCategory"
		class="flex flex-col gap-2 sm:flex-row sm:items-end"
		{@attach submit(s.saved, false)}
	>
		<div class="flex flex-1 flex-col gap-2">
			<Label for="category-name">{s.newCategory}</Label>
			<Input
				id="category-name"
				name="name"
				required
				autocomplete="off"
				placeholder={s.newCategoryPlaceholder}
				class="h-12 text-base"
			/>
		</div>
		<Button type="submit" disabled={busy} class="press h-12 rounded-full px-5 text-base">
			<icons.add data-icon="inline-start" aria-hidden="true" />
			{s.createCategory}
		</Button>
	</form>
</section>

{#snippet errorLine(action: string)}
	{#if dialogError?.action === action}
		<p role="alert" class="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
			{dialogError.text}
		</p>
	{/if}
{/snippet}

<Dialog.Root
	bind:open
	onOpenChangeComplete={(value) => {
		if (!value) dialog = null;
	}}
>
	<Dialog.Content>
		{#if dialog?.kind === 'tag' && current}
			<Dialog.Header>
				<Dialog.Title class="font-display text-xl">{s.rename}</Dialog.Title>
				<Dialog.Description>{s.renameHint}</Dialog.Description>
			</Dialog.Header>
			<form
				method="POST"
				action="?/renameTag"
				class="flex flex-col gap-3"
				{@attach submit(s.saved)}
			>
				<input type="hidden" name="id" value={current.id} />
				<Label for="rename-name">{s.name}</Label>
				<Input
					id="rename-name"
					name="name"
					required
					value={current.name}
					autocomplete="off"
					class="h-12 text-base"
				/>
				{@render errorLine('renameTag')}
				<Label for="rename-category">{s.category}</Label>
				<select id="rename-category" name="category_id" class={select}>
					<option value="" selected={!current.category_id}>{s.noCategory}</option>
					{#each data.categories as c (c.id)}
						<option value={c.id} selected={c.id === current.category_id}>{c.name}</option>
					{/each}
				</select>
				<Button type="submit" disabled={busy} class="press h-12 rounded-full text-base">
					{de.common.save}
				</Button>
			</form>
		{:else if dialog?.kind === 'merge' && mergeSource && mergeTarget}
			<Dialog.Header>
				<Dialog.Title class="font-display text-xl">{s.mergeTitle}</Dialog.Title>
				<Dialog.Description>
					{t('tags.mergeText', { source: mergeSource.name, target: mergeTarget.name })}
				</Dialog.Description>
			</Dialog.Header>
			<form
				method="POST"
				action="?/mergeTags"
				class="flex flex-col gap-3"
				{@attach submit(s.merged)}
			>
				<input type="hidden" name="source_id" value={mergeSource.id} />
				<input type="hidden" name="target_id" value={mergeTarget.id} />
				<Label for="merge-target">{s.mergeSurvivor}</Label>
				<div class="flex gap-2">
					<select
						id="merge-target"
						class={select}
						value={mergeTarget.id}
						onchange={(ev) => {
							if (dialog?.kind === 'merge') dialog.target = ev.currentTarget.value;
						}}
					>
						{#each data.tags.filter((x) => x.id !== mergeSource.id) as x (x.id)}
							<option value={x.id}>{x.name}</option>
						{/each}
					</select>
					<Button
						type="button"
						variant="outline"
						class={pill}
						onclick={() => {
							if (dialog?.kind === 'merge')
								dialog = { kind: 'merge', source: dialog.target, target: dialog.source };
						}}
					>
						<icons.swap data-icon="inline-start" aria-hidden="true" />
						{s.mergeSwap}
					</Button>
				</div>
				<p class="rounded-2xl bg-muted px-4 py-3 font-medium">
					{t('tags.mergeAffected', { n: mergeSource.meal_count })}
				</p>
				{@render errorLine('mergeTags')}
				<Button type="submit" disabled={busy} class="press h-12 rounded-full text-base">
					<icons.merge data-icon="inline-start" aria-hidden="true" />
					{s.merge}
				</Button>
			</form>
		{:else if dialog?.kind === 'delete' && current}
			<Dialog.Header>
				<Dialog.Title class="font-display text-xl">{s.deleteTitle}</Dialog.Title>
				<Dialog.Description>
					{t('tags.deleteText', { name: current.name, n: current.meal_count })}
				</Dialog.Description>
			</Dialog.Header>
			<form
				method="POST"
				action="?/deleteTag"
				class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
				{@attach submit(s.deleted)}
			>
				<input type="hidden" name="id" value={current.id} />
				{@render errorLine('deleteTag')}
				<Button type="button" variant="ghost" class={pill} onclick={() => (open = false)}>
					{de.common.cancel}
				</Button>
				<Button type="submit" variant="destructive" disabled={busy} class={pill}>
					{de.common.delete}
				</Button>
			</form>
		{:else if dialog?.kind === 'category' && currentCategory}
			<Dialog.Header>
				<Dialog.Title class="font-display text-xl">{s.rename}</Dialog.Title>
			</Dialog.Header>
			<form
				method="POST"
				action="?/renameCategory"
				class="flex flex-col gap-3"
				{@attach submit(s.saved)}
			>
				<input type="hidden" name="id" value={currentCategory.id} />
				<Label for="category-rename">{s.name}</Label>
				<Input
					id="category-rename"
					name="name"
					required
					value={currentCategory.name}
					autocomplete="off"
					class="h-12 text-base"
				/>
				{@render errorLine('renameCategory')}
				<Button type="submit" disabled={busy} class="press h-12 rounded-full text-base">
					{de.common.save}
				</Button>
			</form>
			{#if data.categories.length > 1}
				<form
					method="POST"
					action="?/mergeCategories"
					class="flex flex-col gap-2"
					{@attach submit(s.merged)}
				>
					<input type="hidden" name="source_id" value={currentCategory.id} />
					<Label for="category-merge">{s.mergeCategoryInto}</Label>
					<div class="flex gap-2">
						<select id="category-merge" name="target_id" class={select}>
							{#each data.categories.filter((c) => c.id !== currentCategory.id) as c (c.id)}
								<option value={c.id}>{c.name}</option>
							{/each}
						</select>
						<Button type="submit" variant="secondary" disabled={busy} class={pill}>
							<icons.merge data-icon="inline-start" aria-hidden="true" />
							{s.merge}
						</Button>
					</div>
					{@render errorLine('mergeCategories')}
				</form>
			{/if}
		{:else if dialog?.kind === 'deleteCategory' && currentCategory}
			<Dialog.Header>
				<Dialog.Title class="font-display text-xl">{s.deleteCategoryTitle}</Dialog.Title>
				<Dialog.Description>{s.deleteCategoryText}</Dialog.Description>
			</Dialog.Header>
			<form
				method="POST"
				action="?/deleteCategory"
				class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
				{@attach submit(s.deleted)}
			>
				<input type="hidden" name="id" value={currentCategory.id} />
				{@render errorLine('deleteCategory')}
				<Button type="button" variant="ghost" class={pill} onclick={() => (open = false)}>
					{de.common.cancel}
				</Button>
				<Button type="submit" variant="destructive" disabled={busy} class={pill}>
					{de.common.delete}
				</Button>
			</form>
		{/if}
	</Dialog.Content>
</Dialog.Root>
