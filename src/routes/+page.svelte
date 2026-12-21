<script lang="ts">
	import PageHeader from '#lib/components/app/page-header.svelte';
	import EmptyState from '#lib/components/app/empty-state.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { de } from '#lib/i18n/de.ts';
</script>

<PageHeader title={de.home.title} subtitle={de.app.tagline} emoji="👋" />

<EmptyState emoji="🥘" title={de.home.title} text={de.home.intro}>
	<Button href="/meals" class="press h-11 rounded-full px-6 text-base">{de.home.cta}</Button>
</EmptyState>
