<script lang="ts">
	import { resolve } from '$app/paths';
	import { toast } from 'svelte-sonner';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { BOOK_AUTHOR_MAX, MEAL_LIMITS } from '#lib/meal-schema.ts';
	import { submitForm, toastGone } from '#lib/submit-form.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type Book = PageProps['data']['books'][number];
	type BookErrors = { title?: string; author?: string };

	/**
	 * What an open dialog shows and holds: a snapshot of its book (null for a new one), taken when it
	 * opens, and the input and errors of its form. Refreshed data changes neither.
	 */
	type Dialogs =
		| { kind: 'edit'; book: Book | null; title: string; author: string; errors: BookErrors }
		| { kind: 'delete'; book: Book };

	// `open` is separate from the dialog: its content stays until the close animation has finished.
	let open = $state(false);
	let dialog = $state<Dialogs | null>(null);

	function openDialog(next: Dialogs) {
		dialog = next;
		open = true;
	}

	const openEdit = (book: Book | null) =>
		openDialog({
			kind: 'edit',
			book,
			title: book?.title ?? '',
			author: book?.author ?? '',
			errors: {}
		});

	const s = de.sources;
	const count = (n: number) => (n === 1 ? s.mealCountOne : t('sources.mealCount', { n }));

	/** Deleting concerns the archived meals too, which the list does not count. */
	function deleteText(book: Book): string {
		const n = book.meal_count + book.archived_count;
		const params = { name: book.title, n };
		if (n === 0) return t('sources.deleteTextNone', params);
		const text = t(n === 1 ? 'sources.deleteTextOne' : 'sources.deleteText', params);
		if (book.archived_count === 0) return text;
		return `${text} ${t('sources.deleteArchived', { n: book.archived_count })}`;
	}

	/** The book of the dialog is no longer in the data. */
	const gone = $derived.by(() => {
		const id = dialog?.book?.id;
		return id !== undefined && !data.books.some((book) => book.id === id);
	});
	// The partner deleted it: an own action closes the dialog before the data are refreshed.
	$effect(() => {
		if (!open || !gone) return;
		open = false;
		toastGone(s.errors.notFound);
	});

	/** For the form of the open dialog: a late answer never touches the next dialog. */
	const submit = (success: string) => {
		const own = dialog;
		return submitForm({
			success,
			onsuccess: () => {
				if (dialog === own) open = false;
			},
			onfailure: (data) => {
				const errors = (data?.errors ?? {}) as BookErrors;
				if (open && dialog === own) {
					if (own?.kind === 'edit') own.errors = errors;
					return;
				}
				// A dialog closed meanwhile has no place for the message.
				const text = errors.title ?? errors.author;
				if (text) toast.error(text);
			}
		});
	};

	/** Ties a field to its inline message while there is one. */
	const invalid = (error: string | undefined, id: string) =>
		error ? { 'aria-invalid': true, 'aria-describedby': id } : {};
</script>

<svelte:head>
	<title>{s.title} · {de.app.name}</title>
</svelte:head>

<PageHeader title={s.title} subtitle={s.subtitle} />

