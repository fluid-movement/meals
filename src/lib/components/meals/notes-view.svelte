<script lang="ts">
	import type { JSONContent } from '@tiptap/core';
	import { isHttpUrl } from '#lib/meal-schema.ts';

	let { notes }: { notes: JSONContent } = $props();
</script>

{#snippet draw(nodes: JSONContent[] = [])}
	{#each nodes as node, i (i)}{@render one(node)}{/each}
{/snippet}

{#snippet one({ type, attrs, content, text, marks }: JSONContent)}
	{#if type === 'heading'}
		<!-- The page's title is the h1. -->
		<svelte:element this={attrs?.level > 2 ? 'h3' : 'h2'}>{@render draw(content)}</svelte:element>
	{:else if type === 'paragraph'}
		<!-- An empty line, as in the editor. -->
		<p>
			{#if content?.length}{@render draw(content)}{:else}<br />{/if}
		</p>
	{:else if type === 'bulletList'}<ul>{@render draw(content)}</ul>
	{:else if type === 'orderedList'}<ol start={attrs?.start}>{@render draw(content)}</ol>
	{:else if type === 'listItem'}<li>{@render draw(content)}</li>
	{:else if type === 'hardBreak'}<br />
	{:else if text}{@render formatted(text, marks)}{/if}
{/snippet}

{#snippet formatted(text: string, [mark, ...others]: NonNullable<JSONContent['marks']> = [])}
	{#if !mark}{text}
	{:else if mark.type === 'bold'}<strong>{@render formatted(text, others)}</strong>
	{:else if mark.type === 'italic'}<em>{@render formatted(text, others)}</em>
	{:else if mark.type === 'link' && isHttpUrl(mark.attrs?.href)}
		<!-- External link: resolve() is only for app routes. -->
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={mark.attrs?.href} target="_blank" rel="noopener noreferrer">
			{@render formatted(text, others)}
		</a>
	{:else}{@render formatted(text, others)}{/if}
{/snippet}

<div class="notes text-lg">{@render draw(notes.content)}</div>
