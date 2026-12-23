<script lang="ts">
	import type { Token, Tokens } from 'marked';
	import { childrenOf, isHttpUrl, parseNotes } from '#lib/notes.ts';

	let { notes }: { notes: string } = $props();

	const tokens = $derived(parseNotes(notes));
</script>

{#snippet draw(parts: Token[])}
	{#each parts as part, i (i)}{@render one(part)}{/each}
{/snippet}

{#snippet one(token: Token)}
	{const parts = $derived(childrenOf(token))}
	{#if token.type === 'heading'}
		<!-- The page's title is the h1. -->
		<svelte:element this={`h${Math.max(2, (token as Tokens.Heading).depth)}`}>
			{@render draw(parts)}
		</svelte:element>
	{:else if token.type === 'paragraph'}<p>{@render draw(parts)}</p>
	{:else if token.type === 'list'}
		{#if token.ordered}<ol start={Number(token.start)}>{@render draw(parts)}</ol>
		{:else}<ul>{@render draw(parts)}</ul>{/if}
	{:else if token.type === 'list_item'}<li>{@render draw(parts)}</li>
	{:else if token.type === 'strong'}<strong>{@render draw(parts)}</strong>
	{:else if token.type === 'em'}<em>{@render draw(parts)}</em>
	{:else if token.type === 'br'}<br />
	{:else if token.type === 'link' && isHttpUrl((token as Tokens.Link).href)}
		<!-- External link: resolve() is only for app routes. -->
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={(token as Tokens.Link).href} target="_blank" rel="noopener noreferrer">
			{@render draw(parts)}
		</a>
	{:else if parts.length}{@render draw(parts)}
	{:else if token.type !== 'space'}{(token as Tokens.Text).text}{/if}
{/snippet}

{#if tokens}
	<div class="notes text-lg">{@render draw(tokens)}</div>
{:else}
	<p class="text-lg whitespace-pre-line">{notes}</p>
{/if}
