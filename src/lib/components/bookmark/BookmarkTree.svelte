<script lang="ts">
	// The bookmark list of the Nuxt /bookmark and /shared/[token] pages: folders open in place,
	// items link to their page.
	import type { SvelteSet } from 'svelte/reactivity';
	import { bookmarkHref, bookmarkIcon, type BookmarkNode } from '#lib/bookmarks.js';
	import IconUp from '~icons/mdi/chevron-up';
	import IconDown from '~icons/mdi/chevron-down';

	let { items, expanded }: { items: BookmarkNode[]; expanded: SvelteSet<number> } = $props();

	const row = 'flex items-center gap-3 rounded-lg p-3 hover:bg-gray-100 dark:hover:bg-gray-800';
	const icon = 'h-6 w-6 shrink-0 text-[#bf9638] dark:text-yellow-400';
</script>

{#snippet entry(item: BookmarkNode, cls: string)}
	{@const Icon = bookmarkIcon(item.type)}
	{@const to = bookmarkHref(item)}
	{#if to}
		<a href={to} class="{row} {cls}"><Icon class={icon} /><span class="text-lg text-black dark:text-white">{item.title}</span></a>
	{:else}
		<div class="{row} {cls}"><Icon class={icon} /><span class="text-lg text-black dark:text-white">{item.title}</span></div>
	{/if}
{/snippet}

<div class="space-y-1">
	{#each items as item (item.id)}
		{#if item.type === 0}
			{@const open = expanded.has(item.id)}
			{@const Icon = bookmarkIcon(0)}
			<div>
				<button
					onclick={() => (open ? expanded.delete(item.id) : expanded.add(item.id))}
					aria-expanded={open}
					class="flex w-full cursor-pointer items-center justify-between rounded-lg p-3 text-left hover:bg-gray-100 dark:hover:bg-gray-800"
				>
					<span class="flex items-center gap-3">
						<Icon class={icon} />
						<span class="text-lg font-medium text-black dark:text-white">{item.title}</span>
					</span>
					{#if open}<IconUp class="h-5 w-5 text-gray-400 dark:text-gray-500" />{:else}<IconDown class="h-5 w-5 text-gray-400 dark:text-gray-500" />{/if}
				</button>
				{#if open && item.child?.length}
					<div class="ml-6 space-y-1">
						{#each item.child as child (child.id)}
							{@render entry(child, '')}
						{/each}
					</div>
				{/if}
			</div>
		{:else}
			{@render entry(item, 'border-b border-gray-100 dark:border-gray-700')}
		{/if}
	{/each}
</div>
