<script lang="ts">
	/* eslint-disable svelte/no-navigation-without-resolve -- the export links are resolve()d in exportUrl(), then get ?kind appended */
	import { resolve } from '$app/paths';
	import { toast } from 'svelte-sonner';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge, type BadgeVariant } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import { chip } from '#lib/components/app/chip.ts';
	import { cn } from '#lib/utils.js';
	import { icons } from '#lib/components/app/icons.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { isGatewayStatus } from '#lib/action-errors.ts';
	import { sessionExpired, sessionProven } from '#lib/sw/client.svelte.ts';
	import type {
		ImportMode,
		ImportReport,
		MealRowReport,
		RowError,
		RowStatus
	} from '#lib/server/import.ts';

	const s = de.data;
	const modes: ImportMode[] = ['skip', 'merge', 'overwrite'];

	let file = $state<File | null>(null);
	let mode = $state<ImportMode>('skip');
	let report = $state<ImportReport | null>(null);
	let busy = $state(false);
	let fileInput: HTMLInputElement | undefined = $state();
	let confirmOpen = $state(false);

	// A backup replaces data whatever the mode says.
	const isBackup = $derived(report?.kind === 'backup');

	const exportUrl = (kind: 'meals' | 'backup') =>
		`${resolve('/settings/data/export')}?kind=${kind}`;

	async function send(dryRun: boolean): Promise<ImportReport | null> {
		const picked = file;
		if (!picked) {
			toast.error(s.errors.noFile);
			return null;
		}
		busy = true;
		try {
			// Read on every send, never cached: the browser refuses a file that changed on disk
			// since it was picked, so an edited file has to be picked again.
			let content: ArrayBuffer;
			try {
				content = await picked.arrayBuffer();
			} catch {
				toast.error(s.errors.unreadable);
				reset();
				return null;
			}
			const params = new URLSearchParams({ mode, dry: dryRun ? '1' : '0' });
			const response = await fetch(`${resolve('/settings/data/import')}?${params}`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: content
			});
			// The session expired: the import request was redirected to the login page.
			if (response.redirected && new URL(response.url).pathname === resolve('/login')) {
				sessionExpired();
				return null;
			}
			// Without the app's own answer nobody knows whether the import was stored.
			if (isGatewayStatus(response.status)) throw new Error(response.statusText);
			const body = (await response.json().catch(() => null)) as ImportReport | null;
			// A server error is JSON too, but no report.
			if (!body || !('counts' in body)) {
				toast.error(s.errors.generic);
				return null;
			}
			sessionProven();
			return body;
		} catch {
			toast.error(dryRun ? de.errors.network : de.errors.lost);
			return null;
		} finally {
			busy = false;
		}
	}

	async function preview() {
		report = await send(true);
	}

	async function confirm() {
		const result = await send(false);
		if (!result) return;
		if (!result.applied) {
			report = result;
			toast.error(result.error ?? s.errors.generic);
			return;
		}
		toast.success(
			result.kind === 'backup'
				? s.restored
				: t('data.done', {
						created: result.result?.created ?? 0,
						updated: result.result?.updated ?? 0,
						skipped: result.result?.skipped ?? 0
					})
		);
		reset();
	}

	function requestImport() {
		if (isBackup || mode === 'overwrite') confirmOpen = true;
		else void confirm();
	}

	function reset() {
		file = null;
		report = null;
	}

	function onFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		file = input.files?.[0] ?? null;
		// Emptied at once, so picking the same path again fires `change` again.
		input.value = '';
		report = null;
		if (file) void preview();
	}

	function onMode() {
		if (file && report) void preview();
	}

	const errorLine = (err: RowError) => {
		const label = err.label ? ` („${err.label}“)` : '';
		return `${s.sections[err.section]} ${err.index + 1}${label}: ${err.messages.join(' ')}`;
	};

	function matchLine(match: NonNullable<MealRowReport['match']>): string {
		if (match.kind === 'file') return t('data.matchFile', { n: match.index + 1 });
		const path = match.kind === 'link' ? 'data.matchLink' : 'data.matchExisting';
		const line = t(path, { name: match.name });
		return match.archived ? `${line} (${s.archived})` : line;
	}

	const statusVariant: Record<RowStatus, BadgeVariant> = {
		new: 'primary-soft',
		duplicate: 'muted',
		conflict: 'accent'
	};
