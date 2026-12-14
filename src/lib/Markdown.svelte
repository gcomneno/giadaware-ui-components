<script lang="ts">
	import { parseMarkdownProfile, type MarkdownNode } from './internal/markdown-profile.js';

	let { source }: { source: string } = $props();
	const nodes = $derived(parseMarkdownProfile(source));
</script>

{#snippet renderNodes(items: MarkdownNode[])}
	{#each items as item}
		{#if item.kind === 'text'}{item.value}
		{:else if item.kind === 'inlineCode'}<code>{item.value}</code>
		{:else if item.kind === 'code'}<pre><code>{item.value}{'\n'}</code></pre>
		{:else if item.kind === 'link'}<a href={item.href}>{@render renderNodes(item.children)}</a>
		{:else if item.kind === 'break'}<br />
		{:else if item.kind === 'rule'}<hr />
		{:else if item.kind === 'list'}
			{#if item.ordered}<ol start={item.start}>{@render renderNodes(item.children)}</ol>
			{:else}<ul>{@render renderNodes(item.children)}</ul>{/if}
		{:else if item.kind === 'container'}
			<svelte:element this={item.tag}>{@render renderNodes(item.children)}</svelte:element>
		{/if}
	{/each}
{/snippet}

<div class="giu-markdown">{@render renderNodes(nodes)}</div>