<section class="flex flex-col gap-3">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<h2 class="flex items-center gap-2 font-display text-xl font-semibold">
			<icons.book aria-hidden="true" class="size-5 shrink-0 text-primary" />{s.booksTitle}
		</h2>
		<Button type="button" aria-haspopup="dialog" onclick={() => openEdit(null)}>
			<icons.add data-icon="inline-start" aria-hidden="true" />
			{s.newBook}
		</Button>
	</div>
	{#if data.books.length === 0}
		<p class="text-muted-foreground">{s.booksEmpty}</p>
	{:else}
		<ul class="flex flex-col gap-2">
			{#each data.books as book (book.id)}
				<li
					class="flex items-center gap-1 card-surface p-2 transition-colors has-[>a:hover]:bg-muted sm:p-3"
				>
					<a
						href={resolve('/sources/books/[id]', { id: book.id })}
						class="press flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-card-inner"
					>
						<span class="font-display text-lg font-semibold wrap-anywhere">{book.title}</span>
						<span class="text-sm wrap-anywhere text-muted-foreground">
							{book.author ? `${book.author} · ` : ''}{count(book.meal_count)}
						</span>
					</a>
					<div class="flex shrink-0 gap-1">
						<Button
							type="button"
							variant="ghost"
							size="icon-touch"
							aria-label={t('sources.editLabel', { name: book.title })}
							onclick={() => openEdit(book)}
						>
							<icons.edit aria-hidden="true" class="size-5" />
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="icon-touch"
							aria-label={t('sources.deleteLabel', { name: book.title })}
							onclick={() => openDialog({ kind: 'delete', book })}
						>
							<icons.delete aria-hidden="true" class="size-5" />
						</Button>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<section class="mt-8 flex flex-col gap-3">
	<h2 class="flex items-center gap-2 font-display text-xl font-semibold">
		<icons.website aria-hidden="true" class="size-5 shrink-0 text-primary" />{s.websitesTitle}
	</h2>
	{#if data.websites.length === 0}
		<p class="text-muted-foreground">{s.websitesEmpty}</p>
	{:else}
		<ul class="flex flex-col gap-2">
			{#each data.websites as website (website.id)}
				<li class="flex card-surface p-2 transition-colors has-[>a:hover]:bg-muted sm:p-3">
					<a
						href={resolve('/sources/websites/[id]', { id: website.id })}
						class="press flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-card-inner"
					>
						<span class="font-display text-lg font-semibold wrap-anywhere">{website.host}</span>
						<span class="text-sm text-muted-foreground">{count(website.meal_count)}</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</section>

{#snippet errorLine(error: string | undefined, id: string)}
	{#if error}
		<Alert.Root variant="destructive" {id}>
			<Alert.Description>{error}</Alert.Description>
		</Alert.Root>
	{/if}
{/snippet}

<Dialog.Root
	bind:open
	onOpenChangeComplete={(value) => {
		if (!value) dialog = null;
	}}
>
	<Dialog.Content>
		<!-- Every opening builds its own form. -->
		{#key dialog}
			{#if dialog?.kind === 'edit'}
				{const own = $derived(dialog)}
				<Dialog.Header>
					<Dialog.Title class="text-xl">{own.book ? s.editTitle : s.newBook}</Dialog.Title>
				</Dialog.Header>
				<form
					method="POST"
					action={own.book ? '?/updateBook' : '?/createBook'}
					novalidate
					class="flex flex-col gap-3"
					{@attach submit(s.saved)}
				>
					{#if own.book}<input type="hidden" name="id" value={own.book.id} />{/if}
					<Label for="book-title">{s.bookTitle}</Label>
					<Input
						id="book-title"
						name="title"
						required
						bind:value={own.title}
						maxlength={MEAL_LIMITS.bookTitle}
						autocomplete="off"
						placeholder={s.bookTitlePlaceholder}
						{...invalid(own.errors.title, 'book-title-error')}
					/>
					{@render errorLine(own.errors.title, 'book-title-error')}
					<Label for="book-author">{s.bookAuthorLabel}</Label>
					<Input
						id="book-author"
						name="author"
						bind:value={own.author}
						maxlength={BOOK_AUTHOR_MAX}
						autocomplete="off"
						{...invalid(own.errors.author, 'book-author-error')}
					/>
					{@render errorLine(own.errors.author, 'book-author-error')}
					<Button type="submit">
						{own.book ? de.common.save : s.createBook}
					</Button>
				</form>
			{:else if dialog?.kind === 'delete'}
				{const book = $derived(dialog.book)}
				<Dialog.Header>
					<Dialog.Title class="text-xl">{s.deleteTitle}</Dialog.Title>
					<Dialog.Description>{deleteText(book)}</Dialog.Description>
				</Dialog.Header>
				<form
					method="POST"
					action="?/deleteBook"
					class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
					{@attach submit(s.deleted)}
				>
					<input type="hidden" name="id" value={book.id} />
					<Button type="button" variant="ghost" onclick={() => (open = false)}>
						{de.common.cancel}
					</Button>
					<Button type="submit" variant="destructive">
						{de.common.delete}
					</Button>
				</form>
			{/if}
		{/key}
	</Dialog.Content>
</Dialog.Root>