</script>

<svelte:head>
	<title>{s.title} · {de.app.name}</title>
</svelte:head>

<PageHeader title={s.title} subtitle={s.subtitle} />

<section class="mb-6 flex flex-col gap-3 card-surface">
	<h2 class="flex items-center gap-2 font-display text-xl font-semibold">
		<icons.download aria-hidden="true" class="size-5 shrink-0 text-primary" />{s.exportTitle}
	</h2>
	<p class="text-muted-foreground">{s.exportText}</p>
	<div class="grid gap-3 sm:grid-cols-2">
		{#each [{ kind: 'meals', label: s.exportMeals, hint: s.exportMealsHint, icon: icons.meal }, { kind: 'backup', label: s.exportBackup, hint: s.exportBackupHint, icon: icons.backup }] as const as item (item.kind)}
			<a
				href={exportUrl(item.kind)}
				download
				data-sveltekit-reload
				class="press flex min-h-11 flex-col gap-1 rounded-card-inner border-2 bg-background p-3 hover:bg-accent"
			>
				<span class="flex items-center gap-2 font-semibold">
					<item.icon aria-hidden="true" class="size-5 shrink-0 text-primary" />{item.label}
				</span>
				<span class="text-sm text-muted-foreground">{item.hint}</span>
			</a>
		{/each}
	</div>
</section>

<!-- Its buttons stay enabled while a file is sent, so the focus stays; a second tap does nothing. -->
<section class="flex flex-col gap-4 card-surface" aria-busy={busy}>
	<h2 class="flex items-center gap-2 font-display text-xl font-semibold">
		<icons.upload aria-hidden="true" class="size-5 shrink-0 text-primary" />{s.importTitle}
	</h2>
	<p class="text-muted-foreground">{s.importText}</p>

	<div class="flex flex-col gap-2">
		<Label for="import-file">{s.file}</Label>
		<!-- The native input's own button and file name follow the browser's language: hide it. -->
		<input
			bind:this={fileInput}
			id="import-file"
			type="file"
			accept="application/json,.json"
			onchange={onFile}
			tabindex="-1"
			class="sr-only"
		/>
		<div class="flex flex-wrap items-center gap-3">
			<Button
				variant="secondary"
				aria-describedby="import-file-name"
				onclick={() => fileInput?.click()}
			>
				<icons.upload data-icon="inline-start" aria-hidden="true" />
				{s.chooseFile}
			</Button>
			<span
				id="import-file-name"
				role="status"
				class="min-w-0 flex-1 text-sm wrap-anywhere text-muted-foreground"
			>
				{file?.name ?? s.noFileChosen}
			</span>
		</div>
	</div>

	<fieldset class="flex flex-col gap-2">
		<legend id="import-mode-legend" class="mb-2 text-sm font-medium">{s.mode}</legend>
		<!-- No bind:value: a new mode re-runs the dry run with that mode. -->
		<RadioGroup.Root
			value={mode}
			onValueChange={(v) => {
				mode = v as ImportMode;
				onMode();
			}}
			name="mode"
			aria-labelledby="import-mode-legend"
			class="flex flex-col gap-2"
		>
			{#each modes as m (m)}
				<RadioGroup.Item
					value={m}
					class={cn(chip, 'w-full justify-start rounded-card-inner px-3 text-left')}
				>
					{s.modes[m]}
				</RadioGroup.Item>
			{/each}
		</RadioGroup.Root>
	</fieldset>

	{#if report}
		<div class="flex flex-col gap-3" aria-live="polite">
			<h3 class="font-display text-lg font-semibold">{s.preview}</h3>
			{#if report.error}
				<Alert.Root variant="destructive">
					<Alert.Description>{report.error}</Alert.Description>
				</Alert.Root>
			{/if}
			{#if report.kind === 'backup'}
				<Alert.Root variant="info" role="status">
					<Alert.Description>{s.backupNotice}</Alert.Description>
				</Alert.Root>
				{#if report.backup}
					<p class="text-sm text-muted-foreground">
						{t('data.backupCounts', {
							books: report.backup.books,
							categories: report.backup.categories,
							tags: report.backup.tags,
							aliases: report.backup.aliases,
							requests: report.backup.requests,
							planned: report.backup.planned_items
						})}
					</p>
				{/if}
			{/if}
			{#if report.rows.length > 0}
				<p class="font-medium">{t('data.summary', report.counts)}</p>
			{/if}
			{#if report.newTags.length > 0}
				<p class="text-sm text-muted-foreground">
					{t('data.newTags', { names: report.newTags.join(', ') })}
				</p>
			{/if}
			{#if report.newBooks.length > 0}
				<p class="text-sm text-muted-foreground">
					{t('data.newBooks', { names: report.newBooks.join(', ') })}
				</p>
			{/if}
			{#if report.errors.length > 0}
				<Alert.Root variant="destructive">
					<Alert.Title class="font-semibold">{s.errorsTitle}</Alert.Title>
					<Alert.Description>
						<p>{s.errorsText}</p>
						<ul class="flex flex-col gap-1">
							{#each report.errors as err, i (i)}
								<li>{errorLine(err)}</li>
							{/each}
						</ul>
					</Alert.Description>
				</Alert.Root>
			{/if}
			{#if report.rows.length > 0}
				<ul class="flex max-h-96 flex-col gap-2 overflow-y-auto">
					{#each report.rows as row (row.index)}
						<li class="flex flex-wrap items-center gap-2 rounded-card-inner border p-2">
							<Badge variant={statusVariant[row.status]} size="lg" class="py-0.5 font-normal">
								{s.status[row.status]}
							</Badge>
							<span class="min-w-0 flex-1 truncate font-medium">{row.name}</span>
							<span class="w-full text-sm text-muted-foreground">
								{s.action[row.action]}
								{#if row.match}
									· {matchLine(row.match)}
								{/if}
								{#if row.conflicts.length > 0}
									· {row.conflicts.join(', ')}
								{/if}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}

	<div class="flex flex-wrap gap-2">
		{#if report?.ok}
			<Button onclick={() => !busy && requestImport()}>
				<icons.confirm data-icon="inline-start" aria-hidden="true" />
				{s.confirm}
			</Button>
		{:else}
			<Button disabled={!file} onclick={() => !busy && preview()}>
				<icons.preview data-icon="inline-start" aria-hidden="true" />
				{s.preview}
			</Button>
		{/if}
		{#if mode === 'overwrite' && !isBackup}
			<p class="flex w-full items-center gap-2 text-sm font-medium text-destructive">
				<icons.problem aria-hidden="true" class="size-4 shrink-0" />{s.overwriteHint}
			</p>
		{/if}
		{#if file}
			<Button variant="outline" onclick={() => !busy && reset()}>
				{s.reset}
			</Button>
		{/if}
	</div>
</section>

<Dialog.Root bind:open={confirmOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title class="text-xl">
				{isBackup ? s.restoreTitle : s.overwriteTitle}
			</Dialog.Title>
			<Dialog.Description>{isBackup ? s.restoreText : s.overwriteText}</Dialog.Description>
		</Dialog.Header>
		<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
			<Button variant="ghost" onclick={() => (confirmOpen = false)}>
				{de.common.cancel}
			</Button>
			<Button
				variant="destructive"
				onclick={() => {
					confirmOpen = false;
					if (!busy) void confirm();
				}}
			>
				{isBackup ? s.restoreConfirm : s.overwriteConfirm}
			</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
