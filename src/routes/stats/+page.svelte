<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { icons } from '#lib/components/app/icons.ts';
	import RediscoverStrip from '#lib/components/rediscover-strip.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { relativeLabel } from '#lib/date.ts';
	import { de, t } from '#lib/i18n/de.ts';
	import { formatNumber } from '#lib/i18n/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const COLORS = ['bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5'];
	const pct = (score: number | null) => Math.round((score ?? 0) * 100);
	const hasMeals = $derived(data.library.active > 0);
</script>

{#snippet bars(rows: { key: string; label: string; count: number }[], color: string)}
	<ul class="flex flex-col gap-2">
		{#each rows as row (row.key)}
			<li class="flex flex-col gap-1">
				<div class="flex items-baseline justify-between gap-2 text-base">
					<span class="min-w-0 truncate">{row.label}</span>
					<span class="shrink-0 font-semibold tabular-nums">
						{t('stats.times', { count: formatNumber(row.count) })}
					</span>
				</div>
				<div class="h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
					<div
						class="h-full rounded-full {color}"
						style="width: {(row.count / Math.max(1, ...rows.map((r) => r.count))) * 100}%"
					></div>
				</div>
			</li>
		{/each}
	</ul>
{/snippet}

<PageHeader title={de.stats.title} subtitle={de.stats.subtitle} />

<div class="flex flex-col gap-4">
	<section class="rounded-3xl border bg-card p-4" aria-labelledby="stats-library">
		<h2 id="stats-library" class="flex items-center gap-2 font-display text-xl font-semibold">
			<icons.meal aria-hidden="true" class="size-5 shrink-0 text-primary" />{de.stats.libraryTitle}
		</h2>
		{#if hasMeals}
			<dl class="mt-3 grid grid-cols-3 gap-2 text-center">
				{#each [{ n: data.library.active, label: de.stats.libraryActive }, { n: data.library.neverEaten, label: de.stats.libraryNever }, { n: data.library.liked, label: de.stats.libraryLiked }] as stat (stat.label)}
					<div class="flex flex-col rounded-2xl bg-muted/60 p-2">
						<dd class="font-display text-3xl font-semibold tabular-nums">
							{formatNumber(stat.n)}
						</dd>
						<dt class="text-sm break-words text-muted-foreground">{stat.label}</dt>
					</div>
				{/each}
			</dl>
		{:else}
			<p class="mt-2 text-muted-foreground">{de.stats.libraryEmpty}</p>
			<Button href={resolve('/meals/new')} class="press mt-3 h-11 rounded-full px-6 text-base">
				{de.stats.libraryCta}
			</Button>
		{/if}
	</section>

	<section class="rounded-3xl border bg-card p-4" aria-labelledby="stats-most">
		<h2 id="stats-most" class="flex items-center gap-2 font-display text-xl font-semibold">
			<icons.mostEaten aria-hidden="true" class="size-5 shrink-0 text-primary" />{de.stats
				.mostEatenTitle}
		</h2>
		{#if data.mostEatenAllTime.length === 0}
			<p class="mt-2 text-muted-foreground">{de.stats.mostEatenEmpty}</p>
		{:else}
			<div class="mt-3 flex flex-col gap-5">
				<div>
					<h3 class="mb-2 text-sm font-semibold text-muted-foreground">
						{de.stats.mostEatenAll}
					</h3>
					{@render bars(
						data.mostEatenAllTime.map((m) => ({ key: m.mealId, label: m.name, count: m.count })),
						'bg-chart-1'
					)}
				</div>
				<div>
					<h3 class="mb-2 text-sm font-semibold text-muted-foreground">
						{de.stats.mostEaten30}
					</h3>
					{#if data.mostEaten30.length === 0}
						<p class="text-muted-foreground">{de.stats.mostEatenEmpty}</p>
					{:else}
						{@render bars(
							data.mostEaten30.map((m) => ({ key: m.mealId, label: m.name, count: m.count })),
							'bg-chart-2'
						)}
					{/if}
				</div>
			</div>
		{/if}
	</section>

	<section class="rounded-3xl border bg-card p-4" aria-labelledby="stats-tags">
		<h2 id="stats-tags" class="flex items-center gap-2 font-display text-xl font-semibold">
			<icons.tag aria-hidden="true" class="size-5 shrink-0 text-primary" />{de.stats.tagsTitle}
		</h2>
		{#if data.tagBreakdown90.length === 0}
			<p class="mt-2 text-muted-foreground">{de.stats.tagsEmpty}</p>
		{:else}
			<p class="mt-1 text-sm text-muted-foreground">{de.stats.tagsHint}</p>
			<div class="mt-3 flex flex-col gap-5">
				{#each data.tagBreakdown90 as group, i (group.categoryId ?? 'none')}
					<div>
						<h3 class="mb-2 text-sm font-semibold text-muted-foreground">
							{group.categoryName ?? de.stats.tagsOther}
						</h3>
						{@render bars(
							group.tags.map((tg) => ({ key: tg.tagId, label: tg.name, count: tg.count })),
							COLORS[i % COLORS.length]
						)}
					</div>
				{/each}
			</div>
		{/if}
	</section>

	<section class="rounded-3xl border bg-card p-4" aria-labelledby="stats-variety">
		<h2 id="stats-variety" class="flex items-center gap-2 font-display text-xl font-semibold">
			<icons.variety aria-hidden="true" class="size-5 shrink-0 text-primary" />{de.stats
				.varietyTitle}
		</h2>
		{#if data.variety90.total === 0}
			<p class="mt-2 text-muted-foreground">{de.stats.varietyEmpty}</p>
		{:else}
			<div class="mt-3 flex flex-col gap-4">
				{#each [{ label: de.stats.variety30, v: data.variety30 }, { label: de.stats.variety90, v: data.variety90 }] as row (row.label)}
					<div class="flex flex-col gap-1">
						<div class="flex items-baseline justify-between gap-2 text-base">
							<span>{row.label}</span>
							<span class="font-semibold tabular-nums">
								{row.v.score === null ? '–' : `${pct(row.v.score)} %`}
							</span>
						</div>
						<div class="h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
							<div class="h-full rounded-full bg-chart-4" style="width: {pct(row.v.score)}%"></div>
						</div>
						<p class="text-sm text-muted-foreground">
							{row.v.total === 0
								? de.stats.varietyEmpty
								: t('stats.varietyDetail', { distinct: row.v.distinct, total: row.v.total })}
						</p>
					</div>
				{/each}
			</div>
		{/if}
	</section>

	<section class="rounded-3xl border bg-card p-4" aria-labelledby="stats-forgotten">
		<h2 id="stats-forgotten" class="flex items-center gap-2 font-display text-xl font-semibold">
			<icons.forgotten aria-hidden="true" class="size-5 shrink-0 text-primary" />{de.stats
				.forgottenTitle}
		</h2>
		{#if data.forgotten.length === 0}
			<p class="mt-2 text-muted-foreground">{de.stats.forgottenEmpty}</p>
		{:else}
			<p class="mt-1 text-sm text-muted-foreground">{de.stats.forgottenHint}</p>
			<ul class="mt-2 flex flex-col">
				{#each data.forgotten as m (m.id)}
					<li>
						<a
							href={resolve('/meals/[id]', { id: m.id })}
							class="press flex min-h-12 flex-col justify-center rounded-2xl px-3 py-2 hover:bg-muted"
						>
							<span class="truncate text-base">{m.name}</span>
							<span class="text-sm text-muted-foreground">
								{m.lastEaten === null
									? de.stats.forgottenNever
									: t('stats.forgottenLast', { when: relativeLabel(m.lastEaten, data.today) })}
							</span>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="rounded-3xl border bg-card p-3">
		<RediscoverStrip
			meals={data.rediscover}
			action="?/plan"
			fields={{ date: data.today, slot: 'dinner' }}
		/>
	</section>
</div>
