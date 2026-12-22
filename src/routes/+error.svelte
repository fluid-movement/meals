<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import { icons } from '#lib/components/app/icons.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { de } from '#lib/i18n/de.ts';

	const s = de.errorPage;

	// Wording comes from the status alone, so a framework message (English) never shows.
	const view = $derived.by(() => {
		if (page.status === 404) {
			return { icon: icons.notFound, title: de.errors.notFound, text: s.notFoundText };
		}
		if (page.status >= 500) {
			return { icon: icons.serverError, title: s.serverTitle, text: s.serverText };
		}
		return { icon: icons.problem, title: s.otherTitle, text: s.otherText };
	});
</script>

<svelte:head>
	<title>{view.title} · {de.app.name}</title>
</svelte:head>

<!-- Capped here: under /plan the app shell drops its own width limit. -->
<div class="mx-auto w-full max-w-3xl">
	<EmptyState icon={view.icon} title={view.title} text={view.text} level={1}>
		<div class="flex flex-wrap justify-center gap-2">
			<Button href={resolve('/plan')} size="touch" class="press">{s.toPlan}</Button>
			{#if page.status >= 500}
				<Button variant="secondary" size="touch" class="press" onclick={() => location.reload()}>
					{de.common.retry}
				</Button>
			{/if}
		</div>
	</EmptyState>
</div>
